import { Component, OnInit } from '@angular/core';
import { FpmsPage } from '@shared/fpms/fpms-page';
import { CrateGridComponent, GridCrate } from '@shared/fpms/crate-grid.component';
import { numberBoxes } from '@shared/fpms/boxes';
import { agreedTerms } from '@shared/fpms/pricing';
import { printPage } from '@shared/fpms/print-page';
import { FPMS_IMPORTS } from '../shared-imports';
import { EntryCheckComponent } from '../entry-check.component';

/**
 * Dispatch receipt (Ref 7.3, D-18, DEC-55): the farm's numbered internal record of what left the farm, with the
 * BFAR registration number, transport details and payments. Priced lines show their terms (DEC-80, DEC-82). Not an official
 * receipt or invoice.
 *
 * Layout (DEC-231): as simple as the farm's paper tally sheet. Name of customer, address, pond no. and ABW with its sample;
 * the tally (the boxes when the sale was handed over in boxes, DEC-228); then total kilos, price per kilo, total amount,
 * the agreed base price and one payment line; two signatures. The farm's registration numbers stay in small print under its
 * name and the lot code in its box. Payments are listed on screen only, where they can be removed.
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
                    <!-- DEC-231: laid out like the farm's paper tally sheet: who and what, the tally, then the kilos, price and amount. -->
                    <div class="fpms-paper fpms-print-doc fpms-doc is-tally">
                        <div class="fpms-doc-head">
                            <div>
                                <div class="fpms-doc-farm">{{ s.farmName }}</div>
                                <div class="fpms-small">{{ s.farmAddress }}</div>
                                @if (s.farmContact) { <div class="fpms-small">{{ s.farmContact }}</div> }
                                <div class="fpms-small fpms-muted">
                                    @if (session.tenant?.farmId) { Farm ID {{ session.tenant?.farmId }} · }
                                    BFAR reg. no. {{ s.bfarRegistrationNo || '—' }}
                                    @if (s.sfscNos) { · SFSC no. {{ s.sfscNos }} }
                                    <!-- DEC-215: the document types marked "Show on printouts" in Farm settings. -->
                                    @for (d of s.printedDocuments ?? []; track d.name) { · {{ d.name }} {{ d.number }} }
                                </div>
                            </div>
                            <div class="fpms-align-end">
                                <div class="fpms-doc-title">DISPATCH RECEIPT</div>
                                <div><strong>No. {{ s.dispatchReceiptNo }}</strong></div>
                                <div class="fpms-small">Date: <strong>{{ s.saleDate | farmDate }}</strong></div>
                            </div>
                        </div>
                        <div class="fpms-doc-meta">
                            <div class="fpms-doc-fields">
                                <span>Name of customer</span>
                                <div><strong>{{ s.customerName }}</strong></div>
                                <span>Address</span>
                                <div [class.blank]="!s.customerAddress">{{ s.customerAddress }}</div>
                                <span>Pond no.</span>
                                <div><strong>{{ ponds() }}</strong></div>
                                <span>ABW</span>
                                <div>
                                    @for (a of abws(); track a.harvestId) {
                                        <div>
                                            <strong>{{ a.abwG != null ? (a.abwG | num: 2) + ' g' : '—' }}</strong>
                                            @if (a.sampleG && a.pieces) { <span class="fpms-small"> ({{ a.sampleG / 1000 | num: 2 }} kg ÷ {{ a.pieces | num: 0 }} pcs)</span> }
                                            @if (abws().length > 1) { <span class="fpms-small"> · {{ a.pondCode }}</span> }
                                        </div>
                                    }
                                </div>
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

                        @if (s.boxes?.length) {
                            <!-- DEC-228: the customer receives boxes, so the tally numbers the boxes; the crates stay on the harvest tally sheet. -->
                            <fpms-crate-grid [crates]="boxes" kind="box" [heading]="boxHeading()"></fpms-crate-grid>
                        } @else {
                            @for (g of crateGroups; track g.harvestId) {
                                <fpms-crate-grid [crates]="g.crates" [heading]="crateGroups.length > 1 ? g.label + ' tally, net kg · lot ' + g.lotCode : ''"></fpms-crate-grid>
                            } @empty {
                                <p class="fpms-small fpms-muted">No containers were marked for this sale, so only the kilos are listed.</p>
                            }
                        }

                        @if (s.lines.length > 1) {
                            <table class="fpms-doc-table">
                                <caption class="fpms-visually-hidden">Kilos from each harvest</caption>
                                <thead><tr><th scope="col">Lot code</th><th scope="col">Pond</th><th scope="col" class="num">Kg</th><th scope="col" class="num">Price/kilo</th><th scope="col" class="num">Amount</th></tr></thead>
                                <tbody>
                                    @for (l of s.lines; track l.id) {
                                        <tr><td class="fpms-monospace">{{ l.lotCode || '—' }}</td><td>{{ l.pondCode }}</td><td class="num">{{ (l.customerAcceptedKg ?? l.kg) | num: 2 }}</td><td class="num">{{ l.pricePerKg | php }}</td><td class="num">{{ l.amount | php }}</td></tr>
                                    }
                                </tbody>
                            </table>
                        }

                        <div class="fpms-receipt-totals">
                            <div class="fpms-doc-fields">
                                <span>Total kilos</span>
                                <div><strong>{{ s.totalKg | num: 2 }} kg</strong>@if (s.totalCustomerKg != null && hasCustomerKg()) { <span class="fpms-small"> · {{ s.totalCustomerKg | num: 2 }} kg on the customer's weighing</span> }</div>
                                <span>Price/kilo</span>
                                <div><strong>{{ onePrice() != null ? (onePrice() | php) : 'See above' }}</strong></div>
                                <span>Total amount</span>
                                <div><strong>{{ s.total | php }}</strong></div>
                            </div>
                            <div class="fpms-doc-fields">
                                @for (t of agreedTerms(); track t) {
                                    <span>Agreed base price</span>
                                    <div><strong>{{ t }}</strong></div>
                                }
                                <span>Payment</span>
                                <div>
                                    @switch (s.paymentStatus) {
                                        @case (3) { Paid in full }
                                        @case (2) { Partly paid · <span class="fpms-nowrap">{{ s.paid | php }} paid</span> · <span class="fpms-nowrap">{{ s.balance | php }} balance</span> }
                                        @default { Unpaid · <span class="fpms-nowrap">{{ s.balance | php }} balance</span> }
                                    }
                                    @if (s.overpaid > 0) { <span> · <span class="fpms-nowrap">{{ s.overpaid | php }} overpaid</span></span> }
                                    @if (s.dueDate && s.balance > 0) { <span> · <span class="fpms-nowrap">due {{ s.dueDate | farmDate }}</span></span> }
                                    @if (s.isOverdue) { <strong class="fpms-danger"> · Overdue</strong> }
                                </div>
                            </div>
                        </div>

                        <div class="fpms-grid-row fpms-space-top-7 fpms-space-bottom-3 fpms-small fpms-doc-signs">
                            <div class="fpms-col-6"><div class="fpms-sign">Released by (farm)</div></div>
                            <div class="fpms-col-6"><div class="fpms-sign">Received by (customer)</div></div>
                        </div>
                        <p class="fpms-small fpms-align-center fpms-muted fpms-no-bottom">{{ s.documentNotice }}</p>
                    </div>

                    @if (s.payments.length) {
                        <!-- Payments stay in the app (and can be removed here); the receipt prints one payment line. -->
                        <div class="fpms-table-card d-print-none">
                            <div class="fpms-table-card-head"><h2 class="fpms-table-card-title">Payments</h2></div>
                            <div class="fpms-table-scroll">
                                <table class="fpms-table">
                                    <thead><tr><th scope="col">Payment date</th><th scope="col">Method</th><th scope="col">Note</th><th scope="col" class="fpms-align-end">Amount</th><th><span class="fpms-visually-hidden">Actions</span></th></tr></thead>
                                    <tbody>
                                        @for (p of s.payments; track p.id) {
                                            <tr>
                                                <td>{{ p.paidOn | farmDate }}</td>
                                                <td>{{ p.method || '—' }}</td>
                                                <td>{{ p.note }}</td>
                                                <td class="fpms-align-end">{{ p.amount | php }}</td>
                                                <td class="fpms-align-end">
                                                    @if (canManage) {
                                                        <button class="fpms-button fpms-button-compact fpms-button-link fpms-danger fpms-space-0" [disabled]="busy()" (click)="removePayment(p)">Remove</button>
                                                    }
                                                </td>
                                            </tr>
                                        }
                                    </tbody>
                                </table>
                            </div>
                            <p class="fpms-small fpms-muted fpms-padding-2 fpms-no-bottom">Payment terms: {{ s.paymentTerms || '—' }}. Recorded by {{ s.recordedBy }} on {{ s.creationTime | farmDateTime }}.</p>
                        </div>
                    }
                }
            </div>
        </section>
    `,
})
export class SalePrintComponent extends FpmsPage implements OnInit {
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
    private readonly setFooter = printPage('fpms-receipt-page');

    /** The containers dispatched on this receipt (DEC-86), one group per harvest, for the container tally grid. */
    crateGroups: any[] = [];
    /** The boxes handed over, numbered for the box tally (DEC-228). */
    boxes: GridCrate[] = [];

    boxHeading(): string {
        const names = Array.from(new Set(this.boxes.map((b) => b.containerName)));
        return `${names.length === 1 ? names[0] : 'Box'} tally, kg`;
    }

    /** The ponds the shrimp came from. */
    ponds(): string {
        return Array.from(new Set<string>((this.s?.lines ?? []).map((l: any) => l.pondCode).filter((c: any) => !!c))).join(', ') || '—';
    }

    /** Each harvest's ABW with its sample, as written on the paper sheet (500 ÷ 414 = 12.08 g). */
    abws(): { harvestId: string; abwG: number | null; sampleG: number | null; pieces: number | null; pondCode: string }[] {
        const seen = new Map<string, any>();
        for (const l of this.s?.lines ?? []) {
            if (!seen.has(l.harvestId)) {
                seen.set(l.harvestId, { harvestId: l.harvestId, abwG: l.harvestAbwG, sampleG: l.harvestAbwSampleWeightG, pieces: l.harvestAbwSamplePieces, pondCode: l.pondCode });
            }
        }
        return Array.from(seen.values());
    }

    /** The price per kilo when every line has the same one; otherwise the lines above show each. */
    onePrice(): number | null {
        const prices = new Set<number>((this.s?.lines ?? []).map((l: any) => Number(l.pricePerKg)));
        return prices.size === 1 ? [...prices][0] : null;
    }

    /** The agreed base-gram terms, once each (DEC-80): "₱380.00/kg at 20 g, + ₱5.00 per g above". */
    agreedTerms(): string[] {
        return agreedTerms(this.s?.lines);
    }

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
        this.crateGroups = this.buildCrateGroups();
        this.boxes = numberBoxes(this.s?.boxes);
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
            // DEC-232: back to the page the receipt was opened from (such as the harvest), never to a page of this sale.
            const from = this.nav.previous();
            void this.nav.returnTo(from && !from.startsWith(`/app/sales/${this.s.id}`) ? from : '/app/sales');
        }
    }
}
