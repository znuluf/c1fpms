import { Component, OnInit } from '@angular/core';
import { FpmsPage } from '@shared/fpms/fpms-page';
import { ContainerSummary, summarizeContainers, whereItWent, WhereRow } from '@shared/fpms/crates';
import { CrateGridComponent, GridCrate } from '@shared/fpms/crate-grid.component';
import { DisposalReasons } from '@shared/fpms/labels';
import { printPage } from '@shared/fpms/print-page';
import { FPMS_IMPORTS } from '../shared-imports';

/**
 * Printable Harvest Tally Sheet (DEC-82), laid out like the farm's paper sheet: customer, pond, date, ABW and its sample,
 * the containers in vertical columns, total kilos, and the price and amount of each sale of this harvest, with lines to sign at the
 * pond. Without a container tally it prints the total only; without sales (or for users who cannot see sales) the price block
 * is left blank to fill in by hand.
 *
 * Layout (DEC-85 step 6): the letterhead and boxed lot code shared with the dispatch receipt, the container tally in vertical
 * columns with a subtotal each, a boxed summary, A4 portrait with page numbers.
 */
@Component({
    standalone: true,
    imports: [...FPMS_IMPORTS, CrateGridComponent],
    template: `
        <fpms-page-header title="Harvest tally sheet" [subtitle]="t ? t.harvest.pondCode + ' · ' + t.harvest.batchCode : ''" [backLink]="t ? '/app/harvests/' + t.harvest.id : '/app/harvests'" backLabel="Harvest">
            @if (t && t.harvest.lotCode && can('Farm.Reports')) {
                <a class="fpms-button fpms-button-secondary fpms-icon-gap" [routerLink]="['/app/reports/trace/lot', t.harvest.lotCode]" [queryParams]="{ from: 'harvests' }"><i class="fas fa-project-diagram fpms-icon-gap"></i>Trace this lot</a>
            }
            @if (t) {
                <button class="fpms-button fpms-button-primary" (click)="print()"><i class="fas fa-print fpms-icon-gap"></i>Print</button>
            }
                    @if (t && t.showsSales) {
                @for (x of t.sales; track x.saleId) {
                    <a class="fpms-button fpms-button-secondary fpms-icon-gap" [routerLink]="['/app/sales', x.saleId, 'tally']" [title]="'The tally sheet of ' + x.dispatchReceiptNo + ' only, for the customer'">Sheet for {{ x.customerName }}</a>
                }
            }
</fpms-page-header>
        <section class="fpms-page">
            <div class="fpms-page-inner">
                @if (!t) {
                    <fpms-loading></fpms-loading>
                } @else {
                    @let cinfo = containerInfo();
                    <div class="fpms-paper fpms-print-doc fpms-doc">
                        <div class="fpms-doc-head">
                            <div>
                                <div class="fpms-doc-farm">{{ t.farmName }}</div>
                                @if (session.tenant?.farmId) { <div class="fpms-small">Farm ID {{ session.tenant?.farmId }}</div> }
                                <div class="fpms-small">{{ t.farmAddress }}</div>
                                @if (t.farmContact) { <div class="fpms-small">{{ t.farmContact }}</div> }
                            </div>
                            <div class="fpms-align-end">
                                <div class="fpms-doc-title">HARVEST TALLY SHEET</div>
                                <div class="fpms-small">{{ h.endedAtUtc ? 'Started' : 'Date' }}: <strong>{{ h.harvestedAtUtc | farmDateTime }}</strong></div>
                                @if (h.endedAtUtc) { <div class="fpms-small">Ended: <strong>{{ h.endedAtUtc | farmDateTime }}</strong></div> }
                                @if (h.deliveryReceiptNo) { <div class="fpms-small">Delivery receipt no. <strong>{{ h.deliveryReceiptNo }}</strong></div> }
                                <div class="fpms-small">{{ h.harvestType | label: L.HarvestTypes }} harvest</div>
                            </div>
                        </div>
                        <div class="fpms-doc-meta">
                            <div class="fpms-doc-fields">
                                @if (showCustomer()) {
                                    <span>Name of customer</span>
                                    <div [class.blank]="!headCustomer()"><strong>{{ headCustomer() }}</strong></div>
                                    <span>Address</span>
                                    <div [class.blank]="!headAddress()">{{ headAddress() }}</div>
                                }
                                <span>Pond · batch</span>
                                <div><strong>{{ h.pondCode }}</strong> · {{ h.batchCode }}</div>
                                @if (h.crew?.length) {
                                    <span>Harvest crew</span>
                                    <div>{{ crewNames() }}</div>
                                }
                            </div>
                            <div class="fpms-lot-box">
                                <span>Lot code</span>
                                <strong>{{ h.lotCode }}</strong>
                            </div>
                        </div>

                        @if (h.crates.length) {
                            <fpms-crate-grid [crates]="gridCrates()" [legend]="receiptLegend()"></fpms-crate-grid>
                        } @else {
                            <p class="fpms-small fpms-muted">Weighed as a total only; no container tally was recorded.</p>
                        }

                        <div class="fpms-doc-summary">
                            <div>
                                <span>{{ cinfo.heading }}</span>
                                <strong>{{ h.crates.length ? h.crates.length : h.boxes != null ? h.boxes : '—' }}</strong>
                                @if (cinfo.breakdownText) { <small>{{ cinfo.breakdownText }}</small> }
                            </div>
                            <div class="main">
                                <span>Total kilos</span>
                                <strong>{{ h.totalKg | num: 2 }} kg</strong>
                            </div>
                            <div>
                                <span>ABW</span>
                                <strong>{{ h.abwG != null ? (h.abwG | num: 2) + ' g' : '—' }}</strong>
                                @if (h.abwSampleWeightG) { <small>{{ h.abwSampleWeightG / 1000 | num: 3 }} kg ÷ {{ h.abwSamplePieces | num: 0 }} pcs</small> }
                            </div>
                        </div>
                        @if (whereRows().length) {
                            <table class="fpms-doc-table">
                                <caption class="fpms-text-start fpms-small fpms-weight-bold" style="caption-side: top; color: var(--fpms-text)">Where it went</caption>
                                <thead>
                                    <tr><th scope="col">Went to</th><th scope="col">Dispatch receipt</th><th scope="col" class="num">{{ cinfo.heading }}</th><th scope="col" class="num">Kg</th><th scope="col" class="num">Amount</th></tr>
                                </thead>
                                <tbody>
                                    @for (r of whereRows(); track $index) {
                                        <tr>
                                            <td>{{ r.to }}</td>
                                            <td>{{ r.receipt }}</td>
                                            <td class="num">{{ r.crates }}</td>
                                            <td class="num">{{ r.kg | num: 2 }}</td>
                                            <td class="num">{{ r.amount != null ? (r.amount | php) : '' }}</td>
                                        </tr>
                                    }
                                </tbody>
                                <tfoot>
                                    <tr><td colspan="3">Total harvested</td><td class="num">{{ h.totalKg | num: 2 }}</td><td class="num">{{ t.sales.length ? (salesTotal() | php) : '' }}</td></tr>
                                </tfoot>
                            </table>
                        }
                        @if (t.showsSales && t.sales.length === 1) {
                            @for (s of t.sales; track s.saleId) {
                                <table class="fpms-doc-table">
                                    <caption class="fpms-text-start fpms-small fpms-weight-bold" style="caption-side: top; color: var(--fpms-text)">Dispatch receipt {{ s.dispatchReceiptNo }} · {{ s.saleDate | farmDate }}</caption>
                                    <thead>
                                        <tr><th scope="col" class="num">Kg</th><th scope="col" class="num">Price per kilo</th><th scope="col" class="num">Amount</th></tr>
                                    </thead>
                                    <tbody>
                                        @for (l of s.lines; track l.id) {
                                            <tr>
                                                <td class="num">{{ (l.customerAcceptedKg ?? l.kg) | num: 2 }}</td>
                                                <td class="num">
                                                    {{ l.pricePerKg | php }}
                                                    @switch (l.priceMethod) {
                                                        @case (2) { <div class="working">base {{ l.basePricePerKg | php }} at {{ l.baseGrams | num: 2 }} g + {{ l.stepPerG | php }}/g</div> }
                                                    }
                                                </td>
                                                <td class="num">{{ l.amount | php }}</td>
                                            </tr>
                                        }
                                    </tbody>
                                    <tfoot><tr><td class="num">{{ s.kg | num: 2 }} kg in total</td><td></td><td class="num">{{ s.amount | php }}</td></tr></tfoot>
                                </table>
                            }
                        } @else if (!(t.showsSales && t.sales.length)) {
                            <div class="fpms-doc-fields fpms-space-bottom-3" style="max-width: 24rem">
                                <span>Agreed base price</span>
                                <div class="blank"></div>
                                <span>Price per kilo</span>
                                <div class="blank"></div>
                                <span>Total amount</span>
                                <div class="blank"></div>
                            </div>
                        }

                        <div class="fpms-grid-row fpms-space-top-7 fpms-space-bottom-3 fpms-small fpms-doc-signs">
                            <div class="fpms-col-4"><div class="fpms-sign">Weighed by</div></div>
                            <div class="fpms-col-4"><div class="fpms-sign">Checked by (farm)</div></div>
                            <div class="fpms-col-4"><div class="fpms-sign">Customer / representative</div></div>
                        </div>
                        <p class="fpms-small fpms-align-center fpms-muted fpms-no-bottom">Recorded by {{ h.recordedBy }} on {{ h.creationTime | farmDateTime }}. Tally sheet for the farm's records; not an official receipt.</p>
                    </div>
                }
            </div>
        </section>
    `,
})
export class TallyPrintComponent extends FpmsPage implements OnInit {
    t: any = null;
    private readonly setFooter = printPage('fpms-tally-page');

