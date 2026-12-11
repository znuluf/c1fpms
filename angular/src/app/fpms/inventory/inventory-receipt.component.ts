import { Component, OnInit, computed, signal } from '@angular/core';
import { FpmsPage } from '@shared/fpms/fpms-page';
import { FPMS_IMPORTS } from '../shared-imports';
import { FpmsOption } from '@shared/fpms/search-select.component';

/**
 * One supplier receipt (DEC-246): its items, and while its stock is unused, a correction of the number, date and
 * supplier, or voiding it when it was entered by mistake. Once some of it is used, only the number, supplier and note change.
 */
@Component({
    standalone: true,
    imports: FPMS_IMPORTS,
    template: `
        <fpms-page-header
            [title]="title()"
            [subtitle]="subtitle()"
            backLink="/app/inventory/receipts"
            backLabel="Receipts">
            @if (d() && canManage && !form() && !voiding()) {
                <button class="fpms-button fpms-button-outline" (click)="startEdit()">
                    <i class="fas fa-pen fpms-icon-gap" aria-hidden="true"></i>
                    Edit
                </button>
                <button class="fpms-button fpms-button-secondary" (click)="voiding.set({ reason: '' })">
                    <i class="fas fa-ban fpms-icon-gap" aria-hidden="true"></i>
                    Void
                </button>
            }
        </fpms-page-header>
        <section class="fpms-page">
            <div class="fpms-page-inner">
                @if (loadError && !d()) {
                    <div class="fpms-alert fpms-alert-danger" role="alert">
                        <p>
                            This receipt could not be loaded. It may have been voided. Check your connection and try
                            again, or open Receipts.
                        </p>
                        <button
                            type="button"
                            class="fpms-button fpms-button-compact fpms-button-danger"
                            [disabled]="busy()"
                            (click)="load()">
                            Try again
                        </button>
                    </div>
                } @else if (!d()) {
                    <fpms-loading></fpms-loading>
                } @else {
                    @let x = d();
                    @if (form(); as f) {
                        <form
                            class="fpms-panel fpms-panel-outline fpms-panel-primary fpms-space-bottom-3"
                            #ef="ngForm"
                            (ngSubmit)="save()"
                            novalidate>
                            <div class="fpms-panel-head">
                                <h2 class="fpms-panel-title">Edit the receipt</h2>
                                <p class="fpms-small fpms-muted fpms-no-bottom">
                                    Changes apply to every item on it. Quantities and amounts are corrected on each item
                                    with Adjust stock.
                                </p>
                            </div>
                            <div class="fpms-panel-body">
                                <div class="fpms-grid-row">
                                    <div class="fpms-field fpms-col-md-3">
                                        <label for="en">
                                            Receipt number
                                            <span class="fpms-danger">*</span>
                                        </label>
                                        <input
                                            id="en"
                                            class="fpms-control"
                                            name="number"
                                            [(ngModel)]="f.number"
                                            required
                                            maxlength="100" />
                                    </div>
                                    <div class="fpms-field fpms-col-md-3">
                                        <label for="ed">
                                            Date received
                                            <span class="fpms-danger">*</span>
                                        </label>
                                        <input
                                            id="ed"
                                            type="date"
                                            class="fpms-control"
                                            name="receivedDate"
                                            [(ngModel)]="f.receivedDate"
                                            required
                                            [max]="today"
                                            [disabled]="x.isUsed"
                                            aria-describedby="edHelp" />
                                        @if (x.isUsed) {
                                            <small id="edHelp" class="fpms-help fpms-muted">
                                                Some of this stock is already used, so the date stays.
                                            </small>
                                        }
                                    </div>
                                    <div class="fpms-field fpms-col-md-6">
                                        <label for="es">Supplier</label>
                                        <fpms-select
                                            inputId="es"
                                            name="supplierId"
                                            [(ngModel)]="f.supplierId"
                                            placeholder="No supplier"
                                            [options]="supplierChoices()" />
                                        @if (f.supplierId === 'new') {
                                            <input
                                                class="fpms-control fpms-space-top-2"
                                                name="supplierName"
                                                [(ngModel)]="f.supplierName"
                                                required
                                                maxlength="150"
                                                placeholder="New supplier's name"
                                                aria-label="New supplier's name" />
                                        }
                                    </div>
                                </div>
                                <div class="fpms-field">
                                    <label for="eno">Note</label>
                                    <input
                                        id="eno"
                                        class="fpms-control"
                                        name="note"
                                        [(ngModel)]="f.note"
                                        maxlength="300"
                                        placeholder="optional" />
                                </div>
                            </div>
                            <div class="fpms-panel-foot">
                                <button
                                    type="submit"
                                    class="fpms-button fpms-button-primary"
                                    [disabled]="busy() || !ef.form.valid">
                                    Save changes
                                </button>
                                <button
                                    type="button"
                                    class="fpms-button fpms-button-secondary"
                                    (click)="form.set(null)">
                                    Cancel
                                </button>
                            </div>
                        </form>
                    }
                    @if (voiding(); as v) {
                        <div
                            class="fpms-panel fpms-panel-outline fpms-space-bottom-3"
                            role="region"
                            aria-labelledby="void-h">
                            <div class="fpms-panel-head">
                                <h2 id="void-h" class="fpms-panel-title">Void this receipt</h2>
                            </div>
                            <div class="fpms-panel-body">
                                @if (x.isUsed) {
                                    <div class="fpms-alert fpms-alert-warning fpms-no-bottom" role="status">
                                        <i class="fas fa-exclamation-triangle fpms-icon-gap" aria-hidden="true"></i>
                                        Some of this stock is already used or adjusted, so the receipt cannot be voided.
                                        Correct a wrong quantity with Adjust stock on the item.
                                    </div>
                                } @else {
                                    <p>
                                        Voiding removes its
                                        {{ x.itemCount === 1 ? 'item' : x.itemCount + ' items' }} from the inventory.
                                        Use it for a receipt entered twice or by mistake.
                                    </p>
                                    <div class="fpms-field fpms-no-bottom">
                                        <label for="vr">
                                            Reason
                                            <span class="fpms-danger">*</span>
                                        </label>
                                        <input
                                            id="vr"
                                            class="fpms-control"
                                            name="reason"
                                            [(ngModel)]="v.reason"
                                            maxlength="500"
                                            placeholder="e.g. entered twice" />
                                    </div>
                                }
                            </div>
                            <div class="fpms-panel-foot">
                                @if (!x.isUsed) {
                                    <button
                                        type="button"
                                        class="fpms-button fpms-button-danger"
                                        [disabled]="busy() || !v.reason?.trim()"
                                        (click)="voidIt()">
                                        Void receipt
                                    </button>
                                }
                                <button
                                    type="button"
                                    class="fpms-button fpms-button-secondary"
                                    (click)="voiding.set(null)">
                                    {{ x.isUsed ? 'Close' : 'Cancel' }}
                                </button>
                            </div>
                        </div>
                    }

                    <div class="fpms-stat-strip" aria-label="Receipt summary">
                        <div class="fpms-stat-card">
                            <div class="fpms-stat-head">
                                <span class="fpms-stat-label">Date received</span>
                                <span class="fpms-stat-icon">
                                    <i class="fas fa-truck-loading" aria-hidden="true"></i>
                                </span>
                            </div>
                            <div class="fpms-stat-value">{{ x.receivedDate | farmDate }}</div>
                            <div class="fpms-stat-sub">{{ x.supplier || 'No supplier named' }}</div>
                        </div>
                        <div class="fpms-stat-card">
                            <div class="fpms-stat-head">
                                <span class="fpms-stat-label">Receipt total</span>
                                <span class="fpms-stat-icon is-green">
                                    <i class="fas fa-peso-sign" aria-hidden="true"></i>
                                </span>
                            </div>
                            <div class="fpms-stat-value">{{ x.total | php }}</div>
                            <div class="fpms-stat-sub">
                                {{ x.hasMissingCost ? 'Some lines have no amount' : 'All lines have an amount' }}
                            </div>
                        </div>
                        <div class="fpms-stat-card">
                            <div class="fpms-stat-head">
                                <span class="fpms-stat-label">Items</span>
                                <span class="fpms-stat-icon is-blue">
                                    <i class="fas fa-boxes" aria-hidden="true"></i>
                                </span>
                            </div>
                            <div class="fpms-stat-value">{{ x.itemCount | num: 0 }}</div>
                            <div class="fpms-stat-sub">{{ x.category === 1 ? 'Feed Stocks' : 'Pond Stocks' }}</div>
                        </div>
                        <div class="fpms-stat-card">
                            <div class="fpms-stat-head">
                                <span class="fpms-stat-label">Stock used</span>
                                <span class="fpms-stat-icon"><i class="fas fa-dolly" aria-hidden="true"></i></span>
                            </div>
                            <div class="fpms-stat-value">{{ x.isUsed ? 'Yes' : 'Not yet' }}</div>
                            <div class="fpms-stat-sub">
                                {{ x.isUsed ? 'The date and items stay' : 'Can still be corrected or voided' }}
                            </div>
                        </div>
                    </div>

                    <div class="fpms-detail-grid">
                        <section class="fpms-panel fpms-table-card" aria-labelledby="rl-h">
                            <div class="fpms-table-card-head">
                                <h2 id="rl-h" class="fpms-table-card-title">Items on the receipt</h2>
                                <p class="fpms-table-card-sub">Select an item to see how its stock was used.</p>
                            </div>
                            <div class="fpms-table-card-body">
                                <div class="fpms-table-scroll">
                                    <table class="fpms-data-table fpms-table-hover fpms-no-bottom fpms-table-cards">
                                        <thead>
                                            <tr>
                                                <th scope="col">Item</th>
                                                <th scope="col" class="fpms-align-end">Received</th>
                                                <th scope="col" class="fpms-align-end">On hand</th>
                                                <th scope="col" class="fpms-align-end">Unit cost</th>
                                                <th scope="col" class="fpms-align-end">Amount</th>
                                                <th scope="col">Expiry</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            @for (l of x.lines; track l.id) {
                                                <tr
                                                    [fpmsRowNavigation]="['/app/inventory/lots', l.id]"
                                                    [fpmsRowNavigationLabel]="'Open ' + l.itemName">
                                                    <td>
                                                        <a [routerLink]="['/app/inventory/lots', l.id]">
                                                            {{ l.itemName }}
                                                        </a>
                                                    </td>
                                                    <td class="fpms-align-end fpms-nowrap" data-label="Received">
                                                        {{ l.quantityReceived | num: 3 : true }} {{ l.unit }}
                                                    </td>
                                                    <td class="fpms-align-end fpms-nowrap" data-label="On hand">
                                                        {{ l.quantityOnHand | num: 3 : true }} {{ l.unit }}
                                                        @if (l.isNegative) {
                                                            <div>
                                                                <fpms-badge text="Negative" tone="danger"></fpms-badge>
                                                            </div>
                                                        }
                                                    </td>
                                                    <td class="fpms-align-end fpms-nowrap" data-label="Unit cost">
                                                        {{ l.unitCost != null ? (l.unitCost | php) : '—' }}
                                                    </td>
                                                    <td class="fpms-align-end fpms-nowrap" data-label="Amount">
                                                        {{
                                                            l.unitCost != null
                                                                ? (l.unitCost * l.quantityReceived | php)
                                                                : '—'
                                                        }}
                                                    </td>
                                                    <td class="fpms-nowrap" data-label="Expiry">
                                                        @if (l.expiryDate) {
                                                            {{ l.expiryDate | farmDate }}
                                                        } @else {
                                                            <span class="fpms-none">—</span>
                                                        }
                                                        @if (l.isExpired) {
                                                            <div>
                                                                <fpms-badge text="Expired" tone="warning"></fpms-badge>
                                                            </div>
                                                        }
                                                    </td>
                                                </tr>
                                            }
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        </section>

                        <aside class="fpms-panel" aria-labelledby="rd-h">
                            <div class="fpms-panel-head"><h2 id="rd-h" class="fpms-panel-title">Details</h2></div>
                            <div class="fpms-panel-body">
                                <dl class="fpms-facts fpms-facts-panel">
                                    <div>
                                        <dt>Receipt number</dt>
                                        <dd>{{ x.number }}</dd>
                                    </div>
                                    <div>
                                        <dt>Date received</dt>
                                        <dd>{{ x.receivedDate | farmDate }}</dd>
                                    </div>
                                    <div>
                                        <dt>Supplier</dt>
                                        <dd>
                                            @if (x.supplierId) {
                                                <a [routerLink]="['/app/inventory/suppliers', x.supplierId]">
                                                    {{ x.supplier }}
                                                </a>
                                            } @else {
                                                <span class="fpms-none">—</span>
                                            }
                                        </dd>
                                    </div>
                                    <div>
                                        <dt>Note</dt>
                                        <dd>
                                            @if (x.note) {
                                                {{ x.note }}
                                            } @else {
                                                <span class="fpms-none">—</span>
                                            }
                                        </dd>
                                    </div>
                                    <div>
                                        <dt>Recorded by</dt>
                                        <dd>
                                            {{ x.recordedBy || '—' }}
                                            <div class="fpms-muted">{{ x.creationTime | farmDateTime }}</div>
                                        </dd>
                                    </div>
                                </dl>
                            </div>
                        </aside>
                    </div>
                }
            </div>
        </section>
    `,
})
export class InventoryReceiptComponent extends FpmsPage implements OnInit {
    d = signal<any>(null);
    loadError = false;
    form = signal<any | null>(null);
    voiding = signal<any | null>(null);
    suppliers = signal<any[]>([]);

