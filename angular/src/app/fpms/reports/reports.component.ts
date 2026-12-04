import { ChangeDetectorRef, Component, HostListener, OnInit, inject, signal } from '@angular/core';
import { FpmsPage } from '@shared/fpms/fpms-page';
import { printPage } from '@shared/fpms/print-page';
import { PagerState } from '@shared/fpms/pager';
import { FarmTime } from '@shared/fpms/farm-time';
import { FPMS_IMPORTS } from '../shared-imports';
import { batchShort, unbroken } from '@shared/fpms/labels';

type ReportKey = 'cycle' | 'harvest' | 'sales' | 'wq' | 'failure';
/** The three reports (DEC-154). Cycle report is made of several parts, each one of the report kinds above. */
type GroupKey = 'finance' | 'trace' | 'summary';
interface ReportPart {
    key: ReportKey;
    label: string;
    r: any;
    /** The filters this part was run with, for its CSV export. */
    args: { cycleId?: string | null; batchId?: string | null; buyerId?: string | null; from?: string | null; to?: string | null };
}

/**
 * Reports (Refs 8.1, 8.2, 7.4; AC-19): filters first, print-friendly results, Asia/Manila day boundaries.
 * Three reports (DEC-154), as tabs (DEC-199): Cycle report, Finance (each cycle's standing as in fpms, DEC-167, and sales by customer in a period), Traceability (a lot code, from fry source to
 * customer) and Cycle report (performance, harvest and survival, water-quality exceptions and incidents of one cycle).
 * Feed and supplement use moved to the Inventory page.
 */