    get h(): any {
        return this.t?.harvest;
    }

    ngOnInit(): void {
        this.route.paramMap.subscribe(() => this.init());
    }

    async init(): Promise<void> {
        this.t = await this.api.get<any>('TallySheet', 'GetPrint', { harvestId: this.param('id') });
        const h = this.t?.harvest;
        this.setFooter(h ? `${this.t.farmName} · Harvest tally sheet${h.lotCode ? ', lot ' + h.lotCode : ''}` : 'Harvest tally sheet');
        this.setPageTitle(this.t ? `Tally sheet ${this.t.harvest.pondCode} ${this.t.harvest.batchCode}` : null);
    }

    private shownSales(): any[] {
        return this.t?.showsSales ? (this.t.sales ?? []) : [];
    }

    /** DEC-229: the people who worked the harvest, as one line. */
    crewNames(): string {
        return (this.h?.crew ?? []).map((c: any) => c.name).join(', ');
    }

    /** The customers this harvest was sold to, one entry each (by customer id), from the sales this user may see. */
    private soldTo(): any[] {
        const seen = new Map<string, any>();
        for (const sale of this.shownSales()) {
            if (!seen.has(sale.customerId)) {
                seen.set(sale.customerId, sale);
            }
        }
        return [...seen.values()];
    }

