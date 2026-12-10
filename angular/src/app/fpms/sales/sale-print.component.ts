import { Component, OnInit } from '@angular/core';
import { FpmsPage } from '@shared/fpms/fpms-page';
import { CrateGridComponent, GridCrate } from '@shared/fpms/crate-grid.component';
import { printPage } from '@shared/fpms/print-page';
import { FPMS_IMPORTS } from '../shared-imports';
import { EntryCheckComponent } from '../entry-check.component';

/**
 * Dispatch receipt (Ref 7.3, D-18, DEC-55): the farm's numbered internal record of what left the farm, with the
 * BFAR registration number, transport details and payments. Priced lines show their terms (DEC-80, DEC-82). Not an official
 * receipt or invoice.
 *
 * Layout (DEC-85 step 6): the letterhead and boxed lot code shared with the tally sheet, a ruled lines table with the lot
 * code in its own column, "Customer kg" only when one was recorded, transport as a labelled grid, A4 portrait with page
 * numbers, and a Customer copy / Farm copy switch (the farm copy adds how each price was worked out).
 */
@Component({
    standalone: true,
    imports: [...FPMS_IMPORTS, CrateGridComponent, EntryCheckComponent],
    template: `
        <fpms-page-header title="Dispatch receipt" [subtitle]="s ? s.dispatchReceiptNo + ' · ' + s.customerName : ''" backLink="/app/sales" backLabel="Sales">
            @if (s) {
                @if (can('Farm.Reports')) {
                    @for (b of tracedBatches(); track b.id) {
                        <a class="fpms-button fpms-button-secondary fpms-icon-gap" [routerLink]="['/app/reports/trace', b.id]" [queryParams]="{ from: 'sales' }">Trace report{{ tracedBatches().length > 1 ? ' · ' + b.label : '' }}</a>
                    }
                }
                <a class="fpms-button fpms-button-secondary fpms-icon-gap" [routerLink]="['/app/sales', s.id, 'tally']"><i class="fas fa-clipboard-list fpms-icon-gap" aria-hidden="true"></i>Customer's tally sheet</a>
                <a class="fpms-button fpms-button-outline fpms-icon-gap" [routerLink]="['/app/sales', s.id, 'edit']">Edit</a>
                @if (canManage) {
                    <button class="fpms-button fpms-button-danger fpms-icon-gap" (click)="voiding = { reason: '' }">Void</button>
                }
                <div class="fpms-button-group fpms-icon-gap" role="group" aria-label="Which copy to print">
                    <button type="button" class="fpms-button fpms-button-secondary" [class.active]="copy === 'customer'" [attr.aria-pressed]="copy === 'customer'" (click)="copy = 'customer'">Customer copy</button>
                    <button type="button" class="fpms-button fpms-button-secondary" [class.active]="copy === 'farm'" [attr.aria-pressed]="copy === 'farm'" (click)="copy = 'farm'" title="Shows how each price was worked out">Farm copy</button>
                </div>
                <button class="fpms-button fpms-button-primary" (click)="print()"><i class="fas fa-print fpms-icon-gap"></i>Print</button>
            }
        </fpms-page-header>
        <section class="fpms-page">
            <div class="fpms-page-inner">
                @if (!s) {
                    <fpms-loading></fpms-loading>
                } @else {
                    <div class="d-print-none">
                        <fpms-entry-check [record]="4" [recordId]="s.id" [canCorrect]="true" [canVoid]="canManage" (correct)="router.navigate(['/app/sales', s.id, 'edit'])" (voidIt)="startVoid()"></fpms-entry-check>
                    </div>
                    @if (voiding) {
                        <div class="fpms-panel fpms-panel-outline fpms-panel-danger d-print-none">
                            <div class="fpms-panel-body">
                                <label for="vr">Why is this sale void? <span class="fpms-danger">*</span></label>
                                <input id="vr" class="fpms-control" [(ngModel)]="voiding.reason" maxlength="200" placeholder="e.g. entered twice, customer cancelled" />
                                <small class="fpms-help fpms-muted">Its kilograms are left to sell again. The number {{ s.dispatchReceiptNo }} is not reused.</small>
                            </div>
                            <div class="fpms-panel-foot">
                                <button class="fpms-button fpms-button-danger-solid fpms-icon-gap" [disabled]="busy() || !voiding.reason.trim()" (click)="voidSale()">Void sale</button>
                                <button class="fpms-button fpms-button-secondary" (click)="voiding = null">Cancel</button>
                            </div>
                        </div>
                    }
                    <div class="fpms-paper fpms-print-doc fpms-doc">
                        <div class="fpms-doc-head">
                            <div>
                                <div class="fpms-doc-farm">{{ s.farmName }}</div>
                                <div class="fpms-small">{{ s.farmAddress }}</div>
                                @if (s.farmContact) { <div class="fpms-small">{{ s.farmContact }}</div> }
                                @if (session.tenant?.farmId) { <div class="fpms-small">Farm ID {{ session.tenant?.farmId }}</div> }
                                <div class="fpms-small">BFAR registration no.: {{ s.bfarRegistrationNo || '—' }}</div>
                                @if (s.sfscNos) {
                                    <div class="fpms-small">Shrimp Fry Source Certificate no.: {{ s.sfscNos }}</div>
                                }
                                <!-- DEC-215: the document types marked "Show on printouts" in Farm settings. -->
                                @for (d of s.printedDocuments ?? []; track d.name) {
                                    <div class="fpms-small">{{ d.name }}: {{ d.number }}</div>
                                }
                            </div>
                            <div class="fpms-align-end">
                                <div class="fpms-doc-title">DISPATCH RECEIPT</div>
                                <div><strong>No. {{ s.dispatchReceiptNo }}</strong></div>
                                <div class="fpms-small">Date: <strong>{{ s.saleDate | farmDate }}</strong></div>
                                @if (s.dueDate) { <div class="fpms-small">Due: {{ s.dueDate | farmDate }}</div> }
                                <div class="fpms-doc-copy">{{ copy === 'farm' ? 'Farm copy' : 'Customer copy' }}</div>
                            </div>
                        </div>
                        <div class="fpms-doc-meta">
                            <div class="fpms-doc-fields">
                                <span>Customer</span>
                                <div>
                                    <strong>{{ s.customerName }}</strong>
                                    @if (s.customerContact || s.customerPhone) { <div class="fpms-small">{{ s.customerContact }} {{ s.customerPhone ? '· ' + s.customerPhone : '' }}</div> }
                                    @if (s.customerAddress) { <div class="fpms-small">{{ s.customerAddress }}</div> }
                                </div>
                                <span>Source</span>
                                <div>{{ s.batches }}</div>
                            </div>
                            <div class="fpms-lot-box">
                                <span>{{ lots().length > 1 ? 'Lot codes' : 'Lot code' }}</span>
                                @for (c of lots(); track c) {
                                    <strong>{{ c }}</strong>
                                } @empty {
                                    <strong>—</strong>
                                }
                            </div>
                        </div>
                        <table class="fpms-doc-table">
                            <caption class="fpms-visually-hidden">What was sold</caption>
                            <thead>
                                <tr>
                                    <th scope="col">Lot code</th>
                                    <th scope="col">Harvest</th>
                                    <th scope="col" class="num">{{ hasCustomerKg() ? 'Farm kg' : 'Kg' }}</th>
                                    @if (hasCustomerKg()) { <th scope="col" class="num">Customer kg</th> }
                                    <th scope="col" class="num">Price per kg</th>
                                    <th scope="col" class="num">Amount</th>
                                </tr>
                            </thead>
                            <tbody>
                                @for (l of s.lines; track l.id) {
                                    <tr>
                                        <td class="fpms-monospace fpms-nowrap">
                                            {{ l.lotCode || '—' }}
                                            @if (l.lotCode && can('Farm.Reports')) { <a class="no-print fpms-block fpms-small" [routerLink]="['/app/reports/trace/lot', l.lotCode]" [queryParams]="{ from: 'sales' }">Trace this lot</a> }
                                        </td>
                                        <td>{{ l.harvestedAtUtc | farmDayOf }} · {{ l.pondCode }} · {{ l.batchCode }}</td>
                                        <td class="num">{{ l.kg | num: 2 }}</td>
                                        @if (hasCustomerKg()) { <td class="num">{{ l.customerAcceptedKg != null ? (l.customerAcceptedKg | num: 2) : '—' }}</td> }
                                        <td class="num">
                                            {{ l.pricePerKg | php }}
                                            @if (copy === 'farm') {
                                                @switch (l.priceMethod) {
                                                    @case (2) { <div class="working">{{ l.basePricePerKg | php }} at {{ l.baseGrams | num: 2 }} g + {{ l.stepPerG | php }}/g; ABW {{ l.priceAbwG | num: 2 }} g</div> }
                                                }
                                            }
                                        </td>
                                        <td class="num">{{ l.amount | php }}</td>
                                    </tr>
                                }
                            </tbody>
                            <tfoot>
                                <tr>
                                    <td colspan="2">Total</td>
                                    <td class="num">{{ s.totalKg | num: 2 }}</td>
                                    @if (hasCustomerKg()) { <td class="num">{{ s.totalCustomerKg != null ? (s.totalCustomerKg | num: 2) : '' }}</td> }
                                    <td></td>
                                    <td class="num">{{ s.total | php }}</td>
                                </tr>
                                <tr class="plain"><td [attr.colspan]="hasCustomerKg() ? 5 : 4" class="num">Paid</td><td class="num">{{ s.paid | php }}</td></tr>
                                <tr class="plain"><td [attr.colspan]="hasCustomerKg() ? 5 : 4" class="num">{{ s.overpaid > 0 ? 'Overpaid' : 'Balance' }}</td><td class="num"><strong>{{ (s.overpaid > 0 ? s.overpaid : s.balance) | php }}</strong></td></tr>
                            </tfoot>
                        </table>
                        <p class="fpms-small fpms-space-bottom-2">
                            {{ hasCustomerKg() ? "Amounts use the customer's weight where one is shown, otherwise the farm's weight." : 'Amounts are on the weight shown.' }}
                            Payment terms: {{ s.paymentTerms || '—' }} · Status: {{ s.paymentStatus | label: L.PaymentStatuses }}
                            @if (s.isOverdue) { <strong class="fpms-danger"> · Overdue</strong> }
                        </p>
                        @if (s.payments.length) {
                            <table class="fpms-doc-table">
                                <caption class="fpms-visually-hidden">Payments received</caption>
                                <thead><tr><th scope="col">Payment date</th><th scope="col">Method</th><th scope="col">Note</th><th scope="col" class="num">Amount</th><th class="d-print-none fpms-align-end"><span class="fpms-visually-hidden">Actions</span></th></tr></thead>
                                <tbody>
                                    @for (p of s.payments; track p.id) {
                                        <tr>
                                            <td>{{ p.paidOn | farmDate }}</td>
                                            <td>{{ p.method || '—' }}</td>
                                            <td>{{ p.note }}</td>
                                            <td class="num">{{ p.amount | php }}</td>
                                            <td class="num d-print-none">
                                                @if (canManage) {
                                                    <button class="fpms-button fpms-button-compact fpms-button-link fpms-danger fpms-space-0" [disabled]="busy()" (click)="removePayment(p)">Remove</button>
                                                }
                                            </td>
                                        </tr>
                                    }
                                </tbody>
                            </table>
                        }
                        @if (s.boxes?.length) {
                            <!-- DEC-228: the boxes handed over, in groups; a part-full box is its own row. -->
                            <table class="fpms-doc-table">
                                <caption class="fpms-text-start fpms-small fpms-weight-bold" style="caption-side: top; color: var(--fpms-text)">Boxes handed over</caption>
                                <thead><tr><th scope="col">Box</th><th scope="col" class="num">Boxes</th><th scope="col" class="num">Kg</th></tr></thead>
                                <tbody>
                                    @for (b of s.boxes; track b.rowNo) {
                                        <tr><td>{{ b.containerName }}</td><td class="num">{{ b.count | num: 0 }}</td><td class="num">{{ b.kg | num: 2 }}</td></tr>
                                    }
                                </tbody>
                                <tfoot><tr><td>Total</td><td class="num">{{ boxCount() | num: 0 }}</td><td class="num">{{ boxKg() | num: 2 }}</td></tr></tfoot>
                            </table>
                        }
                        @for (g of crateGroups; track g.harvestId) {
                            <div class="fpms-doc-section">{{ g.label }} tally{{ g.lotCode ? ' · lot ' + g.lotCode : '' }}</div>
                            <fpms-crate-grid [crates]="g.crates"></fpms-crate-grid>
                        }
                        <div class="fpms-grid-row fpms-space-top-7 fpms-space-bottom-3 fpms-small fpms-doc-signs">
                            <div class="fpms-col-4"><div class="fpms-sign">Released by (farm)</div></div>
                            <div class="fpms-col-4"><div class="fpms-sign">Driver</div></div>
                            <div class="fpms-col-4"><div class="fpms-sign">Received by (customer)</div></div>
                        </div>
                        <p class="fpms-small fpms-align-center fpms-border-top fpms-padding-top-2 fpms-no-bottom"><strong>{{ s.documentNotice }}</strong></p>
                        <p class="fpms-small fpms-align-center fpms-muted fpms-no-bottom">Recorded by {{ s.recordedBy }} on {{ s.creationTime | farmDateTime }}</p>
                    </div>
                }
            </div>
        </section>
    `,
})
export class SalePrintComponent extends FpmsPage implements OnInit {
    boxCount(): number {
        return (this.s?.boxes ?? []).reduce((n: number, b: any) => n + b.count, 0);
    }

