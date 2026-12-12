import { Component, OnInit, signal } from '@angular/core';
import { FpmsPage } from '@shared/fpms/fpms-page';
import { FarmTime } from '@shared/fpms/farm-time';
import { FPMS_IMPORTS } from '../shared-imports';

/** Cycle detail: its fry delivery, batches and totals; Create Batch while PL is left; Close Production Cycle (Refs 5.1, 5.6; AC-10, AC-17). */
@Component({
    standalone: true,
    imports: FPMS_IMPORTS,
    template: `
        @let c = cycle();
        <fpms-page-header [title]="'Cycle ' + (c?.cycleCode ?? '')" [subtitle]="c ? (c.startDate ? 'Started ' + (c.startDate | farmDate) + '. ' : '') + 'Holds the batches stocked from fry delivery ' + (c.fryFarmReference || c.fryReceiptNo) + (c.fryFarmReference && c.fryReceiptNo ? ' (hatchery receipt ' + c.fryReceiptNo + ')' : '') + '.' : ''" backLink="/app/production/cycles" backLabel="Production cycles">
            @if (c) {
                <!-- A closed cycle shows one badge with its outcome: "Closed · Completed". -->
                @if (c.outcome) {
                    <fpms-badge [text]="(c.status | label: L.CycleStatuses) + ' · ' + (c.outcome | label: L.CycleOutcomes)" [tone]="c.outcome === 1 ? 'success' : 'warning'"></fpms-badge>
                } @else {
                    <fpms-badge [text]="c.status | label: L.CycleStatuses"></fpms-badge>
                }
                <!-- DEC-269: the whole cycle's sales and costs are on its Cycle finance page, so the cycle page links there rather than repeating them. -->
                @if (can('Farm.Reports')) {
                    <a class="fpms-button fpms-button-secondary" [routerLink]="['/app/reports/finance', c.id]" [queryParams]="{ from: 'cycle' }"><i class="fas fa-coins fpms-icon-gap" aria-hidden="true"></i>Cycle finance</a>
                }
                @if (c.canCreateBatch) {
                    <button type="button" class="fpms-button fpms-button-primary" (click)="openStockingWizard(c.id)"><i class="fas fa-shrimp fpms-icon-gap"></i>Add batch to this cycle</button>
                }
                @if (c.canClose) {
                    <button class="fpms-button fpms-button-secondary" (click)="startClose(c)">Close production cycle</button>
                }
                @if (c.canReopen) {
                    <button class="fpms-button fpms-button-secondary" (click)="reopening = { reason: '' }">Reopen cycle</button>
                }
            }
        </fpms-page-header>
        <section class="fpms-page">
            <div class="fpms-page-inner">
                @if (!c) {
                    <fpms-loading></fpms-loading>
                } @else {
                    @if (reopening) {
                        <div class="fpms-dialog-backdrop"><div class="fpms-dialog fpms-dialog-sm" role="dialog" aria-modal="true" aria-labelledby="cycle-reopen-title"><div class="fpms-dialog-body fpms-space-0"><div class="fpms-panel fpms-panel-outline fpms-panel-warning fpms-no-bottom fpms-no-border">
                            <div class="fpms-panel-head"><h3 id="cycle-reopen-title" class="fpms-panel-title">Reopen cycle {{ c.cycleCode }}</h3></div>
                            <div class="fpms-panel-body">
                                <p class="fpms-small">The cycle becomes Active again and its outcome is cleared. Its batches stay Closed; reopen a batch from its page to correct it. The reason is kept in the cycle's history.</p>
                                <label for="rr">Reason <span class="fpms-danger">*</span></label>
                                <input id="rr" class="fpms-control" [(ngModel)]="reopening.reason" maxlength="500" placeholder="e.g. a harvest weight was entered wrong" />
                            </div>
                            <div class="fpms-panel-foot">
                                <button class="fpms-button fpms-button-warning fpms-icon-gap" [disabled]="busy() || reopening.reason.trim().length < 3" (click)="reopen()">Reopen cycle</button>
                                <button class="fpms-button fpms-button-secondary" (click)="reopening = null">Cancel</button>
                            </div>
                        </div></div></div></div>
                    }
                    @if (closing) {
                        <div class="fpms-dialog-backdrop"><div class="fpms-dialog fpms-dialog-sm" role="dialog" aria-modal="true" aria-labelledby="cycle-close-title"><div class="fpms-dialog-body fpms-space-0"><div class="fpms-panel fpms-panel-outline fpms-panel-warning fpms-no-bottom fpms-no-border">
                            <div class="fpms-panel-head"><h3 id="cycle-close-title" class="fpms-panel-title">Close production cycle {{ c.cycleCode }}</h3></div>
                            <div class="fpms-panel-body">
                                <p>Every batch is closed. Closing the cycle makes all its records read-only. Sales and payment status can still be updated.</p>
                                <div class="fpms-field">
                                    <span class="fpms-group-label" id="oc-l">Outcome <span class="fpms-danger">*</span></span>
                                    <div class="fpms-radio-row" role="radiogroup" aria-labelledby="oc-l">
                                        @for (o of Options.cycleOutcome; track o.value) {
                                            @if (o.value !== 2 || c.suggestedOutcome === 2) {
                                                <div class="fpms-check fpms-check-radio fpms-check-inline">
                                                    <input type="radio" class="fpms-check-input" [id]="'oc' + o.value" name="outcome" [value]="o.value" [(ngModel)]="closing.outcome" />
                                                    <label class="fpms-check-label" [for]="'oc' + o.value">{{ o.label }}</label>
                                                </div>
                                            }
                                        }
                                    </div>
                                    <small class="fpms-help fpms-muted">
                                        Pre-selected as {{ c.suggestedOutcome | label: L.CycleOutcomes }}{{ c.suggestedOutcome === 2 ? ' because every batch has a historical incident record' : '' }}. Change it if that is not right.
                                    </small>
                                </div>
                                <!-- DEC-262: when it was closed; a past time for records written up later. -->
                                <div class="fpms-field tw:max-w-xs">
                                    <label for="cco">Closed on <span class="fpms-danger">*</span></label>
                                    <input id="cco" type="datetime-local" class="fpms-control" [(ngModel)]="closing.at" [max]="nowInput" />
                                    <small class="fpms-help fpms-muted">Not before the last batch was closed.</small>
                                </div>
                                <div class="fpms-check fpms-check-box">
                                    <input type="checkbox" class="fpms-check-input" id="cc" [(ngModel)]="closing.confirm" />
                                    <label class="fpms-check-label" for="cc">I understand every record of this cycle will become read-only.</label>
                                </div>
                            </div>
                            <div class="fpms-panel-foot">
                                <button class="fpms-button fpms-button-warning fpms-icon-gap" [disabled]="busy() || !closing.confirm || !closing.outcome || !closing.at" (click)="close()">Close cycle</button>
                                <button class="fpms-button fpms-button-secondary" (click)="closing = null">Cancel</button>
                            </div>
                        </div></div></div></div>
                    }
                    <!-- Summary band (DEC-99, DEC-112): where the delivery's PL went, what the cycle has used and produced, then what stands. -->
                    <section class="fpms-summary" aria-label="Summary">
                        <dl class="fpms-figures">
                            <div class="fpms-figure"><dt class="l">PL received</dt><dd class="v">{{ c.plReceived | num: 0 }}</dd><dd class="s">{{ c.plAgeDays != null ? 'PL' + c.plAgeDays + ' on ' : 'Delivered ' }}{{ c.deliveryDate | farmDate }}</dd></div>
                            <div class="fpms-figure"><dt class="l">Stocked</dt><dd class="v">{{ c.plStocked | num: 0 }}</dd><dd class="s">{{ c.isStockingFinished ? (c.plNotStocked | num: 0) + ' not stocked' : (c.plLeft | num: 0) + ' left to stock' }}</dd></div>
                            <div class="fpms-figure"><dt class="l">Feed to date</dt><dd class="v">{{ c.totalFeedKg | num: 1 }}<span class="u">kg</span></dd><dd class="s">All batches</dd></div>
                            <div class="fpms-figure"><dt class="l">Harvested</dt><dd class="v">{{ c.totalHarvestKg | num: 1 }}<span class="u">kg</span></dd><dd class="s">All batches</dd></div>
                        </dl>
                        @if (c.status === 4 || (c.status === 2 && c.openBatchCount > 0 && can('Farm.Production.Manage'))) {
                            <ul class="fpms-notices">
                                @if (c.status === 4) {
                                    <li><i class="fas fa-lock" aria-hidden="true"></i><span>Closed {{ c.closedAtUtc | farmDateTime }} by {{ c.closedBy }} as <strong>{{ c.outcome | label: L.CycleOutcomes }}</strong>. Its records are read-only; sales and payments can still be updated.</span></li>
                                } @else {
                                    <li><i class="fas fa-info-circle" aria-hidden="true"></i><span>To close the cycle, close every batch first (each batch must be Harvested).</span></li>
                                }
                            </ul>
                        }
                    </section>
                    <!-- Batches across the width; six columns that each hold what belongs together, so the table fits 1,000 px (DEC-112). -->
                    <div class="fpms-panel">
                        <div class="fpms-panel-head"><h3 class="fpms-panel-title">Batches <span class="fpms-muted fpms-weight-normal">· {{ c.openBatchCount }} of {{ c.batches?.length ?? 0 }} open</span></h3></div>
                        <div class="fpms-panel-body fpms-space-0 fpms-table-scroll">
                            <table class="fpms-data-table fpms-table-hover fpms-no-bottom">
                                <thead>
                                    <tr><th>Batch</th><th>Stocked</th><th class="fpms-align-end">DOC</th><th class="fpms-align-end">ABW (g)</th><th class="fpms-align-end">FCR</th><th class="fpms-align-end" title="Estimated survival">Survival</th></tr>
                                </thead>
                                <tbody>
                                    @for (b of c.batches; track b.id) {
                                        <tr [fpmsRowNavigation]="['/app/production/batches', b.id]" [fpmsRowNavigationLabel]="'Open batch ' + b.batchCode">
                                            <td>
                                                <a class="fpms-nowrap" [routerLink]="['/app/production/batches', b.id]" [title]="b.batchCode"><span class="fpms-pond-tag">{{ b.pondCode }}</span></a>
                                                <div class="fpms-space-top-1"><fpms-badge [text]="b.status | label: L.BatchStatuses"></fpms-badge></div>
                                            </td>
                                            <td class="fpms-nowrap">
                                                {{ b.stockingDate | farmDate }}
                                                <div class="fpms-muted">{{ b.plCountStocked | num: 0 }} PL</div>
                                            </td>
                                            <td class="fpms-align-end">{{ b.doc ?? b.cultureDays ?? '—' }}</td>
                                            <td class="fpms-align-end">{{ b.currentAbwG | num: 2 }}</td>
                                            <td class="fpms-align-end">{{ b.fcrToDate | num: 2 }}</td>
                                            <td class="fpms-align-end" [class.fpms-warning-text]="b.estimatedSurvivalPct > 100">
                                                <span class="fpms-nowrap">{{ b.estimatedSurvivalPct | num: 1 }}%@if (b.estimatedSurvivalPct > 100) { <i class="fas fa-exclamation-triangle fpms-icon-gap" aria-hidden="true"></i> }</span>
                                                @if (b.estimatedSurvivalPct > 100) { <div>Above 100%</div> }
                                            </td>
                                        </tr>
                                    } @empty {
                                        <tr><td colspan="6" class="fpms-align-center fpms-muted fpms-space-y-3">No batches yet.{{ c.canCreateBatch ? ' Use Add batch to this cycle.' : '' }}</td></tr>
                                    }
                                </tbody>
                            </table>
                        </div>
                    </div>
                    <!-- Reference below: the fry delivery as facts, then the cycle's history (DEC-112). -->
                    <div class="fpms-split">
                        <div class="fpms-panel">
                            <div class="fpms-panel-body">
                                <h3 class="fpms-section-h">Fry delivery</h3>
                                <dl class="fpms-facts">
                                    <div><dt>Hatchery</dt><dd>{{ c.hatcheryName }} <span class="fpms-pond-tag fpms-icon-gap">{{ c.hatcheryShortCode }}</span></dd></div>
                                    @if (c.fryFarmReference) { <div><dt>Fry delivery</dt><dd><fpms-ref [text]="c.fryFarmReference" [link]="['/app/resources/fry-deliveries', c.fryDeliveryId]" /></dd></div> }
                                    <div><dt>Hatchery receipt no.</dt><dd>@if (c.fryFarmReference) { {{ c.fryReceiptNo || '—' }} } @else { <fpms-ref [text]="c.fryReceiptNo" [link]="['/app/resources/fry-deliveries', c.fryDeliveryId]" /> }</dd></div>
                                    <div><dt>Delivered</dt><dd>{{ c.deliveryDate | farmDate }}</dd></div>
                                    <div><dt>PL age</dt><dd>{{ c.plAgeDays != null ? 'PL' + c.plAgeDays : '—' }}</dd></div>
                                    <div><dt>PL received</dt><dd>{{ c.plReceived | num: 0 }}</dd></div>
                                    <div><dt>PL stocked</dt><dd>{{ c.plStocked | num: 0 }}</dd></div>
                                    @if (c.isStockingFinished) {
                                        <div><dt>PL not stocked</dt><dd>{{ c.plNotStocked | num: 0 }} <span class="fpms-muted fpms-weight-normal">(stocking finished)</span></dd></div>
                                    } @else {
                                        <div><dt>PL left</dt><dd>{{ c.plLeft | num: 0 }}</dd></div>
                                    }
                                    <div><dt>Cycle started</dt><dd>{{ c.startDate ? (c.startDate | farmDate) : 'Not stocked yet' }}</dd></div>
                                </dl>
                            </div>
                        </div>
                        <aside>
                            <div class="fpms-panel">
                                <div class="fpms-panel-body">
                                    <h3 class="fpms-section-h">Reopened</h3>
                                    @if (c.reopenings?.length) {
                                        <ul class="fpms-list-unstyled fpms-no-bottom">
                                            @for (r of c.reopenings; track $index) {
                                                <li class="fpms-space-bottom-2">{{ r.reopenedAtUtc | farmDateTime }} by {{ r.reopenedBy }}<div class="fpms-muted">{{ r.reason }}</div></li>
                                            }
                                        </ul>
                                    } @else {
                                        <p class="fpms-muted fpms-no-bottom">Never reopened.</p>
                                    }
                                </div>
                            </div>
                        </aside>
                    </div>
                }
            </div>
        </section>
    `,
})
export class CycleDetailComponent extends FpmsPage implements OnInit {
    readonly cycle = signal<any>(null);
    closing: any = null;
    readonly nowInput = FarmTime.nowInput();
    reopening: { reason: string } | null = null;