@Component({
    standalone: true,
    imports: FPMS_IMPORTS,
    template: `
        <fpms-page-header title="Reports" subtitle="Cycle reports, finance and traceability, worked out from the farm's records. Owner only.">
            @if (parts.length || (group === 'finance' && finView === 'cycles' && finance()) || (group === 'trace' && (trace() || recall())) || (group === 'summary' && summary())) {
                <button class="fpms-button fpms-button-primary" (click)="print()"><i class="fas fa-print fpms-icon-gap"></i>Print</button>
            }
        </fpms-page-header>
        <section class="fpms-page">
            <div class="fpms-page-inner">
                <!-- DEC-199: the reports as tabs, as on the batch and pond pages; the tab is in the address. -->
                <div class="fpms-tabs no-print fpms-space-bottom-3" role="tablist" aria-label="Reports">
                    @for (o of groups; track o.key) {
                        <button type="button" role="tab" class="fpms-tab" [class.active]="group === o.key" [attr.aria-selected]="group === o.key" (click)="choose(o.key)">{{ o.label }}</button>
                    }
                </div>
                <div class="no-print fpms-list-filters">
                    @switch (group) {
                        @case ('finance') {
                            <!-- DEC-167: Finance opens on every cycle's standing, as in fpms; sales in a period is its second tab. -->
                            <div class="fpms-button-group-toggle fpms-space-bottom-3" role="group" aria-label="Finance view">
                                <button type="button" class="fpms-chip" [attr.aria-pressed]="finView === 'cycles'" (click)="setFinView('cycles')">Cycles</button>
                                <button type="button" class="fpms-chip" [attr.aria-pressed]="finView === 'sales'" (click)="setFinView('sales')">Sales by customer</button>
                            </div>
                            @if (finView === 'sales') {
                            <div class="fpms-filter-bar fpms-space-bottom-3">
                                <label class="fpms-filter">
                                    <span class="fpms-filter-name">Customer</span>
                                    <select [(ngModel)]="f.buyerId">
                                        <option [ngValue]="null">All customers</option>
                                        @for (b of buyers; track b.id) {
                                            <option [ngValue]="b.id">{{ b.name }}</option>
                                        }
                                    </select>
                                </label>
                                <span class="fpms-filter fpms-filter-range" role="group" aria-label="Dates">
                                    <span class="fpms-filter-name" aria-hidden="true">Dates</span>
                                    <input type="date" aria-label="From" [(ngModel)]="f.from" [max]="f.to || null" />
                                    <span class="fpms-filter-sep" aria-hidden="true">–</span>
                                    <input type="date" aria-label="To" [(ngModel)]="f.to" [min]="f.from" />
                                </span>
                                <button class="fpms-button fpms-button-primary" (click)="runReport()" [disabled]="busy() || !canRun()">Run</button>
                                <p class="fpms-filter-note">
                                    @if (rangeTooLong()) { <span class="fpms-danger"><i class="fas fa-exclamation-circle fpms-icon-gap"></i>Choose a range of 24 months or less.</span> }
                                    @else { Sales, payments and what customers still owe in the period. Date range is limited to 24 months. }
                                </p>
                            </div>
                            }
                        }
                        @case ('trace') {
                            <!-- DEC-199: a trace starts from any link in the chain, not only a harvest lot code. -->
                            <form (ngSubmit)="searchTrace()" aria-label="Find something to trace">
                                <div class="fpms-grid-row fpms-align-end-items">
                                    <div class="fpms-field fpms-col-md-6 fpms-space-bottom-2">
                                        <label for="tq">Lot code, dispatch receipt, feed or treatment lot, hatchery receipt, or pond</label>
                                        <input id="tq" name="tq" class="fpms-control" [(ngModel)]="traceQuery" placeholder="e.g. 26-0-24-03-07-02, DR-2026-0031, FG-0601 or GP-01" autocomplete="off" />
                                    </div>
                                    <div class="fpms-field fpms-col-auto fpms-space-bottom-2">
                                        <button type="submit" class="fpms-button fpms-button-primary" [disabled]="traceQuery.trim().length < 2 || busy()"><i class="fas fa-search fpms-icon-gap" aria-hidden="true"></i>Find</button>
                                    </div>
                                </div>
                                @if (recentLots().length) {
                                    <div class="fpms-flex fpms-wrap fpms-align-center-items fpms-gap-2 fpms-space-bottom-2">
                                        <span class="fpms-small fpms-muted">Recent lots:</span>
                                        @for (h of recentLots(); track h.id) {
                                            <button type="button" class="fpms-chip fpms-monospace" (click)="openLot(h.lotCode)">{{ h.lotCode }}</button>
                                        }
                                    </div>
                                }
                                <p class="fpms-small fpms-muted fpms-space-bottom-2">
                                    A lot code or dispatch receipt shows where that harvest came from and where it went. A feed or treatment lot, or a fry delivery,
                                    gives the recall list: every harvest that can contain it and every customer who received it.
                                </p>
                            </form>
                        }
                        @case ('summary') {
                            <div class="fpms-grid-row fpms-align-end-items">
                                <div class="fpms-field fpms-col-md-4">
                                    <label for="cy">Cycle</label>
                                    <select id="cy" class="fpms-control" [(ngModel)]="f.cycleId" (ngModelChange)="parts = []; loadSummary()">
                                        @for (c of cycles; track c.id) {
                                            <option [ngValue]="c.id">{{ c.cycleCode }} ({{ c.status | label: L.CycleStatuses }})</option>
                                        }
                                    </select>
                                </div>
                                <div class="fpms-field fpms-col-auto">
                                    @if (parts.length) {
                                        <button class="fpms-button fpms-button-secondary" (click)="parts = []">Back to the summary</button>
                                    } @else {
                                        <button class="fpms-button fpms-button-secondary" (click)="runReport()" [disabled]="busy() || !canRun()">Full cycle report</button>
                                    }
                                </div>
                            </div>
                            <p class="fpms-small fpms-muted fpms-space-bottom-2">Each pond's production results and the cycle's compliance record. The full cycle report adds growth, feed, finance and incidents, for printing.</p>
                        }
                    }
                </div>

                @if (busy()) {
                    <fpms-loading></fpms-loading>
                }
                @if (group === 'finance' && finView === 'cycles' && !busy()) {
                    @if (financeError() && !finance()) {
                        <div class="fpms-alert fpms-alert-danger" role="alert">
                            <p>The finance report could not be loaded. Check your connection and try again.</p>
                            <button type="button" class="fpms-button fpms-button-compact fpms-button-danger" (click)="loadFinance()">Try again</button>
                        </div>
                    } @else if (finance()) {
                        @let fin = finance();
                        <div class="fpms-report">
                            <div class="fpms-doc-head fpms-report-head">
                                <div>
                                    <div class="fpms-doc-farm">{{ fin.header?.farmName }}</div>
                                    <div class="fpms-small">{{ fin.header?.farmAddress }}</div>
                                    <div class="fpms-small">Farm code {{ fin.header?.farmCode }}</div>
                                </div>
                                <div class="fpms-align-end">
                                    <div class="fpms-doc-title">Finance</div>
                                    <div class="fpms-small"><strong>{{ fin.header?.scope }}</strong></div>
                                    <div class="fpms-small">Generated {{ fin.header?.generatedAtUtc | farmDateTime }} by {{ fin.header?.generatedBy }}</div>
                                </div>
                            </div>
                            <div class="fpms-stat-strip" aria-label="Finance summary">
                                <div class="fpms-stat-card">
                                    <div class="fpms-stat-head"><span class="fpms-stat-label">Sales revenue</span><span class="fpms-stat-icon is-blue"><i class="fas fa-peso-sign" aria-hidden="true"></i></span></div>
                                    <div class="fpms-stat-value">{{ fin.totalRevenue | php }}</div>
                                    <div class="fpms-stat-sub">All cycles</div>
                                </div>
                                <div class="fpms-stat-card">
                                    <div class="fpms-stat-head"><span class="fpms-stat-label">Input costs</span><span class="fpms-stat-icon is-orange"><i class="fas fa-receipt" aria-hidden="true"></i></span></div>
                                    <div class="fpms-stat-value">{{ fin.totalDirectCost | php }}</div>
                                    <div class="fpms-stat-sub">Fry, feed and other stock used</div>
                                </div>
                                <div class="fpms-stat-card">
                                    <div class="fpms-stat-head"><span class="fpms-stat-label">Margin over input costs</span><span class="fpms-stat-icon" [class.is-green]="fin.totalGrossMargin >= 0" [class.is-red]="fin.totalGrossMargin < 0"><i class="fas" [class.fa-arrow-up]="fin.totalGrossMargin >= 0" [class.fa-arrow-down]="fin.totalGrossMargin < 0" aria-hidden="true"></i></span></div>
                                    <div class="fpms-stat-value" [class.fpms-danger]="fin.totalGrossMargin < 0">{{ fin.totalGrossMargin | php }}</div>
                                    <div class="fpms-stat-sub">Before electricity, wages and other expenses</div>
                                </div>
                                <div class="fpms-stat-card">
                                    <div class="fpms-stat-head"><span class="fpms-stat-label">Unpaid</span><span class="fpms-stat-icon" [class.is-amber]="fin.totalUnpaid > 0"><i class="fas fa-hourglass-half" aria-hidden="true"></i></span></div>
                                    <div class="fpms-stat-value">{{ fin.totalUnpaid | php }}</div>
                                    <div class="fpms-stat-sub">{{ fin.unpaidByCustomer.length }} {{ fin.unpaidByCustomer.length === 1 ? 'customer owes' : 'customers owe' }}</div>
                                </div>
                            </div>
                            <div class="fpms-alert fpms-alert-info fpms-small" role="note">
                                <i class="fas fa-info-circle fpms-icon-gap" aria-hidden="true"></i>Margin over input costs = sales revenue − (fry cost + feed used + other stock used). It is not profit: electricity, fuel, wages, lease and other farm expenses are not recorded here. Running cycles are marked Provisional: their figures change until they close.
                            </div>
                            <section class="fpms-panel fpms-table-card" aria-labelledby="fin-cycles-h">
                                <div class="fpms-table-card-head">
                                    <h2 id="fin-cycles-h" class="fpms-table-card-title">Cycles financial standing</h2>
                                    <p class="fpms-table-card-sub no-print">Select a cycle for its breakdown by pond.</p>
                                </div>
                                <div class="fpms-table-card-body">
                                    @if (!fin.cycles.length) {
                                        <fpms-empty text="No cycles recorded yet." icon="fas fa-seedling"></fpms-empty>
                                    } @else {
                                        <div class="fpms-table-scroll">
                                            <table class="fpms-data-table fpms-table-hover fpms-no-bottom fpms-table-cards">
                                                <thead><tr><th scope="col">Cycle</th><th scope="col" class="fpms-align-end">Sales revenue</th><th scope="col" class="fpms-align-end">Input costs</th><th scope="col" class="fpms-align-end">Margin over input costs</th><th scope="col" class="fpms-align-end">Collected · unpaid</th></tr></thead>
                                                <tbody>
                                                    @for (c of fin.cycles; track c.cycleId) {
                                                        <tr (click)="toggleCycle(c.cycleId)" [class.fpms-row-selected]="openCycle() === c.cycleId">
                                                            <td>
                                                                <button type="button" class="fpms-button-link fpms-padding-inline-0 fpms-text-start" [attr.aria-expanded]="openCycle() === c.cycleId" (click)="$event.stopPropagation(); toggleCycle(c.cycleId)">
                                                                    <strong>{{ c.cycleCode }}</strong>
                                                                </button>
                                                                @if (c.isProvisional) { <fpms-badge text="Provisional" tone="warning"></fpms-badge> }
                                                                <div class="fpms-muted fpms-small">{{ c.batches.length }} pond {{ c.batches.length === 1 ? 'batch' : 'batches' }}</div>
                                                            </td>
                                                            <td class="fpms-align-end" data-label="Sales revenue">{{ c.revenue | php }}</td>
                                                            <td class="fpms-align-end" data-label="Input costs">{{ c.directCost | php }}<!-- DEC-174: each cost on its own line, so the breakdown reads as a list, not one wrapped sentence. --><div class="fpms-muted fpms-small fpms-cost-lines"><span>Fry {{ c.fryCost | php }}</span><span>Feed {{ c.feedCost | php }}</span><span>Other {{ c.otherStockCost | php }}</span></div></td>
                                                            <td class="fpms-align-end" data-label="Margin over input costs">
                                                                <strong [class.fpms-success]="c.grossMargin >= 0" [class.fpms-danger]="c.grossMargin < 0">{{ c.grossMargin | php }}</strong>
                                                                <div class="fpms-muted fpms-small">{{ c.grossMarginPct != null ? (c.grossMarginPct | num: 1) + '%' : '—' }}{{ c.costPerKg != null ? ' · ' + (c.costPerKg | php) + ' per kg' : '' }}</div>
                                                            </td>
                                                            <td class="fpms-align-end" data-label="Collected · unpaid">{{ c.collected | php }}<div class="fpms-muted fpms-small">{{ c.unpaid > 0 ? (c.unpaid | php) + ' unpaid' : c.revenue > 0 ? 'Paid in full' : 'No sales yet' }}</div></td>
                                                        </tr>
                                                    }
                                                </tbody>
                                            </table>
                                        </div>
                                    }
                                </div>
                            </section>
                            @if (openCycleRow(); as oc) {
                                <section class="fpms-panel fpms-table-card" aria-labelledby="fin-ponds-h">
                                    <div class="fpms-table-card-head">
                                        <h2 id="fin-ponds-h" class="fpms-table-card-title">By pond · {{ oc.cycleCode }}</h2>
                                    </div>
                                    <div class="fpms-table-card-body">
                                        @for (b of oc.batches; track b.batchId) {
                                            <div class="fpms-recent-row">
                                                <span><strong>{{ b.pondCode }}</strong><span class="fpms-muted"> · {{ batchShort(b.batchCode) }}</span><span class="fpms-block fpms-muted fpms-small">Fry {{ b.fryCost | php }} · Feed {{ b.feedCost | php }} · Other {{ b.otherStockCost | php }}{{ b.costPerKg != null ? ' · ' + (b.costPerKg | php) + ' per kg' : '' }}</span></span>
                                                <span class="fpms-align-end"><strong [class.fpms-success]="b.grossMargin >= 0" [class.fpms-danger]="b.grossMargin < 0">Margin {{ b.grossMargin | php }}</strong><span class="fpms-block fpms-muted fpms-small">Sales {{ b.revenue | php }} · Unpaid {{ b.unpaid | php }}</span></span>
                                            </div>
                                        } @empty {
                                            <fpms-empty text="No pond stocked in this cycle yet." icon="fas fa-water"></fpms-empty>
                                        }
                                    </div>
                                </section>
                            }
                            <section class="fpms-panel fpms-table-card" aria-labelledby="fin-unpaid-h">
                                <div class="fpms-table-card-head">
                                    <h2 id="fin-unpaid-h" class="fpms-table-card-title">Unpaid balances by customer ({{ fin.unpaidByCustomer.length }})</h2>
                                </div>
                                <div class="fpms-table-card-body">
                                    @for (u of fin.unpaidByCustomer; track u.buyerId) {
                                        <a class="fpms-recent-row" [routerLink]="['/app/resources/buyers', u.buyerId]">
                                            <span><strong>{{ u.buyerName }}</strong><span class="fpms-block fpms-muted fpms-small">{{ u.unpaidSaleCount }} open {{ u.unpaidSaleCount === 1 ? 'receipt' : 'receipts' }} · billed {{ u.totalBilled | php }}{{ u.overdueCount ? ' · ' + u.overdueCount + ' overdue' : '' }}</span></span>
                                            <fpms-badge [text]="(u.unpaid | php) + (u.overdueCount ? ' overdue' : ' due')" [tone]="u.overdueCount ? 'danger' : 'warning'"></fpms-badge>
                                        </a>
                                    } @empty {
                                        <fpms-empty text="All sales are paid in full." icon="fas fa-check"></fpms-empty>
                                    }
                                </div>
                            </section>
                        </div>
                    }
                }
                @if (group === 'trace' && !busy()) {
                    @if (traceNotFound()) {
                        <div class="fpms-panel"><div class="fpms-panel-body">
                            <fpms-empty [text]="'Nothing found for ' + traceNotFound() + '. Check the code on the crate, dispatch receipt, feed bag or tally sheet.'" icon="fas fa-search"></fpms-empty>
                        </div></div>
                    } @else if (traceResults()) {
                        @let results = traceResults()!;
                        <section class="fpms-panel fpms-table-card" aria-labelledby="tr-res-h">
                            <div class="fpms-table-card-head"><h2 id="tr-res-h" class="fpms-table-card-title">{{ results.length }} {{ results.length === 1 ? 'match' : 'matches' }}</h2></div>
                            <div class="fpms-table-card-body">
                                @for (x of results; track $index) {
                                    <button type="button" class="fpms-recent-row" (click)="openResult(x)">
                                        <span><fpms-badge [text]="kindLabel(x.kind)" tone="secondary"></fpms-badge> <strong class="fpms-monospace">{{ x.label }}</strong><span class="fpms-block fpms-muted fpms-small">{{ x.detail }}</span></span>
                                        <span class="fpms-muted fpms-small fpms-nowrap">{{ x.kind === 'stockLot' || x.kind === 'fryDelivery' ? 'Recall list' : x.kind === 'batch' ? 'Batch trace' : 'Trace lot' }} <i class="fas fa-chevron-right" aria-hidden="true"></i></span>
                                    </button>
                                }
                            </div>
                        </section>
                    } @else if (recall()) {
                        @let rc = recall();
                        <!-- DEC-199: the recall list, for an inspector or for calling customers. -->
                        <div class="fpms-report">
                            <div class="fpms-doc-head fpms-report-head">
                                <div>
                                    <div class="fpms-doc-title">Recall list</div>
                                    <div><strong>{{ rc.title }}</strong></div>
                                    <div class="fpms-small">{{ rc.detail }}</div>
                                </div>
                                <div class="fpms-align-end">
                                    <div class="fpms-small">Generated {{ rc.generatedAtUtc | farmDateTime }}</div>
                                    <button type="button" class="fpms-button fpms-button-secondary fpms-button-compact no-print fpms-space-top-2" (click)="exportRecall(rc)" [disabled]="busy() || !rc.customers.length"><i class="fas fa-file-csv fpms-icon-gap" aria-hidden="true"></i>Export CSV</button>
                                </div>
                            </div>
                            <div class="fpms-stat-strip" aria-label="Recall summary">
                                <div class="fpms-stat-card"><div class="fpms-stat-head"><span class="fpms-stat-label">Pond batches</span></div><div class="fpms-stat-value">{{ rc.batches.length }}</div><div class="fpms-stat-sub">That received it</div></div>
                                <div class="fpms-stat-card"><div class="fpms-stat-head"><span class="fpms-stat-label">Harvest lots</span></div><div class="fpms-stat-value">{{ rc.lots.length }}</div><div class="fpms-stat-sub">{{ rc.harvestedKg | harvestWeight }} harvested</div></div>
                                <div class="fpms-stat-card"><div class="fpms-stat-head"><span class="fpms-stat-label">Customers</span></div><div class="fpms-stat-value">{{ customerCount(rc) }}</div><div class="fpms-stat-sub">{{ rc.soldKg | num: 1 }} kg dispatched</div></div>
                                <div class="fpms-stat-card">
                                    <div class="fpms-stat-head"><span class="fpms-stat-label">Not dispatched</span>@if (rc.unaccountedKg > 0) { <span class="fpms-stat-icon is-amber"><i class="fas fa-exclamation-triangle" aria-hidden="true"></i></span> }</div>
                                    <div class="fpms-stat-value">{{ rc.notSoldKg + rc.unaccountedKg | num: 1 }} kg</div>
                                    <div class="fpms-stat-sub">{{ rc.notSoldKg | num: 1 }} kg not sold · {{ rc.unaccountedKg | num: 1 }} kg {{ rc.unaccountedKg > 0 ? 'still on hand or unrecorded' : 'unaccounted' }}</div>
                                </div>
                            </div>
                            <section class="fpms-panel fpms-table-card" aria-labelledby="rc-cust-h">
                                <div class="fpms-table-card-head"><h2 id="rc-cust-h" class="fpms-table-card-title">Customers to contact</h2></div>
                                <div class="fpms-table-card-body">
                                    @if (!rc.customers.length) {
                                        <fpms-empty text="No lot that can contain it has been dispatched." icon="fas fa-truck"></fpms-empty>
                                    } @else {
                                        <div class="fpms-table-scroll">
                                            <table class="fpms-data-table fpms-table-compact fpms-no-bottom fpms-table-cards">
                                                <thead><tr><th scope="col">Customer</th><th scope="col">Contact</th><th scope="col">Dispatch</th><th scope="col">Lot code</th><th scope="col" class="fpms-align-end">Kg</th></tr></thead>
                                                <tbody>
                                                    @for (c of rc.customers; track $index) {
                                                        <tr>
                                                            <td data-label="Customer"><strong>{{ c.buyerName }}</strong></td>
                                                            <td data-label="Contact">{{ c.contactPerson || '—' }}@if (c.phone) { <div class="fpms-muted">{{ c.phone }}</div> }</td>
                                                            <td data-label="Dispatch"><a [routerLink]="['/app/sales', c.saleId]" class="fpms-monospace">{{ c.dispatchReceiptNo || 'No receipt no.' }}</a><div class="fpms-muted">{{ c.saleDate | farmDate }}</div></td>
                                                            <td data-label="Lot code"><button type="button" class="fpms-button-link fpms-padding-inline-0 fpms-monospace" (click)="openLot(c.lotCode)">{{ c.lotCode }}</button></td>
                                                            <td data-label="Kg" class="fpms-align-end">{{ c.kg | num: 1 }}</td>
                                                        </tr>
                                                    }
                                                </tbody>
                                            </table>
                                        </div>
                                    }
                                </div>
                            </section>
                            <section class="fpms-panel fpms-table-card" aria-labelledby="rc-lots-h">
                                <div class="fpms-table-card-head"><h2 id="rc-lots-h" class="fpms-table-card-title">Harvest lots that can contain it</h2><p class="fpms-table-card-sub">Harvested on or after the first day it was fed or applied{{ rc.source === 'fryDelivery' ? '; for fry, every harvest of the ponds stocked from it' : '' }}.</p></div>
                                <div class="fpms-table-card-body">
                                    @if (!rc.lots.length) {
                                        <fpms-empty text="No harvest yet from a pond that received it." icon="fas fa-shrimp"></fpms-empty>
                                    } @else {
                                        <div class="fpms-table-scroll">
                                            <table class="fpms-data-table fpms-table-compact fpms-no-bottom fpms-table-cards">
                                                <thead><tr><th scope="col">Lot code</th><th scope="col">Pond · harvested</th><th scope="col" class="fpms-align-end">Harvested kg</th><th scope="col" class="fpms-align-end">Dispatched</th><th scope="col" class="fpms-align-end">Not sold · unaccounted</th></tr></thead>
                                                <tbody>
                                                    @for (l of rc.lots; track l.harvestId) {
                                                        <tr>
                                                            <td data-label="Lot code"><button type="button" class="fpms-button-link fpms-padding-inline-0 fpms-monospace" (click)="openLot(l.lotCode)">{{ l.lotCode || 'No lot code' }}</button></td>
                                                            <td data-label="Pond · harvested">{{ l.pondCode }}<div class="fpms-muted">{{ l.harvestedAtUtc | farmDate }}</div></td>
                                                            <td data-label="Harvested kg" class="fpms-align-end">{{ l.kg | num: 1 }}</td>
                                                            <td data-label="Dispatched" class="fpms-align-end">{{ l.soldKg | num: 1 }}</td>
                                                            <td data-label="Not sold · unaccounted" class="fpms-align-end">{{ l.notSoldKg | num: 1 }} · <span [class.fpms-warning-text]="l.unaccountedKg > 0">{{ l.unaccountedKg | num: 1 }}@if (l.unaccountedKg > 0) { <i class="fas fa-exclamation-triangle fpms-icon-gap" aria-hidden="true"></i> }</span></td>
                                                        </tr>
                                                    }
                                                </tbody>
                                            </table>
                                        </div>
                                    }
                                </div>
                            </section>
                            <section class="fpms-panel fpms-table-card" aria-labelledby="rc-b-h">
                                <div class="fpms-table-card-head"><h2 id="rc-b-h" class="fpms-table-card-title">Pond batches that received it</h2></div>
                                <div class="fpms-table-card-body">
                                    @for (b of rc.batches; track b.batchId) {
                                        <a class="fpms-recent-row" [routerLink]="['/app/production/batches', b.batchId]"><span><strong>{{ b.pondCode }}</strong> · {{ b.batchCode }}<span class="fpms-block fpms-muted fpms-small">Cycle {{ b.cycleCode }}</span></span><span>{{ b.received }}</span></a>
                                    } @empty {
                                        <div class="fpms-recent-row"><span class="fpms-muted">Not used on any pond yet.</span><span></span></div>
                                    }
                                </div>
                            </section>
                        </div>
                    } @else if (trace()) {
                        @let t = trace();
                        @let h = t.harvests[0];
                        <!-- DEC-168, DEC-199: the lot's chain from fry source to customer, with its completeness check and kg balance. -->
                        <section class="fpms-panel fpms-table-card" aria-labelledby="tr-chk-h">
                            <div class="fpms-table-card-head">
                                <h2 id="tr-chk-h" class="fpms-table-card-title">Lot <span class="fpms-monospace">{{ t.lotCode }}</span> · {{ t.pondCode }} · {{ t.batchCode }}</h2>
                                <a class="fpms-button fpms-button-secondary fpms-button-compact fpms-table-card-action no-print" [routerLink]="['/app/reports/trace/lot', t.lotCode]" [queryParams]="{ from: 'reports' }">Full trace report</a>
                            </div>
                            <ul class="fpms-notices">
                                @for (c of lotChecks(t); track c.text) {
                                    <li [class.warn]="!c.ok"><i class="fas" [class.fa-check]="c.ok" [class.fa-exclamation-triangle]="!c.ok" aria-hidden="true"></i><span><span class="fpms-visually-hidden">{{ c.ok ? 'Done:' : 'Check:' }} </span>{{ c.text }}</span></li>
                                }
                            </ul>
                        </section>
                        <ol class="fpms-list-unstyled fpms-no-bottom" aria-label="From fry source to customer">
                            <li>
                                <section class="fpms-panel fpms-table-card" aria-labelledby="tr-1">
                                    <div class="fpms-table-card-head"><h2 id="tr-1" class="fpms-table-card-title">1 · Fry source</h2></div>
                                    <div class="fpms-table-card-body">
                                        @if (t.frySource; as fs) {
                                            <div class="fpms-recent-row"><span class="fpms-muted">Hatchery</span><span>{{ fs.hatcheryName }}{{ fs.bfarAccreditationNo ? ' · BFAR ' + fs.bfarAccreditationNo : '' }}</span></div>
                                            <div class="fpms-recent-row"><span class="fpms-muted">Delivery</span><span>Receipt {{ fs.hatcheryBatchNumber || '—' }} · received {{ fs.deliveryDate | farmDate }}{{ fs.plAgeDays != null ? ' · PL' + fs.plAgeDays : '' }}</span></div>
                                            <div class="fpms-recent-row"><span class="fpms-muted">SFSC · PL health certificate</span><span>{{ fs.sfscNo || 'No SFSC no.' }} · {{ fs.plHealthCertificateNo || 'No certificate no.' }}</span></div>
                                            <button type="button" class="fpms-recent-row no-print" (click)="openRecall('fryDelivery', fs.deliveryId)"><span class="fpms-muted">Every lot from this delivery</span><span>Recall list <i class="fas fa-chevron-right" aria-hidden="true"></i></span></button>
                                        } @else {
                                            <div class="fpms-recent-row"><span class="fpms-muted">Not recorded</span><span></span></div>
                                        }
                                    </div>
                                </section>
                            </li>
                            <li>
                                <section class="fpms-panel fpms-table-card" aria-labelledby="tr-2">
                                    <div class="fpms-table-card-head"><h2 id="tr-2" class="fpms-table-card-title">2 · Pond batch</h2></div>
                                    <div class="fpms-table-card-body">
                                        <a class="fpms-recent-row" [routerLink]="['/app/production/batches', t.batchId]"><span class="fpms-muted">Pond · batch · cycle</span><span><strong>{{ t.pondCode }}</strong> · {{ t.batchCode }} · {{ t.cycleCode }}</span></a>
                                        @if (t.stocking?.stockingDate) {
                                            <div class="fpms-recent-row"><span class="fpms-muted">Stocked</span><span>{{ t.stocking.stockingDate | farmDate }} · {{ t.stocking.plStocked | num: 0 }} PL</span></div>
                                        }
                                    </div>
                                </section>
                            </li>
                            <li>
                                <section class="fpms-panel fpms-table-card" aria-labelledby="tr-3">
                                    <div class="fpms-table-card-head"><h2 id="tr-3" class="fpms-table-card-title">3 · Feed and treatments up to the harvest</h2><p class="fpms-table-card-sub no-print">Select a lot for its recall list.</p></div>
                                    <div class="fpms-table-card-body">
                                        @for (fl of t.feedLots; track $index) {
                                            <div class="fpms-recent-row"><span><span class="fpms-chip fpms-monospace">{{ fl.lotNumber || 'no lot no.' }}</span> {{ fl.product }}</span><span>{{ fl.kg | num: 1 }} kg{{ fl.firstFedOn ? ' · ' + (fl.firstFedOn | farmDate) + ' to ' + (fl.lastFedOn | farmDate) : '' }}@if (fl.lotNumber) { <button type="button" class="fpms-button-link fpms-space-start-2 no-print" (click)="findStockLot(fl.lotNumber)">Recall</button> }</span></div>
                                        } @empty {
                                            <div class="fpms-recent-row"><span class="fpms-muted">No feed recorded.</span><span></span></div>
                                        }
                                        @for (tr of t.treatments; track $index) {
                                            <div class="fpms-recent-row">
                                                <span><span class="fpms-chip fpms-monospace">{{ tr.lotNumber || '—' }}</span> {{ tr.product || 'Treatment' }}<span class="fpms-block fpms-muted fpms-small">{{ tr.date | farmDate }}{{ tr.quantity ? ' · ' + tr.quantity : '' }}{{ tr.reason ? ' · ' + tr.reason : '' }}</span></span>
                                                <span>
                                                    @if (tr.earliestSafeHarvestDate) {
                                                        <fpms-badge [text]="tr.withdrawalNotMet ? 'Harvested before ' + (tr.earliestSafeHarvestDate | farmDate) : 'Cleared (' + (tr.earliestSafeHarvestDate | farmDate) + ')'" [tone]="tr.withdrawalNotMet ? 'danger' : 'success'"></fpms-badge>
                                                    }
                                                    @if (tr.lotNumber) { <button type="button" class="fpms-button-link fpms-space-start-2 no-print" (click)="findStockLot(tr.lotNumber)">Recall</button> }
                                                </span>
                                            </div>
                                        }
                                    </div>
                                </section>
                            </li>
                            <li>
                                <section class="fpms-panel fpms-table-card" aria-labelledby="tr-4">
                                    <div class="fpms-table-card-head"><h2 id="tr-4" class="fpms-table-card-title">4 · Harvest and where it went</h2></div>
                                    <div class="fpms-table-card-body">
                                        @if (h) {
                                            <div class="fpms-recent-row"><span class="fpms-muted">Harvested</span><span>{{ h.harvestedAtUtc | farmDate }} · {{ h.harvestType | label: L.HarvestTypes }} · {{ h.totalKg | harvestWeight }}</span></div>
                                        }
                                        @for (sl of t.sales; track $index) {
                                            <a class="fpms-recent-row" [routerLink]="['/app/sales', sl.saleId]"><span><span class="fpms-chip fpms-monospace">{{ sl.dispatchReceiptNo || 'no receipt no.' }}</span> {{ sl.buyerName }}<span class="fpms-block fpms-muted fpms-small">{{ sl.saleDate | farmDate }}</span></span><span>{{ sl.kg | num: 1 }} kg · {{ sl.amount | php }}</span></a>
                                        } @empty {
                                            <div class="fpms-recent-row"><span class="fpms-muted">No sale from this lot yet.</span><span></span></div>
                                        }
                                        @for (d of t.disposals; track $index) {
                                            <div class="fpms-recent-row"><span class="fpms-muted">Not sold: {{ (d.reason | label: L.DisposalReasons).toLowerCase() }}</span><span>{{ d.kg | num: 1 }} kg</span></div>
                                        }
                                        <!-- DEC-199: the kg balance of the lot. -->
                                        <div class="fpms-recent-row"><span><strong>Kg balance</strong></span><span>{{ t.harvestedKg | num: 1 }} harvested = {{ t.soldKg | num: 1 }} sold + {{ t.disposedKg | num: 1 }} not sold + <span [class.fpms-warning-text]="t.unaccountedKg > 0">{{ t.unaccountedKg | num: 1 }} unaccounted</span></span></div>
                                    </div>
                                </section>
                            </li>
                        </ol>
                    }
                }
                @if (group === 'summary' && !parts.length && !busy()) {
                    @if (summaryError()) {
                        <div class="fpms-alert fpms-alert-danger" role="alert">
                            <p>The cycle report could not be loaded. Check your connection and try again.</p>
                            <button type="button" class="fpms-button fpms-button-compact fpms-button-danger" (click)="loadSummary()">Try again</button>
                        </div>
                    } @else if (summary()) {
                        @let perf = summary()!.perf;
                        @let comp = summary()!.comp;
                        <!-- DEC-168: production results by pond, then the compliance record, as in fpms. -->
                        <section class="fpms-panel fpms-table-card" aria-labelledby="cs-prod-h">
                            <div class="fpms-table-card-head"><h2 id="cs-prod-h" class="fpms-table-card-title">Production results · {{ perf.cycleCode }}</h2></div>
                            <div class="fpms-table-card-body">
                                @for (b of perf.batches; track b.batchId) {
                                    @let ind = b.indicators;
                                    <a class="fpms-recent-row" [routerLink]="['/app/production/batches', b.batchId]">
                                        <span><strong>{{ b.pondCode }}</strong> · {{ b.batchCode }}<span class="fpms-block fpms-muted fpms-small">{{ ind?.stockingDensityPerM2 != null ? (ind.stockingDensityPerM2 | num: 1) + ' PL/m²' : '—' }} · DOC {{ ind?.cultureDays ?? ind?.doc ?? '—' }} · feed {{ (ind?.cumulativeFeedKg ?? 0) | num: 0 }} kg</span></span>
                                        <span class="fpms-align-end"><strong>{{ (ind?.totalHarvestKg ?? 0) | num: 1 }} kg</strong> · ABW {{ (ind?.latestSampleAbwG ?? ind?.currentAbwG) != null ? ((ind.latestSampleAbwG ?? ind.currentAbwG) | num: 2) + ' g' : '—' }}<span class="fpms-block fpms-muted fpms-small">FCR {{ (ind?.finalFcr ?? ind?.fcrToDate) != null ? ((ind.finalFcr ?? ind.fcrToDate) | num: 2) : '—' }} · survival {{ (ind?.survivalRatePct ?? ind?.estimatedSurvivalPct) != null ? ((ind.survivalRatePct ?? ind.estimatedSurvivalPct) | num: 1) + '%' : '—' }}</span></span>
                                    </a>
                                } @empty {
                                    <fpms-empty text="No pond stocked in this cycle yet." icon="fas fa-water"></fpms-empty>
                                }
                            </div>
                        </section>
                        <section class="fpms-panel fpms-table-card" aria-labelledby="cs-comp-h">
                            <div class="fpms-table-card-head">
                                <h2 id="cs-comp-h" class="fpms-table-card-title">Compliance record</h2>
                                <p class="fpms-table-card-sub">{{ comp.waterQualityExceptions.length }} water-quality {{ comp.waterQualityExceptions.length === 1 ? 'exception' : 'exceptions' }} · {{ comp.mortalityEvents.length }} mortality {{ comp.mortalityEvents.length === 1 ? 'record' : 'records' }} · {{ comp.chemicalApplications.length }} {{ comp.chemicalApplications.length === 1 ? 'application' : 'applications' }}</p>
                            </div>
                            <div class="fpms-table-card-body">
                                @for (w of comp.waterQualityExceptions; track $index) {
                                    <div class="fpms-recent-row">
                                        <span><strong>{{ w.pondCode }}</strong> · {{ w.parameterName }} {{ w.value | num: 2 }} {{ w.unitCode }}<span class="fpms-block fpms-muted fpms-small">{{ w.observedAtUtc | farmDateTime }}{{ w.optimalRange ? ' · range ' + w.optimalRange : '' }}</span></span>
                                        <fpms-badge [text]="w.isResolved ? 'Resolved' : 'Open alert'" [tone]="w.isResolved ? 'success' : 'warning'"></fpms-badge>
                                    </div>
                                }
                                @for (m of comp.mortalityEvents; track m.logId) {
                                    <a class="fpms-recent-row" [routerLink]="['/app/logbook', m.logId]">
                                        <span><strong>{{ m.pondCode }}</strong> · mortality {{ m.count | num: 0 }} pcs<span class="fpms-block fpms-muted fpms-small">{{ m.cause | label: L.MortalityCauses }}{{ m.causeDetail ? ': ' + m.causeDetail : '' }} · {{ m.observedAtUtc | farmDateTime }}</span></span>
                                        @if (m.isHighMortality) { <fpms-badge text="High mortality" tone="danger"></fpms-badge> }
                                    </a>
                                }
                                @for (c of comp.chemicalApplications; track c.logId) {
                                    <a class="fpms-recent-row" [routerLink]="['/app/logbook', c.logId]">
                                        <span><strong>{{ c.pondCode }}</strong> · {{ c.products || 'Treatment' }}<span class="fpms-block fpms-muted fpms-small">{{ c.reason ? c.reason + ' · ' : '' }}{{ c.observedAtUtc | farmDateTime }}</span></span>
                                        @if (c.safeHarvestDate) { <span class="fpms-chip fpms-monospace">Safe {{ c.safeHarvestDate | farmDate }}</span> }
                                    </a>
                                }
                                @if (!comp.waterQualityExceptions.length && !comp.mortalityEvents.length && !comp.chemicalApplications.length) {
                                    <fpms-empty text="No water-quality exception, mortality or treatment recorded in this cycle." icon="fas fa-check"></fpms-empty>
                                }
                            </div>
                        </section>
                    }
                }
                @if (parts.length && !busy()) {
                    <div class="fpms-report">
                        @for (part of parts; track part.key + $index; let first = $first) {
                        @let r = part.r;
                        @let shown = part.key;
                        @if (first) {
                        @if (r.header) {
                            <div class="fpms-doc-head fpms-report-head">
                                <div>
                                    <div class="fpms-doc-farm">{{ r.header.farmName }}</div>
                                    <div class="fpms-small">{{ r.header.farmAddress }}</div>
                                    <div class="fpms-small">Farm code {{ r.header.farmCode }}</div>
                                </div>
                                <div class="fpms-align-end">
                                    <div class="fpms-doc-title">{{ groupTitle() }}</div>
                                    <div class="fpms-small"><strong>{{ r.header.scope }}</strong></div>
                                    <div class="fpms-small">Generated {{ r.header.generatedAtUtc | farmDateTime }} by {{ r.header.generatedBy }}</div>
                                </div>
                            </div>
                        } @else {
                            <div class="fpms-doc-head fpms-report-head">
                                <div>
                                    <div class="fpms-doc-farm">{{ session.tenant?.name }}</div>
                                </div>
                                <div class="fpms-align-end">
                                    <div class="fpms-doc-title">{{ groupTitle() }}</div>
                                    <div class="fpms-small"><strong>{{ f.from }} → {{ f.to }}</strong></div>
                                    <div class="fpms-small">Generated {{ generatedAt | farmDateTime }}</div>
                                </div>
                            </div>
                        }

                        }
                        @if (parts.length > 1) {
                            <div class="fpms-report-part-head">
                                <h2 class="fpms-report-part-title">{{ part.label }}</h2>
                                @if (can('Farm.Reports')) {
                                    <button type="button" class="fpms-button fpms-button-secondary fpms-button-compact no-print" (click)="exportPart(part)" [disabled]="busy()"><i class="fas fa-file-csv fpms-icon-gap"></i>Export CSV</button>
                                }
                            </div>
                        } @else if (can('Farm.Reports')) {
                            <div class="fpms-report-part-head no-print">
                                <span></span>
                                <button type="button" class="fpms-button fpms-button-secondary fpms-button-compact" (click)="exportPart(part)" [disabled]="busy()"><i class="fas fa-file-csv fpms-icon-gap"></i>Export CSV</button>
                            </div>
                        }
                        @switch (shown) {
                            @case ('cycle') {
                                <div class="fpms-panel">
                                    <div class="fpms-panel-body">
                                        <div class="fpms-flex fpms-wrap fpms-justify-between">
                                            <div>
                                                <strong>Cycle {{ r.cycleCode }}</strong> · <fpms-badge [text]="r.status | label: L.CycleStatuses"></fpms-badge>
                                                <span class="fpms-label fpms-icon-gap" [class.fpms-label-success]="r.isFinal" [class.fpms-label-warning]="!r.isFinal">{{ r.isFinal ? 'Final' : 'Provisional (cycle not closed)' }}</span>
                                                <div class="fpms-small">Hatchery <span [title]="r.hatcheryName">{{ r.hatcheryShortCode || r.hatcheryName }}</span> · receipt {{ r.hatcheryLotNumber || '—' }}</div>
                                            </div>
                                        </div>
                                        <section class="fpms-summary" aria-label="Summary"><dl class="fpms-figures fpms-figures-sm">
                                    <div class="fpms-figure"><dt class="l">PL stocked</dt><dd class="v">{{ r.totalPlStocked | num: 0 }}</dd></div>
                                    <div class="fpms-figure"><dt class="l">Feed (kg)</dt><dd class="v">{{ r.totalFeedKg | num: 1 }}</dd></div>
                                    <div class="fpms-figure"><dt class="l">Harvest (kg)</dt><dd class="v">{{ r.totalHarvestKg | num: 1 }}</dd></div>
                                    <div class="fpms-figure"><dt class="l">Cycle FCR</dt><dd class="v">{{ r.cycleFcr | num: 2 }}</dd></div>
                                    <div class="fpms-figure"><dt class="l">Survival</dt><dd class="v">{{ r.cycleSurvivalPct | num: 1 }}%</dd></div>
                                    <div class="fpms-figure"><dt class="l">Margin</dt><dd class="v" [class.fpms-danger]="r.finance?.margin < 0">{{ r.finance?.margin | php }}</dd><dd class="s">Over feed, chemicals and PL</dd></div>
                                </dl></section>
                                        <h4 class="fpms-section-h">Financial performance</h4>
                                        <ng-container *ngTemplateOutlet="financeTable; context: { $implicit: r.finance }"></ng-container>
                                    </div>
                                </div>
                                @for (b of r.batches; track b.batchId) {
                                    <div class="fpms-panel fpms-break">
                                        <div class="fpms-panel-head">
                                            <h3 class="fpms-panel-title">Batch {{ b.batchCode }} · pond {{ b.pondCode }} ({{ b.pondAreaM2 | num: 0 }} m²) · <fpms-badge [text]="b.status | label: L.BatchStatuses"></fpms-badge></h3>
                                        </div>
                                        <div class="fpms-panel-body">
                                            <h4 class="fpms-section-h">Stocking</h4>
                                            <p>
                                                {{ b.stockingDate ? (b.stockingDate | farmDate) : 'Not stocked' }} · {{ b.plCountStocked | num: 0 }} PL · PL age {{ b.plAgeDays ?? '—' }} · fry receipt {{ b.hatcheryLotNumber || '—' }} ·
                                                density {{ b.indicators?.stockingDensityPerM2 | num: 2 }} PL/m² · {{ b.hatcheryCertificationStatusAtStocking }}
                                                @if (b.failureReason) { <br /><span class="fpms-danger">Failed cycle: {{ b.failureReason }}</span> }
                                            </p>
                                            <h4 class="fpms-section-h">Indicators <span class="fpms-section-aside">({{ b.isFinal ? 'final, stored at closure' : 'live' }})</span></h4>
                                            <dl class="fpms-facts fpms-space-bottom-3">
                                                <div><dt>Days of culture</dt><dd>{{ b.indicators?.cultureDays ?? b.indicators?.doc ?? '—' }}</dd></div>
                                                <div><dt>ABW (g)</dt><dd>{{ (b.indicators?.finalAbwG ?? b.indicators?.currentAbwG) | num: 2 }}</dd></div>
                                                <div><dt>Feed (kg)</dt><dd>{{ b.indicators?.cumulativeFeedKg | num: 1 }}</dd></div>
                                                <div><dt>Harvest (kg)</dt><dd>{{ b.indicators?.totalHarvestKg | num: 1 }}</dd></div>
                                                <div><dt>{{ b.isFinal ? 'Final FCR' : 'FCR to date' }}</dt><dd>{{ (b.isFinal ? b.indicators?.finalFcr : b.indicators?.fcrToDate) | num: 2 }}</dd></div>
                                                <div><dt>{{ b.isFinal ? 'Survival' : 'Est. survival' }}</dt><dd>{{ (b.isFinal ? b.indicators?.survivalRatePct : b.indicators?.estimatedSurvivalPct) | num: 1 }}%</dd></div>
                                                <div><dt>Mortality</dt><dd>{{ b.indicators?.cumulativeMortality | num: 0 }}</dd></div>
                                                <div><dt>Pieces harvested</dt><dd>{{ b.indicators?.harvestedPieces | num: 0 }}</dd></div>
                                            </dl>
                                            <h4 class="fpms-section-h">Harvests</h4>
                                            <ng-container *ngTemplateOutlet="harvestTable; context: { $implicit: b.harvests }"></ng-container>
                                            <h4 class="fpms-section-h">Financial performance</h4>
                                            <ng-container *ngTemplateOutlet="financeTable; context: { $implicit: b.finance }"></ng-container>
                                            <div class="fpms-grid-row">
                                                <div class="fpms-col-xl-6">
                                                    <h4 class="fpms-section-h">Feed consumption</h4>
                                                    <div class="fpms-table-scroll">
                                                    <table class="fpms-data-table fpms-table-compact">
                                                        <thead><tr><th>Feed</th><th class="fpms-align-end">Kg</th><th class="fpms-align-end">Cost</th></tr></thead>
                                                        <tbody>
                                                            @for (x of b.feed; track $index) {
                                                                <tr><td>{{ x.itemName }}</td><td class="fpms-align-end">{{ x.quantityKg | num: 1 }}</td><td class="fpms-align-end">{{ x.cost | php }}</td></tr>
                                                            } @empty {
                                                                <tr><td colspan="4" class="fpms-muted">No feeding logs.</td></tr>
                                                            }
                                                        </tbody>
                                                    </table>
                                                    </div>
                                                    <h4 class="fpms-section-h">Growth</h4>
                                                    <div class="fpms-table-scroll">
                                                    <table class="fpms-data-table fpms-table-compact">
                                                        <thead><tr><th>Date</th><th>DOC</th><th class="fpms-align-end">Sample</th><th class="fpms-align-end">ABW (g)</th></tr></thead>
                                                        <tbody>
                                                            @for (g of b.growth; track $index) {
                                                                <tr><td>{{ g.date | farmDate }}</td><td>{{ g.doc }}</td><td class="fpms-align-end">{{ g.sampleCount ?? '—' }}</td><td class="fpms-align-end">{{ g.abwG | num: 2 }}</td></tr>
                                                            } @empty {
                                                                <tr><td colspan="4" class="fpms-muted">No growth samples.</td></tr>
                                                            }
                                                        </tbody>
                                                    </table>
                                                    </div>
                                                </div>
                                                <div class="fpms-col-xl-6">
                                                    <h4 class="fpms-section-h">Water quality (weekly)</h4>
                                                    <div class="fpms-table-scroll">
                                                    <table class="fpms-data-table fpms-table-compact">
                                                        <thead><tr><th>Week of</th><th>Parameter</th><th class="fpms-align-end">Avg</th><th class="fpms-align-end">Min–max</th><th class="fpms-align-end">Out of range</th></tr></thead>
                                                        <tbody>
                                                            @for (w of b.waterQuality; track $index) {
                                                                <tr>
                                                                    <td>{{ w.weekStart | farmDate }}</td><td>{{ w.parameterName }}</td>
                                                                    <td class="fpms-align-end">{{ w.average | num: 2 }} {{ w.unitCode }}</td>
                                                                    <td class="fpms-align-end">{{ w.min | num: 2 }}–{{ w.max | num: 2 }}</td>
                                                                    <td class="fpms-align-end" [class.fpms-danger]="w.outOfRangeCount > 0">{{ w.outOfRangeCount }} / {{ w.readings }}</td>
                                                                </tr>
                                                            } @empty {
                                                                <tr><td colspan="5" class="fpms-muted">No water-quality readings.</td></tr>
                                                            }
                                                        </tbody>
                                                    </table>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                }
                            }
                            @case ('harvest') {
                                <section class="fpms-summary" aria-label="Summary"><dl class="fpms-figures fpms-figures-sm">
                                    <div class="fpms-figure"><dt class="l">Harvested kg</dt><dd class="v">{{ r.totalKg | num: 1 }}</dd></div>
                                    <div class="fpms-figure"><dt class="l">Pieces</dt><dd class="v">{{ r.totalPieces | num: 0 }}</dd></div>
                                    <div class="fpms-figure"><dt class="l">Weighted ABW</dt><dd class="v">{{ r.weightedAbwG | num: 2 }} g</dd></div>
                                    <div class="fpms-figure"><dt class="l">Sales</dt><dd class="v">{{ r.salesAmount | php }}</dd><dd class="s">{{ r.soldKg | num: 1 }} kg sold</dd></div>
                                </dl></section>
                                <div class="fpms-panel"><div class="fpms-panel-head"><h3 class="fpms-panel-title">By batch</h3></div>
                                    <div class="fpms-panel-body fpms-space-0">
                                        <div class="fpms-table-scroll">
                                        <table class="fpms-data-table fpms-table-compact fpms-no-bottom">
                                            <thead><tr>
                                                <th fpmsSort="pondCode" [pager]="ps('hb')" title="Pond, batch and cycle">Batch</th>
                                                <th class="fpms-align-end" fpmsSort="totalKg" [pager]="ps('hb')">Kg</th><th class="fpms-align-end" fpmsSort="pieces" [pager]="ps('hb')">Pieces</th>
                                                <th class="fpms-align-end" fpmsSort="weightedAbwG" [pager]="ps('hb')">Weighted ABW</th><th class="fpms-align-end" fpmsSort="survivalRatePct" [pager]="ps('hb')">Survival</th>
                                            </tr></thead>
                                            <tbody>
                                                @for (b of view('hb', r.batches); track b.batchId) {
                                                    <tr><td><span class="fpms-pond-tag" [title]="b.batchCode">{{ b.pondCode }}</span> {{ batchShort(b.batchCode) }}<div class="fpms-muted">Cycle {{ unbroken(b.cycleCode) }}</div></td><td class="fpms-align-end">{{ b.totalKg | num: 1 }}</td><td class="fpms-align-end">{{ b.pieces | num: 0 }}</td><td class="fpms-align-end">{{ b.weightedAbwG | num: 2 }}</td><td class="fpms-align-end">{{ b.survivalRatePct | num: 1 }}%</td></tr>
                                                }
                                            </tbody>
                                            @if (r.batches?.length > 1) {
                                                <tfoot><tr><td>Total</td><td class="fpms-align-end">{{ sum(r.batches, 'totalKg') | num: 1 }}</td><td class="fpms-align-end">{{ sum(r.batches, 'pieces') | num: 0 }}</td><td></td><td></td></tr></tfoot>
                                            }
                                        </table>
                                        </div>
                                    </div>
                                </div>
                                <div class="fpms-grid-row">
                                    <div class="fpms-col-12">
                                        <div class="fpms-panel"><div class="fpms-panel-head"><h3 class="fpms-panel-title">Customer allocation</h3></div>
                                            <div class="fpms-panel-body fpms-space-0">
                                                <div class="fpms-table-scroll">
                                                <table class="fpms-data-table fpms-table-compact fpms-no-bottom">
                                                    <thead><tr><th>Customer</th><th class="fpms-align-end">Kg</th><th class="fpms-align-end">Amount</th><th class="fpms-align-end">Share</th></tr></thead>
                                                    <tbody>
                                                        @for (a of r.buyerAllocation; track $index) {
                                                            <tr><td>{{ a.buyerName }}</td><td class="fpms-align-end">{{ a.kg | num: 1 }}</td><td class="fpms-align-end">{{ a.amount | php }}</td><td class="fpms-align-end">{{ a.pct | num: 1 }}%</td></tr>
                                                        } @empty {
                                                            <tr><td colspan="4" class="fpms-muted">No sales of these harvests.</td></tr>
                                                        }
                                                    </tbody>
                                                    @if (r.buyerAllocation?.length > 1) {
                                                        <tfoot><tr><td>Total</td><td class="fpms-align-end">{{ sum(r.buyerAllocation, 'kg') | num: 1 }}</td><td class="fpms-align-end">{{ sum(r.buyerAllocation, 'amount') | php }}</td><td></td></tr></tfoot>
                                                    }
                                                </table>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                                <div class="fpms-panel"><div class="fpms-panel-head"><h3 class="fpms-panel-title">Harvests</h3></div>
                                    <div class="fpms-panel-body"><ng-container *ngTemplateOutlet="harvestTable; context: { $implicit: r.harvests }"></ng-container></div>
                                </div>
                            }
                            @case ('failure') {
                                <div class="fpms-panel">
                                    <div class="fpms-panel-body">
                                        @if (r.cycleCode) {
                                            <p class="fpms-space-bottom-1"><strong>Cycle {{ r.cycleCode }}</strong> · Hatchery <span [title]="r.hatcheryName">{{ r.hatcheryShortCode || r.hatcheryName }}</span> ({{ r.hatcheryAccreditation }})</p>
                                        }
                                        @if (r.cycleFailureReason) {
                                            <p class="fpms-space-bottom-1">Historical cycle incident on {{ r.cycleFailureDate | farmDate }}: {{ r.cycleFailureReason }} · estimated loss {{ r.cycleEstimatedLossPhp | php }}</p>
                                        }

                                    </div>
                                </div>
                                @for (b of r.batches; track $index) {
                                    <div class="fpms-panel fpms-break">
                                        <div class="fpms-panel-head"><h3 class="fpms-panel-title">Batch {{ b.batchCode }} · pond {{ b.pondCode }} ({{ b.pondAreaM2 | num: 0 }} m²)</h3></div>
                                        <div class="fpms-panel-body">
                                            <dl class="fpms-grid-row fpms-space-bottom-2 fpms-dl">
                                                <dt class="fpms-col-md-3">Stocked</dt><dd class="fpms-col-md-3">{{ b.stockingDate | farmDate }} · {{ b.plCountStocked | num: 0 }} PL · lot {{ b.hatcheryLotNumber || '—' }}</dd>
                                                <dt class="fpms-col-md-3">Hatchery certification</dt><dd class="fpms-col-md-3">{{ b.hatcheryCertificationStatusAtStocking }}</dd>
                                                <dt class="fpms-col-md-3">Incident date</dt><dd class="fpms-col-md-3">{{ b.failureDate | farmDate }} (DOC {{ b.docAtFailure ?? '—' }})</dd>
                                                <dt class="fpms-col-md-3">Estimated loss</dt><dd class="fpms-col-md-3">{{ b.estimatedLossPhp | php }}</dd>
                                                <dt class="fpms-col-md-3">Recorded reason</dt><dd class="fpms-col-md-9">{{ b.failureReason }}</dd>
                                                <dt class="fpms-col-md-3">Est. population / biomass</dt><dd class="fpms-col-md-3">{{ b.indicators?.estimatedPopulation | num: 0 }} / {{ b.indicators?.estimatedBiomassKg | num: 1 }} kg</dd>
                                                <dt class="fpms-col-md-3">Inventory used (cost)</dt><dd class="fpms-col-md-3">{{ b.inventoryUsageCost | php }}</dd>
                                            </dl>
                                            <div class="fpms-grid-row">
                                                <div class="fpms-col-xl-4"><h4 class="fpms-section-h">Mortality events</h4><ul class="fpms-padding-start-3">@for (x of b.mortalityEvents; track $index) { <li>{{ x }}</li> } @empty { <li class="fpms-muted">None recorded</li> }</ul></div>
                                                <div class="fpms-col-xl-4"><h4 class="fpms-section-h">Treatments</h4><ul class="fpms-padding-start-3">@for (x of b.treatments; track $index) { <li>{{ x }}</li> } @empty { <li class="fpms-muted">None recorded</li> }</ul></div>
                                                <div class="fpms-col-xl-4"><h4 class="fpms-section-h">Recent water quality</h4><ul class="fpms-padding-start-3">@for (x of b.recentWaterQuality; track $index) { <li>{{ x }}</li> } @empty { <li class="fpms-muted">None recorded</li> }</ul></div>
                                            </div>
                                        </div>
                                    </div>
                                } @empty {
                                    <fpms-empty text="No historical incidents for this selection."></fpms-empty>
                                }
                                <p class="fpms-small fpms-align-center"><strong>{{ r.notice }}</strong></p>
                                <div class="fpms-grid-row fpms-space-top-5 fpms-small">
                                    <div class="fpms-col-6"><div class="fpms-sign">Prepared by</div></div>
                                    <div class="fpms-col-6"><div class="fpms-sign">Farm Owner</div></div>
                                </div>
                            }
                            @case ('sales') {
                                <section class="fpms-summary" aria-label="Summary"><dl class="fpms-figures fpms-figures-sm">
                                    <div class="fpms-figure"><dt class="l">Sales</dt><dd class="v">{{ r.totalAmount | php }}</dd><dd class="s">{{ r.saleCount === 1 ? '1 sale' : r.saleCount + ' sales' }}</dd></div>
                                    <div class="fpms-figure"><dt class="l">Kg sold</dt><dd class="v">{{ r.totalKg | num: 1 }}</dd>@if (r.averagePricePerKg != null) { <dd class="s">Average {{ r.averagePricePerKg | php }}/kg</dd> }</div>
                                    <div class="fpms-figure"><dt class="l">Paid</dt><dd class="v">{{ r.totalPaid | php }}</dd></div>
                                    <div class="fpms-figure" [class.warn]="r.overdueCount > 0"><dt class="l">Balance</dt><dd class="v">{{ r.totalBalance | php }}</dd>@if (r.overdueCount) { <dd class="s"><i class="fas fa-exclamation-circle fpms-icon-gap" aria-hidden="true"></i>{{ r.overdueCount }} overdue, {{ r.overdueBalance | php }}</dd> }</div>
                                </dl></section>
                                <div class="fpms-panel"><div class="fpms-panel-head"><h3 class="fpms-panel-title">By customer</h3></div>
                                    <div class="fpms-panel-body fpms-space-0 fpms-table-scroll">
                                        <table class="fpms-data-table fpms-table-compact fpms-no-bottom">
                                            <thead><tr>
                                                <th fpmsSort="buyerName" [pager]="ps('sb')" title="Customer and number of sales">Customer</th><th class="fpms-align-end" fpmsSort="kg" [pager]="ps('sb')" title="Kg sold and the average price">Kg</th>
                                                <th class="fpms-align-end" fpmsSort="amount" [pager]="ps('sb')">Amount</th><th class="fpms-align-end" fpmsSort="paid" [pager]="ps('sb')">Paid</th><th class="fpms-align-end" fpmsSort="balance" [pager]="ps('sb')" title="Balance and overdue sales">Balance</th>
                                            </tr></thead>
                                            <tbody>
                                                @for (b of view('sb', r.buyers); track b.buyerId) {
                                                    <tr>
                                                        <td>{{ b.buyerName }}<div class="fpms-muted">{{ b.saleCount === 1 ? '1 sale' : b.saleCount + ' sales' }}</div></td>
                                                        <td class="fpms-align-end">{{ b.kg | num: 2 }}<div class="fpms-muted fpms-nowrap">{{ b.averagePricePerKg != null ? (b.averagePricePerKg | php) + '/kg' : '—' }}</div></td>
                                                        <td class="fpms-align-end">{{ b.amount | php }}</td><td class="fpms-align-end">{{ b.paid | php }}</td>
                                                        <td class="fpms-align-end">{{ b.balance | php }}@if (b.overdueCount) { <div class="fpms-danger fpms-nowrap"><i class="fas fa-exclamation-circle fpms-icon-gap" aria-hidden="true"></i>{{ b.overdueCount }} overdue</div> }</td>
                                                    </tr>
                                                } @empty {
                                                    <tr><td colspan="5" class="fpms-muted fpms-align-center fpms-space-y-3">No sales in this period.</td></tr>
                                                }
                                            </tbody>
                                            @if (r.buyers?.length > 1) {
                                                <tfoot><tr>
                                                    <td>Total<div class="fpms-muted">{{ sum(r.buyers, 'saleCount') | num: 0 }} sales</div></td>
                                                    <td class="fpms-align-end">{{ sum(r.buyers, 'kg') | num: 2 }}<div class="fpms-muted fpms-nowrap">{{ sum(r.buyers, 'kg') > 0 ? (sum(r.buyers, 'amount') / sum(r.buyers, 'kg') | php) + '/kg' : '—' }}</div></td>
                                                    <td class="fpms-align-end">{{ sum(r.buyers, 'amount') | php }}</td><td class="fpms-align-end">{{ sum(r.buyers, 'paid') | php }}</td>
                                                    <td class="fpms-align-end">{{ sum(r.buyers, 'balance') | php }}@if (sum(r.buyers, 'overdueCount')) { <div class="fpms-danger">{{ sum(r.buyers, 'overdueCount') }} overdue</div> }</td>
                                                </tr></tfoot>
                                            }
                                        </table>
                                    </div>
                                </div>
                                <div class="fpms-panel"><div class="fpms-panel-head"><h3 class="fpms-panel-title">Sales</h3></div>
                                    <div class="fpms-panel-body fpms-space-0 fpms-table-scroll">
                                        <table class="fpms-data-table fpms-table-compact fpms-no-bottom">
                                            <thead><tr>
                                                <th fpmsSort="saleDate" [pager]="ps('ss', 'saleDate desc')" title="Date, receipt and customer">Sale</th>
                                                <th class="fpms-align-end" fpmsSort="kg" [pager]="ps('ss', 'saleDate desc')">Kg</th><th class="fpms-align-end" fpmsSort="amount" [pager]="ps('ss', 'saleDate desc')">Amount</th>
                                                <th class="fpms-align-end" fpmsSort="balance" [pager]="ps('ss', 'saleDate desc')" title="Balance, and what was paid">Balance</th>
                                                <th fpmsSort="dueDate" [pager]="ps('ss', 'saleDate desc')" title="Payment status and due date">Payment</th>
                                            </tr></thead>
                                            <tbody>
                                                @for (x of view('ss', r.sales, 'saleDate desc'); track x.saleId) {
                                                    <tr [fpmsRowNavigation]="['/app/sales', x.saleId]" [fpmsRowNavigationLabel]="'Open sale ' + x.dispatchReceiptNo">
                                                        <td><a class="fpms-nowrap" [routerLink]="['/app/sales', x.saleId]">{{ x.saleDate | farmDate }}</a> <span class="fpms-muted fpms-nowrap">· {{ unbroken(x.dispatchReceiptNo) }}</span><div>{{ x.buyerName }}</div></td>
                                                        <td class="fpms-align-end">{{ x.kg | num: 2 }}</td><td class="fpms-align-end">{{ x.amount | php }}</td>
                                                        <td class="fpms-align-end">{{ x.balance | php }}<div class="fpms-muted fpms-nowrap">{{ x.paid | php }} paid</div></td>
                                                        <td><div class="fpms-badge-stack"><fpms-badge [text]="x.paymentStatus | label: L.PaymentStatuses"></fpms-badge>@if (x.isOverdue) { <fpms-badge text="Overdue" tone="danger"></fpms-badge> }</div><div class="fpms-muted">{{ x.dueDate ? 'Due ' + (x.dueDate | farmDate) : 'No due date' }}</div></td>
                                                    </tr>
                                                } @empty {
                                                    <tr><td colspan="5" class="fpms-muted fpms-align-center fpms-space-y-3">No sales in this period.</td></tr>
                                                }
                                            </tbody>
                                            @if (r.sales?.length > 1) {
                                                <tfoot><tr>
                                                    <td>Total of {{ r.sales.length }} sales</td><td class="fpms-align-end">{{ sum(r.sales, 'kg') | num: 2 }}</td><td class="fpms-align-end">{{ sum(r.sales, 'amount') | php }}</td>
                                                    <td class="fpms-align-end">{{ sum(r.sales, 'balance') | php }}<div class="fpms-muted fpms-nowrap">{{ sum(r.sales, 'paid') | php }} paid</div></td><td></td>
                                                </tr></tfoot>
                                            }
                                        </table>
                                    </div>
                                    <fpms-pager [state]="ps('ss')"></fpms-pager>
                                </div>
                            }
                            @case ('wq') {
                                <section class="fpms-summary" aria-label="Summary"><dl class="fpms-figures fpms-figures-sm">
                                    <div class="fpms-figure" [class.warn]="r.exceptionCount > 0"><dt class="l">Out of range</dt><dd class="v">{{ r.exceptionCount }}</dd><dd class="s">of {{ r.readingsChecked }} readings</dd></div>
                                    <div class="fpms-figure"><dt class="l">Share out of range</dt><dd class="v">{{ r.exceptionRatePct != null ? (r.exceptionRatePct | num: 1) + '%' : '—' }}</dd></div>
                                    <div class="fpms-figure"><dt class="l">Ponds affected</dt><dd class="v">{{ r.pondsAffected }}</dd><dd class="s">{{ r.batchesAffected }} {{ r.batchesAffected === 1 ? 'batch' : 'batches' }}</dd></div>
                                    <div class="fpms-figure"><dt class="l">Most frequent parameter</dt><dd class="v">{{ r.mostFrequentParameter || '—' }}</dd></div>
                                </dl></section>
                                <div class="fpms-panel">
                                    <div class="fpms-panel-body fpms-space-0 fpms-table-scroll">
                                        <table class="fpms-data-table fpms-table-compact fpms-no-bottom">
                                            <thead><tr>
                                                <th fpmsSort="observedAtUtc" [pager]="ps('wq', 'observedAtUtc desc')" title="When the water was tested, and who recorded it">Tested</th><th fpmsSort="pondCode" [pager]="ps('wq', 'observedAtUtc desc')">Pond</th>
                                                <th fpmsSort="parameterName" [pager]="ps('wq', 'observedAtUtc desc')">Parameter</th><th class="fpms-align-end" fpmsSort="value" [pager]="ps('wq', 'observedAtUtc desc')">Reading</th><th>Optimal range</th>
                                            </tr></thead>
                                            <tbody>
                                                @for (x of view('wq', r.items, 'observedAtUtc desc'); track $index) {
                                                    <tr>
                                                        <td class="fpms-nowrap">{{ x.observedAtUtc | farmDateTime }}<div class="fpms-muted">{{ x.recordedBy }}</div></td>
                                                        <td><span class="fpms-pond-tag" [title]="x.batchCode">{{ x.pondCode }}</span> {{ batchShort(x.batchCode) }}</td>
                                                        <td>{{ x.parameterName }}</td>
                                                        <td class="fpms-align-end fpms-danger fpms-weight-bold fpms-nowrap"><i class="fas fa-exclamation-circle fpms-icon-gap" aria-hidden="true"></i>{{ x.value }} {{ x.unitCode }}</td>
                                                        <td>{{ x.optimalRange }}</td>
                                                    </tr>
                                                } @empty {
                                                    <tr><td colspan="5" class="fpms-muted fpms-align-center fpms-space-y-3">No out-of-range readings in this range.</td></tr>
                                                }
                                            </tbody>
                                        </table>
                                    </div>
                                    <fpms-pager [state]="ps('wq')"></fpms-pager>
                                </div>
                            }
                        }
                        }
                    </div>
                }

                <ng-template #financeTable let-x>
                    <div class="fpms-table-scroll">
                    <table class="fpms-data-table fpms-table-compact fpms-table-bordered fpms-width-auto">
                        <tbody>
                            <tr><th>Revenue (sales, customer's kg when re-weighed)</th><td class="fpms-align-end">{{ x?.revenue | php }}</td></tr>
                            <tr><th>Feed Stocks and Pond Stocks used (lot cost)</th><td class="fpms-align-end">{{ x?.inventoryUsageCost | php }}</td></tr>
                            <tr><th>PL (share of the delivery cost)</th><td class="fpms-align-end">{{ x?.plCost | php }}</td></tr>
                            <tr><th>Production cost</th><td class="fpms-align-end">{{ x?.productionCost | php }}</td></tr>
                            <tr class="fpms-weight-bold"><th>Margin over stocks used and PL</th><td class="fpms-align-end" [class.fpms-danger]="x?.margin < 0">{{ x?.margin | php }}</td></tr>
                            <tr><td colspan="2" class="fpms-small fpms-muted">Labor, power and other costs are not recorded, so this is not a profit figure.</td></tr>
                        </tbody>
                    </table>
                    </div>
                </ng-template>
                <ng-template #harvestTable let-rows>
                    <div class="fpms-table-scroll">
                    <table class="fpms-data-table fpms-table-compact">
                        <thead><tr><th>Date · batch</th><th>Type</th><th class="fpms-align-end" title="Kg and boxes">Kg</th><th class="fpms-align-end" title="ABW and pieces">ABW</th><th>Quality</th></tr></thead>
                        <tbody>
                            @for (h of rows; track h.harvestId) {
                                <tr>
                                    <td class="fpms-nowrap">{{ h.date | farmDate }}<div><span class="fpms-pond-tag" [title]="h.batchCode">{{ h.pondCode }}</span> {{ batchShort(h.batchCode) }}</div></td>
                                    <td>{{ h.harvestType | label: L.HarvestTypes }}</td>
                                    <td class="fpms-align-end">{{ h.totalKg | num: 1 }}<div class="fpms-muted fpms-nowrap">{{ h.boxes != null ? h.boxes + ' boxes' : 'no boxes' }}</div></td>
                                    <td class="fpms-align-end">{{ h.abwG | num: 2 }} g<div class="fpms-muted fpms-nowrap">{{ h.pieces | num: 0 }} pcs</div></td>
                                    <td>{{ h.qualityChecks }}</td>
                                </tr>
                            } @empty {
                                <tr><td colspan="5" class="fpms-muted">No harvests.</td></tr>
                            }
                        </tbody>
                        @if (rows?.length > 1) {
                            <tfoot><tr><td colspan="2">Total</td><td class="fpms-align-end">{{ sum(rows, 'totalKg') | num: 1 }}<div class="fpms-muted">{{ sum(rows, 'boxes') | num: 0 }} boxes</div></td><td class="fpms-align-end">{{ sum(rows, 'pieces') | num: 0 }} pcs</td><td colspan="2"></td></tr></tfoot>
                        }
                    </table>
                    </div>
                </ng-template>
            </div>
        </section>
    `,
})
export class ReportsComponent extends FpmsPage implements OnInit {
    readonly batchShort = batchShort;
    readonly unbroken = unbroken;
    /** A4 page with the farm, the report and the page count in the footer, like the other printed documents. */
    private readonly setFooter = printPage('fpms-report-page', 'Report');