    boxKg(): number {
        return Math.round((this.s?.boxes ?? []).reduce((n: number, b: any) => n + Number(b.kg), 0) * 1000) / 1000;
    }

    /** The batches this receipt sold from, for the Trace report link (one button per batch). */
    tracedBatches(): { id: string; label: string }[] {
        const seen = new Map<string, string>();
        for (const l of this.s?.lines ?? []) {
            if (!seen.has(l.batchId)) {
                seen.set(l.batchId, `${l.pondCode} ${l.batchCode}`);
            }
        }
        return Array.from(seen, ([id, label]) => ({ id, label }));
    }

    s: any = null;
    voiding: any = null;

    /** Void it (DEC-188): the void form at the top, with its reason. */
    startVoid(): void {
        this.voiding = { reason: '' };
        setTimeout(() => document.getElementById('vr')?.focus());
    }
    /** Which copy shows (DEC-85 step 6): the customer copy has the agreed prices only; the farm copy adds their workings. */
    copy: 'customer' | 'farm' = 'customer';
    private readonly setFooter = printPage('fpms-receipt-page');

    /** The containers dispatched on this receipt (DEC-86), one group per harvest, for the container tally grid. */
    crateGroups: any[] = [];

    private buildCrateGroups(): any[] {
        const byHarvest = new Map<string, any[]>();
        for (const c of this.s?.crates ?? []) {
            byHarvest.set(c.harvestId, [...(byHarvest.get(c.harvestId) ?? []), c]);
        }
        return Array.from(byHarvest, ([harvestId, crates]) => {
            const gridCrates: GridCrate[] = crates.map((c: any) => ({
                crateNo: c.crateNo,
                kg: c.kg,
                tareKg: c.tareKg,
                containerName: c.containerName ?? null,
            }));
            const names = Array.from(new Set(gridCrates.map((c) => (c.containerName ?? '').trim()).filter((n) => !!n)));
            const label = names.length === 1 ? names[0] : names.length > 1 ? 'Container' : 'Crate';
            return {
                harvestId,
                lotCode: crates[0].lotCode,
                label,
                crates: gridCrates,
            };
        });
    }

