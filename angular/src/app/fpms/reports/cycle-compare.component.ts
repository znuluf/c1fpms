import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core';
import { FPMS_IMPORTS } from '../shared-imports';
import { ChartComponent, ChartSpec } from '@shared/fpms/chart.component';
import { PagerState } from '@shared/fpms/pager';

/**
 * Compare cycles (DEC-200): cycles side by side with optional stocking date range, finished-only filter,
 * explicit cycle selection chips, and sortable columns. Growth aligned by day of culture, FCR and survival,
 * and price against input cost per kg. A running cycle is marked In culture and left out of the median.
 */
@Component({
    selector: 'fpms-cycle-compare',
    standalone: true,
    imports: [...FPMS_IMPORTS, ChartComponent],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        @let allCycles = all();
        @let visible = selectedCycles();
        @let m = median();
        <div class="fpms-filter-bar fpms-space-bottom-3 no-print" role="region" aria-label="Filter cycles to compare">
            <span class="fpms-filter fpms-filter-range" role="group" aria-label="Stocked dates">
                <span class="fpms-filter-name" aria-hidden="true">Stocked</span>
                <input type="date" aria-label="Stocked from" [ngModel]="fromDate()" (ngModelChange)="fromDate.set($event || '')" [max]="toDate() || null" />
                <span class="fpms-filter-sep" aria-hidden="true">–</span>
                <input type="date" aria-label="Stocked to" [ngModel]="toDate()" (ngModelChange)="toDate.set($event || '')" [min]="fromDate() || null" />
            </span>
            <button type="button" class="fpms-chip" [attr.aria-pressed]="finishedOnly()" (click)="finishedOnly.set(!finishedOnly())">Finished only</button>
            @if (isFiltered()) {
                <button type="button" class="fpms-button fpms-button-secondary fpms-button-compact" (click)="resetFilters()">Reset</button>
            }
            @if (inRange().length > 1) {
                <div class="fpms-flex fpms-wrap fpms-align-center-items fpms-gap-1 fpms-width-full">
                    <span class="fpms-small fpms-muted fpms-icon-gap">Cycles:</span>
                    @for (cy of inRange(); track cy.cycleId) {
                        <button
                            type="button"
                            class="fpms-chip"
                            [attr.aria-pressed]="isSelected(cy.cycleId)"
                            (click)="toggleCycle(cy.cycleId)">
                            {{ cy.cycleCode }}
                        </button>
                    }
                    @if (excluded().size > 0) {
                        <button type="button" class="fpms-button-link fpms-small" (click)="selectAllInRange()">Select all</button>
                    }
                </div>
            }
        </div>

        <section class="fpms-panel fpms-table-card" aria-labelledby="cc-h">
            <div class="fpms-table-card-head">
                <h2 id="cc-h" class="fpms-table-card-title">
                    {{ visible.length }} {{ visible.length === 1 ? 'cycle' : 'cycles' }} compared
                    @if (isFiltered() && allCycles.length) {
                        <span class="fpms-small fpms-muted fpms-weight-normal"> (of {{ allCycles.length }})</span>
                    }
                </h2>
                <p class="fpms-table-card-sub">
                    Select a cycle to open its financial standing. Click any column header to sort. The median row is the middle value of the {{ isFiltered() ? 'selected ' : '' }}finished cycles; cycles still in culture show figures to date and are left out of the median.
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
                                    <th scope="col" class="fpms-align-end" fpmsSort="avgPricePerKg" [pager]="pager" (sorted)="tick()">Price vs input cost per kg</th>
                                </tr>
                            </thead>
                            <tbody>
                                @for (x of sortedCycles(); track x.cycleId) {
                                    <tr [fpmsRowNavigation]="['/app/reports/finance', x.cycleId]">
                                        <td data-label="Cycle">
                                            <a [routerLink]="['/app/reports/finance', x.cycleId]" [title]="x.hatcheryName"><strong>{{ x.cycleCode }}</strong></a>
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
                                        <th scope="row">{{ isFiltered() ? 'Median of selected finished cycles' : 'Median of finished cycles' }}</th>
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

        @if (visible.length) {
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

    readonly fromDate = signal('');
    readonly toDate = signal('');
    readonly finishedOnly = signal(false);
    readonly excluded = signal<ReadonlySet<string>>(new Set());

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

    readonly selectedCycles = computed<any[]>(() => {
        const ex = this.excluded();
        return this.inRange().filter((c) => !ex.has(c.cycleId));
    });

    readonly isFiltered = computed(() =>
        !!this.fromDate() || !!this.toDate() || this.finishedOnly() || this.excluded().size > 0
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

    private readonly done = computed(() => this.selectedCycles().filter((x) => !x.isProvisional && x.fcr != null));

    readonly median = computed(() => {
        const finished = this.selectedCycles().filter((c) => !c.isProvisional);
        if (!finished.length) return null;
        if (!this.isFiltered() && this.data()?.median) return this.data().median;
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

    isSelected(id: string): boolean {
        return !this.excluded().has(id);
    }

    toggleCycle(id: string): void {
        const next = new Set(this.excluded());
        if (next.has(id)) next.delete(id);
        else next.add(id);
        this.excluded.set(next);
    }

    selectAllInRange(): void {
        this.excluded.set(new Set());
    }

    resetFilters(): void {
        this.fromDate.set('');
        this.toDate.set('');
        this.finishedOnly.set(false);
        this.excluded.set(new Set());
    }

    tick(): void {
        this.sortTick.update((n) => n + 1);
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
        const cycles = this.selectedCycles();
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
