import { Component, OnInit, computed, signal } from '@angular/core';
import { FpmsPage } from '@shared/fpms/fpms-page';
import { PagerState } from '@shared/fpms/pager';
import { EMPTY_GUID, FarmTime } from '@shared/fpms/farm-time';
import { FPMS_IMPORTS } from '../shared-imports';
import { ReviewTable } from '@shared/fpms/feedback';
import { FpmsOption } from '@shared/fpms/search-select.component';
import { PlCostComponent } from '@shared/fpms/pl-cost.component';
import { FryCountComponent, fryCountBody, fryCountFrom, fryCountReviewTables } from '@shared/fpms/fry-count.component';
import { ToolbarChip } from '@shared/fpms/ui';

/** Fry deliveries (Log Fries, Ref 3.1a; AC-06): one delivery of post-larvae from a hatchery starts one production cycle. */
@Component({
    standalone: true,
    imports: [...FPMS_IMPORTS, PlCostComponent, FryCountComponent],
    template: `
        <fpms-page-header
            title="Fry deliveries"
            subtitle="Post-larvae deliveries from hatcheries, with their status history.">
            @if (can('Farm.Reports')) {
                <button
                    class="fpms-button fpms-button-secondary fpms-icon-gap"
                    (click)="
                        exportCsv('ExportList', {
                            list: 'FryDeliveries',
                            deliveryStatus: status,
                            search: search || null,
                        })
                    "
                    [disabled]="busy()">
                    <i class="fas fa-file-csv fpms-icon-gap"></i>
                    Export CSV
                </button>
            }
            @if (canManage) {
                <!-- DEC-131: most fry are logged at the gate; an order before they arrive is the second choice. -->
                <button class="fpms-button fpms-button-outline fpms-icon-gap" (click)="startCreate(false)" [disabled]="!!form">
                    <i class="fas fa-file-signature fpms-icon-gap" aria-hidden="true"></i>
                    Record an order
                </button>
            }
            @if (canManage || canReceive) {
                <!-- DEC-213: one way in for fry at the gate; a waiting order is offered first, so it is received, not entered twice. -->
                <button class="fpms-button fpms-button-primary" (click)="startReceive()" [disabled]="!!form || !!picking || busy()">
                    <i class="fas fa-box-open fpms-icon-gap" aria-hidden="true"></i>
                    Receive fry
                </button>
            }
        </fpms-page-header>
        <section class="fpms-page">
            <div class="fpms-page-inner">
                @if (picking) {
                    <div class="fpms-dialog-backdrop" fpmsDialog (fpmsDialogEscape)="picking = null"><div class="fpms-dialog" role="dialog" aria-modal="true" aria-labelledby="fry-pick-title"><div class="fpms-dialog-body fpms-space-0">
                        <div class="fpms-panel fpms-panel-outline fpms-panel-primary">
                            <div class="fpms-panel-head">
                                <h3 id="fry-pick-title" class="fpms-panel-title"><i class="fas fa-box-open" aria-hidden="true"></i>Receive fry</h3>
                            </div>
                            <div class="fpms-panel-body">
                                @if (!picking.orders.length) {
                                    <fpms-empty text="No orders are waiting for fry. Ask someone who manages fry deliveries to record the order first." icon="fas fa-truck"></fpms-empty>
                                } @else {
                                <fieldset>
                                    <legend class="fpms-label">Which order arrived?</legend>
                                    <div class="fpms-choices">
                                        @for (o of picking.orders; track o.id) {
                                            <div class="custom-control custom-radio fpms-choice">
                                                <input type="radio" class="custom-control-input" [id]="'po-' + o.id" name="pickOrder" [value]="o.id" [(ngModel)]="picking.choice" />
                                                <label class="custom-control-label" [for]="'po-' + o.id">
                                                    <span class="fpms-choice-title">{{ o.hatcheryName || 'Order' }}</span>
                                                    Expected {{ o.deliveryDate | farmDate }} · {{ o.plOrdered | num: 0 }} PL ordered
                                                </label>
                                            </div>
                                        }
                                        @if (canManage) {
                                            <div class="custom-control custom-radio fpms-choice">
                                                <input type="radio" class="custom-control-input" id="po-none" name="pickOrder" value="none" [(ngModel)]="picking.choice" />
                                                <label class="custom-control-label" for="po-none">
                                                    <span class="fpms-choice-title">It wasn't ordered</span>
                                                    Record fry that came without an order in the app.
                                                </label>
                                            </div>
                                        }
                                    </div>
                                </fieldset>
                                }
                            </div>
                            <div class="fpms-panel-foot">
                                <button type="button" class="fpms-button fpms-button-primary fpms-icon-gap" [disabled]="!picking.choice || busy()" (click)="continueReceive()">Continue</button>
                                <button type="button" class="fpms-button fpms-button-secondary" (click)="picking = null">Cancel</button>
                            </div>
                        </div>
                    </div></div></div>
                }
                @if (form) {
                    <div class="fpms-dialog-backdrop" fpmsDialog (fpmsDialogEscape)="form = null"><div class="fpms-dialog" role="dialog" aria-modal="true" aria-labelledby="fry-delivery-dialog-title"><div class="fpms-dialog-body fpms-space-0">
                        <div class="fpms-panel fpms-panel-outline fpms-panel-primary">
                            <div class="fpms-panel-head">
                                <h3 id="fry-delivery-dialog-title" class="fpms-panel-title">
                                    <i class="fas fa-truck" aria-hidden="true"></i>
                                    {{ arrived ? 'Receive fry without an order' : 'Record an order' }}
                                </h3>
                            </div>
                            @if (!hatcheries().length) {
                                <div class="fpms-panel-body">
                                    <fpms-empty text="Add an active hatchery first." icon="fas fa-egg">
                                        <a routerLink="/app/resources/hatcheries" class="fpms-button fpms-button-compact fpms-button-primary">
                                            Go to hatchery sources
                                        </a>
                                    </fpms-empty>
                                </div>
                            } @else {
                                <form #f="ngForm" (ngSubmit)="save()" fpmsReview="delivery" [fpmsReviewNew]="true" [fpmsReviewTables]="reviewTables" novalidate>
                                    <div class="fpms-panel-body">
                                        <!-- DEC-131: fry at the gate are logged with the count; an order waits for Receive fry. -->
                                        <div class="fpms-grid-row">
                                            <div class="fpms-field fpms-col-md-12">
                                                <label for="h">Hatchery <span class="fpms-danger">*</span></label>
                                                <fpms-select inputId="h" name="hatcheryId" [(ngModel)]="form.hatcheryId" required placeholder="Choose a hatchery" [options]="hatcheries() | options: 'name' : { hint: hatcheryHint }" />
                                            </div>
                                        </div>
                                        @if (arrived) {
                                            <div class="fpms-grid-row">
                                                <div class="fpms-field fpms-col-md-6">
                                                    <label for="bn">Receipt number <span class="fpms-danger">*</span></label>
                                                    <input id="bn" class="fpms-control" name="fryReceiptNo" [(ngModel)]="form.fryReceiptNo" required maxlength="100" />
                                                </div>
                                                <div class="fpms-field fpms-col-md-6">
                                                    <label for="ra">Arrived <span class="fpms-danger">*</span></label>
                                                    <input id="ra" type="datetime-local" class="fpms-control" name="receivedAt" [(ngModel)]="form.receivedAt" [max]="nowInput" required />
                                                </div>
                                            </div>
                                        } @else {
                                            <div class="fpms-grid-row">
                                                <div class="fpms-field fpms-col-md-12">
                                                    <label for="dd">Expected delivery date <span class="fpms-danger">*</span></label>
                                                    <input id="dd" type="date" class="fpms-control" name="deliveryDate" [(ngModel)]="form.deliveryDate" required [min]="today" [max]="latestExpected" />
                                                    <small class="fpms-help fpms-muted">The receipt number on the hatchery's delivery receipt is recorded when the fry arrive.</small>
                                                </div>
                                            </div>
                                        }
                                        <div class="fpms-grid-row">
                                            <div class="fpms-field fpms-col-md-4">
                                                <label for="plo">PL ordered (pcs) @if (!arrived) { <span class="fpms-danger">*</span> }</label>
                                                <input id="plo" type="number" min="1" max="10000000" step="1" class="fpms-control" name="plOrdered" [(ngModel)]="form.plOrdered" [required]="!arrived" />
                                                @if (arrived && form.plOrdered > 0 && form.plReceived > 0) {
                                                    <small class="fpms-help fpms-muted">{{ extraText(form) }}</small>
                                                }
                                            </div>
                                            <div class="fpms-field fpms-col-md-4">
                                                <label for="age">PL age (days)</label>
                                                <input id="age" type="number" min="1" max="60" step="1" class="fpms-control" name="plAgeDays" [(ngModel)]="form.plAgeDays" placeholder="12 for PL12" />
                                                @if (form.plAgeDays && (form.plAgeDays < 10 || form.plAgeDays > 20)) {
                                                    <small class="fpms-warning-text"><i class="fas fa-exclamation-triangle fpms-icon-gap" aria-hidden="true"></i>Outside the usual PL10–PL20 (the farm's range in Farm standards applies when saved).</small>
                                                }
                                            </div>
                                            <!-- DEC-202: the fry cost is the amount on the hatchery's receipt, which comes with the fry, so an order has none. -->
                                            @if (arrived) {
                                                <div class="fpms-field fpms-col-md-4">
                                                    <fpms-pl-cost [m]="form" [plCounted]="form.plReceived"></fpms-pl-cost>
                                                </div>
                                            }
                                        </div>
                                        <!-- DEC-256: the count, as one total or bag by bag. -->
                                        @if (arrived) {
                                            <fpms-fry-count [m]="form" idPrefix="nc">
                                                <small class="fpms-help fpms-muted">Stocking, survival and density use this count.</small>
                                            </fpms-fry-count>
                                        }
                                        @if (arrived) {
                                            <div class="fpms-grid-row">
                                                <div class="fpms-field fpms-col-md-4">
                                                    <label for="sfsc">Shrimp Fry Source Certificate no.</label>
                                                    <input id="sfsc" class="fpms-control" name="sfscNo" [(ngModel)]="form.sfscNo" maxlength="100" placeholder="optional" />
                                                </div>
                                            </div>
                                        } @else {
                                            <p class="fpms-muted">The farm's count and the papers are entered with <strong>Receive fry</strong> when the fry arrive.</p>
                                        }
                                        @if (!arrived) {
                                            <div class="fpms-field fpms-space-top-3">
                                                <label>Planned destination ponds</label>
                                                <p class="fpms-muted fpms-space-bottom-2">Record the ponds the farm has chosen. Only ponds being prepared or already prepared can be planned. This reserves them; stocking is recorded when the fry arrive, and the plan can still change.</p>
                                                <!-- DEC-255: the review shows the ponds as a table (reviewTables), so their fields are left out of its rows. -->
                                                <div data-review-skip>
                                                @for (allocation of form.pondAllocations; track $index) {
                                                    <div class="fpms-grid-row fpms-align-end-items fpms-space-bottom-2">
                                                        <div class="fpms-field fpms-col-md-6 fpms-space-bottom-1">
                                                            <label [for]="'alloc-pond-' + $index">Destination pond</label>
                                                            <fpms-select [inputId]="'alloc-pond-' + $index" [name]="'allocPond' + $index" [(ngModel)]="allocation.pondId" required placeholder="Choose pond" [options]="pondChoices($index)" />
                                                            @if (allocation.pondId && pondIsReserved(allocation.pondId)) { <small class="fpms-danger">This pond is already reserved.</small> }
                                                        </div>
                                                        <div class="fpms-field fpms-col-md-4 fpms-space-bottom-1">
                                                            <label [for]="'alloc-pl-' + $index">Planned PL</label>
                                                            <input class="fpms-control" type="number" min="1" max="10000000" step="1" [id]="'alloc-pl-' + $index" [name]="'allocPl' + $index" [(ngModel)]="allocation.plannedPlCount" required />
                                                        </div>
                                                        <div class="fpms-field fpms-col-md-2 fpms-space-bottom-1"><button type="button" class="fpms-button fpms-button-danger fpms-button-block" (click)="removeAllocation($index)">Remove</button></div>
                                                    </div>
                                                }
                                                </div>
                                                <button type="button" class="fpms-button fpms-button-compact fpms-button-outline" (click)="addAllocation()">Add destination pond</button>
                                                <div class="fpms-muted fpms-space-top-2">Planned: {{ allocationTotal() | num: 0 }} / {{ (form.plOrdered || 0) | num: 0 }} PL ordered</div>
                                                @if (allocationTotal() > (form.plOrdered || 0)) { <small class="fpms-danger">Planned allocation cannot exceed PL ordered.</small> }
                                            </div>
                                        }
                                        <div class="fpms-grid-row">
                                            <div class="fpms-field fpms-col-md-12 fpms-no-bottom">
                                                <label for="n">Notes</label>
                                                <input id="n" class="fpms-control" name="notes" [(ngModel)]="form.notes" maxlength="500" />
                                            </div>
                                        </div>
                                    </div>
                                    <div class="fpms-panel-foot">
                                        <button type="submit" class="fpms-button fpms-button-primary fpms-icon-gap" [disabled]="busy() || !f.form.valid || (!arrived && allocationTotal() > (form.plOrdered || 0))">{{ arrived ? 'Save delivery' : 'Save order' }}</button>
                                        <button type="button" class="fpms-button fpms-button-secondary" (click)="form = null">Cancel</button>
                                        <fpms-form-hint [form]="f"></fpms-form-hint>
                                    </div>
                                </form>
                            }
                        </div>
                    </div></div></div>
                }
                <!-- Filters on the page ground, the list in one panel (DEC-107, DEC-111). -->
                @if (loadError && list()) {
                    <div class="fpms-alert fpms-alert-danger" role="alert">
                        <span>Fry deliveries could not be refreshed. Showing the last loaded data.</span>
                        <button type="button" class="fpms-button fpms-button-compact fpms-button-danger fpms-space-top-2" [disabled]="loading" (click)="load()">Try again</button>
                    </div>
                }
                <div class="fpms-list-filters">
                        <fpms-list-toolbar
                            placeholder="Search by receipt number, hatchery or certificate"
                            [search]="search"
                            [resultText]="resultText()"
                            [chips]="chips()"
                            [chip]="status"
                            (searchChange)="onSearch($event)"
                            (chipChange)="onStatus($event)"></fpms-list-toolbar>
                </div>
                <div class="fpms-panel">
                    <div class="fpms-panel-body fpms-space-0 fpms-table-scroll">
                        @if (loadError && !list()) {
                            <div class="fpms-alert fpms-alert-danger" role="alert">
                                <p>Fry deliveries could not be loaded. Check your connection and try again.</p>
                                <button type="button" class="fpms-button fpms-button-compact fpms-button-danger" [disabled]="loading" (click)="load()">Try again</button>
                            </div>
                        } @else if (!list()) {
                            <fpms-loading></fpms-loading>
                        } @else if (!list().length) {
                            <fpms-empty
                                [text]="
                                    search || status !== null
                                        ? 'No deliveries match. Clear the search or the filter.'
                                        : 'No fry deliveries yet.'
                                "
                                icon="fas fa-truck"></fpms-empty>
                        } @else {
                            <table class="fpms-data-table fpms-table-hover fpms-no-bottom fpms-table-cards">
                                <thead>
                                    <!-- Five columns (DEC-111); one status per delivery (DEC-180): Ordered, Received, Stocked, Rejected or Cancelled. -->
                                    <tr>
                                        <th scope="col" fpmsSort="fryReceiptNo" [pager]="pager" (sorted)="load()">Delivery</th>
                                        <th scope="col" fpmsSort="deliveryDate" [pager]="pager" (sorted)="load()">Date</th>
                                        <th scope="col" class="fpms-align-end" fpmsSort="plReceived" [pager]="pager" (sorted)="load()" title="The farm's count, and how it compares with the PL ordered">PL counted</th>
                                        <th scope="col" class="fpms-align-end">PL left</th>
                                        <th scope="col" fpmsSort="status" [pager]="pager" (sorted)="load()" title="Sort by status">Status</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    @for (d of list(); track d.id) {
                                        <tr
                                            [fpmsRowNavigation]="['/app/resources/fry-deliveries', d.id]"
                                            [fpmsRowNavigationLabel]="'Open fry delivery ' + (d.farmReference || d.fryReceiptNo || 'order')">
                                            <!-- DEC-265: the farm's reference leads; the hatchery's receipt number is under it. -->
                                            <td>
                                                @if (d.farmReference) {
                                                    <fpms-ref [text]="d.farmReference" [link]="['/app/resources/fry-deliveries', d.id]" [title]="d.fryReceiptNo ? 'Hatchery receipt ' + d.fryReceiptNo : null" />
                                                } @else {
                                                    <a class="fpms-nowrap" [routerLink]="['/app/resources/fry-deliveries', d.id]">{{ d.fryReceiptNo || 'Not received yet' }}</a>
                                                }
                                                <div class="fpms-muted">{{ d.hatcheryName }}@if (d.farmReference && d.fryReceiptNo) { · receipt {{ d.fryReceiptNo }} }</div>
                                            </td>
                                            <td class="fpms-nowrap" data-label="Date">
                                                {{ d.status === 1 ? 'Expected ' : '' }}{{ d.receivedAtUtc ? (d.receivedAtUtc | farmDateTime) : (d.deliveryDate | farmDate) }}
                                                <div class="fpms-muted">{{ d.plAgeDays != null ? 'PL' + d.plAgeDays : 'PL age not given' }}</div>
                                            </td>
                                            <td class="fpms-align-end" data-label="PL counted">
                                                @if (d.plReceived) {
                                                    {{ d.plReceived | num: 0 }}
                                                    <div class="fpms-muted fpms-wrap-text" [title]="d.plOrdered ? (d.plOrdered | num: 0) + ' PL ordered' : 'No ordered count recorded'">{{ d.plOrdered ? papersDiff(d) + ' vs. ordered' : 'No ordered count' }}</div>
                                                } @else {
                                                    <!-- DEC-131: an order is counted when the fry arrive. -->
                                                    <span class="fpms-muted">Not counted</span>
                                                    <div class="fpms-muted fpms-wrap-text">{{ d.plOrdered ? (d.plOrdered | num: 0) + ' ordered' : '' }}</div>
                                                }
                                            </td>
                                            <td class="fpms-align-end" data-label="PL left">{{ d.plLeft ? (d.plLeft | num: 0) : '—' }}</td>
                                            <td data-label="Status">
                                                @if (d.isStocked) {
                                                    <fpms-badge text="Stocked"></fpms-badge>
                                                } @else {
                                                    <fpms-badge [text]="d.status | label: L.FryDeliveryStatuses"></fpms-badge>
                                                }
                                                @if (d.cycleId) {
                                                    <div class="fpms-space-top-1">Cycle <fpms-ref [text]="d.cycleCode" [link]="['/app/production/cycles', d.cycleId]" /></div>
                                                } @else if (d.status === 3) {
                                                    <div class="fpms-muted fpms-space-top-1">Ready to stock</div>
                                                }
                                            </td>
                                        </tr>
                                    }
                                </tbody>
                            </table>
                        }
                    </div>
                    <fpms-pager [state]="pager" (changed)="load()"></fpms-pager>
                </div>
            </div>
        </section>
    `,
})
export class FryDeliveriesComponent extends FpmsPage implements OnInit {
    /** A code with non-breaking hyphens, so it wraps whole ("2026-09-SNA-01" never splits at a hyphen). */