    private cdr = inject(ChangeDetectorRef);
    /** True while the browser prints: every row of every table is then shown, not one screen page of it. */
    private printing = false;

    override print(): void {
        window.print();
    }

    /** Fires for the Print button and for Ctrl+P alike, before the page is laid out for paper. */
    @HostListener('window:beforeprint')
    beforePrint(): void {
        this.setFooter(`${this.parts[0]?.r?.header?.farmName ?? this.session.tenant?.name ?? ''} · ${this.groupTitle()}${this.parts[0]?.r?.header?.scope ? ' · ' + this.parts[0].r.header.scope : ''}`);
        this.printing = true;
        this.cdr.detectChanges();
    }

    @HostListener('window:afterprint')
    afterPrint(): void {
        this.printing = false;
        this.cdr.detectChanges();
    }

    /** The sum of one numeric field over all rows of a table (not only the rows on the screen page), for its totals row. */
    sum(rows: any[] | null | undefined, key: string): number {
        return (rows ?? []).reduce((n: number, x: any) => n + (Number(x?.[key]) || 0), 0);
    }

    readonly groups: { key: GroupKey; label: string }[] = [
        { key: 'summary', label: 'Cycle report' },
        { key: 'finance', label: 'Finance' },
        { key: 'trace', label: 'Traceability' },
    ];
    group: GroupKey = 'summary';
    /** DEC-167: Finance opens on every cycle's standing; Sales by customer in a period is its second tab. */
    finView: 'cycles' | 'sales' = 'cycles';
    readonly finance = signal<any | null>(null);
    readonly financeError = signal(false);
    readonly openCycle = signal<string | null>(null);

