import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { FPMS_IMPORTS } from '../shared-imports';
import { ChartComponent, ChartSpec } from '@shared/fpms/chart.component';

/**
 * Compare cycles (DEC-200): every cycle side by side, in stocking order, with the farm's median of its finished cycles.
 * Growth aligned by day of culture, FCR and survival, and the price against the input cost per kg. A running cycle
 * is marked Provisional and left out of the median.
 */
@Component({
    selector: 'fpms-cycle-compare',
    standalone: true,
    imports: [...FPMS_IMPORTS, ChartComponent],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        @let c = data();
        @let m = c.median;
        <section class="fpms-panel fpms-table-card" aria-labelledby="cc-h">
            <div class="fpms-table-card-head">
                <h2 id="cc-h" class="fpms-table-card-title">{{ c.cycles.length }} {{ c.cycles.length === 1 ? 'cycle' : 'cycles' }} compared</h2>
                <p class="fpms-table-card-sub">Oldest first. The median row is the middle value of the finished cycles. A cycle still in culture shows its figures to date (FCR to date, estimated survival, latest ABW) and is left out of the median.</p>
            </div>
            <div class="fpms-table-card-body">
                @if (!c.cycles.length) {
                    <fpms-empty text="No cycle stocked yet." icon="fas fa-seedling"></fpms-empty>
                } @else {
                    <div class="fpms-table-scroll">
                        <table class="fpms-data-table fpms-table-compact fpms-no-bottom fpms-table-cards">
                            <thead>
                                <tr>
                                    <th scope="col">Cycle</th><th scope="col" class="fpms-align-end">Days</th><th scope="col" class="fpms-align-end">Density</th>
                                    <th scope="col" class="fpms-align-end">Harvested</th><th scope="col" class="fpms-align-end">Survival</th><th scope="col" class="fpms-align-end">FCR</th>
                                    <th scope="col" class="fpms-align-end">Final ABW</th><th scope="col" class="fpms-align-end">Margin</th><th scope="col" class="fpms-align-end">Price vs input cost per kg</th>
                                </tr>
                            </thead>
                            <tbody>
                                @for (x of c.cycles; track x.cycleId) {
                                    <tr>
                                        <td data-label="Cycle">
                                            <strong [title]="x.hatcheryName">{{ x.cycleCode }}</strong>
                                            @if (x.isProvisional) { <fpms-badge text="In culture" tone="info"></fpms-badge> }
                                            <div class="fpms-small fpms-muted">Stocked {{ x.stockingDate | farmDate }} · {{ x.pondCount }} {{ x.pondCount === 1 ? 'pond' : 'ponds' }}{{ x.isProvisional ? ' · figures to date' : '' }}</div>
                                            @for (n of notes(x); track n.text) {
                                                <div class="fpms-small fpms-weight-bold" [class.fpms-success]="n.good" [class.fpms-warning-text]="!n.good"><i class="fas fpms-icon-gap" [class.fa-star]="n.good" [class.fa-exclamation-triangle]="!n.good" aria-hidden="true"></i>{{ n.text }}</div>
                                            }
                                        </td>
                                        <td data-label="Days" class="fpms-align-end">{{ x.cultureDays ?? '—' }}</td>
                                        <td data-label="Density" class="fpms-align-end fpms-nowrap">{{ x.densityPerM2 | num: 1 }} PL/m²</td>
                                        <td data-label="Harvested" class="fpms-align-end fpms-nowrap">{{ x.harvestKg | harvestWeight }}<div class="fpms-small fpms-muted">{{ x.kgPerM2 | num: 2 }} kg/m²{{ x.isProvisional ? ' so far' : '' }}</div></td>
                                        <td data-label="Survival" class="fpms-align-end">{{ x.survivalPct != null ? (x.survivalPct | num: 1) + '%' : '—' }}</td>
                                        <td data-label="FCR" class="fpms-align-end">{{ x.fcr | num: 2 }}</td>
                                        <td data-label="Final ABW" class="fpms-align-end">{{ x.finalAbwG != null ? (x.finalAbwG | num: 1) + ' g' : '—' }}</td>
                                        <td data-label="Margin" class="fpms-align-end fpms-nowrap">
                                            @if (x.isProvisional) { <span class="fpms-muted">When it closes</span> }
                                            @else { <span [class.fpms-danger]="x.margin < 0">{{ x.margin | php }}</span><div class="fpms-small fpms-muted">{{ x.marginPct | num: 1 }}% of sales</div> }
                                        </td>
                                        <td data-label="Price vs input cost per kg" class="fpms-align-end fpms-nowrap">{{ x.isProvisional ? '—' : (x.avgPricePerKg | php) + ' vs ' + (x.costPerKg | php) }}</td>
                                    </tr>
                                }
                            </tbody>
                            @if (m) {
                                <tfoot>
                                    <tr class="fpms-weight-bold">
                                        <th scope="row">Median of finished cycles</th>
                                        <td class="fpms-align-end">{{ m.cultureDays ?? '—' }}</td>
                                        <td></td>
                                        <td class="fpms-align-end">{{ m.kgPerM2 | num: 2 }} kg/m²</td>
                                        <td class="fpms-align-end">{{ m.survivalPct | num: 1 }}%</td>
                                        <td class="fpms-align-end">{{ m.fcr | num: 2 }}</td>
                                        <td class="fpms-align-end">{{ m.finalAbwG | num: 1 }} g</td>
                                        <td class="fpms-align-end">{{ m.marginPct | num: 1 }}%</td>
                                        <td class="fpms-align-end">{{ m.avgPricePerKg | php }} vs {{ m.costPerKg | php }}</td>
                                    </tr>
                                </tfoot>
                            }
                        </table>
                    </div>
                }
            </div>
        </section>

        @if (c.cycles.length) {
            <section class="fpms-panel fpms-table-card" aria-labelledby="cc-ch-h">
                <div class="fpms-table-card-head"><h2 id="cc-ch-h" class="fpms-table-card-title">Cycles side by side</h2></div>
                <div class="fpms-table-card-body fpms-padding-inline-3 fpms-space-y-2">
                    <div class="fpms-cr-charts">
                        <fpms-chart caption="Growth by day of culture" [spec]="growthChart()" [summary]="growthSummary()"></fpms-chart>
                        <fpms-chart caption="FCR and survival, finished cycles" [spec]="fcrChart()" [summary]="fcrSummary()"></fpms-chart>
                    </div>
                    <fpms-chart caption="Average price and input cost per kg, finished cycles" [spec]="priceChart()" [summary]="priceSummary()" [height]="220"></fpms-chart>
                    <p class="fpms-small fpms-muted fpms-no-bottom">Input cost is fry, feed and other stock used. Electricity, fuel, wages and other farm expenses are not recorded here.</p>
                </div>
            </section>
        }
    `,
})
export class CycleCompareComponent {
    readonly data = input.required<any>();

    private static readonly tones = ['blue', 'amber-deep', 'green-deep', 'ink-2', 'blue-deep', 'red'] as const;

    private readonly done = computed(() => (this.data().cycles as any[]).filter((x) => !x.isProvisional && x.fcr != null));

    notes(x: any): { text: string; good: boolean }[] {
        const done = this.done();
        if (done.length < 3 || x.isProvisional) {
            return [];
        }
        const out: { text: string; good: boolean }[] = [];
        if (done.reduce((m, y) => (y.fcr < m.fcr ? y : m)) === x) out.push({ text: 'Best FCR', good: true });
        if (done.reduce((m, y) => ((y.marginPct ?? -1e9) > (m.marginPct ?? -1e9) ? y : m)) === x) out.push({ text: 'Best margin', good: true });
        if (done.reduce((m, y) => (y.fcr > m.fcr ? y : m)) === x) out.push({ text: 'Highest FCR', good: false });
        if (done.reduce((m, y) => ((y.survivalPct ?? 1e9) < (m.survivalPct ?? 1e9) ? y : m)) === x) out.push({ text: 'Lowest survival', good: false });
        return out;
    }

    readonly growthChart = computed<ChartSpec>(() => {
        const cycles = this.data().cycles as any[];
        const docs = [...new Set(cycles.flatMap((c) => c.abwCurve.map((p: any) => p.doc)))].sort((a, b) => a - b);
        return {
            labels: docs.map((d) => `DOC ${d}`),
            series: cycles.map((c, i) => ({
                label: c.cycleCode,
                tone: CycleCompareComponent.tones[i % CycleCompareComponent.tones.length],
                dashed: c.isProvisional || i >= CycleCompareComponent.tones.length,
                data: docs.map((d) => c.abwCurve.find((p: any) => p.doc === d)?.value ?? null),
            })),
            yTitle: 'ABW (g)',
            xTitle: 'Day of culture',
            decimals: 1,
        };
    });

    readonly growthSummary = computed(() => {
        const cycles = (this.data().cycles as any[]).filter((c) => c.abwCurve.length);
        const at = (c: any, d: number) => c.abwCurve.find((p: any) => p.doc === d)?.value;
        const withSixty = cycles.filter((c) => at(c, 60) != null);
        if (!withSixty.length) {
            return 'Average ABW of each cycle\'s ponds, read along their growth samples.';
        }
        const top = withSixty.reduce((m, c) => (at(c, 60) > at(m, 60) ? c : m));
        const low = withSixty.reduce((m, c) => (at(c, 60) < at(m, 60) ? c : m));
        return `At DOC 60, ${top.cycleCode} was largest at ${at(top, 60)} g and ${low.cycleCode} smallest at ${at(low, 60)} g.`;
    });

    readonly fcrChart = computed<ChartSpec>(() => {
        const cycles = this.done();
        return {
            labels: cycles.map((c) => c.cycleCode),
            series: [
                { label: 'FCR', tone: 'blue', kind: 'bar', data: cycles.map((c) => c.fcr) },
                { label: 'Survival (%)', tone: 'green-deep', axis: 'y2', data: cycles.map((c) => c.survivalPct) },
            ],
            yTitle: 'FCR',
            y2Title: 'Survival (%)',
            decimals: 2,
        };
    });

    readonly fcrSummary = computed(() => {
        const done = this.done();
        if (!done.length) {
            return 'No finished cycle yet.';
        }
        const best = done.reduce((m, c) => (c.fcr < m.fcr ? c : m));
        const worst = done.reduce((m, c) => (c.fcr > m.fcr ? c : m));
        return `Of the finished cycles, ${best.cycleCode} used the least feed per kg (FCR ${best.fcr}, survival ${best.survivalPct}%) and ${worst.cycleCode} the most (FCR ${worst.fcr}, survival ${worst.survivalPct}%).`;
    });

    readonly priceChart = computed<ChartSpec>(() => {
        const cycles = this.done();
        return {
            labels: cycles.map((c) => c.cycleCode),
            series: [
                { label: 'Average price per kg (₱)', tone: 'green-deep', kind: 'bar', data: cycles.map((c) => c.avgPricePerKg) },
                { label: 'Input cost per kg (₱)', tone: 'muted', kind: 'bar', data: cycles.map((c) => c.costPerKg) },
            ],
            yTitle: '₱ per kg',
            decimals: 2,
        };
    });

    readonly priceSummary = computed(() => {
        const done = this.done().filter((c) => c.avgPricePerKg != null && c.costPerKg != null);
        if (!done.length) {
            return '';
        }
        const best = done.reduce((m, c) => (c.avgPricePerKg - c.costPerKg > m.avgPricePerKg - m.costPerKg ? c : m));
        const gap = Math.round(best.avgPricePerKg - best.costPerKg);
        return `The widest gap between price and input cost was ${best.cycleCode}: ₱${gap} a kg.`;
    });
}