    /**
     * The top of the sheet names a customer only when there is one: the single customer it was sold to, or, before any sale,
     * the customer chosen on the harvest (else a blank line to fill in). A harvest split between customers has no customer line;
     * "Where it went" lists them.
     */
    showCustomer(): boolean {
        return this.soldTo().length <= 1;
    }

    headCustomer(): string {
        const sold = this.soldTo();
        return sold.length === 1 ? (sold[0].customerName ?? '') : (this.t?.customerName ?? '');
    }

    headAddress(): string {
        const sold = this.soldTo();
        return sold.length === 1 ? (sold[0].customerAddress ?? '') : (this.t?.customerName ? (this.t.customerAddress ?? '') : '');
    }

    /** Each sale, not-sold entry and the kilos not yet accounted for; shown only to users who may see sales. */
    whereRows(): WhereRow[] {
        return this.t?.showsSales ? whereItWent(this.h, this.t.sales ?? [], DisposalReasons) : [];
    }

    /** The dispatch receipts the crates went on, lettered A, B, C … in the order of the sales (DEC-86). */
    private receiptLetters(): Map<string, string> {
        const used = new Set((this.h?.crates ?? []).map((c: any) => c.saleId).filter((id: any) => !!id));
        const letters = new Map<string, string>();
        for (const sale of this.shownSales()) {
            if (used.has(sale.saleId)) {
                letters.set(sale.saleId, String.fromCharCode(65 + letters.size));
            }
        }
        return letters;
    }

    /**
     * Each box carries its receipt's letter when the crates did not all go on one receipt; when they did (or none are on
     * a receipt), the letters would only repeat what the sheet already says.
     */
    private marksShown(): boolean {
        const crates = this.h?.crates ?? [];
        const letters = this.receiptLetters();
        return letters.size > 1 || (letters.size === 1 && crates.some((c: any) => !c.saleId));
    }

    containerInfo(): ContainerSummary {
        return summarizeContainers(this.h?.crates);
    }

    gridCrates(): GridCrate[] {
        const letters = this.marksShown() ? this.receiptLetters() : new Map<string, string>();
        return (this.h?.crates ?? []).map((c: any) => ({
            crateNo: c.crateNo,
            kg: c.kg,
            tareKg: c.tareKg,
            containerName: c.containerName ?? null,
            mark: c.saleId ? letters.get(c.saleId) ?? null : null,
        }));
    }

    receiptLegend(): { key: string; label: string }[] {
        if (!this.marksShown()) {
            return [];
        }
        const legend = [...this.receiptLetters()].map(([saleId, key]) => {
            const sale = this.shownSales().find((x: any) => x.saleId === saleId);
            return { key, label: `${sale?.dispatchReceiptNo ?? ''} · ${sale?.customerName ?? ''}` };
        });
        if ((this.h?.crates ?? []).some((c: any) => !c.saleId)) {
            legend.push({ key: '–', label: 'no letter: on no dispatch receipt' });
        }
        return legend;
    }

    tareTotal(): number {
        return (this.h?.crates ?? []).reduce((s: number, c: any) => s + (c.tareKg || 0), 0);
    }

    salesTotal(): number {
        return (this.t?.sales ?? []).reduce((s: number, x: any) => s + x.amount, 0);
    }
}
