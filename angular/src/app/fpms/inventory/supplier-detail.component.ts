import { Component, OnInit, computed, signal } from '@angular/core';
import { FpmsPage } from '@shared/fpms/fpms-page';
import { ClientListFilter } from '@shared/fpms/client-list';
import { FPMS_IMPORTS } from '../shared-imports';
import { SupplierEditDialogComponent } from './supplier-edit-dialog.component';

/** One feed or pond stock supplier (DEC-247): its contact details, what the farm bought from it, and its receipts. */
@Component({
    standalone: true,
    imports: [...FPMS_IMPORTS, SupplierEditDialogComponent],
    template: `
        <fpms-page-header
            [title]="d()?.name ?? 'Supplier'"
            [subtitle]="subtitle()"
            backLink="/app/inventory/suppliers"
            backLabel="Suppliers">
            @if (d() && canManage) {
                <button class="fpms-button fpms-button-outline" (click)="editing.set(true)">
                    <i class="fas fa-pen fpms-icon-gap" aria-hidden="true"></i>
                    Edit
                </button>
            }
        </fpms-page-header>
        <section class="fpms-page">
            <div class="fpms-page-inner">
                @if (editing() && d(); as s) {
                    <fpms-supplier-edit-dialog
                        [supplier]="s"
                        (closed)="editing.set(false)"
                        (saved)="load()"></fpms-supplier-edit-dialog>
                }
                @if (loadError && !d()) {
                    <div class="fpms-alert fpms-alert-danger" role="alert">
                        <p>This supplier could not be loaded. Check your connection and try again.</p>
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
                    @let s = d();
                    <div class="fpms-stat-strip" aria-label="Supplier summary">
                        <div class="fpms-stat-card">
                            <div class="fpms-stat-head">
                                <span class="fpms-stat-label">Bought this year</span>
                                <span class="fpms-stat-icon is-green">
                                    <i class="fas fa-peso-sign" aria-hidden="true"></i>
                                </span>
                            </div>
                            <div class="fpms-stat-value">{{ s.totalThisYear | php }}</div>
                            <div class="fpms-stat-sub">
                                {{ s.hasMissingCost ? 'Some lines have no amount' : 'Amounts on the receipts' }}
                            </div>
                        </div>
                        <div class="fpms-stat-card">
                            <div class="fpms-stat-head">
                                <span class="fpms-stat-label">Bought in all</span>
                                <span class="fpms-stat-icon"><i class="fas fa-coins" aria-hidden="true"></i></span>
                            </div>
                            <div class="fpms-stat-value">{{ s.total | php }}</div>
                            <div class="fpms-stat-sub">Since the first receipt</div>
                        </div>
                        <div class="fpms-stat-card">
                            <div class="fpms-stat-head">
                                <span class="fpms-stat-label">Receipts</span>
                                <span class="fpms-stat-icon is-blue">
                                    <i class="fas fa-receipt" aria-hidden="true"></i>
                                </span>
                            </div>
                            <div class="fpms-stat-value">{{ s.receiptCount | num: 0 }}</div>
                            <div class="fpms-stat-sub">
                                {{ s.feedReceiptCount | num: 0 }} feed · {{ s.pondStockReceiptCount | num: 0 }} pond
                                stock
                            </div>
                        </div>
                        <div class="fpms-stat-card">
                            <div class="fpms-stat-head">
                                <span class="fpms-stat-label">Last receipt</span>
                                <span class="fpms-stat-icon">
                                    <i class="fas fa-truck-loading" aria-hidden="true"></i>
                                </span>
                            </div>
                            <div class="fpms-stat-value">
                                {{ s.lastReceivedDate ? (s.lastReceivedDate | farmDate) : '—' }}
                            </div>
                            <div class="fpms-stat-sub">{{ s.receipts.length ? s.receipts[0].number : 'None yet' }}</div>
                        </div>
                    </div>

                    <div class="fpms-detail-grid">
                        <section class="fpms-panel fpms-table-card" aria-labelledby="sr-h">
                            <div class="fpms-table-card-head">
                                <h2 id="sr-h" class="fpms-table-card-title">Receipts</h2>
                                <p class="fpms-table-card-sub">Newest first. Select a receipt to open it.</p>
                                @if (s.receipts.length) {
                                    <div class="fpms-table-card-tools">
                                        <fpms-list-toolbar
                                            placeholder="Search by receipt number or item"
                                            [search]="r.search()"
                                            [resultText]="r.resultText()"
                                            [chips]="r.chips()"
                                            [chip]="r.chip()"
                                            (searchChange)="r.search.set($event)"
                                            (chipChange)="r.chip.set($event)"></fpms-list-toolbar>
                                    </div>
                                }
                            </div>
                            <div class="fpms-table-card-body">
                                @if (!s.receipts.length) {
                                    <fpms-empty
                                        text="No receipts from this supplier yet. Choose it on the next feed or pond stock receipt."
                                        icon="fas fa-receipt"></fpms-empty>
                                } @else if (r.noMatch()) {
                                    <fpms-empty
                                        text="No receipts match. Clear the search or the filter."
                                        icon="fas fa-receipt"></fpms-empty>
                                } @else {
                                    <div class="fpms-table-scroll">
                                        <table
                                            class="fpms-data-table fpms-table-compact fpms-table-hover fpms-no-bottom fpms-table-cards">
                                            <thead>
                                                <tr>
                                                    <th scope="col">Received · receipt</th>
                                                    <th scope="col">Items</th>
                                                    <th scope="col" class="fpms-align-end">Amount</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                @for (x of r.visible(); track x.id) {
                                                    <tr
                                                        [fpmsRowNavigation]="['/app/inventory/receipts', x.id]"
                                                        [fpmsRowNavigationLabel]="'Open receipt ' + x.number">
                                                        <td class="fpms-nowrap">
                                                            <a [routerLink]="['/app/inventory/receipts', x.id]">
                                                                {{ x.receivedDate | farmDate }}
                                                            </a>
                                                            <div class="fpms-muted">{{ x.number }}</div>
                                                        </td>
                                                        <td data-label="Items">
                                                            {{ x.itemNames }}
                                                            <div class="fpms-muted">
                                                                {{
                                                                    x.category === 1
                                                                        ? 'Feed receipt'
                                                                        : 'Pond stock receipt'
                                                                }}
                                                            </div>
                                                        </td>
                                                        <td class="fpms-align-end fpms-nowrap" data-label="Amount">
                                                            {{ x.total | php }}
                                                            @if (x.hasMissingCost) {
                                                                <div class="fpms-muted">Some lines have no amount</div>
                                                            }
                                                        </td>
                                                    </tr>
                                                }
                                            </tbody>
                                        </table>
                                    </div>
                                }
                            </div>
                        </section>

                        <aside class="fpms-panel" aria-labelledby="sd-h">
                            <div class="fpms-panel-head"><h2 id="sd-h" class="fpms-panel-title">Details</h2></div>
                            <div class="fpms-panel-body">
                                <dl class="fpms-facts fpms-facts-panel">
                                    <div>
                                        <dt>Contact person</dt>
                                        <dd>
                                            @if (s.contactPerson) {
                                                {{ s.contactPerson }}
                                            } @else {
                                                <span class="fpms-none">—</span>
                                            }
                                        </dd>
                                    </div>
                                    <div>
                                        <dt>Phone</dt>
                                        <dd>
                                            @if (s.phone) {
                                                <a [href]="'tel:' + s.phone">{{ s.phone }}</a>
                                            } @else {
                                                <span class="fpms-none">—</span>
                                            }
                                        </dd>
                                    </div>
                                    <div>
                                        <dt>Address</dt>
                                        <dd>
                                            @if (s.address) {
                                                {{ s.address }}
                                            } @else {
                                                <span class="fpms-none">—</span>
                                            }
                                        </dd>
                                    </div>
                                    <div>
                                        <dt>Notes</dt>
                                        <dd>
                                            @if (s.notes) {
                                                <span class="tw:whitespace-pre-line">{{ s.notes }}</span>
                                            } @else {
                                                <span class="fpms-none">—</span>
                                            }
                                        </dd>
                                    </div>
                                    <div>
                                        <dt>Status</dt>
                                        <dd>
                                            @if (s.isActive) {
                                                <fpms-badge text="Active" tone="success"></fpms-badge>
                                            } @else {
                                                <fpms-badge text="Inactive" tone="secondary"></fpms-badge>
                                                <span class="fpms-muted">Not offered on new receipts.</span>
                                            }
                                        </dd>
                                    </div>
                                </dl>
                                @if (canManage) {
                                    <button
                                        type="button"
                                        class="fpms-button fpms-button-compact fpms-button-secondary fpms-space-top-2"
                                        [disabled]="busy()"
                                        (click)="toggle()">
                                        {{ s.isActive ? 'Make inactive' : 'Make active' }}
                                    </button>
                                }
                            </div>
                        </aside>
                    </div>
                }
            </div>
        </section>
    `,
})
export class SupplierDetailComponent extends FpmsPage implements OnInit {
    d = signal<any>(null);
    loadError = false;
    editing = signal(false);
    r = new ClientListFilter<any>(
        () => this.d()?.receipts ?? null,
        (x) => [x.number, x.itemNames],
        (x) => x.category,
        [
            { value: 1, label: 'Feed receipts' },
            { value: 2, label: 'Pond stock receipts' },
        ],
        'All receipts',
        ['receipt', 'receipts']
    );

    subtitle = computed(() => {
        const s = this.d();
        return s
            ? [s.contactPerson, s.phone, s.address].filter(Boolean).join(' · ') || 'Feed and pond stock supplier'
            : '';
    });

    get canManage(): boolean {
        return this.can('Farm.Inventory.Manage');
    }

    ngOnInit(): void {
        void this.load();
    }

    async load(): Promise<void> {
        const id = this.route.snapshot.paramMap.get('id');
        const ok = await this.act(async () => this.d.set(await this.api.get<any>('StockSupplier', 'Get', { id })));
        this.loadError = !ok;
        if (ok) {
            this.setPageTitle(this.d()?.name);
        }
    }

    async toggle(undoing = false): Promise<void> {
        const s = this.d();
        if (await this.act(() => this.api.post('StockSupplier', 'SetActive', { id: s.id, isActive: !s.isActive }))) {
            if (!undoing) {
                this.notifySaved(
                    `${s.name} ${s.isActive ? 'made inactive. Its receipts are kept' : 'made active'}.`,
                    () => void this.toggle(true)
                );
            }
            await this.load();
        }
    }
}