    async loadFinance(): Promise<void> {
        this.financeError.set(false);
        const r = await this.run(() => this.api.get<any>('Report', 'GetCycleFinance'));
        if (r) {
            this.finance.set(r);
        } else {
            this.financeError.set(true);
        }
    }

    setFinView(view: 'cycles' | 'sales'): void {
        this.finView = view;
        this.parts = [];
        this.router.navigate([], { relativeTo: this.route, queryParams: { report: view === 'sales' ? 'sales' : 'finance' }, queryParamsHandling: 'merge', replaceUrl: true });
        if (view === 'cycles' && !this.finance()) {
            void this.loadFinance();
        }
    }

    toggleCycle(id: string): void {
        this.openCycle.set(this.openCycle() === id ? null : id);
    }

    openCycleRow(): any {
        return this.finance()?.cycles?.find((c: any) => c.cycleId === this.openCycle()) ?? null;
    }
    /** The group the results on screen belong to. */
    shownGroup: GroupKey = 'finance';
    /** The results on screen: one part for Finance, several for a Cycle summary. */
    parts: ReportPart[] = [];
    /** DEC-84: the lot code typed in Traceability. */
    lotCode = '';
    /** DEC-168: the lot traced on this page, the code that matched nothing, and the latest harvests' lot codes. */
    readonly trace = signal<any | null>(null);
    readonly traceNotFound = signal('');
    readonly recentLots = signal<any[]>([]);
    /** DEC-168: the cycle summary shown on choosing a cycle. */
    readonly summary = signal<{ perf: any; comp: any } | null>(null);
    readonly summaryError = signal(false);