    list = signal<any[] | null>(null);
    loading = false;
    loadError = false;
    hatcheries = signal<any[]>([]);
    pondOptions = signal<any[]>([]);
    counts = signal<Record<number, number>>({});
    total = signal(0);
    status: number | null = null;
    search = '';
    pager = new PagerState('deliveryDate desc');
    form: any = null;

    get canManage(): boolean {
        return this.can('Farm.FryDeliveries.Manage');
    }

    /** Receiving an order is a status change (DEC-180). */
    get canReceive(): boolean {
        return this.can('Farm.FryDeliveries.UpdateStatus');
    }

    /** DEC-213: the orders waiting for their fry, offered before a delivery without an order. */
    picking: { orders: any[]; choice: string | null } | null = null;

    async startReceive(): Promise<void> {
        const page = await this.run(() => this.api.get<any>('FryDelivery', 'GetAll', { status: 1, sorting: 'deliveryDate asc', maxResultCount: 50, skipCount: 0 }));
        const orders = (page?.items ?? []).filter((o: any) => o.status === 1);
        if (!orders.length && this.canManage) {
            await this.startCreate(true);
            return;
        }
        this.picking = { orders, choice: orders.length === 1 ? orders[0].id : null };
    }

    async continueReceive(): Promise<void> {
        const choice = this.picking?.choice;
        this.picking = null;
        if (choice === 'none') {
            await this.startCreate(true);
        } else if (choice) {
            this.router.navigate(['/app/resources/fry-deliveries', choice], { queryParams: { receive: 1 } });
        }
    }

