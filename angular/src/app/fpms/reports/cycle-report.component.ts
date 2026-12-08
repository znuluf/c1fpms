import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core';
import { FPMS_IMPORTS } from '../shared-imports';
import { ChartComponent, ChartSpec } from '@shared/fpms/chart.component';
import { PagerState } from '@shared/fpms/pager';
import * as L from '@shared/fpms/labels';

type Better = 'higher' | 'lower';
type DetailSection = 'growth' | 'waterHealth' | 'records' | 'sales' | 'finance' | 'compliance';

/**
 * The Cycle report (DEC-200): one cycle from stocking to the last sale, worked out from the farm's records.
 * Opens with an at-a-glance summary, plain-English takeaways, and ponds compared; deeper diagnostic sections
 * (growth/feed charts, water & health, record keeping, harvest & sales, finance, compliance) stay collapsible
 * with live 1-line status summaries so farmers only expand what they need. Presentational: Reports loads the figures.
 */
@Component({
    selector: 'fpms-cycle-report',
    standalone: true,
    imports: [...FPMS_IMPORTS, ChartComponent],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        @let a = an();
        @let u = a.farmUsual;
        <section class="tw:mb-4 tw:overflow-hidden tw:rounded-card tw:border tw:border-line tw:bg-paper tw:shadow-sm" aria-labelledby="cr-sum-h">
            <div class="tw:flex tw:flex-wrap tw:items-start tw:justify-between tw:gap-3 tw:border-b tw:border-line tw:bg-ground/60 tw:px-5 tw:py-4">
                <div>
                    <div class="tw:flex tw:flex-wrap tw:items-center tw:gap-2">
                        <h2 id="cr-sum-h" class="tw:m-0 tw:text-lg tw:font-bold tw:tracking-tight tw:text-ink">Cycle {{ a.cycleCode }}</h2>
                        <fpms-badge [text]="a.isProvisional ? 'Still running' : 'Closed'" [tone]="a.isProvisional ? 'warning' : 'success'"></fpms-badge>
                    </div>
                    <p class="tw:mt-1 tw:mb-0 tw:text-sm tw:text-muted">
                        {{ a.hatcheryName || 'Hatchery not recorded' }} · Stocked {{ a.stockingDate | farmDate }}{{ a.endDate ? ' · Last harvest ' + (a.endDate | farmDate) : '' }}
                        · {{ a.pondCount }} {{ a.pondCount === 1 ? 'pond' : 'ponds' }} ({{ a.areaM2 | num: 0 }} m²)
                    </p>
                </div>
                @if (a.cycleId) {
                    <a class="fpms-button fpms-button-secondary fpms-button-compact no-print" [routerLink]="['/app/reports/finance', a.cycleId]">
                        <i class="fas fa-peso-sign fpms-icon-gap" aria-hidden="true"></i>Open cycle finance
                    </a>
                }
            </div>

            <div class="tw:p-5">
                <div class="tw:grid tw:grid-cols-2 tw:gap-3 tw:sm:grid-cols-3 tw:lg:grid-cols-6">
                    @for (f of figures(); track f.label) {
                        <div class="tw:flex tw:flex-col tw:justify-between tw:rounded-tile tw:border tw:border-line tw:bg-ground/60 tw:p-3.5">
                            <span class="tw:text-xs tw:font-semibold tw:text-muted">{{ f.label }}</span>
                            <span class="tw:mt-1 tw:text-xl tw:font-extrabold tw:tracking-tight tw:text-ink">{{ f.value }}</span>
                            @if (f.note) {
                                <span
                                    class="tw:mt-2 tw:inline-flex tw:w-fit tw:items-center tw:gap-1 tw:rounded-sm tw:px-1.5 tw:py-0.5 tw:text-xs tw:font-semibold"
                                    [class.tw:bg-green-tint]="f.tone === 'better'"
                                    [class.tw:text-green-deep]="f.tone === 'better'"
                                    [class.tw:bg-amber-tint]="f.tone === 'worse'"
                                    [class.tw:text-amber-deep]="f.tone === 'worse'"
                                    [class.tw:text-muted]="!f.tone"
                                    [class.tw:px-0]="!f.tone">
                                    @if (f.tone === 'better') { <i class="fas fa-arrow-up" aria-hidden="true"></i> }
                                    @if (f.tone === 'worse') { <i class="fas fa-arrow-down" aria-hidden="true"></i> }
                                    {{ f.note }}
                                </span>
                            }
                        </div>
                    }
                </div>

                @if (takeaways().length) {
                    <div class="tw:mt-4 tw:flex tw:flex-wrap tw:items-center tw:gap-2 tw:border-t tw:border-line tw:pt-3.5" aria-label="Cycle highlights">
                        <span class="tw:text-xs tw:font-semibold tw:tracking-wide tw:text-muted tw:uppercase">Key takeaways</span>
                        @for (t of takeaways(); track t.text) {
                            <span
                                class="tw:inline-flex tw:items-center tw:gap-1.5 tw:rounded-full tw:px-2.5 tw:py-1 tw:text-xs tw:font-semibold"
                                [class.tw:bg-green-tint]="t.tone === 'good'"
                                [class.tw:text-green-deep]="t.tone === 'good'"
                                [class.tw:bg-amber-tint]="t.tone === 'warn'"
                                [class.tw:text-amber-deep]="t.tone === 'warn'"
                                [class.tw:bg-blue-tint]="t.tone === 'info'"
                                [class.tw:text-blue-deep]="t.tone === 'info'">
                                <i class="fas" [class]="t.icon" aria-hidden="true"></i>
                                {{ t.text }}
                            </span>
                        }
                    </div>
                }

                <p class="tw:mt-3 tw:mb-0 tw:text-xs tw:text-muted">
                    {{ a.plStocked | num: 0 }} PL stocked.
                    @if (u.batchCount) { "Usual" compares against your {{ u.batchCount }} earlier finished pond {{ u.batchCount === 1 ? 'batch' : 'batches' }} (median). }
                    @else { No earlier finished batch to compare with yet. }
                    @if (a.isProvisional) { Figures update as records come in until the cycle closes. }
                </p>
            </div>
        </section>

        <section class="fpms-panel fpms-table-card" aria-labelledby="cr-ponds-h">
            <div class="fpms-table-card-head">
                <h2 id="cr-ponds-h" class="fpms-table-card-title">Ponds compared</h2>
                <p class="fpms-table-card-sub">Which pond did best and which needed attention. Click a pond to open its record.</p>
            </div>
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

        <div class="tw:mt-5 tw:mb-2.5 tw:flex tw:flex-wrap tw:items-center tw:justify-between tw:gap-2 no-print">
            <div>
                <h2 class="tw:m-0 tw:text-sm tw:font-bold tw:tracking-wide tw:text-ink-2 tw:uppercase">Detailed breakdown</h2>
                <p class="tw:mt-0.5 tw:mb-0 tw:text-xs tw:text-muted">Open any section below for charts, water readings, record keeping, sales or cost details.</p>
            </div>
            <button type="button" class="fpms-button fpms-button-secondary fpms-button-compact" (click)="toggleAllSections()">
                <i class="fas fpms-icon-gap" [class.fa-compress-alt]="allExpanded()" [class.fa-expand-alt]="!allExpanded()" aria-hidden="true"></i>
                {{ allExpanded() ? 'Collapse all' : 'Expand all' }}
            </button>
        </div>

        <div class="tw:flex tw:flex-col tw:gap-3">
            <!-- 1. Growth and feed charts -->
            <section class="tw:overflow-hidden tw:rounded-card tw:border tw:border-line tw:bg-paper tw:shadow-sm" aria-labelledby="cr-growth-h">
                <button
                    type="button"
                    class="tw:flex tw:w-full tw:items-center tw:justify-between tw:gap-3 tw:border-0 tw:bg-transparent tw:px-4 tw:py-3.5 tw:text-left tw:transition-colors tw:hover:bg-ground/70"
                    [attr.aria-expanded]="isOpen('growth')"
                    aria-controls="cr-growth-body"
                    (click)="toggleSection('growth')">
                    <span class="tw:flex tw:min-w-0 tw:items-center tw:gap-3">
                        <span class="tw:grid tw:size-9 tw:shrink-0 tw:place-items-center tw:rounded-tile tw:bg-blue-soft tw:text-blue-deep" aria-hidden="true"><i class="fas fa-chart-line"></i></span>
                        <span class="tw:min-w-0">
                            <span id="cr-growth-h" class="tw:block tw:text-sm tw:font-bold tw:text-ink">Growth and feed</span>
                            <span class="tw:block tw:truncate tw:text-xs tw:text-muted">{{ growthHeadline() }}</span>
                        </span>
                    </span>
                    <i class="fas tw:shrink-0 tw:text-xs tw:text-muted" [class.fa-chevron-up]="isOpen('growth')" [class.fa-chevron-down]="!isOpen('growth')" aria-hidden="true"></i>
                </button>
                @if (isOpen('growth')) {
                    <div id="cr-growth-body" class="tw:border-t tw:border-line tw:p-4">
                        <div class="fpms-cr-charts">
                            <fpms-chart caption="ABW by day of culture" [spec]="abwChart()" [summary]="abwSummary()"></fpms-chart>
                            <fpms-chart caption="Feed per day and tray leftover, by week" [spec]="feedChart()" [summary]="feedSummary()"></fpms-chart>
                        </div>
                    </div>
                }
            </section>

            <!-- 2. Water and health -->
            <section class="tw:overflow-hidden tw:rounded-card tw:border tw:border-line tw:bg-paper tw:shadow-sm" aria-labelledby="cr-wh-h">
                <button
                    type="button"
                    class="tw:flex tw:w-full tw:items-center tw:justify-between tw:gap-3 tw:border-0 tw:bg-transparent tw:px-4 tw:py-3.5 tw:text-left tw:transition-colors tw:hover:bg-ground/70"
                    [attr.aria-expanded]="isOpen('waterHealth')"
                    aria-controls="cr-wh-body"
                    (click)="toggleSection('waterHealth')">
                    <span class="tw:flex tw:min-w-0 tw:items-center tw:gap-3">
                        <span
                            class="tw:grid tw:size-9 tw:shrink-0 tw:place-items-center tw:rounded-tile"
                            [class.tw:bg-amber-soft]="hasWaterOrHealthAlert()"
                            [class.tw:text-amber-deep]="hasWaterOrHealthAlert()"
                            [class.tw:bg-green-soft]="!hasWaterOrHealthAlert()"
                            [class.tw:text-green-deep]="!hasWaterOrHealthAlert()"
                            aria-hidden="true">
                            <i class="fas fa-tint"></i>
                        </span>
                        <span class="tw:min-w-0">
                            <span id="cr-wh-h" class="tw:block tw:text-sm tw:font-bold tw:text-ink">Water and health</span>
                            <span class="tw:block tw:truncate tw:text-xs" [class.tw:font-semibold]="hasWaterOrHealthAlert()" [class.tw:text-amber-deep]="hasWaterOrHealthAlert()" [class.tw:text-muted]="!hasWaterOrHealthAlert()">
                                {{ waterHealthHeadline() }}
                            </span>
                        </span>
                    </span>
                    <i class="fas tw:shrink-0 tw:text-xs tw:text-muted" [class.fa-chevron-up]="isOpen('waterHealth')" [class.fa-chevron-down]="!isOpen('waterHealth')" aria-hidden="true"></i>
                </button>
                @if (isOpen('waterHealth')) {
                    <div id="cr-wh-body" class="tw:border-t tw:border-line tw:p-4">
                        <div class="fpms-cr-pair">
                            <div>
                                <h3 class="tw:mt-0 tw:mb-1 tw:text-sm tw:font-bold tw:text-ink">Water</h3>
                                <p class="tw:mt-0 tw:mb-3 tw:text-xs tw:text-muted">Readings within the farm's range, all ponds.</p>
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
                                    <h4 class="fpms-section-h fpms-space-top-4">Morning against afternoon</h4>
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

                            <div>
                                <h3 class="tw:mt-0 tw:mb-1 tw:text-sm tw:font-bold tw:text-ink">Health and losses</h3>
                                <p class="tw:mt-0 tw:mb-3 tw:text-xs tw:text-muted">Dead counted, by cause.</p>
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
                        </div>
                    </div>
                }
            </section>

            <!-- 3. Record keeping -->
            <section class="tw:overflow-hidden tw:rounded-card tw:border tw:border-line tw:bg-paper tw:shadow-sm" aria-labelledby="cr-rec-h">
                <button
                    type="button"
                    class="tw:flex tw:w-full tw:items-center tw:justify-between tw:gap-3 tw:border-0 tw:bg-transparent tw:px-4 tw:py-3.5 tw:text-left tw:transition-colors tw:hover:bg-ground/70"
                    [attr.aria-expanded]="isOpen('records')"
                    aria-controls="cr-rec-body"
                    (click)="toggleSection('records')">
                    <span class="tw:flex tw:min-w-0 tw:items-center tw:gap-3">
                        <span class="tw:grid tw:size-9 tw:shrink-0 tw:place-items-center tw:rounded-tile tw:bg-gray-tint tw:text-gray-deep" aria-hidden="true"><i class="fas fa-clipboard-check"></i></span>
                        <span class="tw:min-w-0">
                            <span id="cr-rec-h" class="tw:block tw:text-sm tw:font-bold tw:text-ink">Record keeping</span>
                            <span class="tw:block tw:truncate tw:text-xs tw:text-muted">{{ recordsHeadline() }}</span>
                        </span>
                    </span>
                    <i class="fas tw:shrink-0 tw:text-xs tw:text-muted" [class.fa-chevron-up]="isOpen('records')" [class.fa-chevron-down]="!isOpen('records')" aria-hidden="true"></i>
                </button>
                @if (isOpen('records')) {
                    <div id="cr-rec-body" class="tw:border-t tw:border-line">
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
                }
            </section>

            <!-- 4. Harvest and sales -->
            <section class="tw:overflow-hidden tw:rounded-card tw:border tw:border-line tw:bg-paper tw:shadow-sm" aria-labelledby="cr-sales-h">
                <button
                    type="button"
                    class="tw:flex tw:w-full tw:items-center tw:justify-between tw:gap-3 tw:border-0 tw:bg-transparent tw:px-4 tw:py-3.5 tw:text-left tw:transition-colors tw:hover:bg-ground/70"
                    [attr.aria-expanded]="isOpen('sales')"
                    aria-controls="cr-sales-body"
                    (click)="toggleSection('sales')">
                    <span class="tw:flex tw:min-w-0 tw:items-center tw:gap-3">
                        <span
                            class="tw:grid tw:size-9 tw:shrink-0 tw:place-items-center tw:rounded-tile"
                            [class.tw:bg-amber-soft]="totalUnaccountedKg() > 0"
                            [class.tw:text-amber-deep]="totalUnaccountedKg() > 0"
                            [class.tw:bg-orange-soft]="totalUnaccountedKg() === 0"
                            [class.tw:text-orange-deep]="totalUnaccountedKg() === 0"
                            aria-hidden="true">
                            <i class="fas fa-shrimp"></i>
                        </span>
                        <span class="tw:min-w-0">
                            <span id="cr-sales-h" class="tw:block tw:text-sm tw:font-bold tw:text-ink">Harvest and sales</span>
                            <span class="tw:block tw:truncate tw:text-xs" [class.tw:font-semibold]="totalUnaccountedKg() > 0" [class.tw:text-amber-deep]="totalUnaccountedKg() > 0" [class.tw:text-muted]="totalUnaccountedKg() === 0">
                                {{ salesHeadline() }}
                            </span>
                        </span>
                    </span>
                    <i class="fas tw:shrink-0 tw:text-xs tw:text-muted" [class.fa-chevron-up]="isOpen('sales')" [class.fa-chevron-down]="!isOpen('sales')" aria-hidden="true"></i>
                </button>
                @if (isOpen('sales')) {
                    <div id="cr-sales-body" class="tw:border-t tw:border-line">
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
                }
            </section>

            <!-- 5. Finance for this cycle -->
            <section class="tw:overflow-hidden tw:rounded-card tw:border tw:border-line tw:bg-paper tw:shadow-sm" aria-labelledby="cr-fin-h">
                @let fin = a.finance;
                <button
                    type="button"
                    class="tw:flex tw:w-full tw:items-center tw:justify-between tw:gap-3 tw:border-0 tw:bg-transparent tw:px-4 tw:py-3.5 tw:text-left tw:transition-colors tw:hover:bg-ground/70"
                    [attr.aria-expanded]="isOpen('finance')"
                    aria-controls="cr-fin-body"
                    (click)="toggleSection('finance')">
                    <span class="tw:flex tw:min-w-0 tw:items-center tw:gap-3">
                        <span class="tw:grid tw:size-9 tw:shrink-0 tw:place-items-center tw:rounded-tile tw:bg-blue-soft tw:text-blue-deep" aria-hidden="true"><i class="fas fa-peso-sign"></i></span>
                        <span class="tw:min-w-0">
                            <span id="cr-fin-h" class="tw:block tw:text-sm tw:font-bold tw:text-ink">Finance for this cycle</span>
                            <span class="tw:block tw:truncate tw:text-xs tw:text-muted">{{ financeHeadline() }}</span>
                        </span>
                    </span>
                    <i class="fas tw:shrink-0 tw:text-xs tw:text-muted" [class.fa-chevron-up]="isOpen('finance')" [class.fa-chevron-down]="!isOpen('finance')" aria-hidden="true"></i>
                </button>
                @if (isOpen('finance')) {
                    <div id="cr-fin-body" class="tw:border-t tw:border-line tw:p-4">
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
                                <div class="fpms-cr-figure"><span class="l">Selling price vs. cost / kg</span><span class="v">{{ a.avgPricePerKg | php }} vs {{ fin.costPerKg | php }}</span><span class="s">per kg{{ a.avgPricePerKg != null && fin.costPerKg != null ? ' · ' + ((a.avgPricePerKg - fin.costPerKg) | php) + ' over cost' : '' }}</span></div>
                                <div class="fpms-cr-figure"><span class="l">Unpaid</span><span class="v">{{ fin.unpaid | php }}</span></div>
                            </div>
                        </div>
                        <div class="tw:mt-3 tw:flex tw:flex-wrap tw:items-center tw:justify-between tw:gap-2">
                            <p class="tw:m-0 tw:text-xs tw:text-muted">Not profit: electricity, fuel, wages, lease and other farm expenses are not recorded here.</p>
                            @if (a.cycleId) {
                                <a class="fpms-button-link fpms-small no-print" [routerLink]="['/app/reports/finance', a.cycleId]">View pond-by-pond finance →</a>
                            }
                        </div>
                    </div>
                }
            </section>

            <!-- 6. Compliance record -->
            @if (comp(); as c) {
                <section class="tw:overflow-hidden tw:rounded-card tw:border tw:border-line tw:bg-paper tw:shadow-sm" aria-labelledby="cr-comp-h">
                    <div class="tw:flex tw:items-center tw:gap-3 tw:px-4 tw:py-3.5">
                        <span class="tw:grid tw:size-9 tw:shrink-0 tw:place-items-center tw:rounded-tile tw:bg-gray-tint tw:text-gray-deep" aria-hidden="true"><i class="fas fa-shield-alt"></i></span>
                        <div class="tw:min-w-0">
                            <h2 id="cr-comp-h" class="tw:m-0 tw:text-sm tw:font-bold tw:text-ink">Compliance record</h2>
                            <p class="tw:mt-0.5 tw:mb-0 tw:text-xs tw:text-muted">
                                {{ c.waterQualityExceptions.length }} water-quality {{ c.waterQualityExceptions.length === 1 ? 'exception' : 'exceptions' }}
                                · {{ c.mortalityEvents.length }} mortality {{ c.mortalityEvents.length === 1 ? 'event' : 'events' }}
                                · {{ c.chemicalApplications.length }} {{ c.chemicalApplications.length === 1 ? 'treatment' : 'treatments' }}.
                                Full list prints with the full cycle report.
                            </p>
                        </div>
                    </div>
                </section>
            }
        </div>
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
    private readonly manualSections = signal<ReadonlyMap<DetailSection, boolean>>(new Map());
    private readonly allDetailSections: readonly DetailSection[] = ['growth', 'waterHealth', 'records', 'sales', 'finance'];

    tick(): void {
        this.sortTick.update((n) => n + 1);
    }

    isOpen(key: DetailSection): boolean {
        const manual = this.manualSections().get(key);
        if (manual !== undefined) {
            return manual;
        }
        if (key === 'waterHealth') {
            return this.hasWaterOrHealthAlert();
        }
        if (key === 'sales') {
            return this.totalUnaccountedKg() > 0;
        }
        return false;
    }

    toggleSection(key: DetailSection): void {
        const next = new Map(this.manualSections());
        next.set(key, !this.isOpen(key));
        this.manualSections.set(next);
    }

    readonly allExpanded = computed(() => this.allDetailSections.every((k) => this.isOpen(k)));

    toggleAllSections(): void {
        const target = !this.allExpanded();
        const next = new Map<DetailSection, boolean>();
        for (const k of this.allDetailSections) {
            next.set(k, target);
        }
        this.manualSections.set(next);
    }

    readonly hasWaterOrHealthAlert = computed(() => {
        const swings = (this.an().swings ?? []) as any[];
        const phAlert = swings.some((s) => s.code === 'PH' && s.days > 0 && s.swing > 0.5);
        return phAlert || this.highMortality().length > 0;
    });

    readonly totalUnaccountedKg = computed(() =>
        ((this.an().batches ?? []) as any[]).reduce((sum, b) => sum + Number(b.sales?.unaccountedKg ?? 0), 0)
    );

    readonly takeaways = computed(() => {
        const a = this.an();
        const items: { text: string; tone: 'good' | 'warn' | 'info'; icon: string }[] = [];
        const list = ((a.batches ?? []) as any[]).filter((x) => x.fcr != null && x.survivalPct != null);
        if (list.length >= 2) {
            const best = list.reduce((m, x) => (x.fcr < m.fcr ? x : m));
            const worst = list.reduce((m, x) => (x.survivalPct < m.survivalPct ? x : m));
            items.push({ text: `Best FCR: ${best.pondCode} (${Number(best.fcr).toFixed(2)})`, tone: 'good', icon: 'fa-star' });
            if (worst !== best) {
                items.push({ text: `Lowest survival: ${worst.pondCode} (${Number(worst.survivalPct).toFixed(1)}%)`, tone: 'warn', icon: 'fa-exclamation-triangle' });
            }
        }
        const unpaid = Number(a.finance?.unpaid ?? 0);
        if (unpaid > 0) {
            items.push({ text: `₱${unpaid.toLocaleString('en-PH', { maximumFractionDigits: 0 })} unpaid`, tone: 'warn', icon: 'fa-hourglass-half' });
        } else if (Number(a.finance?.revenue ?? 0) > 0) {
            items.push({ text: 'All sales paid', tone: 'good', icon: 'fa-check-circle' });
        }
        const unaccounted = this.totalUnaccountedKg();
        if (unaccounted > 0) {
            items.push({ text: `${unaccounted.toLocaleString('en-PH', { maximumFractionDigits: 1 })} kg unaccounted`, tone: 'warn', icon: 'fa-balance-scale' });
        }
        return items;
    });

    readonly growthHeadline = computed(() => {
        const a = this.an();
        const abw = a.finalAbwG != null ? `${Number(a.finalAbwG).toFixed(1)} g ${a.isProvisional ? 'now' : 'final ABW'}` : 'No ABW yet';
        const weeks = (a.weeks ?? []) as any[];
        const peak = weeks.length ? weeks.reduce((m, w) => (w.feedKgPerDay > m.feedKgPerDay ? w : m)) : null;
        return peak ? `${abw} · Peak feed ${peak.feedKgPerDay} kg/day (week ${peak.week})` : `${abw} · Growth & feed charts`;
    });

    readonly waterHealthHeadline = computed(() => {
        const a = this.an();
        const water = (a.water ?? []) as any[];
        const totalReadings = water.reduce((n, w) => n + Number(w.readings ?? 0), 0);
        const weightedInRange = totalReadings
            ? Math.round(water.reduce((n, w) => n + Number(w.inRangePct ?? 0) * Number(w.readings ?? 0), 0) / totalReadings)
            : null;
        const parts: string[] = [];
        parts.push(weightedInRange != null ? `${weightedInRange}% of ${totalReadings.toLocaleString()} readings in range` : 'No water readings yet');
        const phSwing = ((a.swings ?? []) as any[]).find((s) => s.code === 'PH' && s.days > 0 && s.swing > 0.5);
        if (phSwing) {
            parts.push(`pH swing ${phSwing.swing > 0 ? '+' : ''}${Number(phSwing.swing).toFixed(2)}/day`);
        }
        const dead = this.deadTotal();
        parts.push(dead > 0 ? `${dead.toLocaleString()} dead counted` : 'No mortality recorded');
        return parts.join(' · ');
    });

    readonly recordsHeadline = computed(() => {
        const batches = (this.an().batches ?? []) as any[];
        const gaps = batches.reduce((n, b) => n + Number(b.records?.daysWithGap ?? 0), 0);
        const days = batches.reduce((n, b) => n + Number(b.records?.days ?? 0), 0);
        if (!days) {
            return 'No daily records expected yet';
        }
        return gaps === 0
            ? `Complete across all ${batches.length} ${batches.length === 1 ? 'pond' : 'ponds'}`
            : `${gaps.toLocaleString()} ${gaps === 1 ? 'day' : 'days'} with a gap across ${batches.length} ${batches.length === 1 ? 'pond' : 'ponds'}`;
    });

    readonly salesHeadline = computed(() => {
        const a = this.an();
        const harvested = Number(a.harvestKg ?? 0).toLocaleString('en-PH', { maximumFractionDigits: 1 });
        const unaccounted = this.totalUnaccountedKg();
        if (unaccounted > 0) {
            return `${harvested} kg harvested · ${unaccounted.toLocaleString('en-PH', { maximumFractionDigits: 1 })} kg still unaccounted`;
        }
        return Number(a.harvestKg ?? 0) > 0 ? `${harvested} kg harvested · All accounted for` : 'No harvest recorded yet';
    });

    readonly financeHeadline = computed(() => {
        const fin = this.an().finance ?? {};
        const fmtPhp = (v: number) => '₱' + Number(v ?? 0).toLocaleString('en-PH', { maximumFractionDigits: 0 });
        return `Sales ${fmtPhp(fin.revenue)} · Input costs ${fmtPhp(this.costTotal())} · Margin ${fmtPhp(fin.grossMargin)} · ${fmtPhp(fin.unpaid)} unpaid`;
    });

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
