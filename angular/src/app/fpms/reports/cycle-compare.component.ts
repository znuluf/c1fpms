import { ChangeDetectionStrategy, Component, HostListener, computed, input, signal } from '@angular/core';
import { FPMS_IMPORTS } from '../shared-imports';
import { ChartComponent, ChartSpec } from '@shared/fpms/chart.component';
import { PagerState } from '@shared/fpms/pager';
import { FpmsOption } from '@shared/fpms/search-select.component';

type CycleWindow = 'last5' | 'last10' | 'year' | 'all';

/**
 * Compare cycles (DEC-200, DEC-220): cycles side by side with a smart window selector (defaulting to the
 * latest 5 cycles so the page stays compact as cycles accumulate), stocking date range, finished-only toggle,
 * a searchable cycle-picker popover, sortable paginated table, and readable charts. A running cycle is marked
 * In culture and left out of the median.
 */
@Component({
    selector: 'fpms-cycle-compare',
    standalone: true,
    imports: [...FPMS_IMPORTS, ChartComponent],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        @let allCycles = all();
        @let scoped = scopedCycles();
        @let visible = selectedCycles();
        @let paged = pagedCycles();
        @let m = median();
        <div class="fpms-filter-bar fpms-space-bottom-3 no-print" role="region" aria-label="Filter cycles to compare">
            <label class="fpms-filter">
                <span class="fpms-filter-name">Show</span>
                <fpms-select ariaLabel="Cycles window" [compact]="true" [ngModel]="windowMode()" (ngModelChange)="setWindow($event)" [options]="WINDOWS" />
            </label>
            <button type="button" class="fpms-chip" [attr.aria-pressed]="finishedOnly()" (click)="toggleFinishedOnly()">Finished only</button>
            <button
                type="button"
                class="fpms-chip"
                [attr.aria-pressed]="showMoreFilters() || hasAdvancedFilter()"
                (click)="toggleMoreFilters()">
                <i class="fas fa-sliders-h fpms-icon-gap" aria-hidden="true"></i>
                {{ showMoreFilters() || hasAdvancedFilter() ? 'Fewer filters' : 'More filters' }}
            </button>
            @if (showMoreFilters() || hasAdvancedFilter()) {
                <span class="fpms-filter fpms-filter-range" role="group" aria-label="Stocked dates">
                    <span class="fpms-filter-name" aria-hidden="true">Stocked</span>
                    <input type="date" aria-label="Stocked from" [ngModel]="fromDate()" (ngModelChange)="setFromDate($event)" [max]="toDate() || null" />
                    <span class="fpms-filter-sep" aria-hidden="true">–</span>
                    <input type="date" aria-label="Stocked to" [ngModel]="toDate()" (ngModelChange)="setToDate($event)" [min]="fromDate() || null" />
                </span>
                @if (scoped.length > 1) {
                    <div class="fpms-picker-wrap">
                        <button
                            #pickerTrigger
                            type="button"
                            class="fpms-picker-trigger"
                            [class.is-open]="pickerOpen()"
                            [class.is-filtered]="excluded().size > 0"
                            [attr.aria-expanded]="pickerOpen()"
                            aria-controls="cc-cycle-picker"
                            (click)="togglePicker(pickerTrigger)">
                            <span class="fpms-filter-name">Cycles</span>
                            <span class="fpms-picker-count">{{ visible.length }} of {{ scoped.length }}</span>
                            <i class="fas fa-chevron-down fpms-picker-caret" aria-hidden="true"></i>
                        </button>
                        @if (pickerOpen()) {
                            <div
                                id="cc-cycle-picker"
                                class="fpms-picker-popover no-print"
                                [class.is-align-right]="pickerAlignRight()"
                                role="region"
                                aria-label="Choose cycles to compare">
                                <div class="fpms-picker-head">
                                    <label class="fpms-picker-search">
                                        <i class="fas fa-search" aria-hidden="true"></i>
                                        <input
                                            id="cc-picker-search"
                                            type="search"
                                            placeholder="Search cycle code or hatchery..."
                                            aria-label="Search cycles"
                                            [ngModel]="pickerSearch()"
                                            (ngModelChange)="pickerSearch.set($event || '')" />
                                    </label>
                                    <div class="fpms-picker-actions">
                                        <button type="button" class="fpms-button-link fpms-small" (click)="selectAllInScope()">Select all</button>
                                        <button type="button" class="fpms-button-link fpms-small" (click)="clearSelection()">Clear</button>
                                        @if (scoped.length > 5) {
                                            <button type="button" class="fpms-button-link fpms-small" (click)="selectLatestInScope(5)">Latest 5</button>
                                        }
                                    </div>
                                </div>
                                <div class="fpms-picker-list">
                                    @for (cy of pickerCycles(); track cy.cycleId) {
                                        <label class="fpms-picker-item" [class.is-selected]="isSelected(cy.cycleId)">
                                            <input type="checkbox" [checked]="isSelected(cy.cycleId)" (change)="toggleCycle(cy.cycleId)" />
                                            <span class="fpms-picker-item-body">
                                                <span class="fpms-picker-item-top">
                                                    <strong>{{ cy.cycleCode }}</strong>
                                                    @if (cy.isProvisional) { <fpms-badge text="Still running" tone="info"></fpms-badge> }
                                                </span>
                                                <span class="fpms-picker-item-meta">Stocked {{ cy.stockingDate | farmDate }} · {{ cy.pondCount }} {{ cy.pondCount === 1 ? 'pond' : 'ponds' }}</span>
                                            </span>
                                        </label>
                                    } @empty {
                                        <p class="fpms-small fpms-muted fpms-padding-2 fpms-no-bottom">No cycle matches "{{ pickerSearch() }}".</p>
                                    }
                                </div>
                                <div class="fpms-picker-foot">
                                    <span class="fpms-small fpms-muted">{{ visible.length }} of {{ scoped.length }} selected</span>
                                    <button type="button" class="fpms-button fpms-button-primary fpms-button-compact" (click)="closePicker()">Done</button>
                                </div>
                            </div>
                        }
                    </div>
                }
            }
            @if (isModified()) {
                <button type="button" class="fpms-button fpms-button-secondary fpms-button-compact" (click)="resetFilters()">Reset</button>
            }
        </div>

        @if (m) {
            <div class="tw:mb-4 tw:grid tw:grid-cols-2 tw:gap-3 tw:sm:grid-cols-4" aria-label="Typical finished cycle figures">
                <div class="tw:rounded-card tw:border tw:border-line tw:bg-paper tw:p-3.5 tw:shadow-sm">
                    <span class="tw:block tw:text-xs tw:font-semibold tw:text-muted">Typical survival</span>
                    <span class="tw:mt-1 tw:block tw:text-xl tw:font-extrabold tw:tracking-tight tw:text-ink">{{ m.survivalPct != null ? (m.survivalPct | num: 1) + '%' : '—' }}</span>
                    <span class="tw:mt-0.5 tw:block tw:text-xs tw:text-muted">Median of finished cycles</span>
                </div>
                <div class="tw:rounded-card tw:border tw:border-line tw:bg-paper tw:p-3.5 tw:shadow-sm">
                    <span class="tw:block tw:text-xs tw:font-semibold tw:text-muted">Typical FCR</span>
                    <span class="tw:mt-1 tw:block tw:text-xl tw:font-extrabold tw:tracking-tight tw:text-ink">{{ m.fcr != null ? (m.fcr | num: 2) : '—' }}</span>
                    <span class="tw:mt-0.5 tw:block tw:text-xs tw:text-muted">{{ m.cultureDays != null ? m.cultureDays + ' days typical' : 'Finished cycles' }}</span>
                </div>
                <div class="tw:rounded-card tw:border tw:border-line tw:bg-paper tw:p-3.5 tw:shadow-sm">
                    <span class="tw:block tw:text-xs tw:font-semibold tw:text-muted">Typical final ABW</span>
                    <span class="tw:mt-1 tw:block tw:text-xl tw:font-extrabold tw:tracking-tight tw:text-ink">{{ m.finalAbwG != null ? (m.finalAbwG | num: 1) + ' g' : '—' }}</span>
                    <span class="tw:mt-0.5 tw:block tw:text-xs tw:text-muted">{{ m.kgPerM2 != null ? (m.kgPerM2 | num: 2) + ' kg/m²' : 'Finished cycles' }}</span>
                </div>
                <div class="tw:rounded-card tw:border tw:border-line tw:bg-paper tw:p-3.5 tw:shadow-sm">
                    <span class="tw:block tw:text-xs tw:font-semibold tw:text-muted">Typical margin</span>
                    <span class="tw:mt-1 tw:block tw:text-xl tw:font-extrabold tw:tracking-tight tw:text-ink">{{ m.marginPct != null ? (m.marginPct | num: 1) + '%' : '—' }}</span>
                    <span class="tw:mt-0.5 tw:block tw:text-xs tw:text-muted">{{ m.avgPricePerKg | php }} vs {{ m.costPerKg | php }}/kg</span>
                </div>
            </div>
        }

        <section class="fpms-panel fpms-table-card" aria-labelledby="cc-h">
            <div class="fpms-table-card-head">
                <h2 id="cc-h" class="fpms-table-card-title">
                    {{ visible.length }} {{ visible.length === 1 ? 'cycle' : 'cycles' }} compared
                    @if (visible.length !== allCycles.length && allCycles.length) {
                        <span class="fpms-small fpms-muted fpms-weight-normal"> (of {{ allCycles.length }})</span>
                    }
                </h2>
                <p class="fpms-table-card-sub">
                    Click a cycle to open its finance page, or click a column header to sort. Running cycles show figures to date and are left out of the typical (median) row.
                </p>
            </div>
            <div class="fpms-table-card-body">
                @if (!allCycles.length) {
                    <fpms-empty text="No cycle stocked yet." icon="fas fa-seedling"></fpms-empty>
                } @else if (!visible.length) {
                    <fpms-empty text="No cycle matches the selected filters." icon="fas fa-filter"></fpms-empty>
                } @else {
                    <div class="fpms-table-scroll">
                        <table class="fpms-data-table fpms-table-hover fpms-table-compact fpms-no-bottom fpms-table-cards">
                            <thead>
                                <tr>
                                    <th scope="col" fpmsSort="stockingDate" [pager]="pager" (sorted)="tick()">Cycle</th>
                                    <th scope="col" class="fpms-align-end" fpmsSort="cultureDays" [pager]="pager" (sorted)="tick()">Days</th>
                                    <th scope="col" class="fpms-align-end" fpmsSort="densityPerM2" [pager]="pager" (sorted)="tick()">Density</th>
                                    <th scope="col" class="fpms-align-end" fpmsSort="harvestKg" [pager]="pager" (sorted)="tick()">Harvested</th>
                                    <th scope="col" class="fpms-align-end" fpmsSort="survivalPct" [pager]="pager" (sorted)="tick()">Survival</th>
                                    <th scope="col" class="fpms-align-end" fpmsSort="fcr" [pager]="pager" (sorted)="tick()">FCR</th>
                                    <th scope="col" class="fpms-align-end" fpmsSort="finalAbwG" [pager]="pager" (sorted)="tick()">Final ABW</th>
                                    <th scope="col" class="fpms-align-end" fpmsSort="margin" [pager]="pager" (sorted)="tick()">Margin</th>
                                    <th scope="col" class="fpms-align-end" fpmsSort="avgPricePerKg" [pager]="pager" (sorted)="tick()">Selling price vs. cost / kg</th>
                                </tr>
                            </thead>
                            <tbody>
                                @for (x of paged; track x.cycleId) {
                                    <tr [fpmsRowNavigation]="['/app/reports/finance', x.cycleId]">
                                        <td data-label="Cycle">
                                            <a [routerLink]="['/app/reports/finance', x.cycleId]" [title]="x.hatcheryName"><strong>{{ x.cycleCode }}</strong></a>
                                            @if (x.isProvisional) { <fpms-badge text="Still running" tone="info"></fpms-badge> }
                                            <div class="fpms-small fpms-muted">Stocked {{ x.stockingDate | farmDate }} · {{ x.pondCount }} {{ x.pondCount === 1 ? 'pond' : 'ponds' }}{{ x.isProvisional ? ' · to date' : '' }}</div>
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
                                        <td data-label="Selling price vs. cost / kg" class="fpms-align-end fpms-nowrap">{{ x.isProvisional ? '—' : (x.avgPricePerKg | php) + ' vs ' + (x.costPerKg | php) }}</td>
                                    </tr>
                                }
                            </tbody>
                            @if (m) {
                                <tfoot>
                                    <tr class="fpms-weight-bold">
                                        <th scope="row">{{ visible.length !== allCycles.length ? 'Typical (selected finished)' : 'Typical (finished cycles)' }}</th>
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
                    @if (sortedCycles().length > 25) {
                        <fpms-pager [state]="pager" (changed)="tick()"></fpms-pager>
                    }
                }
            </div>
        </section>

        @if (visible.length) {
            <section class="tw:mt-4 tw:overflow-hidden tw:rounded-card tw:border tw:border-line tw:bg-paper tw:shadow-sm" aria-labelledby="cc-ch-h">
                <button
                    type="button"
                    class="tw:flex tw:w-full tw:items-center tw:justify-between tw:gap-3 tw:border-0 tw:bg-transparent tw:px-4 tw:py-3.5 tw:text-left tw:transition-colors tw:hover:bg-ground/70"
                    [attr.aria-expanded]="chartsOpen()"
                    aria-controls="cc-ch-body"
                    (click)="toggleCharts()">
                    <span class="tw:flex tw:min-w-0 tw:items-center tw:gap-3">
                        <span class="tw:grid tw:size-9 tw:shrink-0 tw:place-items-center tw:rounded-tile tw:bg-blue-soft tw:text-blue-deep" aria-hidden="true"><i class="fas fa-chart-area"></i></span>
                        <span class="tw:min-w-0">
                            <span id="cc-ch-h" class="tw:block tw:text-sm tw:font-bold tw:text-ink">Trend charts</span>
                            <span class="tw:block tw:truncate tw:text-xs tw:text-muted">
                                Growth curve, FCR & survival, and selling price vs. input cost across {{ visible.length }} {{ visible.length === 1 ? 'cycle' : 'cycles' }}
                            </span>
                        </span>
                    </span>
                    <i class="fas tw:shrink-0 tw:text-xs tw:text-muted" [class.fa-chevron-up]="chartsOpen()" [class.fa-chevron-down]="!chartsOpen()" aria-hidden="true"></i>
                </button>
                @if (chartsOpen()) {
                    <div id="cc-ch-body" class="tw:border-t tw:border-line tw:p-4">
                        @if (visible.length > maxGrowthSeries) {
                            <p class="tw:mt-0 tw:mb-3 tw:text-xs tw:text-muted">Growth chart plots the latest {{ maxGrowthSeries }} of {{ visible.length }} selected cycles for readability; narrow your selection to inspect earlier cycles.</p>
                        }
                        <div class="fpms-cr-charts">
                            <fpms-chart caption="Growth by day of culture" [spec]="growthChart()" [summary]="growthSummary()"></fpms-chart>
                            <fpms-chart caption="FCR and survival, finished cycles" [spec]="fcrChart()" [summary]="fcrSummary()"></fpms-chart>
                        </div>
                        <div class="tw:mt-4">
                            <fpms-chart caption="Selling price and input cost per kg, finished cycles" [spec]="priceChart()" [summary]="priceSummary()" [height]="220"></fpms-chart>
                        </div>
                        <p class="tw:mt-3 tw:mb-0 tw:text-xs tw:text-muted">Input cost is fry, feed and other stock used. Electricity, fuel, wages and other farm expenses are not recorded here.</p>
                    </div>
                }
            </section>
        }
    `,
})
export class CycleCompareComponent {
    readonly data = input.required<any>();

    private static readonly tones = ['blue', 'amber-deep', 'green-deep', 'ink-2', 'blue-deep', 'red'] as const;
    readonly maxGrowthSeries = 8;

    readonly windowMode = signal<CycleWindow>('last5');
    /** The Show choices; the same dropdown as the other report filters (DEC-241). */
    readonly WINDOWS: FpmsOption<CycleWindow>[] = [
        { value: 'last5', label: 'Last 5 cycles' },
        { value: 'last10', label: 'Last 10 cycles' },
        { value: 'year', label: 'This year' },
        { value: 'all', label: 'All cycles' },
    ];
    readonly fromDate = signal('');
    readonly toDate = signal('');
    readonly finishedOnly = signal(false);
    readonly excluded = signal<ReadonlySet<string>>(new Set());
    readonly pickerSearch = signal('');
    readonly pickerOpen = signal(false);
    readonly pickerAlignRight = signal(false);
    readonly showMoreFilters = signal(false);
    readonly chartsOpen = signal(false);

    readonly hasAdvancedFilter = computed(() => Boolean(this.fromDate() || this.toDate() || this.excluded().size > 0));

    toggleMoreFilters(): void {
        const next = !(this.showMoreFilters() || this.hasAdvancedFilter());
        this.showMoreFilters.set(next);
        if (!next) {
            this.pickerOpen.set(false);
        }
    }

    toggleCharts(): void {
        this.chartsOpen.update((v) => !v);
    }

    readonly pager = new PagerState('stockingDate asc');
    private readonly sortTick = signal(0);
    private readonly collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });

    readonly all = computed<any[]>(() => this.data()?.cycles ?? []);

    readonly inRange = computed<any[]>(() => {
        const from = this.fromDate();
        const to = this.toDate();
        const fin = this.finishedOnly();
        return this.all().filter((c) => {
            if (fin && c.isProvisional) return false;
            const d = c.stockingDate ? String(c.stockingDate).slice(0, 10) : '';
            if (from && (!d || d < from)) return false;
            if (to && (!d || d > to)) return false;
            return true;
        });
    });

    /** Applies the Show window (Last 5, Last 10, This year, or All) on top of date & status filters. */
    readonly scopedCycles = computed<any[]>(() => {
        const list = this.inRange();
        const mode = this.windowMode();
        if (mode === 'all') return list;
        if (mode === 'year') {
            const latestYear = list.reduce((max, c) => {
                const y = c.stockingDate ? String(c.stockingDate).slice(0, 4) : '';
                return y > max ? y : max;
            }, String(new Date().getFullYear()));
            return list.filter((c) => String(c.stockingDate ?? '').startsWith(latestYear));
        }
        const limit = mode === 'last5' ? 5 : 10;
        if (list.length <= limit) return list;
        const newestIds = new Set(
            [...list]
                .sort((a, b) => String(b.stockingDate ?? '').localeCompare(String(a.stockingDate ?? '')))
                .slice(0, limit)
                .map((c) => c.cycleId),
        );
        return list.filter((c) => newestIds.has(c.cycleId));
    });

    readonly selectedCycles = computed<any[]>(() => {
        const ex = this.excluded();
        return this.scopedCycles().filter((c) => !ex.has(c.cycleId));
    });

    /** Cycles listed inside the searchable picker popover (newest first). */
    readonly pickerCycles = computed<any[]>(() => {
        const q = this.pickerSearch().trim().toLowerCase();
        const list = [...this.scopedCycles()].sort((a, b) => String(b.stockingDate ?? '').localeCompare(String(a.stockingDate ?? '')));
        if (!q) return list;
        return list.filter((c) =>
            String(c.cycleCode ?? '').toLowerCase().includes(q)
            || String(c.hatcheryName ?? '').toLowerCase().includes(q)
            || String(c.stockingDate ?? '').toLowerCase().includes(q),
        );
    });

    readonly isModified = computed(() =>
        this.windowMode() !== 'last5' || !!this.fromDate() || !!this.toDate() || this.finishedOnly() || this.excluded().size > 0
    );

    readonly sortedCycles = computed<any[]>(() => {
        this.sortTick();
        const list = [...this.selectedCycles()];
        const [key, dir] = this.pager.sort.split(' ');
        if (!key) return list;
        const sign = dir === 'desc' ? -1 : 1;
        return list.sort((a, b) => {
            const x = a[key];
            const y = b[key];
            if (x == null && y == null) return 0;
            if (x == null) return 1;
            if (y == null) return -1;
            return (typeof x === 'number' && typeof y === 'number' ? x - y : this.collator.compare(String(x), String(y))) * sign;
        });
    });

    readonly pagedCycles = computed<any[]>(() => {
        this.sortTick();
        const list = this.sortedCycles();
        this.pager.update(list.length);
        const start = (this.pager.page - 1) * this.pager.size;
        return list.slice(start, start + this.pager.size);
    });

    private readonly done = computed(() => this.selectedCycles().filter((x) => !x.isProvisional && x.fcr != null));

    readonly median = computed(() => {
        const finished = this.selectedCycles().filter((c) => !c.isProvisional);
        if (!finished.length) return null;
        if (this.selectedCycles().length === this.all().length && this.data()?.median) return this.data().median;
        const med = (vals: (number | null | undefined)[], decimals = 2): number | null => {
            const nums = vals.filter((v): v is number => v != null && !Number.isNaN(v)).sort((a, b) => a - b);
            if (!nums.length) return null;
            const mid = Math.floor(nums.length / 2);
            const raw = nums.length % 2 === 1 ? nums[mid] : (nums[mid - 1] + nums[mid]) / 2;
            const factor = Math.pow(10, decimals);
            return Math.round(raw * factor) / factor;
        };
        const days = med(finished.map((c) => c.cultureDays), 0);
        return {
            cultureDays: days,
            kgPerM2: med(finished.map((c) => c.kgPerM2), 2),
            survivalPct: med(finished.map((c) => c.survivalPct), 1),
            fcr: med(finished.map((c) => c.fcr), 2),
            finalAbwG: med(finished.map((c) => c.finalAbwG), 1),
            marginPct: med(finished.map((c) => c.marginPct), 1),
            avgPricePerKg: med(finished.map((c) => c.avgPricePerKg), 2),
            costPerKg: med(finished.map((c) => c.costPerKg), 2),
        };
    });

    setWindow(mode: CycleWindow): void {
        this.windowMode.set(mode);
        this.excluded.set(new Set());
        this.pager.reset();
        this.tick();
    }

    setFromDate(val: string): void {
        this.fromDate.set(val || '');
        if (val && this.windowMode() !== 'all') this.windowMode.set('all');
        this.pager.reset();
        this.tick();
    }

    setToDate(val: string): void {
        this.toDate.set(val || '');
        if (val && this.windowMode() !== 'all') this.windowMode.set('all');
        this.pager.reset();
        this.tick();
    }

    toggleFinishedOnly(): void {
        this.finishedOnly.set(!this.finishedOnly());
        this.pager.reset();
        this.tick();
    }

    isSelected(id: string): boolean {
        return !this.excluded().has(id);
    }

    toggleCycle(id: string): void {
        const next = new Set(this.excluded());
        if (next.has(id)) next.delete(id);
        else next.add(id);
        this.excluded.set(next);
        this.pager.reset();
        this.tick();
    }

    selectAllInScope(): void {
        this.excluded.set(new Set());
        this.pager.reset();
        this.tick();
    }

    clearSelection(): void {
        this.excluded.set(new Set(this.scopedCycles().map((c) => c.cycleId)));
        this.pager.reset();
        this.tick();
    }

    selectLatestInScope(count: number): void {
        const newest = new Set(
            [...this.scopedCycles()]
                .sort((a, b) => String(b.stockingDate ?? '').localeCompare(String(a.stockingDate ?? '')))
                .slice(0, count)
                .map((c) => c.cycleId),
        );
        this.excluded.set(new Set(this.scopedCycles().filter((c) => !newest.has(c.cycleId)).map((c) => c.cycleId)));
        this.pager.reset();
        this.tick();
    }

    resetFilters(): void {
        this.windowMode.set('last5');
        this.fromDate.set('');
        this.toDate.set('');
        this.finishedOnly.set(false);
        this.excluded.set(new Set());
        this.pickerSearch.set('');
        this.pager.reset();
        this.tick();
    }

    tick(): void {
        this.sortTick.update((n) => n + 1);
    }

    /** Opens or closes the cycle picker anchored directly to its dropdown button (stays closed until clicked). */
    togglePicker(trigger: HTMLElement): void {
        if (this.pickerOpen()) {
            this.pickerOpen.set(false);
            return;
        }
        const rect = trigger.getBoundingClientRect();
        this.pickerAlignRight.set(rect.left + 340 > window.innerWidth - 12 && rect.right >= 340);
        this.pickerOpen.set(true);
        setTimeout(() => document.getElementById('cc-picker-search')?.focus({ preventScroll: true }));
    }

    closePicker(refocusTrigger = false): void {
        if (!this.pickerOpen()) return;
        this.pickerOpen.set(false);
        if (refocusTrigger) {
            document.querySelector<HTMLElement>('.fpms-picker-trigger')?.focus({ preventScroll: true });
        }
    }

    @HostListener('document:click', ['$event'])
    onDocumentClick(event: Event): void {
        if (!this.pickerOpen()) return;
        const target = event.target as HTMLElement | null;
        if (!target?.closest('#cc-cycle-picker') && !target?.closest('.fpms-picker-trigger')) {
            this.pickerOpen.set(false);
        }
    }

    @HostListener('document:keydown.escape')
    onEscape(): void {
        this.closePicker(true);
    }

    @HostListener('window:resize')
    onResize(): void {
        this.closePicker();
    }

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
        const allSelected = this.selectedCycles();
        const cycles = allSelected.length > this.maxGrowthSeries
            ? [...allSelected].sort((a, b) => String(a.stockingDate ?? '').localeCompare(String(b.stockingDate ?? ''))).slice(-this.maxGrowthSeries)
            : allSelected;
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
        const cycles = this.selectedCycles().filter((c) => c.abwCurve.length);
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
            return 'No finished cycle selected.';
        }
        const best = done.reduce((m, c) => (c.fcr < m.fcr ? c : m));
        const worst = done.reduce((m, c) => (c.fcr > m.fcr ? c : m));
        return `Of the selected finished cycles, ${best.cycleCode} used the least feed per kg (FCR ${best.fcr}, survival ${best.survivalPct}%) and ${worst.cycleCode} the most (FCR ${worst.fcr}, survival ${worst.survivalPct}%).`;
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