    chips = computed<ToolbarChip[]>(() => {
        const c = this.counts();
        const all = (Object.values(c) as number[]).reduce((n, v) => n + v, 0);
        return [
            { value: null, label: 'All delivery statuses', count: all },
            ...this.Options.fryDeliveryStatus.map((o: any) => ({
                value: o.value,
                label: o.label,
                count: c[o.value] ?? 0,
            })),
        ];
    });

    resultText = computed(() => (this.total() === 1 ? '1 delivery' : `${this.total()} deliveries`));

    ngOnInit(): void {
        this.restoreList(this.pager, this, { status: 'number', search: 'string' });
        this.load();
    }

    onSearch(value: string): void {
        this.search = value;
        this.pager.reset();
        this.load();
    }

    onStatus(value: unknown): void {
        this.status = value as number | null;
        this.pager.reset();
        this.load();
    }

    async load(): Promise<void> {
        this.loading = true;
        try {
            const q = { search: this.search || undefined };
            const [r, counts] = await Promise.all([
                this.api.get<any>('FryDelivery', 'GetAll', { status: this.status, ...q, ...this.pager.params }),
                this.api.get<any[]>('FryDelivery', 'GetStatusCounts', q),
            ]);
            this.total.set(r.totalCount);
            this.counts.set(Object.fromEntries((counts ?? []).map((x) => [x.status, x.count])));
            this.list.set(r.items);
            const reload = this.pager.update(r.totalCount);
            this.syncPager(this.pager);
            if (reload) {
                await this.load();
                return;
            }
            this.loadError = false;
        } catch (error) {
            console.warn(error);
            this.loadError = true;
        } finally {
            this.loading = false;
        }
    }

