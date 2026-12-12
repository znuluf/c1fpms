import { Component, OnInit, computed, signal } from '@angular/core';
import { FpmsPage } from '@shared/fpms/fpms-page';
import { FPMS_IMPORTS } from '../shared-imports';
import { DocumentsComponent } from '@shared/fpms/documents.component';
import { HatcheryEditDialogComponent } from './hatchery-edit-dialog.component';

/**
 * One hatchery (Ref 3.1, DEC-155): its BFAR accreditation and the history of its numbers (DEC-161), and the fry deliveries
 * it supplied. Edit opens the shared hatchery dialog in place without leaving this page.
 */
@Component({
    standalone: true,
    imports: [...FPMS_IMPORTS, DocumentsComponent, HatcheryEditDialogComponent],
    template: `
        <fpms-page-header [title]="d()?.name ?? 'Hatchery'" [subtitle]="subtitle()" backLink="/app/resources/hatcheries" backLabel="Hatcheries">
            @if (d(); as h) {
                @if (can('Farm.Hatcheries.Manage')) {
                    <button type="button" class="fpms-button fpms-button-outline" (click)="editing.set(true)" [disabled]="editing()"><i class="fas fa-pen fpms-icon-gap" aria-hidden="true"></i>Edit</button>
                }
            }
        </fpms-page-header>
        <section class="fpms-page">
            <div class="fpms-page-inner">
                @if (editing() && d(); as h) {
                    <fpms-hatchery-edit-dialog [hatchery]="h" (closed)="editing.set(false)" (saved)="load()"></fpms-hatchery-edit-dialog>
                }
                @if (loadError && !d()) {
                    <div class="fpms-alert fpms-alert-danger" role="alert">
                        <p>This hatchery could not be loaded. Check your connection and try again.</p>
                        <button type="button" class="fpms-button fpms-button-compact fpms-button-danger" [disabled]="busy()" (click)="load()">Try again</button>
                    </div>
                } @else if (!d()) {
                    <fpms-loading></fpms-loading>
                } @else {
                    @let h = d();
                    @let acc = currentAccreditation();
                    <div class="fpms-stat-strip" aria-label="Hatchery summary">
                        <div class="fpms-stat-card">
                            <div class="fpms-stat-head"><span class="fpms-stat-label">BFAR accreditation</span><span class="fpms-stat-icon" [class.is-green]="h.accreditationStatus === 1"><i class="fas fa-certificate" aria-hidden="true"></i></span></div>
                            <div class="fpms-stat-value">{{ h.accreditationStatus | label: L.AccreditationStatuses }}</div>
                            <div class="fpms-stat-sub fpms-break-anywhere">{{ h.bfarAccreditationNo || 'No accreditation no. recorded' }}</div>
                        </div>
                        <div class="fpms-stat-card">
                            <div class="fpms-stat-head"><span class="fpms-stat-label">Accreditation expires</span><span class="fpms-stat-icon" [class.is-red]="!acc || acc.isExpired" [class.is-green]="acc && !acc.isExpired"><i class="fas fa-calendar-check" aria-hidden="true"></i></span></div>
                            <div class="fpms-stat-value">@if (acc?.expiryDate) { {{ acc.expiryDate | farmDate }} } @else { — }</div>
                            <div class="fpms-stat-sub">{{ !acc ? 'No number recorded' : acc.isExpired ? 'Expired: add the renewed number' : acc.expiryDate ? 'Current' : 'No expiry date recorded' }}</div>
                        </div>
                        <div class="fpms-stat-card">
                            <div class="fpms-stat-head"><span class="fpms-stat-label">Fry deliveries</span><span class="fpms-stat-icon is-blue"><i class="fas fa-truck" aria-hidden="true"></i></span></div>
                            <div class="fpms-stat-value">{{ deliveries()?.totalCount ?? '–' }}</div>
                            <div class="fpms-stat-sub">{{ deliveries()?.items?.length ? 'Last on ' + (deliveries()!.items[0].deliveryDate | farmDate) : 'None yet' }}</div>
                        </div>
                        <div class="fpms-stat-card">
                            <div class="fpms-stat-head"><span class="fpms-stat-label">Cycles supplied</span><span class="fpms-stat-icon is-orange"><i class="fas fa-seedling" aria-hidden="true"></i></span></div>
                            <div class="fpms-stat-value">{{ h.cycleCount ?? 0 | num: 0 }}</div>
                            <div class="fpms-stat-sub">Short code {{ h.shortCode }} in their codes</div>
                        </div>
                    </div>

                    <!-- DEC-268: the deliveries and the accreditation with its papers in tabs; the details stay beside them, and the open
                         tab is kept in the address. -->
                    <div class="fpms-tabs no-print" role="tablist" aria-label="Hatchery pages">
                        @for (t of tabs(); track t.id) {
                            <button type="button" role="tab" [attr.aria-selected]="tab() === t.id" (click)="setTab(t.id)">{{ t.label }}</button>
                        }
                    </div>
                    <div class="fpms-detail-grid">
                        @if (tab() === 'deliveries') {
                            <section class="fpms-panel fpms-table-card" aria-labelledby="deliveries-h">
                                <div class="fpms-table-card-head">
                                    <h2 id="deliveries-h" class="fpms-table-card-title">Fry deliveries</h2>
                                    <p class="fpms-table-card-sub">Newest first. Select a delivery to open it.</p>
                                </div>
                                <div class="fpms-table-card-body">
                                    @if (!deliveries()) {
                                        <fpms-loading></fpms-loading>
                                    } @else if (!deliveries()!.items.length) {
                                        <fpms-empty text="No fry deliveries from this hatchery yet." icon="fas fa-truck"></fpms-empty>
                                    } @else {
                                        <div class="fpms-table-scroll">
                                            <table class="fpms-data-table fpms-table-compact fpms-table-hover fpms-no-bottom fpms-table-cards">
                                                <thead><tr><th scope="col">Delivery</th><th scope="col" class="fpms-align-end">PL</th><th scope="col">Status</th><th scope="col">Cycle</th></tr></thead>
                                                <tbody>
                                                    @for (x of deliveries()!.items; track x.id) {
                                                        <tr [fpmsRowNavigation]="['/app/resources/fry-deliveries', x.id]" [fpmsRowNavigationLabel]="'Open fry delivery ' + (x.fryReceiptNo || '')">
                                                            <td class="fpms-nowrap"><a [routerLink]="['/app/resources/fry-deliveries', x.id]">{{ x.deliveryDate | farmDate }}</a><div class="fpms-muted">@if (x.farmReference) { <fpms-ref [text]="x.farmReference" /> }{{ x.fryReceiptNo ? ' receipt ' + x.fryReceiptNo : x.farmReference ? '' : 'No receipt number' }}</div></td>
                                                            <td class="fpms-align-end" data-label="PL">
                                                                <span>{{ (x.plReceived ?? x.plOrdered) | num: 0 }}</span>
                                                                <span class="fpms-muted fpms-block">{{ x.plReceived !== null && x.plReceived !== undefined ? 'counted' : 'ordered' }}</span>
                                                            </td>
                                                            <td data-label="Status"><fpms-badge [text]="x.status | label: L.FryDeliveryStatuses"></fpms-badge></td>
                                                            <td data-label="Cycle">@if (x.cycleId) { <a [routerLink]="['/app/production/cycles', x.cycleId]">{{ x.cycleCode }}</a> } @else { <span class="fpms-muted">Not stocked</span> }</td>
                                                        </tr>
                                                    }
                                                </tbody>
                                            </table>
                                        </div>
                                        @if (deliveries()!.totalCount > deliveries()!.items.length) {
                                            <p class="fpms-small fpms-muted">The latest {{ deliveries()!.items.length }} of {{ deliveries()!.totalCount | num: 0 }} deliveries. <a routerLink="/app/resources/fry-deliveries">Open Fry deliveries</a> for the rest.</p>
                                        }
                                    }
                                </div>
                            </section>
                        } @else {
                            <div class="fpms-detail-side">
                                <section class="fpms-panel" aria-labelledby="certs-h">
                                    <div class="fpms-panel-head"><h2 id="certs-h" class="fpms-panel-title">BFAR accreditation history</h2></div>
                                    <div class="fpms-panel-body">
                                        @for (c of accreditations(); track c.id) {
                                            <div class="fpms-cert-row">
                                                <div>
                                                    <a class="fpms-break-anywhere fpms-weight-bold" [routerLink]="['/app/resources/hatcheries', h.id, 'accreditations', c.id]">{{ c.certificateNo }}</a>
                                                    <div class="fpms-muted">{{ c.expiryDate ? (c.isExpired ? 'Expired ' : 'Expires ') + (c.expiryDate | farmDate) : 'No expiry date' }}</div>
                                                </div>
                                                <fpms-badge [text]="c.isExpired ? 'Expired' : c.isCurrent ? 'Current' : 'Earlier'" [tone]="c.isExpired ? 'danger' : c.isCurrent ? 'success' : 'secondary'"></fpms-badge>
                                            </div>
                                        } @empty {
                                            <p class="fpms-muted fpms-no-bottom">{{ h.bfarAccreditationNo ? 'Number ' + h.bfarAccreditationNo + ' was recorded before the history. Its next renewal starts the history.' : 'No accreditation number recorded.' }}</p>
                                        }
                                        @if (accreditations().length) {
                                            <p class="fpms-small fpms-muted fpms-no-bottom fpms-space-top-2">Open a number for its dates, the ponds stocked under it, its certificate and renewal.</p>
                                        }
                                    </div>
                                </section>
                                <!-- DEC-162: the hatchery's papers, such as its BFAR accreditation certificate, as photos or PDFs. -->
                                <fpms-documents [ownerType]="2" [ownerId]="h.id" [kinds]="[2, 3, 6]" emptyText="No documents yet. Add a photo or PDF of the BFAR accreditation certificate or other papers."></fpms-documents>
                            </div>
                        }

                        <aside class="fpms-detail-side">
                            <section class="fpms-panel" aria-labelledby="details-h">
                                <div class="fpms-panel-head"><h2 id="details-h" class="fpms-panel-title">Details</h2></div>
                                <div class="fpms-panel-body">
                                    <!-- DEC-216: ruled rows (DEC-116), the rule spanning the panel body. -->
                                <dl class="fpms-facts fpms-facts-panel">
                                        <div><dt>Short code</dt><dd><span class="fpms-pond-tag">{{ h.shortCode }}</span></dd></div>
                                        <div><dt>Address</dt><dd>@if (h.address) { {{ h.address }} } @else { <span class="fpms-none">—</span> }</dd></div>
                                        <div><dt>Contact person</dt><dd>@if (h.contactPerson) { {{ h.contactPerson }} } @else { <span class="fpms-none">—</span> }</dd></div>
                                        <div><dt>Phone</dt><dd>@if (h.phone) { {{ h.phone }} } @else { <span class="fpms-none">—</span> }</dd></div>
                                        <div><dt>Email</dt><dd class="fpms-break-anywhere">@if (h.email) { <a [href]="'mailto:' + h.email">{{ h.email }}</a> } @else { <span class="fpms-none">—</span> }</dd></div>
                                    </dl>
                                </div>
                            </section>
                        </aside>
                    </div>
                }
            </div>
        </section>
    `,
})
export class HatcheryDetailComponent extends FpmsPage implements OnInit {
    d = signal<any>(null);
    deliveries = signal<{ items: any[]; totalCount: number } | null>(null);
    editing = signal(false);
    loadError = false;