    async loadSummary(): Promise<void> {
        const cycleId = this.f.cycleId;
        this.summaryError.set(false);
        if (!cycleId) {
            this.summary.set(null);
            return;
        }
        const r = await this.run(() =>
            Promise.all([this.api.get<any>('Report', 'GetCyclePerformance', { cycleId }), this.api.get<any>('Report', 'GetCycleCompliance', { cycleId })])
        );
        if (r) {
            this.summary.set({ perf: r[0], comp: r[1] });
        } else {
            this.summaryError.set(true);
        }
    }

    private async loadRecentLots(): Promise<void> {
        try {
            const page = await this.api.get<any>('Harvest', 'GetList', { maxResultCount: 12, skipCount: 0, sorting: 'harvestedAt desc' });
            this.recentLots.set((page?.items ?? []).filter((h: any) => !!h.lotCode).slice(0, 6));
        } catch {
            this.recentLots.set([]);
        }
    }
    generatedAt = '';
    cycles: any[] = [];
    batches: any[] = [];
    buyers: any[] = [];
    private pagers: Record<string, PagerState> = {};
    f: any = { cycleId: null, buyerId: null, from: FarmTime.addDays(FarmTime.today(), -30), to: FarmTime.today() };

    async ngOnInit(): Promise<void> {
        const [cycles, batches, buyers] = await Promise.all([
            this.api.get<any>('Cycle', 'GetPage', { maxResultCount: 100, sorting: 'startDate desc' }),
            this.api.get<any>('Batch', 'GetPage', { maxResultCount: 100 }),
            this.api.get<any[]>('Buyer', 'GetLookup'),
        ]);
        this.cycles = cycles.items;
        this.batches = batches.items;
        this.buyers = buyers ?? [];
        // Older links named one of the six reports that came before DEC-154.
        const report = this.query('report');
        if (report === 'sales' || report === 'finance') {
            this.group = 'finance';
            this.finView = report === 'sales' ? 'sales' : 'cycles';
        } else if (report === 'trace') {
            this.group = 'trace';
        } else if (report === 'inventory') {
            this.router.navigate(['/app/inventory/use']);
            return;
        } else {
            this.group = 'summary';
        }
        const batch = this.batches.find((b) => b.id === this.query('batchId'));
        this.f.cycleId = this.query('cycleId') ?? batch?.cycleId ?? this.cycles[0]?.id ?? null;
        if (this.group === 'finance' && this.finView === 'cycles') {
            void this.loadFinance();
        } else if (this.group === 'summary') {
            void this.loadSummary();
        } else if (this.group === 'trace') {
            void this.loadRecentLots();
        }
    }

