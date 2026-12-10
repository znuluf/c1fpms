import { Component, OnInit } from '@angular/core';
import { FpmsPage } from '@shared/fpms/fpms-page';
import { CrateGridComponent } from '@shared/fpms/crate-grid.component';
import { printPage } from '@shared/fpms/print-page';
import { FPMS_IMPORTS } from '../shared-imports';

/**
 * A blank harvest tally sheet to fill in by hand at the pond (DEC-86): the farm's letterhead, lines for the customer,
 * pond, date and ABW sample, the crate tally laid out like the farm's paper sheet (DEC-228: crate no. and weight, 30 rows
 * by 7 pairs, a total under each column), the price, and lines to sign. The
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
                            <div class="fpms-field fpms-col-md-4 fpms-space-bottom-md-0">
                                <label for="pond">Pond</label>
                                <fpms-select inputId="pond" [(ngModel)]="pond" [options]="ponds | options: pondTag : { value: pondTag, lead: [{ value: '', label: 'Blank (write in)' }] }" />
                            </div>
                            <div class="fpms-field fpms-col-md-4 fpms-space-bottom-md-0">
                                <label for="ctype">Container</label>
                                <select id="ctype" class="fpms-control" [(ngModel)]="containerId">
                                    <option value="">Crate (default)</option>
                                    @for (c of containers; track c.id) {
                                        <option [value]="c.id">{{ c.name }}{{ c.tareKg ? ' (' + c.tareKg + ' kg empty)' : '' }}</option>
                                    }
                                </select>
                            </div>
                            <div class="fpms-field fpms-col-md-4 fpms-no-bottom">
                                <label for="boxes">Number of {{ selectedContainerName() || 'containers' }}</label>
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
                            <span>Name of customer</span>
                            <div class="blank"></div>
                            <span>Address</span>
                            <div class="blank"></div>
                            <span>Pond · batch</span>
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
                        [containerLabel]="selectedContainerName()"
                        [emptyWeightKg]="selectedContainerTare()"></fpms-crate-grid>

                    <div class="fpms-doc-fields fpms-space-bottom-3 fpms-space-top-2" style="max-width: 30rem">
                        <span>Total kilos</span>
                        <div class="blank"></div>
                        <span>Price per kilo</span>
                        <div class="blank"></div>
                        <span>Total amount</span>
                        <div class="blank"></div>
                    </div>

                    <div class="fpms-grid-row fpms-space-top-7 fpms-space-bottom-3 fpms-small fpms-doc-signs">
                        <div class="fpms-col-4"><div class="fpms-sign">Weighed by</div></div>
                        <div class="fpms-col-4"><div class="fpms-sign">Checked by (farm)</div></div>
                        <div class="fpms-col-4"><div class="fpms-sign">Customer / representative</div></div>
                    </div>
                    <p class="fpms-small fpms-align-center fpms-muted fpms-no-bottom">Tally sheet for the farm's records; not an official receipt.</p>
                </div>
            </div>
        </section>
    `,
})
export class BlankTallyComponent extends FpmsPage implements OnInit {
    /** DEC-224: a pond and its batch, as written on the sheet. */
    readonly pondTag = (p: any): string => p.pondCode + (p.currentBatchCode ? ' · ' + p.currentBatchCode : '');
    ponds: any[] = [];
    containers: any[] = [];
    pond = '';
    containerId = '';
    boxes = 210;
    protected readonly page = printPage('fpms-blank-tally-page', 'Harvest tally sheet');

    selectedContainerName(): string {
        return this.containers.find((c) => c.id === this.containerId)?.name ?? '';
    }

    selectedContainerTare(): number | null {
        const t = this.containers.find((c) => c.id === this.containerId)?.tareKg;
        return t != null && Number(t) > 0 ? Number(t) : null;
    }

    async ngOnInit(): Promise<void> {
        this.page(`${this.session.tenant?.name ?? ''} · Harvest tally sheet`);
        // Without access to ponds or container types the lines stay blank/default to write in.
        const [ponds, containers] = await Promise.all([
            this.api.get<any[]>('Pond', 'GetAll').catch(() => []),
            this.api.get<any[]>('ContainerType', 'GetAll').catch(() => []),
        ]);
        this.ponds = (ponds ?? []).filter((p) => p.manualStatus !== 3);
        this.containers = (containers ?? []).filter((c) => c.isActive);
        const def = this.containers.find((c) => c.isDefault);
        if (def) {
            this.containerId = def.id;
        }
        this.pond = this.query('pond') ?? '';
    }
}
