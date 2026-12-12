import { Component, OnInit, computed, signal } from '@angular/core';
import { FpmsPage } from '@shared/fpms/fpms-page';
import { FPMS_IMPORTS } from '../shared-imports';
import { priceTermsLabel } from '@shared/fpms/labels';
import { PagerState } from '@shared/fpms/pager';
import { CustomerEditDialogComponent } from './customer-edit-dialog.component';

/**
 * One customer (Ref 7.2, DEC-155): their figures, contact details and sales history. Edit opens the customer form here, in
 * place (the same form as the Customers list), and Remove or Restore acts at once with Undo (DEC-178).
 */
@Component({
    standalone: true,
    imports: [...FPMS_IMPORTS, CustomerEditDialogComponent],
    template: `
        <fpms-page-header [title]="d()?.name ?? 'Customer'" [subtitle]="subtitle()" backLink="/app/resources/customers" backLabel="Customers">
            @if (d(); as c) {
                <button type="button" class="fpms-button fpms-button-outline" (click)="editing.set(true)" [disabled]="editing()"><i class="fas fa-pen fpms-icon-gap" aria-hidden="true"></i>Edit</button>
                <button type="button" class="fpms-button fpms-button-outline" (click)="toggle()" [disabled]="busy()">{{ c.isActive ? 'Remove' : 'Restore' }}</button>
                <a class="fpms-button fpms-button-primary" routerLink="/app/sales/new" [queryParams]="{ customerId: c.id }"><i class="fas fa-plus fpms-icon-gap" aria-hidden="true"></i>Add sale</a>
            }
        </fpms-page-header>
        <section class="fpms-page">
            <div class="fpms-page-inner">
                @if (editing() && d(); as c) {
                    <fpms-customer-edit-dialog [customer]="c" (closed)="editing.set(false)" (saved)="load()"></fpms-customer-edit-dialog>
                }
                @if (loadError && !d()) {
                    <div class="fpms-alert fpms-alert-danger" role="alert">
                        <p>This customer could not be loaded. Check your connection and try again.</p>
                        <button type="button" class="fpms-button fpms-button-compact fpms-button-danger" [disabled]="busy()" (click)="load()">Try again</button>
                    </div>
                } @else if (!d()) {
                    <fpms-loading></fpms-loading>
                } @else {
                    @let c = d();
                    <div class="fpms-stat-strip" aria-label="Customer summary">
                        <div class="fpms-stat-card">
                            <div class="fpms-stat-head"><span class="fpms-stat-label">Total sales</span><span class="fpms-stat-icon is-green"><i class="fas fa-peso-sign" aria-hidden="true"></i></span></div>
                            <div class="fpms-stat-value">{{ c.totalSales | php }}</div>
                            <div class="fpms-stat-sub">Voided sales not counted</div>
                        </div>
                        <div class="fpms-stat-card">
                            <div class="fpms-stat-head"><span class="fpms-stat-label">Kg sold</span><span class="fpms-stat-icon is-blue"><i class="fas fa-weight-hanging" aria-hidden="true"></i></span></div>
                            <div class="fpms-stat-value">{{ totals().kg | num: 1 }}</div>
                            <div class="fpms-stat-sub">Farm weight</div>
                        </div>
                        <div class="fpms-stat-card">
                            <div class="fpms-stat-head"><span class="fpms-stat-label">Sales</span><span class="fpms-stat-icon"><i class="fas fa-receipt" aria-hidden="true"></i></span></div>
                            <div class="fpms-stat-value">{{ c.sales.length | num: 0 }}</div>
                            <div class="fpms-stat-sub">{{ c.sales.length ? 'Last on ' + (c.sales[0].saleDate | farmDate) : 'None yet' }}</div>
                        </div>
                        <div class="fpms-stat-card">
                            <div class="fpms-stat-head"><span class="fpms-stat-label">Overdue</span><span class="fpms-stat-icon" [class.is-red]="totals().overdue > 0"><i class="fas fa-clock" aria-hidden="true"></i></span></div>
                            <div class="fpms-stat-value">{{ totals().overdue | num: 0 }}</div>
                            <div class="fpms-stat-sub">{{ totals().overdue ? 'Unpaid past the due date' : 'Nothing overdue' }}</div>
                        </div>
                    </div>

                    <div class="fpms-detail-grid">
                        <section class="fpms-panel fpms-table-card" aria-labelledby="sales-h">
                            <div class="fpms-table-card-head">
                                <h2 id="sales-h" class="fpms-table-card-title">Sales</h2>
                                <p class="fpms-table-card-sub">Sort by any column. Select a sale to open it.</p>
                            </div>
                            <div class="fpms-table-card-body">
                                @if (!c.sales.length) {
                                    <fpms-empty text="No sales to this customer yet." icon="fas fa-receipt"></fpms-empty>
                                } @else {
                                    <div class="fpms-table-scroll">
                                        <table class="fpms-data-table fpms-table-compact fpms-table-hover fpms-no-bottom fpms-table-cards">
                                            <!-- DEC-216: every column sorts; the list is short, so it sorts here without a reload. -->
                                            <thead>
                                                <tr>
                                                    <th scope="col" fpmsSort="saleDate" [pager]="sort" (sorted)="resort()">Date · receipt</th>
                                                    <th scope="col" class="fpms-align-end" fpmsSort="totalKg" [pager]="sort" (sorted)="resort()">Kg</th>
                                                    <th scope="col" class="fpms-align-end" fpmsSort="pricePerKg" [pager]="sort" (sorted)="resort()">₱/kg</th>
                                                    <th scope="col" class="fpms-align-end" fpmsSort="totalAmount" [pager]="sort" (sorted)="resort()">Amount</th>
                                                    <th scope="col" class="fpms-align-end" fpmsSort="balance" [pager]="sort" (sorted)="resort()">Balance</th>
                                                    <th scope="col" fpmsSort="payment" [pager]="sort" (sorted)="resort()">Payment</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                @for (s of sales(); track s.id) {
                                                    <tr [fpmsRowNavigation]="['/app/sales', s.id]" [fpmsRowNavigationLabel]="'Open sale ' + s.dispatchReceiptNo">
                                                        <td class="fpms-nowrap"><a [routerLink]="['/app/sales', s.id]">{{ s.saleDate | farmDate }}</a><div class="fpms-muted">{{ s.dispatchReceiptNo || 'No receipt no.' }}</div></td>
                                                        <td class="fpms-align-end" data-label="Kg">{{ s.totalKg | num: 2 }}</td>
                                                        <td class="fpms-align-end" data-label="₱/kg">{{ priceOf(s) | php }}</td>
                                                        <td class="fpms-align-end" data-label="Amount">{{ s.totalAmount | php }}</td>
                                                        <td class="fpms-align-end" data-label="Balance">@if (s.balance > 0) { {{ s.balance | php }}@if (s.dueDate) { <div class="fpms-muted">Due {{ s.dueDate | farmDate }}</div> } } @else { <span class="fpms-none">—</span> }</td>
                                                        <td data-label="Payment"><span class="fpms-badge-stack"><fpms-badge [text]="s.paymentStatus | label: L.PaymentStatuses"></fpms-badge>@if (s.isOverdue) { <fpms-badge text="Overdue" tone="danger"></fpms-badge> }</span></td>
                                                    </tr>
                                                }
                                            </tbody>
                                        </table>
                                    </div>
                                }
                            </div>
                        </section>

                        <aside class="fpms-panel" aria-labelledby="contact-h">
                            <div class="fpms-panel-head"><h2 id="contact-h" class="fpms-panel-title">Details</h2></div>
                            <div class="fpms-panel-body">
                                <!-- DEC-216: ruled rows (DEC-116), the rule spanning the panel body. -->
                                <dl class="fpms-facts fpms-facts-panel">
                                    <div><dt>Type</dt><dd>{{ c.customerType | label: L.CustomerTypes }}</dd></div>
                                    @if (c.customerType === 2) {
                                        <div><dt>Contact person</dt><dd>@if (c.contactPerson) { {{ c.contactPerson }} } @else { <span class="fpms-none">—</span> }</dd></div>
                                    }
                                    <div><dt>Phone</dt><dd>@if (c.phone) { {{ c.phone }} } @else { <span class="fpms-none">—</span> }</dd></div>
                                    <div><dt>Email</dt><dd>@if (c.email) { <a [href]="'mailto:' + c.email">{{ c.email }}</a> } @else { <span class="fpms-none">—</span> }</dd></div>
                                    <div><dt>Address</dt><dd>@if (c.address) { {{ c.address }} } @else { <span class="fpms-none">—</span> }</dd></div>
                                    <!-- DEC-267: the price a new sale for this customer starts with. -->
                                    <div><dt>Price terms for new sales</dt><dd>{{ priceText(c.defaultPriceTermsId) }}</dd></div>
                                    @if (!c.isActive) { <div><dt>Status</dt><dd><fpms-badge text="Removed" tone="secondary"></fpms-badge> <span class="fpms-muted">Not offered for new sales.</span></dd></div> }
                                    @if (c.customerType === 1) {
                                        <div><dt>Privacy notice</dt><dd>{{ c.privacyNoticeAcknowledgedAtUtc ? 'Told on ' + (c.privacyNoticeAcknowledgedAtUtc | farmDate) : 'Not recorded' }}</dd></div>
                                    }
                                </dl>
                            </div>
                        </aside>
                    </div>
                }
            </div>
        </section>
    `,
})
export class CustomerDetailComponent extends FpmsPage implements OnInit {
    d = signal<any>(null);
    /** The farm's active Base-[grams] prices, to name the customer's chosen one. */
    readonly prices = signal<any[]>([]);
    loadError = false;
    editing = signal(false);