    /** The hatchery's BFAR accreditation numbers, newest first (DEC-161). */
    accreditations = computed(() => ((this.d()?.certificates as any[]) ?? []).filter((c) => c.certificateType === 3));

    /** The current accreditation: the one the server marks current, else the newest. */
    currentAccreditation = computed(() => this.accreditations().find((c) => c.isCurrent) ?? this.accreditations()[0] ?? null);

    subtitle = computed(() => {
        const h = this.d();
        return h ? [h.address, h.contactPerson, h.phone, h.email].filter(Boolean).join(' · ') : '';
    });

    /** DEC-268: the open tab, kept in the address as ?tab=. */
    tab = signal('deliveries');
    /** DEC-268: the page's tabs, with the number of deliveries and accreditation numbers. */
    tabs = computed(() => {
        const n = this.deliveries()?.totalCount ?? 0;
        const a = this.accreditations().length;
        return [
            { id: 'deliveries', label: n ? `Fry deliveries (${n})` : 'Fry deliveries' },
            { id: 'accreditation', label: a ? `Accreditation and documents (${a})` : 'Accreditation and documents' },
        ];
    });

    ngOnInit(): void {
        const wanted = this.route.snapshot.queryParamMap.get('tab');
        if (wanted === 'deliveries' || wanted === 'accreditation') {
            this.tab.set(wanted);
        }
        void this.load();
    }

    setTab(id: string): void {
        this.tab.set(id);
        this.router.navigate([], { relativeTo: this.route, queryParams: { tab: id }, queryParamsHandling: 'merge', replaceUrl: true });
    }

    async load(): Promise<void> {
        const id = this.route.snapshot.paramMap.get('id');
        const ok = await this.act(async () => {
            const [h, deliveries] = await Promise.all([
                this.api.get<any>('Hatchery', 'Get', { id }),
                this.api.get<any>('FryDelivery', 'GetAll', { hatcheryId: id, maxResultCount: 10, skipCount: 0, sorting: 'deliveryDate desc' }),
            ]);
            this.d.set(h);
            this.deliveries.set({ items: deliveries?.items ?? [], totalCount: deliveries?.totalCount ?? 0 });
        });
        this.loadError = !ok;
    }
}