    /** The form being filled is for fry at the gate (true) or an order not here yet (false), DEC-131. */
    get arrived(): boolean {
        return this.form?.initialStatus === 3;
    }

    readonly nowInput = FarmTime.nowInput();
    /** DEC-187: an order is expected within 60 days (the server's limit). */
    readonly latestExpected = FarmTime.addDays(FarmTime.today(), 60);

    async startCreate(arrived = true): Promise<void> {
        const list = (await this.api.get<any[]>('Hatchery', 'GetLookup'));
        this.hatcheries.set(list);
        this.pondOptions.set(arrived ? [] : await this.api.get<any[]>('FryDelivery', 'GetPondAllocationOptions'));
        this.form = {
            id: EMPTY_GUID,
            hatcheryId: list[0]?.id ?? '',
            ...(arrived ? { fryReceiptNo: '' } : {}),
            deliveryDate: this.today,
            plAgeDays: null,
            plReceived: null,
            plOrdered: null,
            costPhp: null,
            notes: '',
            sfscNo: '',
            receivedAt: FarmTime.nowInput(),
            initialStatus: arrived ? 3 : 1,
            pondAllocations: [],
            ...fryCountFrom(null),
        };
    }

    addAllocation(): void { this.form.pondAllocations.push({ pondId: '', plannedPlCount: null }); }

