import { ChangeDetectionStrategy, Component, OnInit, computed, signal } from '@angular/core';
import { FpmsPage } from '@shared/fpms/fpms-page';
import { PagerState } from '@shared/fpms/pager';
import { printPage } from '@shared/fpms/print-page';
import { batchShort } from '@shared/fpms/labels';
import { FPMS_IMPORTS } from '../shared-imports';

/**
 * Dedicated financial standing page for one cycle (/app/reports/finance/:cycleId): replaces the inline pond drawer
 * below the Finance cycles table so large farms can inspect and sort a cycle's pond batches on their own page.
 */
@Component({
    standalone: true,
    imports: FPMS_IMPORTS,
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        @let c = cycle();
        @let h = header();
        <fpms-page-header
            [title]="c ? 'Finance · ' + c.cycleCode : 'Cycle finance'"
            [subtitle]="subtitle()"
            backLink="/app/reports"
            [backQueryParams]="{ report: 'finance' }"
            backLabel="Finance">
            @if (c) {
                <a class="fpms-button fpms-button-secondary fpms-icon-gap" [routerLink]="['/app/reports']" [queryParams]="{ report: 'cycle', cycleId: c.cycleId }">
                    <i class="fas fa-chart-line fpms-icon-gap" aria-hidden="true"></i>Cycle report
                </a>
                <button type="button" class="fpms-button fpms-button-primary" (click)="print()">
                    <i class="fas fa-print fpms-icon-gap" aria-hidden="true"></i>Print
                </button>
            }
        </fpms-page-header>
        <section class="fpms-page">
            <div class="fpms-page-inner">
                @if (busy()) {
                    <fpms-loading></fpms-loading>
                } @else if (notFound()) {
                    <div class="fpms-panel"><div class="fpms-panel-body">
                        <fpms-empty text="This cycle could not be found in the farm's financial records." icon="fas fa-seedling"></fpms-empty>
                    </div></div>
                } @else if (c) {
                    <div class="fpms-report">
                        <div class="fpms-doc-head fpms-report-head print-only">
                            <div>
                                <div class="fpms-doc-farm">{{ h?.farmName }}</div>
                                <div class="fpms-small">{{ h?.farmAddress }}</div>
                                <div class="fpms-small">Farm code {{ h?.farmCode }}</div>
                            </div>
                            <div class="fpms-align-end">
                                <div class="fpms-doc-title">Cycle finance · {{ c.cycleCode }}</div>
                                <div class="fpms-small"><strong>{{ c.batches.length }} pond {{ c.batches.length === 1 ? 'batch' : 'batches' }}</strong>{{ c.isProvisional ? ' · Provisional' : '' }}</div>
                                <div class="fpms-small">Generated {{ h?.generatedAtUtc | farmDateTime }} by {{ h?.generatedBy }}</div>
                            </div>
                        </div>

                        <div class="fpms-stat-strip" aria-label="Cycle finance summary">
                            <div class="fpms-stat-card">
                                <div class="fpms-stat-head"><span class="fpms-stat-label">Sales revenue</span><span class="fpms-stat-icon is-blue"><i class="fas fa-peso-sign" aria-hidden="true"></i></span></div>
                                <div class="fpms-stat-value">{{ c.revenue | php }}</div>
                                <div class="fpms-stat-sub">{{ c.harvestKg | harvestWeight }} harvested</div>
                            </div>
                            <div class="fpms-stat-card">
                                <div class="fpms-stat-head"><span class="fpms-stat-label">Input costs</span><span class="fpms-stat-icon is-orange"><i class="fas fa-receipt" aria-hidden="true"></i></span></div>
                                <div class="fpms-stat-value">{{ c.directCost | php }}</div>
                                <div class="fpms-stat-sub">{{ c.costPerKg != null ? (c.costPerKg | php) + ' per kg harvested' : 'Fry, feed, prep and other stock' }}</div>
                            </div>
                            <div class="fpms-stat-card">
                                <div class="fpms-stat-head"><span class="fpms-stat-label">Margin over input costs</span><span class="fpms-stat-icon" [class.is-green]="c.grossMargin >= 0" [class.is-red]="c.grossMargin < 0"><i class="fas" [class.fa-arrow-up]="c.grossMargin >= 0" [class.fa-arrow-down]="c.grossMargin < 0" aria-hidden="true"></i></span></div>
                                <div class="fpms-stat-value" [class.fpms-danger]="c.grossMargin < 0">{{ c.grossMargin | php }}</div>
                                <div class="fpms-stat-sub">{{ c.grossMarginPct != null ? (c.grossMarginPct | num: 1) + '% of sales' : 'Before electricity, wages and other expenses' }}</div>
                            </div>
                            <div class="fpms-stat-card">
                                <div class="fpms-stat-head"><span class="fpms-stat-label">Collected · unpaid</span><span class="fpms-stat-icon" [class.is-amber]="c.unpaid > 0" [class.is-green]="c.unpaid === 0 && c.revenue > 0"><i class="fas" [class.fa-hourglass-half]="c.unpaid > 0" [class.fa-check]="c.unpaid === 0" aria-hidden="true"></i></span></div>
                                <div class="fpms-stat-value">{{ c.collected | php }}</div>
                                <div class="fpms-stat-sub">{{ c.unpaid > 0 ? (c.unpaid | php) + ' unpaid' : c.revenue > 0 ? 'Paid in full' : 'No sales yet' }}</div>
                            </div>
                        </div>

                        <div class="fpms-alert fpms-alert-info fpms-small" role="note">
                            <i class="fas fa-info-circle fpms-icon-gap" aria-hidden="true"></i>
                            Input costs: Fry {{ c.fryCost | php }} · Feed {{ c.feedCost | php }} · Preparation {{ c.preparationCost | php }} · Other {{ c.otherStockCost | php }}.
                            @if (c.isProvisional) { This cycle is still running (Provisional): figures will change until it closes. }
                        </div>

                        <section class="fpms-panel fpms-table-card" aria-labelledby="cf-ponds-h">
                            <div class="fpms-table-card-head">
                                <h2 id="cf-ponds-h" class="fpms-table-card-title">By pond ({{ c.batches.length }})</h2>
                                <p class="fpms-table-card-sub no-print">Select a pond batch to open its record. Click any column header to sort.</p>
                            </div>
                            <div class="fpms-table-card-body">
                                @if (!c.batches.length) {
                                    <fpms-empty text="No pond stocked in this cycle yet." icon="fas fa-water"></fpms-empty>
                                } @else {
                                    <div class="fpms-table-scroll">
                                        <table class="fpms-data-table fpms-table-hover fpms-table-compact fpms-no-bottom fpms-table-cards">
                                            <thead>
                                                <tr>
                                                    <th scope="col" fpmsSort="pondCode" [pager]="pager" (sorted)="tick()">Pond</th>
                                                    <th scope="col" class="fpms-align-end" fpmsSort="harvestKg" [pager]="pager" (sorted)="tick()">Harvested</th>
                                                    <th scope="col" class="fpms-align-end" fpmsSort="fryCost" [pager]="pager" (sorted)="tick()">Fry</th>
                                                    <th scope="col" class="fpms-align-end" fpmsSort="feedCost" [pager]="pager" (sorted)="tick()">Feed</th>
                                                    <th scope="col" class="fpms-align-end" fpmsSort="preparationCost" [pager]="pager" (sorted)="tick()">Preparation</th>
                                                    <th scope="col" class="fpms-align-end" fpmsSort="otherStockCost" [pager]="pager" (sorted)="tick()">Other</th>
                                                    <th scope="col" class="fpms-align-end" fpmsSort="directCost" [pager]="pager" (sorted)="tick()">Input costs</th>
                                                    <th scope="col" class="fpms-align-end" fpmsSort="revenue" [pager]="pager" (sorted)="tick()">Sales</th>
                                                    <th scope="col" class="fpms-align-end" fpmsSort="grossMargin" [pager]="pager" (sorted)="tick()">Margin</th>
                                                    <th scope="col" class="fpms-align-end" fpmsSort="unpaid" [pager]="pager" (sorted)="tick()">Unpaid</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                @for (b of sortedBatches(); track b.batchId) {
                                                    <tr [fpmsRowNavigation]="['/app/production/batches', b.batchId]">
                                                        <td data-label="Pond">
                                                            <a [routerLink]="['/app/production/batches', b.batchId]"><strong>{{ b.pondCode }}</strong></a>
                                                            <div class="fpms-small fpms-muted">{{ batchShort(b.batchCode) }}</div>
                                                        </td>
                                                        <td data-label="Harvested" class="fpms-align-end fpms-nowrap">
                                                            {{ b.harvestKg | harvestWeight }}
                                                            @if (b.costPerKg != null) {
                                                                <div class="fpms-small fpms-muted">{{ b.costPerKg | php }}/kg cost</div>
                                                            }
                                                        </td>
                                                        <td data-label="Fry" class="fpms-align-end fpms-nowrap">{{ b.fryCost | php }}</td>
                                                        <td data-label="Feed" class="fpms-align-end fpms-nowrap">{{ b.feedCost | php }}</td>
                                                        <td data-label="Preparation" class="fpms-align-end fpms-nowrap">{{ b.preparationCost | php }}</td>
                                                        <td data-label="Other" class="fpms-align-end fpms-nowrap">{{ b.otherStockCost | php }}</td>
                                                        <td data-label="Input costs" class="fpms-align-end fpms-nowrap"><strong>{{ b.directCost | php }}</strong></td>
                                                        <td data-label="Sales" class="fpms-align-end fpms-nowrap">{{ b.revenue | php }}</td>
                                                        <td data-label="Margin" class="fpms-align-end fpms-nowrap">
                                                            <strong [class.fpms-success]="b.grossMargin >= 0" [class.fpms-danger]="b.grossMargin < 0">{{ b.grossMargin | php }}</strong>
                                                            <div class="fpms-small fpms-muted">{{ b.grossMarginPct != null ? (b.grossMarginPct | num: 1) + '%' : '—' }}</div>
                                                        </td>
                                                        <td data-label="Unpaid" class="fpms-align-end fpms-nowrap">{{ b.unpaid | php }}</td>
                                                    </tr>
                                                }
                                            </tbody>
                                            <tfoot>
                                                <tr class="fpms-weight-bold">
                                                    <th scope="row">Total ({{ c.batches.length }})</th>
                                                    <td class="fpms-align-end fpms-nowrap">{{ c.harvestKg | harvestWeight }}</td>
                                                    <td class="fpms-align-end fpms-nowrap">{{ c.fryCost | php }}</td>
                                                    <td class="fpms-align-end fpms-nowrap">{{ c.feedCost | php }}</td>
                                                    <td class="fpms-align-end fpms-nowrap">{{ c.preparationCost | php }}</td>
                                                    <td class="fpms-align-end fpms-nowrap">{{ c.otherStockCost | php }}</td>
                                                    <td class="fpms-align-end fpms-nowrap">{{ c.directCost | php }}</td>
                                                    <td class="fpms-align-end fpms-nowrap">{{ c.revenue | php }}</td>
                                                    <td class="fpms-align-end fpms-nowrap" [class.fpms-success]="c.grossMargin >= 0" [class.fpms-danger]="c.grossMargin < 0">{{ c.grossMargin | php }}</td>
                                                    <td class="fpms-align-end fpms-nowrap">{{ c.unpaid | php }}</td>
                                                </tr>
                                            </tfoot>
                                        </table>
                                    </div>
                                }
                            </div>
                        </section>
                    </div>
                }
            </div>
        </section>
    `,
})
export class CycleFinanceDetailComponent extends FpmsPage implements OnInit {
    readonly batchShort = batchShort;
    readonly header = signal<any | null>(null);
    readonly cycle = signal<any | null>(null);
    readonly notFound = signal(false);
    readonly pager = new PagerState('pondCode asc');
    private readonly sortTick = signal(0);
    private readonly collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });

    private readonly setFooter = printPage('fpms-report-page', 'Cycle finance');

    readonly subtitle = computed(() => {
        const c = this.cycle();
        if (!c) return '';
        const parts: string[] = [];
        if (c.stockingDate) parts.push(`Stocked ${c.stockingDate}`);
        parts.push(`${c.batches.length} pond ${c.batches.length === 1 ? 'batch' : 'batches'}`);
        if (c.isProvisional) parts.push('Provisional');
        return parts.join(' · ');
    });

    readonly sortedBatches = computed(() => {
        this.sortTick();
        const list = [...(this.cycle()?.batches ?? [])];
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

    async ngOnInit(): Promise<void> {
        const id = this.param('cycleId');
        const fin = await this.run(() => this.api.get<any>('Report', 'GetCycleFinance'));
        if (!fin) return;
        this.header.set(fin.header ?? null);
        const match = (fin.cycles ?? []).find((c: any) => c.cycleId === id) ?? null;
        if (!match) {
            this.notFound.set(true);
            return;
        }
        this.cycle.set(match);
        this.setFooter(`Finance · ${match.cycleCode}`);
    }

    tick(): void {
        this.sortTick.update((n) => n + 1);
    }

    override print(): void {
        window.print();
    }
}