    title = computed(() => {
        const x = this.d();
        return x ? `${x.category === 1 ? 'Feed receipt' : 'Pond stock receipt'} ${x.number}` : 'Stock receipt';
    });

    subtitle = computed(() => {
        const x = this.d();
        return x
            ? [x.supplier, `${x.itemCount === 1 ? '1 item' : x.itemCount + ' items'}`].filter(Boolean).join(' · ')
            : '';
    });

    get canManage(): boolean {
        return this.can('Farm.Inventory.Manage');
    }

    /** Every supplier, and a new one typed by name. */
    supplierChoices(): FpmsOption[] {
        return [
            { value: null, label: 'No supplier' },
            ...this.suppliers().map((s) => ({ value: s.id, label: s.name })),
            { value: 'new', label: 'New supplier…' },
        ];
    }

    ngOnInit(): void {
        void this.load();
    }

    async load(): Promise<void> {
        const id = this.route.snapshot.paramMap.get('id');
        const ok = await this.act(async () => this.d.set(await this.api.get<any>('StockReceipt', 'Get', { id })));
        this.loadError = !ok;
        if (ok) {
            this.setPageTitle(this.title());
        }
    }

    async startEdit(): Promise<void> {
        const x = this.d();
        this.voiding.set(null);
        if (!this.suppliers().length) {
            this.suppliers.set(await this.api.get<any[]>('StockSupplier', 'GetLookup'));
        }
        this.form.set({
            number: x.number,
            receivedDate: x.receivedDate,
            supplierId: x.supplierId ?? null,
            supplierName: '',
            note: x.note ?? '',
        });
    }

    async save(): Promise<void> {
        const x = this.d();
        const f = this.form();
        const isNew = f.supplierId === 'new';
        const body = {
            id: x.id,
            number: f.number,
            receivedDate: f.receivedDate,
            note: f.note || null,
            supplierId: isNew ? null : f.supplierId,
            supplier: isNew ? f.supplierName : null,
        };
        if (await this.act(() => this.api.put('StockReceipt', 'Update', body))) {
            this.notifySaved('Receipt saved.');
            this.form.set(null);
            this.suppliers.set([]);
            await this.load();
        }
    }

    async voidIt(): Promise<void> {
        const x = this.d();
        if (await this.act(() => this.api.post('StockReceipt', 'Void', { id: x.id, reason: this.voiding().reason }))) {
            this.notifySaved(`Receipt ${x.number} voided. Its stock left the inventory.`);
            void this.router.navigate(['/app/inventory/receipts']);
        }
    }
}