    choose(group: GroupKey): void {
        this.group = group;
        this.parts = [];
        this.router.navigate([], { relativeTo: this.route, queryParams: { report: group === 'summary' ? 'cycle' : group, cycleId: null, batchId: null }, queryParamsHandling: 'merge', replaceUrl: true });
        if (group === 'summary' && !this.summary()) {
            void this.loadSummary();
        }
        if (group === 'trace' && !this.recentLots().length) {
            void this.loadRecentLots();
        }
        if (group === 'finance' && this.finView === 'cycles' && !this.finance()) {
            void this.loadFinance();
        }
    }

    /** Client-side paging and sorting state for one table of the current report (results are bounded by the 24-month range). */
    ps(id: string, defaultSort = ''): PagerState {
        return (this.pagers[id] ??= new PagerState(defaultSort));
    }

    view(id: string, rows: any[] | null | undefined, defaultSort = ''): any[] {
        const p = this.ps(id, defaultSort);
        let list = rows ?? [];
        const [key, dir] = p.sort.split(' ');
        if (key) {
            const sign = dir === 'desc' ? -1 : 1;
            list = [...list].sort((a, b) => {
                const x = a[key];
                const y = b[key];
                if (x == null && y == null) { return 0; }
                if (x == null) { return 1; }
                if (y == null) { return -1; }
                return (typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y), undefined, { numeric: true })) * sign;
            });
        }
        p.total = list.length;
        p.page = Math.min(p.page, p.pages);
        return this.printing ? list : list.slice((p.page - 1) * p.size, p.page * p.size);
    }

    /** More than 24 months between From and To (the server rejects it too). */
    rangeTooLong(): boolean {
        if (!this.f.from || !this.f.to) {
            return false;
        }
        return this.f.to > FarmTime.addMonths(this.f.from, 24);
    }

    canRun(): boolean {
        if (this.group === 'summary') {
            return !!this.f.cycleId;
        }
        return (!this.f.from || !this.f.to || this.f.from <= this.f.to) && !this.rangeTooLong();
    }

    groupTitle(): string {
        if (this.shownGroup === 'summary') {
            const c = this.cycles.find((x) => x.id === this.parts[0]?.args.cycleId);
            return 'Cycle report' + (c ? ' · ' + c.cycleCode : '');
        }
        return this.groups.find((x) => x.key === this.shownGroup)?.label ?? '';
    }

    async runReport(): Promise<void> {
        const f = this.f;
        const group = this.group;
        let parts: ReportPart[] = [];
        const ok = await this.act(async () => {
            if (group === 'finance') {
                const args = { buyerId: f.buyerId, from: f.from || null, to: f.to || null };
                parts = [{ key: 'sales', label: 'Sales by customer', r: await this.api.get('Report', 'GetSalesByBuyer', args), args }];
                return;
            }
            const cycleId = f.cycleId;
            const cycle = this.cycles.find((c) => c.id === cycleId);
            const batches = this.batches.filter((b) => b.cycleId === cycleId);
            // A cycle or batch that failed (cycle status 3 or 4, batch 4 or 5) also has an incident report.
            const failed = (cycle && (cycle.status === 3 || cycle.status === 4)) || batches.some((b) => b.status === 4 || b.status === 5);
            const [performance, harvest, failure, ...wq] = await Promise.all([
                this.api.get('Report', 'GetCyclePerformance', { cycleId }),
                this.api.get('Report', 'GetHarvestSummary', { cycleId }),
                failed ? this.api.get('Report', 'GetFailureReport', { cycleId }) : Promise.resolve(null),
                ...batches.map((b) => this.api.get('Report', 'GetWaterQualityExceptions', { batchId: b.id })),
            ]);
            parts = [
                { key: 'cycle', label: 'Performance', r: performance, args: { cycleId } },
                { key: 'harvest', label: 'Harvest and survival', r: harvest, args: { cycleId } },
                ...batches.map((b, n) => ({
                    key: 'wq' as ReportKey,
                    label: 'Water-quality exceptions · ' + b.pondCode + ' · ' + b.batchCode,
                    r: wq[n],
                    args: { batchId: b.id },
                })),
                ...(failure ? [{ key: 'failure' as ReportKey, label: 'Incidents', r: failure, args: { cycleId } }] : []),
            ];
        });
        if (ok) {
            this.shownGroup = group;
            this.pagers = {};
            this.generatedAt = new Date().toISOString();
            this.parts = parts;
        }
    }

    /** Downloads one part as CSV with the filters it was run with (Owner only; the server logs the export). */
    async exportPart(part: ReportPart): Promise<void> {
        const kinds: Record<ReportKey, string> = {
            cycle: 'CyclePerformance',
            harvest: 'BatchHarvestAndSurvival',
            sales: 'SalesByBuyerAndPeriod',
            wq: 'WaterQualityExceptions',
            failure: 'BatchFailure',
        };
        const a = part.args;
        await this.exportCsv('ExportReport', {
            report: kinds[part.key],
            cycleId: a.cycleId ?? null,
            batchId: a.batchId ?? null,
            buyerId: a.buyerId ?? null,
            itemId: null,
            from: a.from ?? null,
            to: a.to ?? null,
        });
    }

    // ---- DEC-199: trace from any link, and the recall list
    traceQuery = '';
    readonly traceResults = signal<any[] | null>(null);
    readonly recall = signal<any | null>(null);

    kindLabel(kind: string): string {
        return ({ lot: 'Harvest lot', dispatch: 'Dispatch', stockLot: 'Feed or treatment lot', fryDelivery: 'Fry delivery', batch: 'Pond batch' } as Record<string, string>)[kind] ?? kind;
    }

    private clearTrace(): void {
        this.trace.set(null);
        this.recall.set(null);
        this.traceResults.set(null);
        this.traceNotFound.set('');
    }

    async searchTrace(): Promise<void> {
        const q = this.traceQuery.trim();
        if (q.length < 2) {
            return;
        }
        this.clearTrace();
        const results = (await this.run(() => this.api.get<any[]>('Trace', 'Search', { query: q }))) ?? [];
        if (!results.length) {
            this.traceNotFound.set(q);
            return;
        }
        // One lot or one recall source: open it straight away.
        const lots = [...new Set(results.filter((r) => r.lotCode).map((r) => r.lotCode))];
        if (results.length === 1 || (lots.length === 1 && results.every((r) => r.lotCode === lots[0]))) {
            await this.openResult(results[0]);
            return;
        }
        this.traceResults.set(results);
    }

    async openResult(x: any): Promise<void> {
        if (x.kind === 'stockLot' || x.kind === 'fryDelivery') {
            await this.openRecall(x.kind, x.id);
        } else if (x.kind === 'batch') {
            void this.router.navigate(['/app/reports/trace', x.id], { queryParams: { from: 'reports' } });
        } else {
            await this.openLot(x.lotCode);
        }
    }

    async openLot(code: string): Promise<void> {
        this.lotCode = code;
        this.traceQuery = code;
        await this.traceLot();
    }

    async openRecall(source: string, id: string): Promise<void> {
        this.clearTrace();
        const r = await this.run(() => this.api.get<any>('Trace', 'GetRecall', { source, id }));
        if (r) {
            this.recall.set(r);
            this.traceQuery = r.title;
            window.scrollTo({ top: 0 });
        }
    }

    /** From a feed or treatment lot number on a lot's trace to its recall list. */
    async findStockLot(lotNumber: string): Promise<void> {
        const results = (await this.run(() => this.api.get<any[]>('Trace', 'Search', { query: lotNumber }))) ?? [];
        const hit = results.find((r) => r.kind === 'stockLot' && r.label === lotNumber) ?? results.find((r) => r.kind === 'stockLot');
        if (hit) {
            await this.openRecall('stockLot', hit.id);
        }
    }

    customerCount(rc: any): number {
        return new Set((rc.customers ?? []).map((c: any) => c.buyerName)).size;
    }

    async exportRecall(rc: any): Promise<void> {
        await this.exportCsv('ExportReport', { report: 7, recallSource: rc.source, recallId: rc.id });
    }

    /** DEC-199: what a lot's record has and lacks, each shown with a word and an icon, never colour alone. */
    lotChecks(t: any): { ok: boolean; text: string }[] {
        const fs = t.frySource;
        const h = t.harvests?.[0];
        const checks = [
            { ok: !!fs?.sfscNo, text: fs?.sfscNo ? `Shrimp Fry Source Certificate ${fs.sfscNo}` : 'No Shrimp Fry Source Certificate number on the fry delivery' },
            { ok: !!fs?.plHealthCertificateNo, text: fs?.plHealthCertificateNo ? `PL health certificate ${fs.plHealthCertificateNo}` : 'No PL health certificate number on the fry delivery' },
            { ok: (t.feedLots ?? []).every((f: any) => !!f.lotNumber), text: (t.feedLots ?? []).every((f: any) => !!f.lotNumber) ? 'Every feed has a lot number' : 'A feed used has no lot number' },
            { ok: !t.withdrawalNotMetCount, text: t.withdrawalNotMetCount ? `${t.withdrawalNotMetCount} treatment withdrawal ${t.withdrawalNotMetCount === 1 ? 'period was' : 'periods were'} not over at harvest` : 'Every treatment withdrawal period was over at harvest' },
            { ok: !t.waterOutOfRangeBeforeHarvest, text: t.waterOutOfRangeBeforeHarvest ? `${t.waterOutOfRangeBeforeHarvest} water ${t.waterOutOfRangeBeforeHarvest === 1 ? 'reading' : 'readings'} out of range in the week before harvest` : 'No water reading out of range in the week before harvest' },
            { ok: !!h?.qualityChecked, text: h?.qualityChecked ? 'Harvest quality checks recorded' : 'Harvest quality checks (shell, appendages, necrosis) not recorded' },
            { ok: (t.sales ?? []).every((x: any) => !!x.dispatchReceiptNo), text: (t.sales ?? []).every((x: any) => !!x.dispatchReceiptNo) ? 'Every dispatch has a receipt number' : 'A dispatch has no receipt number' },
            { ok: !(t.unaccountedKg > 0), text: t.unaccountedKg > 0 ? `${t.unaccountedKg} kg not yet sold or recorded as not sold` : 'Every kg is sold or recorded as not sold' },
        ];
        // Problems first, so they are read before what is in order.
        return [...checks.filter((c) => !c.ok), ...checks.filter((c) => c.ok)];
    }

    /** Traces the typed lot code on this page (DEC-84, DEC-168); the full trace report is one link away. */
    async traceLot(): Promise<void> {
        const code = this.lotCode.trim().split(/[\s.\u2013\u2014/-]+/).filter((p) => p).join('-');
        if (!code) {
            return;
        }
        this.lotCode = code;
        this.clearTrace();
        this.busy.set(true);
        try {
            this.trace.set(await this.api.get<any>('Trace', 'GetLotTrace', { lotCode: code }));
        } catch {
            this.traceNotFound.set(code);
        } finally {
            this.busy.set(false);
        }
    }
}