    /** DEC-216: the sales sort here; newest first until a column title is chosen. */
    readonly sort = new PagerState('saleDate desc');
    private sortKey = signal(this.sort.sort);

    resort(): void {
        this.sortKey.set(this.sort.sort);
    }

    priceOf(s: any): number {
        return Number(s.totalKg) > 0 ? Number(s.totalAmount) / Number(s.totalKg) : 0;
    }

    sales = computed(() => {
        const list = [...(((this.d()?.sales as any[]) ?? []))];
        const [key, dir] = this.sortKey().split(' ');
        // Payment: overdue first, then by how much is still owed (unpaid, part paid, paid).
        const value = (s: any): number | string =>
            key === 'saleDate' ? `${s.saleDate}|${s.dispatchReceiptNo ?? ''}`
            : key === 'pricePerKg' ? this.priceOf(s)
            : key === 'payment' ? (s.isOverdue ? 0 : 10) + (Number(s.paymentStatus) || 0)
            : Number(s[key]) || 0;
        list.sort((a, b) => {
            const x = value(a);
            const y = value(b);
            const c = typeof x === 'string' ? x.localeCompare(y as string) : x - (y as number);
            return dir === 'desc' ? -c : c;
        });
        return list;
    });

    totals = computed(() => {
        const sales = (this.d()?.sales as any[]) ?? [];
        return {
            kg: sales.reduce((n, s) => n + (Number(s.totalKg) || 0), 0),
            overdue: sales.filter((s) => s.isOverdue).length,
        };
    });

