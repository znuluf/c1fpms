import { Component, OnInit } from '@angular/core';
import { FpmsPage } from '@shared/fpms/fpms-page';
import { CrateGridComponent, GridCrate } from '@shared/fpms/crate-grid.component';
import { numberBoxes } from '@shared/fpms/boxes';
import { agreedTerms } from '@shared/fpms/pricing';
import { printPage } from '@shared/fpms/print-page';
import { FPMS_IMPORTS } from '../shared-imports';

/**
 * Dispatch receipt (Ref 7.3, D-18, DEC-55): the farm's numbered internal record of what left the farm, with the
 * BFAR registration number, transport details and payments. Priced lines show their terms (DEC-80, DEC-82). Not an official
 * receipt or invoice.
 *
 * Layout (DEC-231): as simple as the farm's paper tally sheet. Name of customer, address, pond no. and ABW with its sample;
 * the tally (the boxes when the sale was handed over in boxes, DEC-228); then total kilos, price per kilo, total amount,
 * the agreed base price and one payment line; two signatures. The farm's registration numbers stay in small print under its
 * name and the lot code in its box. The sale itself, its payments and its tally are on the sale's page (DEC-235); this page
 * is the paper to print.
 */
@Component({
    standalone: true,
    imports: [...FPMS_IMPORTS, CrateGridComponent],
    template: `
        <fpms-page-header title="Dispatch receipt" [subtitle]="s ? s.dispatchReceiptNo + ' · ' + s.customerName : ''" [backLink]="s ? ['/app/sales', s.id] : '/app/sales'" backLabel="Sale">
            @if (s) {
                <a class="fpms-button fpms-button-secondary fpms-icon-gap" [routerLink]="['/app/sales', s.id, 'tally']"><i class="fas fa-clipboard-list fpms-icon-gap" aria-hidden="true"></i>Customer's tally sheet</a>
                <button type="button" class="fpms-button fpms-button-primary" (click)="print()"><i class="fas fa-print fpms-icon-gap"></i>Print</button>
            }
        </fpms-page-header>
        <section class="fpms-page">
            <div class="fpms-page-inner">
                @if (!s) {
                    <fpms-loading></fpms-loading>
                } @else {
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

                }
            </div>
        </section>
    `,
})
export class SalePrintComponent extends FpmsPage implements OnInit {
    s: any = null;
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

    ngOnInit(): void {
        // Detail routes reuse this component when only the :id changes, so reload on every change.
        this.route.paramMap.subscribe(() => this.init());
    }

    async init(): Promise<void> {
        this.s = await this.api.get<any>('Sale', 'Get', { id: this.param('id') });
        this.crateGroups = this.buildCrateGroups();
        this.boxes = numberBoxes(this.s?.boxes);
        this.setFooter(this.s ? `${this.s.farmName} · Dispatch receipt ${this.s.dispatchReceiptNo}` : 'Dispatch receipt');
        this.setPageTitle(this.s ? `Dispatch receipt ${this.s.dispatchReceiptNo}` : null);
    }
}