    removeAllocation(index: number): void { this.form.pondAllocations.splice(index, 1); }

    allocationTotal(): number { return (this.form?.pondAllocations ?? []).reduce((sum: number, x: any) => sum + (Number(x.plannedPlCount) || 0), 0); }

    /** DEC-224: the allocation's pond choices; a reserved pond or one on another line cannot be chosen. */
    pondChoices(index: number): FpmsOption[] {
        return this.pondOptions().map((pond) => ({ value: pond.id, label: `${pond.pondCode} — ${pond.name} · ${pond.isReserved ? 'reserved' : pond.preparationState.toLowerCase()}`, disabled: pond.isReserved || this.pondAlreadySelected(pond.id, index) || undefined }));
    }
    readonly hatcheryHint = (h: any): string => h.shortCode ?? '';
    pondAlreadySelected(id: string, except: number): boolean { return this.form.pondAllocations.some((x: any, i: number) => i !== except && x.pondId === id); }

    pondIsReserved(id: string): boolean { return this.pondOptions().some((p) => p.id === id && p.isReserved); }

    /** "+3,000 (+1.0%)" in the list: the farm's count against the papers; a dash when the papers' count was not entered. */
    papersDiff(d: any): string {
        if (!d.plOrdered || !d.plReceived) {
            return '—';
        }
        const diff = Number(d.plReceived) - Number(d.plOrdered);
        if (!diff) {
            return 'Same';
        }
        const pct = Math.round((Math.abs(diff) / Number(d.plOrdered)) * 1000) / 10;
        return `${diff > 0 ? '+' : '−'}${Math.abs(diff).toLocaleString('en-US')} (${diff > 0 ? '+' : '−'}${pct}%)`;
    }