    /** The lot codes this receipt sold from, for the box at the top. */
    lots(): string[] {
        return Array.from(new Set<string>((this.s?.lines ?? []).map((l: any) => l.lotCode).filter((c: any) => !!c)));
    }

    /** True when a customer's re-weighed kg was recorded on any line; only then does the "Customer kg" column print. */
    hasCustomerKg(): boolean {
        return (this.s?.lines ?? []).some((l: any) => l.customerAcceptedKg != null);
    }
    canManage = false;

    ngOnInit(): void {
        this.canManage = this.can('Farm.Production.Manage');
        // Detail routes reuse this component when only the :id changes, so reload on every change.
        this.route.paramMap.subscribe(() => this.init());
    }

    async init(): Promise<void> {
        this.voiding = null;
        this.s = await this.api.get<any>('Sale', 'Get', { id: this.param('id') });
        this.copy = 'customer';
        this.crateGroups = this.buildCrateGroups();
        this.setFooter(this.s ? `${this.s.farmName} · Dispatch receipt ${this.s.dispatchReceiptNo}` : 'Dispatch receipt');
        this.setPageTitle(this.s ? `Dispatch receipt ${this.s.dispatchReceiptNo}` : null);
    }

    async removePayment(p: any): Promise<void> {
        if (!(await this.confirm('The sale\'s balance goes up by this amount.', 'Remove payment?', { confirmText: 'Remove payment', rows: [{ label: 'Paid on', after: p.paidOn }, { label: 'Amount', after: '₱' + p.amount }] }))) return;
        let sale: any;
        if (await this.act(async () => (sale = await this.api.delete<any>('Sale', 'RemovePayment', { id: p.id })))) {
            this.notifySaved('Payment removed.');
            this.s = sale;
        }
    }

    async voidSale(): Promise<void> {
        if (await this.act(() => this.api.post('Sale', 'Void', { id: this.s.id, reason: this.voiding.reason.trim() }))) {
            this.notifySaved(`Sale ${this.s.dispatchReceiptNo} voided.`);
            this.router.navigate(['/app/sales'], { replaceUrl: true });
        }
    }
}
