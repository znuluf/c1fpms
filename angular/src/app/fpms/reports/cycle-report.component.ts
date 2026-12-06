import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core';
import { FPMS_IMPORTS } from '../shared-imports';
import { ChartComponent, ChartSpec } from '@shared/fpms/chart.component';
import { PagerState } from '@shared/fpms/pager';
import * as L from '@shared/fpms/labels';

type Better = 'higher' | 'lower';

/**
 * The Cycle report (DEC-200): one cycle from stocking to the last sale, worked out from the farm's records. The summary
 * compares the cycle with the farm's usual results (medians of its earlier finished pond batches), then the ponds,
 * growth and feed, water, health, record keeping against each pond's culture plan, harvest and sales, finance and the
 * compliance record. Presentational: the Reports page loads the figures.
 */
@Component({
    selector: 'fpms-cycle-report',
    standalone: true,
    imports: [...FPMS_IMPORTS, ChartComponent],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        @let a = an();
        @let u = a.farmUsual;
        <section class="fpms-panel fpms-table-card" aria-labelledby="cr-sum-h">
            <div class="fpms-table-card-head">
                <h2 id="cr-sum-h" class="fpms-table-card-title">Cycle {{ a.cycleCode }}</h2>
                <p class="fpms-table-card-sub">
                    {{ a.hatcheryName || 'Hatchery not recorded' }} · stocked {{ a.stockingDate | farmDate }}{{ a.endDate ? ' · last harvest ' + (a.endDate | farmDate) : '' }} ·
                    <fpms-badge [text]="a.isProvisional ? 'Provisional' : 'Closed'" [tone]="a.isProvisional ? 'warning' : 'success'"></fpms-badge>
                </p>
            </div>
            <div class="fpms-table-card-body fpms-padding-inline-3 fpms-space-y-2">
                <div class="fpms-cr-figures">
                    @for (f of figures(); track f.label) {
                        <div class="fpms-cr-figure">
                            <span class="l">{{ f.label }}</span>
                            <span class="v">{{ f.value }}</span>
                            @if (f.note) {
                                <span class="s" [class.fpms-success]="f.tone === 'better'" [class.fpms-warning-text]="f.tone === 'worse'">
                                    @if (f.tone === 'better') { <i class="fas fa-arrow-up fpms-icon-gap" aria-hidden="true"></i> }
                                    @if (f.tone === 'worse') { <i class="fas fa-arrow-down fpms-icon-gap" aria-hidden="true"></i> }
                                    {{ f.note }}
                                </span>
                            }
                        </div>
                    }
                </div>
                <p class="fpms-small fpms-muted fpms-no-bottom">
                    {{ a.pondCount }} {{ a.pondCount === 1 ? 'pond' : 'ponds' }} · {{ a.areaM2 | num: 0 }} m² · {{ a.plStocked | num: 0 }} PL stocked.
                    @if (u.batchCount) { "Farm usual" is the median of the farm's {{ u.batchCount }} earlier finished pond {{ u.batchCount === 1 ? 'batch' : 'batches' }}. }
                    @else { No earlier finished batch to compare with yet. }
                    @if (a.isProvisional) { Figures are to date and change until the cycle closes. }
                </p>
            </div>
        </section>

        <section class="fpms-panel fpms-table-card" aria-labelledby="cr-ponds-h">
            <div class="fpms-table-card-head"><h2 id="cr-ponds-h" class="fpms-table-card-title">Ponds compared</h2><p class="fpms-table-card-sub">Each pond's results in this cycle.</p></div>
            <div class="fpms-table-card-body">
                <div class="fpms-table-scroll">
                    <table class="fpms-data-table fpms-table-hover fpms-table-compact fpms-no-bottom fpms-table-cards">
                        <thead>
                            <tr>
                                <th scope="col" fpmsSort="pondCode" [pager]="pondPager" (sorted)="tick()">Pond</th>
                                <th scope="col" class="fpms-align-end" fpmsSort="densityPerM2" [pager]="pondPager" (sorted)="tick()">Density</th>
                                <th scope="col" class="fpms-align-end" fpmsSort="finalAbwG" [pager]="pondPager" (sorted)="tick()">Final ABW</th>
                                <th scope="col" class="fpms-align-end" fpmsSort="survivalPct" [pager]="pondPager" (sorted)="tick()">Survival</th>
                                <th scope="col" class="fpms-align-end" fpmsSort="fcr" [pager]="pondPager" (sorted)="tick()">FCR</th>
                                <th scope="col" class="fpms-align-end" fpmsSort="kgPerM2" [pager]="pondPager" (sorted)="tick()">Harvest kg/m²</th>
                                <th scope="col" class="fpms-align-end" fpmsSort="feedKg" [pager]="pondPager" (sorted)="tick()">Feed used</th>
                                <th scope="col" class="fpms-align-end" fpmsSort="margin" [pager]="pondPager" (sorted)="tick()">Margin</th>
                            </tr>
                        </thead>
                        <tbody>
                            @for (b of sortedPonds(); track b.batchId) {
                                <tr [fpmsRowNavigation]="['/app/production/batches', b.batchId]">
                                    <td data-label="Pond">
                                        <a [routerLink]="['/app/production/batches', b.batchId]"><strong>{{ b.pondCode }}</strong></a> · {{ b.areaM2 | num: 0 }} m²
                                        @for (n of pondNotes(b); track n.text) {
                                            <div class="fpms-small fpms-weight-bold" [class.fpms-success]="n.good" [class.fpms-warning-text]="!n.good">
                                                <i class="fas fpms-icon-gap" [class.fa-star]="n.good" [class.fa-exclamation-triangle]="!n.good" aria-hidden="true"></i>{{ n.text }}
                                            </div>
                                        }
                                    </td>
                                    <td data-label="Density" class="fpms-align-end fpms-nowrap">{{ b.densityPerM2 != null ? (b.densityPerM2 | num: 1) + ' PL/m²' : '—' }}</td>
                                    <td data-label="Final ABW" class="fpms-align-end">{{ b.finalAbwG != null ? (b.finalAbwG | num: 1) + ' g' : '—' }}</td>
                                    <td data-label="Survival" class="fpms-align-end">{{ b.survivalPct != null ? (b.survivalPct | num: 1) + '%' : '—' }}</td>
                                    <td data-label="FCR" class="fpms-align-end">{{ b.fcr | num: 2 }}</td>
                                    <td data-label="Harvest kg/m²" class="fpms-align-end">{{ b.kgPerM2 | num: 2 }}</td>
                                    <td data-label="Feed used" class="fpms-align-end">{{ b.feedKg | num: 0 }} kg</td>
                                    <td data-label="Margin" class="fpms-align-end" [class.fpms-danger]="b.margin < 0">{{ b.margin | php }}</td>
                                </tr>
                            }
                        </tbody>
                    </table>
                </div>
            </div>
        </section>

        <section class="fpms-panel fpms-table-card" aria-labelledby="cr-growth-h">
            <div class="fpms-table-card-head"><h2 id="cr-growth-h" class="fpms-table-card-title">Growth and feed</h2></div>
            <div class="fpms-table-card-body fpms-padding-inline-3 fpms-space-y-2">
                <div class="fpms-cr-charts">
                    <fpms-chart caption="ABW by day of culture" [spec]="abwChart()" [summary]="abwSummary()"></fpms-chart>
                    <fpms-chart caption="Feed per day and tray leftover, by week" [spec]="feedChart()" [summary]="feedSummary()"></fpms-chart>
                </div>
            </div>
        </section>

        <div class="fpms-cr-pair">
            <section class="fpms-panel fpms-table-card" aria-labelledby="cr-water-h">
                <div class="fpms-table-card-head"><h2 id="cr-water-h" class="fpms-table-card-title">Water</h2><p class="fpms-table-card-sub">Readings within the farm's range, all ponds.</p></div>
                <div class="fpms-table-card-body fpms-padding-inline-3 fpms-space-y-2">
                    @for (w of a.water; track w.code) {
                        <div class="fpms-cr-meter-row">
                            <div class="fpms-cr-meter-label">
                                <span>{{ w.name }}</span>
                                <span><strong>{{ w.inRangePct | num: 0 }}%</strong> of {{ w.readings }}{{ waterNote(w) }}</span>
                            </div>
                            <div class="fpms-meter" role="img" [attr.aria-label]="w.name + ': ' + w.inRangePct + '% of readings in range'"><span [style.width.%]="w.inRangePct"></span></div>
                        </div>
                    } @empty {
                        <fpms-empty text="No water reading recorded in this cycle." icon="fas fa-tint"></fpms-empty>
                    }
                    @if (hasSwings()) {
                        <h3 class="fpms-section-h fpms-space-top-4">Morning against afternoon</h3>
                        @for (s of a.swings; track s.code) {
                            @if (s.days) {
                                <div class="fpms-cr-meter-label fpms-space-top-2">
                                    <span>{{ s.name }}<span class="fpms-block fpms-small fpms-muted">{{ s.days }} days with both readings</span></span>
                                    <span class="fpms-align-end">
                                        AM {{ s.amAvg | num: 1 }} → PM {{ s.pmAvg | num: 1 }}
                                        @if (s.code === 'PH' && s.swing > 0.5) {
                                            <span class="fpms-block fpms-warning-text fpms-weight-bold"><i class="fas fa-exclamation-triangle fpms-icon-gap" aria-hidden="true"></i>Swing {{ s.swing > 0 ? '+' : '' }}{{ s.swing | num: 2 }} a day</span>
                                        } @else {
                                            <span class="fpms-block fpms-small fpms-muted">Swing {{ s.swing > 0 ? '+' : '' }}{{ s.swing | num: 2 }} {{ s.unit }} a day</span>
                                        }
                                    </span>
                                </div>
                            }
                        }
                        <p class="fpms-small fpms-muted fpms-space-top-2 fpms-no-bottom">A pH swing over 0.5 a day can point to an algae bloom.</p>
                    }
                </div>
            </section>

            <section class="fpms-panel fpms-table-card" aria-labelledby="cr-health-h">
                <div class="fpms-table-card-head"><h2 id="cr-health-h" class="fpms-table-card-title">Health and losses</h2><p class="fpms-table-card-sub">Dead counted, by cause.</p></div>
                <div class="fpms-table-card-body fpms-padding-inline-3 fpms-space-y-2">
                    @for (c of a.mortalityByCause; track c.cause) {
                        <div class="fpms-cr-meter-row">
                            <div class="fpms-cr-meter-label"><span>{{ c.cause | label: L.MortalityCauses }}</span><span><strong>{{ c.count | num: 0 }}</strong> · {{ share(c.count) | num: 0 }}%</span></div>
                            <div class="fpms-meter fpms-meter-neutral" role="img" [attr.aria-label]="(c.cause | label: L.MortalityCauses) + ': ' + share(c.count) + '% of counted dead'"><span [style.width.%]="share(c.count)"></span></div>
                        </div>
                    } @empty {
                        <fpms-empty text="No mortality recorded in this cycle." icon="fas fa-check"></fpms-empty>
                    }
                    @if (comp()) {
                        <div class="fpms-space-top-3">
                            @for (m of highMortality(); track m.logId) {
                                <a class="fpms-recent-row fpms-padding-inline-0" [routerLink]="['/app/logbook', m.logId]"><span><strong>{{ m.pondCode }}</strong> · high mortality<span class="fpms-block fpms-muted fpms-small">{{ m.cause | label: L.MortalityCauses }}{{ m.causeDetail ? ': ' + m.causeDetail : '' }} · {{ m.observedAtUtc | farmDate }}</span></span><span>{{ m.count | num: 0 }} dead</span></a>
                            }
                            @for (c of treatments(); track c.logId) {
                                <a class="fpms-recent-row fpms-padding-inline-0" [routerLink]="['/app/logbook', c.logId]"><span><strong>{{ c.pondCode }}</strong> · {{ c.products || 'Treatment' }}<span class="fpms-block fpms-muted fpms-small">{{ c.reason ? c.reason + ' · ' : '' }}{{ c.observedAtUtc | farmDate }}</span></span>
                                    @if (c.safeHarvestDate) { <span class="fpms-small">Safe to harvest {{ c.safeHarvestDate | farmDate }}</span> }
                                </a>
                            }
                        </div>
                    }
                </div>
            </section>
        </div>

        <section class="fpms-panel fpms-table-card" aria-labelledby="cr-rec-h">
            <div class="fpms-table-card-head"><h2 id="cr-rec-h" class="fpms-table-card-title">Record keeping</h2><p class="fpms-table-card-sub">Against each pond's culture plan, from stocking to the last day records were expected.</p></div>
            <div class="fpms-table-card-body">
                <div class="fpms-table-scroll">
                    <table class="fpms-data-table fpms-table-hover fpms-table-compact fpms-no-bottom fpms-table-cards">
                        <thead>
                            <tr>
                                <th scope="col" fpmsSort="pondCode" [pager]="recPager" (sorted)="tick()">Pond</th>
                                <th scope="col" class="fpms-align-end" fpmsSort="feedRate" [pager]="recPager" (sorted)="tick()">Feedings logged</th>
                                <th scope="col" class="fpms-align-end" fpmsSort="waterRate" [pager]="recPager" (sorted)="tick()">Days with water tests complete</th>
                                <th scope="col" class="fpms-align-end" fpmsSort="trayRate" [pager]="recPager" (sorted)="tick()">Tray checks done</th>
                                <th scope="col" class="fpms-align-end" fpmsSort="daysWithGap" [pager]="recPager" (sorted)="tick()">Days with a gap</th>
                            </tr>
                        </thead>
                        <tbody>
                            @for (b of sortedRecords(); track b.batchId) {
                                @let r = b.records;
                                <tr [fpmsRowNavigation]="['/app/production/batches', b.batchId]">
                                    <td data-label="Pond"><a [routerLink]="['/app/production/batches', b.batchId]"><strong>{{ b.pondCode }}</strong></a></td>
                                    <td data-label="Feedings logged" class="fpms-align-end"><span [class]="rateClass(r.feedingsLogged, r.feedingsExpected)">{{ rate(r.feedingsLogged, r.feedingsExpected) }}</span></td>
                                    <td data-label="Water tests" class="fpms-align-end"><span [class]="rateClass(r.waterDaysComplete, r.waterDays)">{{ rate(r.waterDaysComplete, r.waterDays) }}</span></td>
                                    <td data-label="Tray checks" class="fpms-align-end"><span [class]="rateClass(r.trayChecksDone, r.trayChecksExpected)">{{ r.trayChecksExpected ? rate(r.trayChecksDone, r.trayChecksExpected) : 'Not required' }}</span></td>
                                    <td data-label="Days with a gap" class="fpms-align-end">{{ r.daysWithGap }} of {{ r.days }}</td>
                                </tr>
                            }
                        </tbody>
                    </table>
                </div>
            </div>
        </section>

        <section class="fpms-panel fpms-table-card" aria-labelledby="cr-sales-h">
            <div class="fpms-table-card-head"><h2 id="cr-sales-h" class="fpms-table-card-title">Harvest and sales</h2><p class="fpms-table-card-sub">Where each pond's harvest went.</p></div>
            <div class="fpms-table-card-body">
                <div class="fpms-table-scroll">
                    <table class="fpms-data-table fpms-table-hover fpms-table-compact fpms-no-bottom fpms-table-cards">
                        <thead>
                            <tr>
                                <th scope="col" fpmsSort="pondCode" [pager]="salesPager" (sorted)="tick()">Pond</th>
                                <th scope="col" class="fpms-align-end" fpmsSort="harvestKg" [pager]="salesPager" (sorted)="tick()">Harvested</th>
                                <th scope="col" class="fpms-align-end" fpmsSort="soldKg" [pager]="salesPager" (sorted)="tick()">Sold</th>
                                <th scope="col" class="fpms-align-end" fpmsSort="notSoldKg" [pager]="salesPager" (sorted)="tick()">Not sold</th>
                                <th scope="col" class="fpms-align-end" fpmsSort="unaccountedKg" [pager]="salesPager" (sorted)="tick()">Unaccounted</th>
                                <th scope="col" class="fpms-align-end" fpmsSort="avgPricePerKg" [pager]="salesPager" (sorted)="tick()">Average price</th>
                                <th scope="col">Customers</th>
                            </tr>
                        </thead>
                        <tbody>
                            @for (b of sortedSales(); track b.batchId) {
                                @let s = b.sales;
                                <tr [fpmsRowNavigation]="['/app/production/batches', b.batchId]">
                                    <td data-label="Pond"><a [routerLink]="['/app/production/batches', b.batchId]"><strong>{{ b.pondCode }}</strong></a> · {{ s.harvests }} {{ s.harvests === 1 ? 'harvest' : 'harvests' }}</td>
                                    <td data-label="Harvested" class="fpms-align-end">{{ s.harvestKg | harvestWeight }}</td>
                                    <td data-label="Sold" class="fpms-align-end">{{ s.soldKg | num: 1 }} kg</td>
                                    <td data-label="Not sold" class="fpms-align-end">{{ s.notSoldKg | num: 1 }} kg</td>
                                    <td data-label="Unaccounted" class="fpms-align-end">
                                        @if (s.unaccountedKg > 0) { <span class="fpms-warning-text fpms-weight-bold"><i class="fas fa-exclamation-triangle fpms-icon-gap" aria-hidden="true"></i>{{ s.unaccountedKg | num: 1 }} kg</span> } @else { 0 kg }
                                    </td>
                                    <td data-label="Average price" class="fpms-align-end">{{ s.avgPricePerKg != null ? (s.avgPricePerKg | php) + '/kg' : '—' }}</td>
                                    <td data-label="Customers">{{ s.customers.length > 2 ? s.customers.length + ' customers' : s.customers.join(', ') || '—' }}</td>
                                </tr>
                            }
                        </tbody>
                    </table>
                </div>
            </div>
        </section>

        <section class="fpms-panel fpms-table-card" aria-labelledby="cr-fin-h">
            @let fin = a.finance;
            <div class="fpms-table-card-head"><h2 id="cr-fin-h" class="fpms-table-card-title">Finance for this cycle</h2></div>
            <div class="fpms-table-card-body fpms-padding-inline-3 fpms-space-y-2">
                <div class="fpms-cr-pair">
                    <div>
                        <p class="fpms-weight-bold fpms-no-bottom">Input costs: {{ costTotal() | php }}</p>
                        <div class="fpms-cost-bar fpms-space-top-2" role="img" [attr.aria-label]="costSummary()">
                            @for (c of costs(); track c.label) { <span [class]="'is-' + c.tone" [style.width.%]="c.pct"></span> }
                        </div>
                        @for (c of costs(); track c.label) {
                            <div class="fpms-cr-meter-label fpms-space-top-2"><span><span class="fpms-swatch" [class]="'fpms-swatch is-' + c.tone" aria-hidden="true"></span>{{ c.label }}</span><span>{{ c.value | php }} · {{ c.pct | num: 0 }}%</span></div>
                        }
                    </div>
                    <div class="fpms-cr-figures fpms-cr-figures-2">
                        <div class="fpms-cr-figure"><span class="l">Sales</span><span class="v">{{ fin.revenue | php }}</span></div>
                        <div class="fpms-cr-figure"><span class="l">Margin over input costs</span><span class="v" [class.fpms-danger]="fin.grossMargin < 0">{{ fin.grossMargin | php }}</span>@if (fin.grossMarginPct != null) { <span class="s">{{ fin.grossMarginPct | num: 1 }}% of sales</span> }</div>
                        <div class="fpms-cr-figure"><span class="l">Average price vs input cost</span><span class="v">{{ a.avgPricePerKg | php }} vs {{ fin.costPerKg | php }}</span><span class="s">per kg{{ a.avgPricePerKg != null && fin.costPerKg != null ? ' · ' + ((a.avgPricePerKg - fin.costPerKg) | php) + ' a kg over input cost' : '' }}</span></div>
                        <div class="fpms-cr-figure"><span class="l">Unpaid</span><span class="v">{{ fin.unpaid | php }}</span></div>
                    </div>
                </div>
                <p class="fpms-small fpms-muted fpms-no-bottom">Not profit: electricity, fuel, wages, lease and other farm expenses are not recorded here.</p>
            </div>
        </section>

        @if (comp(); as c) {
            <section class="fpms-panel fpms-table-card" aria-labelledby="cr-comp-h">
                <div class="fpms-table-card-head">
                    <h2 id="cr-comp-h" class="fpms-table-card-title">Compliance record</h2>
                    <p class="fpms-table-card-sub">{{ c.waterQualityExceptions.length }} water-quality {{ c.waterQualityExceptions.length === 1 ? 'exception' : 'exceptions' }} · {{ c.mortalityEvents.length }} mortality {{ c.mortalityEvents.length === 1 ? 'event' : 'events' }} · {{ c.chemicalApplications.length }} {{ c.chemicalApplications.length === 1 ? 'treatment' : 'treatments' }}. The full list prints with the full cycle report.</p>
                </div>
            </section>
        }
    `,
})
export class CycleReportComponent {
    readonly an = input.required<any>();
    readonly perf = input<any>(null);
    readonly comp = input<any>(null);
    readonly L = L;

    readonly pondPager = new PagerState('pondCode asc');
    readonly recPager = new PagerState('pondCode asc');
    readonly salesPager = new PagerState('pondCode asc');
    private readonly sortTick = signal(0);
    private readonly collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });

    tick(): void {
        this.sortTick.update((n) => n + 1);
    }

    private sortBatches(pager: PagerState, getter: (b: any, key: string) => any): any[] {
        this.sortTick();
        const list = [...(this.an()?.batches ?? [])];
        const [key, dir] = pager.sort.split(' ');
        if (!key) return list;
        const sign = dir === 'desc' ? -1 : 1;
        return list.sort((a, b) => {
            const x = getter(a, key);
            const y = getter(b, key);
            if (x == null && y == null) return 0;
            if (x == null) return 1;
            if (y == null) return -1;
            return (typeof x === 'number' && typeof y === 'number' ? x - y : this.collator.compare(String(x), String(y))) * sign;
        });
    }

    readonly sortedPonds = computed(() => this.sortBatches(this.pondPager, (b, k) => b[k]));

    readonly sortedRecords = computed(() =>
        this.sortBatches(this.recPager, (b, k) => {
            const r = b.records ?? {};
            if (k === 'feedRate') return r.feedingsExpected ? r.feedingsLogged / r.feedingsExpected : null;
            if (k === 'waterRate') return r.waterDays ? r.waterDaysComplete / r.waterDays : null;
            if (k === 'trayRate') return r.trayChecksExpected ? r.trayChecksDone / r.trayChecksExpected : null;
            if (k === 'daysWithGap') return r.daysWithGap;
            return b[k];
        })
    );

    readonly sortedSales = computed(() =>
        this.sortBatches(this.salesPager, (b, k) => (k === 'pondCode' ? b.pondCode : b.sales?.[k]))
    );

    private compare(value: number | null | undefined, usual: number | null | undefined, better: Better, fmt: (v: number) => string): { note: string; tone: '' | 'better' | 'worse' } {
        if (value == null || usual == null) {
            return { note: usual != null ? `Farm usual ${fmt(usual)}` : '', tone: '' };
        }
        const diff = value - usual;
        if (Math.abs(diff) < Math.abs(usual) * 0.02) {
            return { note: `About the farm usual ${fmt(usual)}`, tone: '' };
        }
        const good = better === 'higher' ? diff > 0 : diff < 0;
        return { note: `${good ? 'Better than' : 'Worse than'} the usual ${fmt(usual)}`, tone: good ? 'better' : 'worse' };
    }

    readonly figures = computed(() => {
        const a = this.an();
        const u = a.farmUsual ?? {};
        const n = (v: number, d = 1) => Number(v).toLocaleString('en-PH', { maximumFractionDigits: d, minimumFractionDigits: d });
        const kgm2 = this.compare(a.kgPerM2, u.kgPerM2, 'higher', (v) => n(v, 2));
        const surv = this.compare(a.survivalPct, u.survivalPct, 'higher', (v) => n(v) + '%');
        const fcr = this.compare(a.fcr, u.fcr, 'lower', (v) => n(v, 2));
        const abw = this.compare(a.finalAbwG, u.finalAbwG, 'higher', (v) => n(v) + ' g');
        return [
            { label: a.isProvisional ? 'Days of culture so far' : 'Days of culture', value: a.cultureDays ?? '—', note: u.cultureDays != null ? `Farm usual ${u.cultureDays}` : '', tone: '' },
            { label: a.isProvisional ? 'Harvested so far' : 'Harvested', value: `${n(a.harvestKg, 0)} kg`, note: a.kgPerM2 != null ? `${n(a.kgPerM2, 2)} kg/m² · ${kgm2.note.toLowerCase()}` : '', tone: kgm2.tone },
            { label: a.isProvisional ? 'Estimated survival' : 'Survival', value: a.survivalPct != null ? `${n(a.survivalPct)}%` : '—', ...surv },
            { label: a.isProvisional ? 'FCR to date' : 'FCR', value: a.fcr != null ? n(a.fcr, 2) : '—', ...fcr },
            { label: a.isProvisional ? 'ABW now' : 'Final ABW', value: a.finalAbwG != null ? `${n(a.finalAbwG)} g` : '—', ...abw },
            {
                label: 'Margin over input costs',
                value: '₱' + Number(a.finance?.grossMargin ?? 0).toLocaleString('en-PH', { maximumFractionDigits: 0 }),
                note: a.finance?.grossMarginPct != null ? `${n(a.finance.grossMarginPct)}% of sales` : '',
                tone: '',
            },
        ];
    });

    /** The best and weakest pond, named in words (never by colour alone). */
    pondNotes(b: any): { text: string; good: boolean }[] {
        const list = (this.an().batches as any[]).filter((x) => x.fcr != null && x.survivalPct != null);
        if (list.length < 2) {
            return [];
        }
        const notes: { text: string; good: boolean }[] = [];
        const bestFcr = list.reduce((m, x) => (x.fcr < m.fcr ? x : m));
        const worstFcr = list.reduce((m, x) => (x.fcr > m.fcr ? x : m));
        const bestSurv = list.reduce((m, x) => (x.survivalPct > m.survivalPct ? x : m));
        const worstSurv = list.reduce((m, x) => (x.survivalPct < m.survivalPct ? x : m));
        const good = [bestFcr === b ? 'FCR' : '', bestSurv === b ? 'survival' : ''].filter((x) => x);
        const bad = [worstSurv === b ? 'lowest survival' : '', worstFcr === b ? 'highest FCR' : ''].filter((x) => x);
        if (good.length) {
            notes.push({ text: `Best ${good.join(' and ')}`, good: true });
        }
        if (bad.length) {
            notes.push({ text: bad.join(' and ').replace(/^./, (c) => c.toUpperCase()), good: false });
        }
        return notes;
    }

    private static interpolate(points: { doc: number; value: number }[], doc: number): number | null {
        if (!points.length || doc < points[0].doc - 0.5 || doc > points[points.length - 1].doc + 0.5) {
            return doc === 0 ? 0 : null;
        }
        const before = [...points].reverse().find((p) => p.doc <= doc);
        const after = points.find((p) => p.doc >= doc);
        if (!before || !after) {
            return null;
        }
        if (after.doc === before.doc) {
            return before.value;
        }
        return Math.round((before.value + ((after.value - before.value) * (doc - before.doc)) / (after.doc - before.doc)) * 100) / 100;
    }

    private static readonly tones = ['blue', 'amber-deep', 'green-deep', 'ink-2', 'blue-deep', 'red'] as const;

    readonly abwChart = computed<ChartSpec>(() => {
        const a = this.an();
        const maxDoc = Math.max(10, ...a.batches.flatMap((b: any) => b.abw.map((p: any) => p.doc)), ...(a.farmUsual?.abwCurve ?? []).map((p: any) => p.doc));
        const docs: number[] = [];
        for (let d = 0; d <= maxDoc + 9; d += 10) {
            docs.push(Math.min(d, maxDoc));
            if (d >= maxDoc) {
                break;
            }
        }
        const series: any[] = a.batches.map((b: any, i: number) => ({
            label: b.pondCode,
            tone: CycleReportComponent.tones[i % CycleReportComponent.tones.length],
            dashed: i % 2 === 1,
            data: docs.map((d) => CycleReportComponent.interpolate(b.abw, d)),
        }));
        if (a.farmUsual?.abwCurve?.length) {
            series.push({ label: 'Farm usual', tone: 'muted', dashed: true, data: docs.map((d) => (d === 0 ? 0 : CycleReportComponent.interpolate(a.farmUsual.abwCurve, d))) });
        }
        return { labels: docs.map((d) => `DOC ${d}`), series, yTitle: 'ABW (g)', xTitle: 'Day of culture', decimals: 1 };
    });

    readonly abwSummary = computed(() => {
        const a = this.an();
        const last = a.batches
            .map((b: any) => ({ pond: b.pondCode, abw: b.abw.length ? b.abw[b.abw.length - 1].value : null, n: b.abw.length }))
            .filter((x: any) => x.abw != null);
        if (!last.length) {
            return 'No growth sample recorded yet.';
        }
        const top = last.reduce((m: any, x: any) => (x.abw > m.abw ? x : m));
        const low = last.reduce((m: any, x: any) => (x.abw < m.abw ? x : m));
        const samples = last.map((x: any) => x.n).join(', ');
        return `Growth samples per pond: ${samples}. ${top.pond} reached ${top.abw} g at its last sample${top !== low ? `, ${low.pond} ${low.abw} g` : ''}.`;
    });

    readonly feedChart = computed<ChartSpec>(() => {
        const weeks = this.an().weeks as any[];
        const anyTray = weeks.some((w) => w.trayLeftoverPct != null);
        const series: any[] = [{ label: 'Feed per day (kg)', tone: 'blue-soft', kind: 'bar', data: weeks.map((w) => w.feedKgPerDay) }];
        if (anyTray) {
            series.push({ label: 'Tray leftover (%)', tone: 'amber-deep', axis: 'y2', data: weeks.map((w) => w.trayLeftoverPct) });
        }
        return {
            labels: weeks.map((w) => `W${w.week}`),
            series,
            yTitle: 'Feed per day (kg)',
            y2Title: anyTray ? 'Tray leftover (%)' : undefined,
            xTitle: 'Week of culture',
            threshold: anyTray ? { value: 10, label: '10% leftover', axis: 'y2' } : undefined,
            decimals: 1,
        };
    });

    readonly feedSummary = computed(() => {
        const weeks = this.an().weeks as any[];
        if (!weeks.length) {
            return 'No feeding recorded yet.';
        }
        const peak = weeks.reduce((m, w) => (w.feedKgPerDay > m.feedKgPerDay ? w : m));
        const fed = weeks.reduce((n, w) => n + w.feedingsFed, 0);
        const checked = weeks.reduce((n, w) => n + w.traysChecked, 0);
        const high = weeks.filter((w) => w.trayLeftoverPct != null && w.trayLeftoverPct > 10).map((w) => w.week);
        let text = `Feed peaked at ${peak.feedKgPerDay} kg a day in week ${peak.week}.`;
        text += checked ? ` Trays checked on ${checked.toLocaleString()} of ${fed.toLocaleString()} feedings.` : ' Trays were not checked in this cycle.';
        if (high.length) {
            text += ` Leftover passed 10% in week${high.length > 1 ? 's' : ''} ${high.join(', ')}.`;
        }
        return text;
    });

    waterNote(w: any): string {
        const parts: string[] = [];
        if (w.low) {
            parts.push(`${w.low} low${w.lowBeforeNoonPct >= 80 ? ', mostly at dawn' : ''}`);
        }
        if (w.high) {
            parts.push(`${w.high} high`);
        }
        if (parts.length && w.mostOutPond) {
            parts.push(`most in ${w.mostOutPond}`);
        }
        return parts.length ? ` · ${parts.join(', ')}` : '';
    }

    readonly hasSwings = computed(() => (this.an().swings ?? []).some((s: any) => s.days > 0));

    private readonly deadTotal = computed(() => (this.an().mortalityByCause ?? []).reduce((n: number, c: any) => n + c.count, 0));

    share(count: number): number {
        const t = this.deadTotal();
        return t ? Math.round((count * 100) / t) : 0;
    }

    readonly highMortality = computed(() => (this.comp()?.mortalityEvents ?? []).filter((m: any) => m.isHighMortality));
    readonly treatments = computed(() => (this.comp()?.chemicalApplications ?? []).filter((c: any) => c.safeHarvestDate || /otc|oxytet|antibiot|treat/i.test(`${c.products} ${c.reason}`)));

    rate(done: number, of: number): string {
        if (!of) {
            return '—';
        }
        return `${Math.round((done * 100) / of)}% · ${done.toLocaleString()} of ${of.toLocaleString()}`;
    }

    /** Below 90% reads as needing attention: gold text with the figure, never colour alone (the number is there). */
    rateClass(done: number, of: number): string {
        return of && done / of < 0.9 ? 'fpms-warning-text fpms-weight-bold' : '';
    }

    readonly costs = computed(() => {
        const f = this.an().finance ?? {};
        const total = (f.feedCost ?? 0) + (f.fryCost ?? 0) + (f.otherStockCost ?? 0) + (f.preparationCost ?? 0);
        const pct = (v: number) => (total ? (v * 100) / total : 0);
        return [
            { label: 'Feed', value: f.feedCost ?? 0, pct: pct(f.feedCost ?? 0), tone: 'blue' },
            { label: 'Fry', value: f.fryCost ?? 0, pct: pct(f.fryCost ?? 0), tone: 'muted' },
            // DEC-201: lime, chlorine and probiotic applied before stocking, from the preparation rounds the ponds were stocked from.
            { label: 'Pond preparation (lime, chlorine, probiotic before stocking)', value: f.preparationCost ?? 0, pct: pct(f.preparationCost ?? 0), tone: 'blue-deep' },
            { label: 'Other stock during culture (probiotics, treatments)', value: f.otherStockCost ?? 0, pct: pct(f.otherStockCost ?? 0), tone: 'blue-soft' },
        ];
    });

    readonly costTotal = computed(() => this.costs().reduce((n, c) => n + c.value, 0));

    readonly costSummary = computed(() => this.costs().map((c) => `${c.label} ${Math.round(c.pct)}%`).join(', ') + ' of input costs');
}