    /** The farm's count against the hatchery's papers (DEC-93): "17,810 more than the papers (+17.8%)". */
    extraText(x: any): string {
        const diff = Number(x.plReceived) - Number(x.plOrdered);
        if (!diff) {
            return 'Same as ordered.';
        }
        const pct = Math.round((Math.abs(diff) / Number(x.plOrdered)) * 1000) / 10;
        return `${Math.abs(diff).toLocaleString('en-US')} ${diff > 0 ? 'more' : 'fewer'} than ordered (${diff > 0 ? '+' : '−'}${pct}%).`;
    }

    async save(): Promise<void> {
        let result: any;
        const input = {
            ...this.form,
            ...(this.arrived ? fryCountBody(this.form) : { countMethod: null, bags: null }),
            receivedAt: this.arrived ? FarmTime.fromLocalInput(this.form.receivedAt) : null,
            plReceived: this.arrived ? this.form.plReceived : null,
            pondAllocations: this.arrived ? [] : this.form.pondAllocations.filter((x: any) => x.pondId && x.plannedPlCount > 0),
        };
        if (!this.arrived) {
            delete input.fryReceiptNo;
        }

        if (await this.act(async () => (result = await this.api.post<any>('FryDelivery', 'Create', input)))) {
            this.notifySaved(this.arrived ? 'Fry delivery recorded.' : 'Order recorded.');
            if (result?.warnings?.length) {
                this.showWarnings(result.warnings);
            }
            this.router.navigate(['/app/resources/fry-deliveries', result.id], { replaceUrl: true });
        }
    }

    /** DEC-255: an order's planned destination ponds in the review, one row each, with what they add up to. */
    readonly reviewTables = (): ReviewTable[] => {
        if (this.arrived) {
            return fryCountReviewTables(this.form, this.form.plOrdered);
        }
        const rows = (this.form?.pondAllocations ?? []).filter((a: any) => a.pondId);
        if (!rows.length) {
            return [];
        }
        const pond = (id: string) => this.pondOptions().find((p) => p.id === id);
        const pl = (n: number) => `${n.toLocaleString('en-PH')} PL`;
        return [
            {
                title: 'Planned destination ponds',
                columns: [{ label: 'Pond' }, { label: 'Planned PL', end: true }],
                rows: rows.map((a: any) => [[pond(a.pondId)?.pondCode, pond(a.pondId)?.name].filter(Boolean).join(' — '), pl(Number(a.plannedPlCount) || 0)]),
                foot: [`Planned of ${pl(Number(this.form.plOrdered) || 0)} ordered`, pl(this.allocationTotal())],
            },
        ];
    };
}
