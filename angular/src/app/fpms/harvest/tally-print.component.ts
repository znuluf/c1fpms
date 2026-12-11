import { Component, OnInit } from '@angular/core';
import { FpmsPage } from '@shared/fpms/fpms-page';
import { CrateGridComponent, GridCrate } from '@shared/fpms/crate-grid.component';
import { DisposalReasons } from '@shared/fpms/labels';
import { printPage } from '@shared/fpms/print-page';
import { FPMS_IMPORTS } from '../shared-imports';

/**
 * Printable Harvest Tally Sheet (DEC-82, DEC-231): the farm's copy, about the harvest only, like the paper sheet. Pond no., date,
 * ABW and its sample, the lot code, the container tally, total kilos and any kg not sold, and lines to sign at the pond.
 * Customers, prices and boxes are on each sale's own tally sheet ("Sheet for <customer>" on screen), so a customer only ever
 * sees their own load. Without a container tally it prints the total only.
 */
@Component({
    standalone: true,
    imports: [...FPMS_IMPORTS, CrateGridComponent],
    template: `
        <fpms-page-header title="Harvest tally sheet" [subtitle]="t ? t.harvest.pondCode + ' · ' + t.harvest.cycleCode : ''" [backLink]="t ? '/app/harvests/' + t.harvest.id : '/app/harvests'" backLabel="Harvest">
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
                    <!-- DEC-231: the harvest only, like the paper sheet. Customers, prices and boxes are on each sale's own tally sheet. -->
                    <div class="fpms-paper fpms-print-doc fpms-doc is-tally">
                        <div class="fpms-doc-head">
                            <div>
                                <div class="fpms-doc-farm">{{ t.farmName }}</div>
                                <div class="fpms-small">{{ t.farmAddress }}</div>
                                @if (t.farmContact) { <div class="fpms-small">{{ t.farmContact }}</div> }
                            </div>
                            <div class="fpms-align-end">
                                <div class="fpms-doc-title">HARVEST TALLY SHEET</div>
                                <div class="fpms-small">Date: <strong>{{ h.harvestedAtUtc | farmDateTime }}</strong></div>
                                <div class="fpms-doc-copy">Farm's copy</div>
                            </div>
                        </div>
                        <div class="fpms-doc-meta">
                            <div class="fpms-doc-fields">
                                <span>Pond no.</span>
                                <div><strong>{{ h.pondCode }}</strong></div>
                                <!-- DEC-252: the cycle and its fry source beside the lot code, so the paper sheet traces back without the system. -->
                                <span>Cycle</span>
                                <div><strong>{{ h.cycleCode }}</strong></div>
                                <span>Fry source</span>
                                <div>
                                    {{ t.hatcheryName || '—' }}@if (t.fryReceiptNo) {<span> · receipt {{ t.fryReceiptNo }}</span>}@if (t.sfscNo) {<span> · SFSC no. {{ t.sfscNo }}</span>}
                                </div>
                                <span>ABW</span>
                                <div>
                                    <strong>{{ h.abwG != null ? (h.abwG | num: 2) + ' g' : '—' }}</strong>
                                    @if (h.abwSampleWeightG && h.abwSamplePieces) { <span class="fpms-small"> ({{ h.abwSampleWeightG / 1000 | num: 2 }} kg ÷ {{ h.abwSamplePieces | num: 0 }} pcs)</span> }
                                </div>
                            </div>
                            <div class="fpms-lot-box">
                                <span>Lot code</span>
                                <strong>{{ h.lotCode }}</strong>
                            </div>
                        </div>

                        @if (h.crates.length) {
                            <fpms-crate-grid [crates]="gridCrates()"></fpms-crate-grid>
                        } @else {
                            <p class="fpms-small fpms-muted">Weighed as a total only; no container tally was recorded.</p>
                        }

                        <div class="fpms-receipt-totals">
                            <div class="fpms-doc-fields">
                                <span>Total kilos</span>
                                <div><strong>{{ h.totalKg | num: 2 }} kg</strong></div>
                                @for (d of h.disposals ?? []; track $index) {
                                    <span>Not sold</span>
                                    <div>{{ d.kg | num: 2 }} kg · {{ d.reason | label: DisposalReasons }}{{ d.note ? ' (' + d.note + ')' : '' }}</div>
                                }
                            </div>
                        </div>

                        <div class="fpms-grid-row fpms-space-top-7 fpms-space-bottom-3 fpms-small fpms-doc-signs">
                            <div class="fpms-col-6"><div class="fpms-sign">Weighed by</div></div>
                            <div class="fpms-col-6"><div class="fpms-sign">Checked by (farm)</div></div>
                        </div>
                        <p class="fpms-small fpms-align-center fpms-muted fpms-no-bottom">Tally sheet for the farm's records. Each customer's sheet is printed from their sale.</p>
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
        this.setPageTitle(this.t ? `Tally sheet ${this.t.harvest.pondCode} · ${this.t.harvest.cycleCode}` : null);
    }

    readonly DisposalReasons = DisposalReasons;

    gridCrates(): GridCrate[] {
        return (this.h?.crates ?? []).map((c: any) => ({ crateNo: c.crateNo, kg: c.kg, tareKg: c.tareKg, containerName: c.containerName ?? null }));
    }

}
