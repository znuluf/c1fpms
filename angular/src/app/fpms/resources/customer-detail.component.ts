import { Component, OnInit, computed, signal } from '@angular/core';
import { FpmsPage } from '@shared/fpms/fpms-page';
import { FPMS_IMPORTS } from '../shared-imports';

/**
 * One customer (Ref 7.2, DEC-155): their figures, contact details and sales history. Editing stays on the Customers list,
 * so there is one customer form; Edit here opens it there.
 */
@Component({
    standalone: true,
    imports: FPMS_IMPORTS,
    template: `
        <fpms-page-header [title]="d()?.name ?? 'Customer'" [subtitle]="subtitle()" backLink="/app/resources/customers" backLabel="Customers">
            @if (d(); as c) {
                <a class="fpms-button fpms-button-outline" [routerLink]="['/app/resources/customers']" [queryParams]="{ edit: c.id }"><i class="fas fa-pen fpms-icon-gap" aria-hidden="true"></i>Edit</a>
                <a class="fpms-button fpms-button-primary" routerLink="/app/sales/new" [queryParams]="{ customerId: c.id }"><i class="fas fa-plus fpms-icon-gap" aria-hidden="true"></i>Add sale</a>
            }
        </fpms-page-header>
        <section class="fpms-page">
            <div class="fpms-page-inner">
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
                                <p class="fpms-table-card-sub">Newest first. Select a sale to open its dispatch receipt.</p>
                            </div>
                            <div class="fpms-table-card-body">
                                @if (!c.sales.length) {
                                    <fpms-empty text="No sales to this customer yet." icon="fas fa-receipt"></fpms-empty>
                                } @else {
                                    <div class="fpms-table-scroll">
                                        <table class="fpms-data-table fpms-table-compact fpms-table-hover fpms-no-bottom fpms-table-cards">
                                            <thead><tr><th scope="col">Date · receipt</th><th scope="col" class="fpms-align-end">Kg</th><th scope="col" class="fpms-align-end">Amount</th><th scope="col">Payment</th></tr></thead>
                                            <tbody>
                                                @for (s of c.sales; track s.id) {
                                                    <tr [fpmsRowNavigation]="['/app/sales', s.id]" [fpmsRowNavigationLabel]="'Open dispatch receipt ' + s.dispatchReceiptNo">
                                                        <td class="fpms-nowrap"><a [routerLink]="['/app/sales', s.id]">{{ s.saleDate | farmDate }}</a><div class="fpms-muted">{{ s.dispatchReceiptNo || 'No receipt no.' }}</div></td>
                                                        <td class="fpms-align-end" data-label="Kg">{{ s.totalKg | num: 2 }}</td>
                                                        <td class="fpms-align-end" data-label="Amount">{{ s.totalAmount | php }}</td>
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
                                <dl class="fpms-dl row">
                                    <dt>Type</dt><dd>{{ c.customerType | label: L.CustomerTypes }}</dd>
                                    @if (c.customerType === 2) {
                                        <dt>Contact person</dt><dd>@if (c.contactPerson) { {{ c.contactPerson }} } @else { <span class="fpms-none">—</span> }</dd>
                                    }
                                    <dt>Phone</dt><dd>@if (c.phone) { {{ c.phone }} } @else { <span class="fpms-none">—</span> }</dd>
                                    <dt>Address</dt><dd>@if (c.address) { {{ c.address }} } @else { <span class="fpms-none">—</span> }</dd>
                                    @if (!c.isActive) { <dt>Status</dt><dd><fpms-badge text="Removed" tone="secondary"></fpms-badge> <span class="fpms-muted">Not offered for new sales; restore under Customers.</span></dd> }
                                    @if (c.customerType === 1) {
                                        <dt>Privacy notice</dt><dd>{{ c.privacyNoticeAcknowledgedAtUtc ? 'Told on ' + (c.privacyNoticeAcknowledgedAtUtc | farmDate) : 'Not recorded' }}</dd>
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
    loadError = false;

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
        void this.load();
    }

    async load(): Promise<void> {
        const id = this.route.snapshot.paramMap.get('id');
        const ok = await this.act(async () => this.d.set(await this.api.get<any>('Customer', 'Get', { id })));
        this.loadError = !ok;
    }
}