    openStockingWizard(cycleId: string): void {
        void this.router.navigate(['/app/production/create-batch'], { queryParams: { cycleId } });
    }

    ngOnInit(): void {
        // Detail routes reuse this component when only the :id changes, so reload on every change.
        this.route.paramMap.subscribe(() => this.load());
    }

    async load(): Promise<void> {
        this.closing = null;
        this.reopening = null;
        const c = await this.api.get<any>('Cycle', 'Get', { id: this.param('id') });
        this.cycle.set(c);
        this.setPageTitle(c ? `Cycle ${c.cycleCode}` : null);
    }

    startClose(c: any): void {
        this.closing = { confirm: false, outcome: c.suggestedOutcome, at: FarmTime.nowInput() };
    }

    async close(): Promise<void> {
        if (await this.act(() => this.api.post('Cycle', 'Close', { id: this.cycle().id, outcome: this.closing.outcome, closedAt: FarmTime.fromLocalInput(this.closing.at), rowVersion: this.cycle().rowVersion }))) {
            this.notifySaved('Production cycle closed.');
            this.load();
        }
    }

    async reopen(): Promise<void> {
        if (await this.act(() => this.api.post('Cycle', 'Reopen', { id: this.cycle().id, reason: this.reopening!.reason.trim(), rowVersion: this.cycle().rowVersion }))) {
            this.notifySaved('Cycle reopened.');
            this.load();
        }
    }
}
