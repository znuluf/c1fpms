import { Component, OnInit } from '@angular/core';
import { FpmsPage } from '@shared/fpms/fpms-page';
import { summarizeContainers } from '@shared/fpms/crates';
import { CrateGridComponent, GridCrate } from '@shared/fpms/crate-grid.component';
import { numberBoxes } from '@shared/fpms/boxes';
import { printPage } from '@shared/fpms/print-page';
import { FPMS_IMPORTS } from '../shared-imports';

/**
 * The customer's harvest tally sheet (DEC-86): the farm's tally sheet cut down to one sale, so the customer takes away proof of
 * their own load and nothing of another customer's. One sheet per harvest the sale took from (usually one): the customer as the
 * customer, the lot code, only the containers on this sale, the kilos, price and amount, and lines to sign. A price on
 * base grams also shows the agreed terms (base price at the base grams, the step per gram above) and the ABW it was worked
 * from, so the customer can check the price.
 *
 * A sale handed over in boxes (DEC-228) gets a numbered box tally instead of the harvest's crates: the customer receives the
 * boxes, and the crates stay on the farm's harvest tally sheet. Boxes are the receipt's, not one harvest's, so on the rare
 * sale from several harvests they are tallied on the last sheet.
 */
@Component({
    standalone: true,
    imports: [...FPMS_IMPORTS, CrateGridComponent],
    template: `
        <fpms-page-header title="Customer's tally sheet" [subtitle]="s ? s.customerName + ' · ' + s.dispatchReceiptNo : ''" [backLink]="s ? ['/app/sales', s.id] : '/app/sales'" backLabel="Dispatch receipt">
            @if (s) {
                <button class="fpms-button fpms-button-primary" (click)="print()"><i class="fas fa-print fpms-icon-gap"></i>Print</button>
            }
        </fpms-page-header>
        <section class="fpms-page">
            <div class="fpms-page-inner">
                @if (!s) {
                    <fpms-loading></fpms-loading>
                } @else {
                    @for (g of sheets; track g.harvestId; let lastSheet = $last) {
                        <div class="fpms-paper fpms-print-doc fpms-doc is-tally">
                            <div class="fpms-doc-head">
                                <div>
                                    <div class="fpms-doc-farm">{{ s.farmName }}</div>
                                    <div class="fpms-small">{{ s.farmAddress }}</div>
                                    @if (s.farmContact) { <div class="fpms-small">{{ s.farmContact }}</div> }
                                </div>
                                <div class="fpms-align-end">
                                    <div class="fpms-doc-title">HARVEST TALLY SHEET</div>
                                    <div class="fpms-small">Date: <strong>{{ g.harvestedAtUtc | farmDateTime }}</strong></div>
                                    @if (g.harvestType) { <div class="fpms-small">{{ g.harvestType | label: L.HarvestTypes }} harvest</div> }
                                    <div class="fpms-doc-copy">Customer's copy</div>
                                </div>
                            </div>
                            <div class="fpms-doc-meta">
                                <div class="fpms-doc-fields">
                                    <span>Name of customer</span>
                                    <div><strong>{{ s.customerName }}</strong></div>
                                    <span>Address</span>
                                    <div [class.blank]="!s.customerAddress">{{ s.customerAddress }}</div>
                                    <span>Pond · batch</span>
                                    <div><strong>{{ g.pondCode }}</strong> · {{ g.batchCode }}</div>
                                    <span>Dispatch receipt</span>
                                    <div>{{ s.dispatchReceiptNo }} · {{ s.saleDate | farmDate }}</div>
                                </div>
                                <div class="fpms-lot-box">
                                    <span>Lot code</span>
                                    <strong>{{ g.lotCode || '—' }}</strong>
                                </div>
                            </div>

                            @if (g.crates.length) {
                                <fpms-crate-grid [crates]="g.crates" [kind]="g.boxed ? 'box' : 'container'" [heading]="g.boxed ? g.containerInfo.singular + ' tally, kg' : ''"></fpms-crate-grid>
                            } @else if (inBoxes) {
                                <p class="fpms-small fpms-muted">The boxes of dispatch receipt {{ s.dispatchReceiptNo }} are tallied on its last sheet.</p>
                            } @else {
                                <p class="fpms-small fpms-muted">No containers were marked for this sale, so only the kilos sold are listed. Mark them under "Containers for this customer" when editing the sale.</p>
                            }

                            <div class="fpms-doc-summary">
                                <div>
                                    <span>{{ g.boxed ? 'Boxes' : g.containerInfo.heading }}</span>
                                    <strong>{{ g.crates.length || '—' }}</strong>
                                    @if (g.containerInfo.breakdownText) { <small>{{ g.containerInfo.breakdownText }}</small> }
                                </div>
                                <div class="main">
                                    <span>Total kilos</span>
                                    <strong>{{ g.kg | num: 2 }} kg</strong>
                                    @if (g.customerKg !== null) { <small>{{ g.customerKg | num: 2 }} kg on the customer's weighing</small> }
                                </div>
                                <div>
                                    <span>ABW</span>
                                    <strong>{{ g.abwG != null ? (g.abwG | num: 2) + ' g' : '—' }}</strong>
                                </div>
                            </div>

                            <table class="fpms-doc-table">
                                <caption class="fpms-visually-hidden">Kilos, price and amount</caption>
                                <thead>
                                    <tr><th scope="col" class="num">Kg</th><th scope="col" class="num">Price per kilo</th><th scope="col" class="num">Amount</th></tr>
                                </thead>
                                <tbody>
                                    @for (l of g.lines; track l.id) {
                                        <tr>
                                            <td class="num">{{ (l.customerAcceptedKg ?? l.kg) | num: 2 }}</td>
                                            <td class="num">
                                                {{ l.pricePerKg | php }}
                                                @if (l.priceMethod === 2) {
                                                    <div class="working">Agreed: {{ l.basePricePerKg | php }}/kg at {{ l.baseGrams | num: 2 }} g base, + {{ l.stepPerG | php }} per g above; ABW {{ l.priceAbwG | num: 2 }} g</div>
                                                }
                                            </td>
                                            <td class="num">{{ l.amount | php }}</td>
                                        </tr>
                                    }
                                </tbody>
                                <tfoot>
                                    <tr><td class="num">{{ g.paidKg | num: 2 }} kg in total</td><td></td><td class="num">{{ g.amount | php }}</td></tr>
                                </tfoot>
                            </table>
                            @if (g.customerKg !== null) {
                                <p class="fpms-small">Amounts use the customer's weight where one was recorded.</p>
                            }

                            <div class="fpms-grid-row fpms-space-top-7 fpms-space-bottom-3 fpms-small fpms-doc-signs">
                                <div class="fpms-col-4"><div class="fpms-sign">Weighed by</div></div>
                                <div class="fpms-col-4"><div class="fpms-sign">Checked by (farm)</div></div>
                                <div class="fpms-col-4"><div class="fpms-sign">Customer / representative</div></div>
                            </div>
                            <p class="fpms-small fpms-align-center fpms-muted fpms-no-bottom">Tally sheet of dispatch receipt {{ s.dispatchReceiptNo }}, for the customer. Not an official receipt.</p>
                        </div>
                    }
                }
            </div>
        </section>
    `,
})
export class CustomerTallyComponent extends FpmsPage implements OnInit {
    s: any = null;
    sheets: any[] = [];
    /** The sale was handed over in boxes: the customer's tally lists the boxes, not the harvest's crates (DEC-228). */
    inBoxes = false;
    private readonly page = printPage('fpms-customer-tally-page', "Customer's tally sheet");

