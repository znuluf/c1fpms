import { Component, OnInit } from '@angular/core';
import { batchName } from '@shared/fpms/labels';
import { FpmsPage } from '@shared/fpms/fpms-page';
import { CrateGridComponent } from '@shared/fpms/crate-grid.component';
import { printPage } from '@shared/fpms/print-page';
import { FPMS_IMPORTS } from '../shared-imports';

/**
 * A blank harvest tally sheet to fill in by hand at the pond (DEC-86): the farm's letterhead, lines for the pond, date
 * and ABW sample, the crate tally laid out like the farm's paper sheet (DEC-228: crate no. and weight, 30 rows by 7 pairs,
 * a total under each column), the total kilos, and lines to sign. Like the recorded farm tally (DEC-231) it has no
 * customer or price: those are on each sale. It fits one A4 sheet (DEC-233). The
 * weights are typed into the harvest's crate tally afterwards, in the same order.
 */
@Component({
    standalone: true,
    imports: [...FPMS_IMPORTS, CrateGridComponent],
    template: `
        <fpms-page-header title="Blank harvest tally sheet" subtitle="Print it, write each container's weight in its box at the pond, then type the weights into the harvest's tally in the same order." backLink="/app/harvests" backLabel="Harvests">
            <button class="fpms-button fpms-button-primary" (click)="print()"><i class="fas fa-print fpms-icon-gap"></i>Print</button>
        </fpms-page-header>
        <section class="fpms-page">
            <div class="fpms-page-inner">
                <div class="fpms-panel no-print">
                    <div class="fpms-panel-body">
                        <div class="fpms-grid-row fpms-align-end-items">
                            <div class="fpms-field fpms-col-md-6 fpms-space-bottom-md-0">
                                <label for="pond">Pond</label>
                                <fpms-select inputId="pond" [(ngModel)]="pond" [options]="ponds | options: pondTag : { value: pondTag, lead: [{ value: '', label: 'Blank (write in)' }] }" />
                            </div>
                            <div class="fpms-field fpms-col-md-6 fpms-no-bottom">
                                <label for="boxes">Number of containers</label>
                                <select id="boxes" class="fpms-control" [(ngModel)]="boxes">
                                    <option [ngValue]="210">210 (one page)</option>
                                    <option [ngValue]="420">420 (two pages)</option>
                                </select>
                            </div>
                        </div>
                    </div>
                </div>

                <div class="fpms-paper fpms-print-doc fpms-doc is-tally">
                    <div class="fpms-doc-head">
                        <div>
                            <div class="fpms-doc-farm">{{ session.tenant?.name }}</div>
                            @if (session.tenant?.farmId) { <div class="fpms-small">Farm ID {{ session.tenant?.farmId }}</div> }
                            <div class="fpms-small">Fill in at the pond; enter into FPMS afterwards</div>
                        </div>
                        <div class="fpms-align-end">
                            <div class="fpms-doc-title">HARVEST TALLY SHEET</div>
                            <div class="fpms-small">Sheet no. <span class="fpms-blank short"></span></div>
                        </div>
                    </div>
                    <div class="fpms-doc-meta">
                        <div class="fpms-doc-fields">
                            <span>Batch (pond · cycle)</span>
                            <div [class.blank]="!pond"><strong>{{ pond }}</strong></div>
                            <span>Date and time</span>
                            <div class="blank"></div>
                        </div>
                        <div class="fpms-doc-fields fpms-blank-checks">
                            <span>Harvest</span>
                            <div>☐ Partial &nbsp; ☐ Final &nbsp; ☐ Emergency</div>
                            <span>ABW sample</span>
                            <div><span class="fpms-blank short"></span> g ÷ <span class="fpms-blank short"></span> pcs = <span class="fpms-blank short"></span> g</div>
                        </div>
                    </div>

                    <fpms-crate-grid
                        [blank]="boxes"
                        containerLabel="Container"></fpms-crate-grid>

                    <div class="fpms-doc-fields fpms-space-bottom-3 fpms-space-top-2" style="max-width: 30rem">
                        <span>Total kilos</span>
                        <div class="blank"></div>
                    </div>

                    <div class="fpms-grid-row fpms-space-top-5 fpms-space-bottom-3 fpms-small fpms-doc-signs">
                        <div class="fpms-col-6"><div class="fpms-sign">Weighed by</div></div>
                        <div class="fpms-col-6"><div class="fpms-sign">Checked by (farm)</div></div>
                    </div>
                    <p class="fpms-small fpms-align-center fpms-muted fpms-no-bottom">Tally sheet for the farm's records. Each customer's sheet is printed from their sale.</p>
                </div>
            </div>
        </section>
    `,
})
export class BlankTallyComponent extends FpmsPage implements OnInit {
    /** DEC-224, DEC-252: a pond and its cycle, as written on the sheet. */
    readonly pondTag = (p: any): string => batchName(p.pondCode, p.currentBatchCode);
    ponds: any[] = [];
    pond = '';
    boxes = 210;
    protected readonly page = printPage('fpms-blank-tally-page', 'Harvest tally sheet');

    async ngOnInit(): Promise<void> {
        this.page(`${this.session.tenant?.name ?? ''} · Harvest tally sheet`);
        // Without access to ponds the line stays blank to write in. The empty weight is written on the sheet (DEC-236).
        const ponds = await this.api.get<any[]>('Pond', 'GetAll').catch(() => []);
        this.ponds = (ponds ?? []).filter((p) => p.manualStatus !== 3);
        this.pond = this.query('pond') ?? '';
    }
}