    subtitle = computed(() => {
        const c = this.d();
        if (!c) {
            return '';
        }
        return [this.L.CustomerTypes[c.customerType as 1 | 2], c.contactPerson, c.phone].filter(Boolean).join(' · ');
    });

    ngOnInit(): void {
        // ?edit=1 (an older link to the Customers list's form) opens the form here once the customer is loaded.
        const edit = !!this.query('edit');
        void this.load().then(() => {
            if (edit && this.d()) {
                this.editing.set(true);
                void this.router.navigate([], { queryParams: { edit: null }, queryParamsHandling: 'merge', replaceUrl: true });
            }
        });
    }

    async load(): Promise<void> {
        const id = this.route.snapshot.paramMap.get('id');
        void this.api
            .get<any[]>('Sale', 'GetBaseGramsPrices')
            .then((r) => this.prices.set(r ?? []))
            .catch(() => this.prices.set([]));
        const ok = await this.act(async () => this.d.set(await this.api.get<any>('Customer', 'Get', { id })));
        this.loadError = !ok;
    }

    /**
     * Remove or restore (DEC-178): a removed customer leaves the sale and harvest pickers and keeps their past sales.
     * Easy to reverse, so it acts at once and offers Undo (DEC-116).
     */
    async toggle(undoing = false): Promise<void> {
        const c = this.d();
        if (await this.act(() => this.api.post('Customer', 'SetActive', { id: c.id, isActive: !c.isActive }))) {
            if (!undoing) {
                this.notifySaved(`${c.name} ${c.isActive ? 'removed. Their past sales are kept' : 'restored'}.`, () => this.toggle(true));
            }
            await this.load();
        }
    }

    /** "Base-12 · ₱300.00/kg · +₱10.00/g · Processing plant"; the last terms used when none is chosen. */
    priceText(id: string | null | undefined): string {
        if (!id) {
            return 'None chosen: a new sale starts with the terms last used';
        }
        const p = this.prices().find((x) => x.id === id);
        return p ? priceTermsLabel(p) : 'No longer in Farm settings';
    }
}