    ngOnInit(): void {
        this.route.paramMap.subscribe(() => this.init());
    }

    async init(): Promise<void> {
        this.s = await this.api.get<any>('Sale', 'Get', { id: this.param('id') });
        this.inBoxes = !!this.s?.boxes?.length;
        this.sheets = this.buildSheets();
        this.page(this.s ? `${this.s.farmName} · Harvest tally sheet, ${this.s.dispatchReceiptNo}, ${this.s.customerName}` : "Customer's tally sheet");
        this.setPageTitle(this.s ? `Tally sheet ${this.s.dispatchReceiptNo}` : null);
    }

    /** One sheet per harvest the sale took from, with that harvest's lines and the containers on this sale. */
    private buildSheets(): any[] {
        const byHarvest = new Map<string, any[]>();
        for (const l of this.s?.lines ?? []) {
            byHarvest.set(l.harvestId, [...(byHarvest.get(l.harvestId) ?? []), l]);
        }
        const last = Array.from(byHarvest.keys()).pop();
        return Array.from(byHarvest, ([harvestId, lines]) => {
            const first = lines[0];
            const own = (this.s.crates ?? []).filter((c: any) => c.harvestId === harvestId);
            const boxed = this.inBoxes && harvestId === last;
            const crates: GridCrate[] = this.inBoxes
                ? boxed
                    ? numberBoxes(this.s.boxes)
                    : []
                : own.map((c: any) => ({ crateNo: c.crateNo, kg: c.kg, tareKg: c.tareKg, containerName: c.containerName ?? null }));
            const sum = (f: (l: any) => number) => Math.round(lines.reduce((n: number, l: any) => n + (Number(f(l)) || 0), 0) * 1000) / 1000;
            const reweighed = lines.some((l: any) => l.customerAcceptedKg != null);
            return {
                harvestId,
                boxed,
                lotCode: first.lotCode,
                harvestedAtUtc: first.harvestedAtUtc,
                harvestType: first.harvestType,
                abwG: first.harvestAbwG,
                pondCode: first.pondCode,
                batchCode: first.batchCode,
                lines,
                crates,
                containerInfo: summarizeContainers(crates),
                kg: sum((l) => l.kg),
                customerKg: reweighed ? sum((l) => l.customerAcceptedKg ?? l.kg) : null,
                paidKg: sum((l) => l.customerAcceptedKg ?? l.kg),
                amount: sum((l) => l.amount),
            };
        });
    }
}
