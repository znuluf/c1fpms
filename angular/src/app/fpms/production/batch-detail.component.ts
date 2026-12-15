import { Component, OnInit, effect, signal, untracked } from '@angular/core';
import { dayFeedings, feedingList, recordScale, shortDate, trayDue, waterDue } from '../log-calendar';
import { FpmsPage } from '@shared/fpms/fpms-page';
import { FarmTime } from '@shared/fpms/farm-time';
import { PagerState } from '@shared/fpms/pager';
import { logSummary } from '@shared/fpms/log-summary';
import { joinNames } from '@shared/fpms/labels';
import { FPMS_IMPORTS } from '../shared-imports';
import { BatchDailyRecordComponent } from './batch-daily-record.component';
import { BatchFiguresComponent } from './batch-figures.component';
import { CulturePlanEditorComponent, CulturePlanModel, CulturePlanSummaryComponent, describeWaterTest } from './culture-plan-editor.component';

/** Batch detail: stocking data, live indicators, logs, harvests and lifecycle actions (Refs 5.2, 5.5, 7.4; AC-14, AC-16, AC-17). */
/** One day square of the log calendar; day is null outside the culture period. */
interface CalCell {
    day: any;
    dayOfMonth: number;
    doc: number;
    isToday: boolean;
}

interface CalMonth {
    key: string;
    title: string;
    cells: CalCell[];
}

@Component({
    standalone: true,
    imports: [FPMS_IMPORTS, BatchDailyRecordComponent, BatchFiguresComponent, CulturePlanEditorComponent, CulturePlanSummaryComponent],
    template: `
        <fpms-page-header [title]="b ? b.pondCode + ' · ' + b.cycleCode : 'Batch'" [subtitle]="b ? 'Batch, traced by its pond and cycle · ' + (b.pondAreaM2AtStocking | num: 0) + ' m²' + (b.stockingDate ? ' · stocked ' + (b.stockingDate | farmDate) : '') + '.' : ''" backLink="/app/production/batches" backLabel="Batches">
            @if (b) {
                <fpms-badge [text]="b.status | label: L.BatchStatuses"></fpms-badge>
                @if (can('Farm.Reports') || (canManage && (b.canClose || b.canReopen))) {
                    <fpms-more>
                        @if (can('Farm.Reports')) {
                            <a class="fpms-dropdown-item" role="menuitem" [routerLink]="['/app/reports/trace', b.id]"><i class="fas fa-project-diagram fpms-icon-gap" aria-hidden="true"></i>Trace report</a>
                        }
                        @if (canManage && b.canClose) {
                            <button type="button" class="fpms-dropdown-item" role="menuitem" (click)="startClose()"><i class="fas fa-lock fpms-icon-gap" aria-hidden="true"></i>Close batch</button>
                        }
                        @if (canManage && b.canReopen) {
                            <button type="button" class="fpms-dropdown-item" role="menuitem" (click)="reopening = { reason: '' }"><i class="fas fa-undo fpms-icon-gap" aria-hidden="true"></i>Reopen batch</button>
                        }
                    </fpms-more>
                }
                @if (b.canAddHarvest && can('Farm.Harvests.Create')) {
                    <a class="fpms-button fpms-button-outline" routerLink="/app/harvests/new" [queryParams]="{ batchId: b.id }"><i class="fas fa-shrimp fpms-icon-gap" aria-hidden="true"></i>Record harvest</a>
                }
                @if (b.allowedLogTypes.length && can('Farm.Logs.Create')) {
                    <button type="button" class="fpms-button fpms-button-primary" (click)="drawer.open({ batchId: b.id })"><i class="fas fa-plus fpms-icon-gap" aria-hidden="true"></i>Record operations</button>
                }
            }
        </fpms-page-header>
        <section class="fpms-page">
            <div class="fpms-page-inner">
                @if (!b) {
                    <fpms-loading></fpms-loading>
                } @else {
                    @if (b.harvestReadinessReached) {
                        <div class="fpms-alert fpms-alert-success fpms-border" role="status">
                            <strong><i class="fas fa-check-circle fpms-icon-gap" aria-hidden="true"></i>Ready for harvest</strong>
                            <div>The latest sample ({{ b.harvestReadinessSampleDate | farmDate }}) shows ABW {{ b.indicators.latestSampleAbwG }} g, meeting this batch's target of {{ b.targetHarvestAbwG }} g at DOC {{ b.doc }}.</div>
                            @if (b.earliestSafeHarvestDate && b.earliestSafeHarvestDate > today) {
                                <div class="fpms-space-top-1"><i class="fas fa-hourglass-half fpms-icon-gap" aria-hidden="true"></i>Withdrawal period is still active. Safe harvest date: {{ b.earliestSafeHarvestDate | farmDate }}.</div>
                            }
                            <div class="fpms-small fpms-space-top-1">This is guidance only. It does not change the batch status or prevent recording a harvest.</div>
                        </div>
                    } @else if (b.maxCultureDays && b.doc >= b.maxCultureDays) {
                        <div class="fpms-alert fpms-alert-warning fpms-border" role="status">
                            <strong>Maximum culture duration reached</strong>
                            @if (!b.targetHarvestAbwG) {
                                <div>No target ABW is configured for this batch. Review the latest sampling results and confirm the harvest plan.</div>
                            } @else if (!b.harvestReadinessSampleIsRecent) {
                                <div>DOC {{ b.doc }} has reached the {{ b.maxCultureDays }}-day limit, but there is no ABW sample from the last 7 days. Record a recent growth sample and review the batch.</div>
                            } @else {
                                <div>DOC {{ b.doc }} has reached the {{ b.maxCultureDays }}-day limit and the target ABW of {{ b.targetHarvestAbwG }} g has not yet been met. Review the sampling results and decide the next step.</div>
                            }
                        </div>
                    }
                    @if (assigning) {
                        <div class="fpms-dialog-backdrop"><div class="fpms-dialog fpms-dialog-sm" role="dialog" aria-modal="true" aria-labelledby="batch-assign-title"><div class="fpms-dialog-body fpms-space-0"><div class="fpms-panel fpms-panel-outline fpms-panel-primary fpms-no-bottom fpms-no-border">
                            <div class="fpms-panel-head"><h3 id="batch-assign-title" class="fpms-panel-title"><i class="fas fa-user" aria-hidden="true"></i>Who looks after {{ b.pondCode }}</h3></div>
                            <form #af="ngForm" (ngSubmit)="saveAssign()" fpmsReview="names" novalidate>
                                <div class="fpms-panel-body">
                                    @if (!people) {
                                        <fpms-loading></fpms-loading>
                                    } @else {
                                        <!-- DEC-127: one or more people, as equals; a tick each. -->
                                        <fieldset class="fpms-field" role="group" aria-labelledby="at-l" data-review-list="Assigned technician(s)">
                                            <legend id="at-l" class="fpms-group-label">Assigned technician(s)</legend>
                                            <div class="fpms-people">
                                                @for (p of people; track p.id) {
                                                    <div class="fpms-check fpms-check-box">
                                                        <input type="checkbox" class="fpms-check-input" [id]="'at' + p.id" [checked]="assigning.technicianUserIds.includes(p.id)" (change)="toggleTech(p.id)"
                                                            [disabled]="!assigning.technicianUserIds.includes(p.id) && assigning.technicianUserIds.length >= maxTechnicians" />
                                                        <label class="fpms-check-label" [for]="'at' + p.id">{{ p.name }} <span class="fpms-muted">· {{ p.roleName }}</span></label>
                                                    </div>
                                                }
                                            </div>
                                            <small class="fpms-help fpms-muted">Tick one person, or two who share the pond (up to {{ maxTechnicians }}). It opens first for each of them. Anyone with access can still record for it.</small>
                                        </fieldset>
                                        <div class="fpms-grid-row">
                                            <div class="fpms-field fpms-col-sm-7">
                                                <label for="ac">Cover for days off</label>
                                                <fpms-select inputId="ac" name="cover" [(ngModel)]="assigning.coverUserId" [disabled]="!assigning.technicianUserIds.length" placeholder="No cover" [options]="people | options: personLabel : { lead: [{ value: null, label: 'No cover' }], when: notAssigned } : assigning.technicianUserIds.join()" />
                                            </div>
                                            <div class="fpms-field fpms-col-sm-5">
                                                <label for="au">Cover until</label>
                                                <input id="au" type="date" name="coverUntil" class="fpms-control" [(ngModel)]="assigning.coverUntil" [min]="today" [disabled]="!assigning.coverUserId" />
                                            </div>
                                        </div>
                                        <p class="fpms-small fpms-muted fpms-no-bottom">The cover's last day is included. Leave the date empty to keep the cover until you change it.</p>
                                    }
                                </div>
                                <div class="fpms-panel-foot">
                                    <button class="fpms-button fpms-button-primary fpms-icon-gap" type="submit" [disabled]="busy() || !people">Save</button>
                                    <button class="fpms-button fpms-button-secondary" type="button" (click)="assigning = null">Cancel</button>
                                </div>
                            </form>
                        </div></div></div></div>
                    }

                    @if (reopening) {
                        <div class="fpms-dialog-backdrop"><div class="fpms-dialog fpms-dialog-sm" role="dialog" aria-modal="true" aria-labelledby="batch-reopen-title"><div class="fpms-dialog-body fpms-space-0"><div class="fpms-panel fpms-panel-outline fpms-panel-warning fpms-no-bottom fpms-no-border">
                            <div class="fpms-panel-head"><h3 id="batch-reopen-title" class="fpms-panel-title"><i class="fas fa-undo" aria-hidden="true"></i>Reopen this batch</h3></div>
                            <div class="fpms-panel-body">
                                <p class="fpms-small">
                                    The batch returns to Harvested so its records can be corrected. Its final indicators are worked out again when you close it.
                                    The reason is kept in the batch's history and the activity log.
                                </p>
                                <label for="br">Reason <span class="fpms-danger">*</span></label>
                                <input id="br" class="fpms-control" [(ngModel)]="reopening.reason" maxlength="500" placeholder="e.g. the final harvest kg was entered wrong" />
                            </div>
                            <div class="fpms-panel-foot">
                                <button class="fpms-button fpms-button-warning fpms-icon-gap" [disabled]="busy() || reopening.reason.trim().length < 3" (click)="reopen()">Reopen batch</button>
                                <button class="fpms-button fpms-button-secondary" (click)="reopening = null">Cancel</button>
                            </div>
                        </div></div></div></div>
                    }

                    @if (closing) {
                        <div class="fpms-dialog-backdrop"><div class="fpms-dialog fpms-dialog-sm" role="dialog" aria-modal="true" aria-labelledby="batch-close-title"><div class="fpms-dialog-body fpms-space-0"><div class="fpms-panel fpms-panel-outline fpms-panel-warning fpms-no-bottom fpms-no-border">
                            <div class="fpms-panel-head"><h3 id="batch-close-title" class="fpms-panel-title"><i class="fas fa-lock" aria-hidden="true"></i>Close this batch</h3></div>
                            <div class="fpms-panel-body">
                                <p>Final FCR, survival rate, ABW and days of culture are fixed. Logs, feeding and harvests become read-only for everyone, and pond {{ b.pondCode }} becomes Available (or stays in preparation if a new round has started). The Owner can reopen the batch later, with a reason, to correct a mistake.</p>
                                @if (!closeCheck) {
                                    <p class="fpms-small fpms-muted"><i class="fas fa-spinner fa-spin fpms-icon-gap"></i>Checking daily records…</p>
                                } @else if (closeCheck.blankDaysTotal) {
                                    <div class="fpms-alert fpms-alert-warning fpms-small">
                                        <strong>{{ closeCheck.blankDaysTotal }} day{{ closeCheck.blankDaysTotal === 1 ? '' : 's' }} with blank daily records</strong>
                                        between {{ closeCheck.from | farmDate }} and {{ closeCheck.to | farmDate }}:
                                        {{ closeCheck.blankFeedingSlots }} feeding{{ closeCheck.blankFeedingSlots === 1 ? '' : 's' }} and {{ closeCheck.blankWaterDays }} water-quality day{{ closeCheck.blankWaterDays === 1 ? '' : 's' }} not recorded
                                        ({{ closeCheck.notFedSlots }} feeding{{ closeCheck.notFedSlots === 1 ? '' : 's' }} marked Not fed).
                                        Review them before closing; the final indicators use only what was recorded.
                                        <ul class="fpms-no-bottom fpms-space-top-1 fpms-scroll-list">
                                            @for (d of closeCheck.blankDays; track d.date) {
                                                <li>{{ d.date | farmDate }}: {{ d.missing }}</li>
                                            }
                                            @if (closeCheck.blankDaysTotal > closeCheck.blankDays.length) {
                                                <li class="fpms-muted">…and {{ closeCheck.blankDaysTotal - closeCheck.blankDays.length }} more</li>
                                            }
                                        </ul>
                                    </div>
                                } @else {
                                    <p class="fpms-small fpms-success"><i class="fas fa-check fpms-icon-gap"></i>Every day has its feeding and water-quality records{{ closeCheck.notFedSlots ? ' (' + closeCheck.notFedSlots + ' sessions marked Not fed)' : '' }}.</p>
                                }
                                @if (closeCheck?.sfscMissing) {
                                    <div class="fpms-alert fpms-alert-warning fpms-small">
                                        <strong>No Shrimp Fry Source Certificate number</strong> on fry delivery {{ closeCheck.fryReceiptNo }}.
                                        BFAR FAO 225-1 requires it, and the harvest can be confiscated without it. Add it on the fry delivery. You can still close.
                                    </div>
                                }
                                @if (closeCheck?.flaggedLots?.length) {
                                    <div class="fpms-alert fpms-alert-warning fpms-small">
                                        <strong>{{ closeCheck.flaggedLots.length }} stock lot{{ closeCheck.flaggedLots.length === 1 ? '' : 's' }} used by this batch {{ closeCheck.flaggedLots.length === 1 ? 'is' : 'are' }} flagged for reconciliation:</strong>
                                        @for (l of closeCheck.flaggedLots; track $index) { <span class="fpms-block">{{ l.product }}, lot {{ l.lotNumber }}</span> }
                                        The Feed Stock or Pond Stock amounts for this batch may be off until the stock is reconciled on the Inventory page. You can still close.
                                    </div>
                                }
                                @if (closeCheck?.unaccountedKg > 0.0005) {
                                    <div class="fpms-alert fpms-alert-warning fpms-small">
                                        <strong>{{ closeCheck.unaccountedKg | num: 3 : true }} kg harvested but still unsold, awaiting an outcome:</strong>
                                        harvested {{ closeCheck.harvestedKg | num: 3 : true }} kg, sold {{ closeCheck.soldKg | num: 3 : true }} kg, not sold (home use, given away, spoiled) {{ closeCheck.notSoldKg | num: 3 : true }} kg.
                                        Record the remaining sales or not-sold kg before closing this batch.
                                    </div>
                                } @else if (closeCheck && closeCheck.harvestedKg > 0) {
                                    <p class="fpms-small fpms-success"><i class="fas fa-check fpms-icon-gap"></i>All {{ closeCheck.harvestedKg | num: 3 : true }} harvested kg are sold or recorded as not sold.</p>
                                }
                                <!-- DEC-262: when it was closed; a past time for records written up later. -->
                                <div class="fpms-field tw:max-w-xs">
                                    <label for="bco">Closed on <span class="fpms-danger">*</span></label>
                                    <input id="bco" type="datetime-local" class="fpms-control" [(ngModel)]="closing.at" [max]="nowInput" />
                                    <small class="fpms-help fpms-muted">Not before the last harvest.</small>
                                </div>
                                <div class="fpms-check fpms-check-box">
                                    <input type="checkbox" class="fpms-check-input" id="ro" [(ngModel)]="closing.confirm" />
                                    <label class="fpms-check-label" for="ro">I understand this batch's records will become read-only.</label>
                                </div>
                            </div>
                            <div class="fpms-panel-foot">
                                <button class="fpms-button fpms-button-warning fpms-icon-gap" [disabled]="busy() || !closing.confirm || !closing.at || closeCheck == null || closeCheck.unaccountedKg > 0.0005" (click)="close()">Close batch</button>
                                <button class="fpms-button fpms-button-secondary" (click)="closing = null">Cancel</button>
                            </div>
                        </div></div></div></div>
                    }

                    <!-- Summary band (DEC-99): four headline figures, the rest on one line, then notices. -->
                    @let i = b.indicators;
                    @let safeLater = b.earliestSafeHarvestDate > today;
                    <section class="fpms-summary" aria-label="Summary">
                        @if (i) {
                            <!-- Each headline figure opens how it is worked out (DEC-101). -->
                            <fpms-batch-figures [indicators]="i" [closed]="b.status === 5" [stockingDate]="b.stockingDate"></fpms-batch-figures>
                            <dl class="fpms-figures-more" aria-label="More figures, computed from source records">
                                <div [title]="i.populationBasis === 'Estimate' ? 'PL stocked × the latest survival estimate, less mortality and harvests after it' : 'PL stocked less recorded mortality and harvested pieces'">
                                    <dt>Est. population</dt><dd>{{ i.estimatedPopulation | num: 0 }}</dd><dd class="fpms-weight-normal fpms-muted">{{ i.populationBasis === 'Estimate' ? 'from survival estimate' : 'from mortality' }}</dd>
                                </div>
                                <div [title]="i.biomassAbwSource === 'Harvest' ? 'Uses the partial-harvest ABW selected by staff' : 'Uses the latest growth-sampling ABW'"><dt>Est. biomass</dt><dd>{{ i.estimatedBiomassKg | num: 1 }} kg</dd><dd class="fpms-weight-normal fpms-muted">{{ i.biomassAbwG | num: 2 }} g ABW · {{ i.biomassAbwSource === 'Harvest' ? 'harvest sample' : i.biomassAbwSource === 'Sample' ? 'growth sample' : 'no ABW basis' }}{{ i.biomassAbwSourceDate ? ' · ' + (i.biomassAbwSourceDate | farmDate) : '' }}</dd></div>
                                <div><dt>Feed to date</dt><dd>{{ i.cumulativeFeedKg | num: 1 }} kg</dd></div>
                                <div><dt>Mortality to date</dt><dd>{{ i.cumulativeMortality | num: 0 }}{{ i.cumulativeMortalityPct == null ? '' : ' · ' + (i.cumulativeMortalityPct | num: 2) + '%' }}</dd></div>
                                <div><dt>Harvested</dt><dd>{{ i.totalHarvestKg | num: 1 }} kg · est. {{ i.harvestedPieces | num: 0 }} pcs</dd></div>
                                @if (i.cultureDays != null) { <div><dt>{{ b.status === 5 ? 'Days of culture' : 'Days to last harvest' }}</dt><dd>{{ i.cultureDays }}</dd></div> }
                            </dl>
                            @if (b.status === 2 && i.estimatedPopulation === 0) {
                                <div class="fpms-alert fpms-alert-warning fpms-space-top-2 fpms-no-bottom" role="status">
                                    <strong>Estimated remaining population is zero.</strong>
                                    This is an estimate from recorded survival, mortality and harvest data, not confirmation that the pond is empty.
                                    Review the records and check the pond. The batch stays Stocked until a Final harvest is recorded or, for an Emergency harvest,
                                    staff explicitly confirm that no shrimp remain.
                                </div>
                            }
                        }
                        @if (b.isReadOnly || (b.earliestSafeHarvestDate && !b.isReadOnly) || b.technicianName || (canManage && !b.isReadOnly)) {
                            <ul class="fpms-notices">
                                <!-- DEC-127: who looks after this batch day to day, and a cover for days off. A name, not a lock. -->
                                @if (b.technicianName || (canManage && !b.isReadOnly)) {
                                    <li>
                                        <i class="fas fa-user" aria-hidden="true"></i>
                                        <span>
                                            @if (b.technicianName) {
                                                Assigned to <strong>{{ b.technicianName }}</strong>
                                                @if (b.isMine && !coverActive()) { <span class="fpms-label fpms-label-info fpms-icon-gap">You</span> }
                                                @if (coverActive()) {
                                                    · <strong>{{ b.coverName }}</strong> covers{{ b.coverUntil ? ' until ' + (b.coverUntil | farmDate) : '' }}
                                                    @if (b.isMine) { <span class="fpms-label fpms-label-info fpms-icon-gap">You</span> }
                                                }
                                            } @else {
                                                No technician assigned to this batch yet.
                                            }
                                            @if (canManage && !b.isReadOnly) {
                                                · <button type="button" class="fpms-button fpms-button-link fpms-space-0 fpms-align-baseline" (click)="startAssign()">{{ b.technicianName ? 'Change' : 'Name who looks after it' }}</button>
                                            }
                                        </span>
                                    </li>
                                }
                                @if (b.isReadOnly) {
                                    <li>
                                        <i class="fas fa-lock" aria-hidden="true"></i>
                                        <span>
                                            <strong>Closed</strong>{{ b.closedAtUtc ? ' ' + (b.closedAtUtc | farmDateTime) + ' by ' + b.closedBy : '' }}. Logs and harvests are read-only; sales payments can still be recorded.
                                            @if (canManage && !b.canReopen && b.reopenBlockedReason) { To reopen it: {{ b.reopenBlockedReason }} }
                                        </span>
                                    </li>
                                }
                                @if (b.earliestSafeHarvestDate && !b.isReadOnly) {
                                    <li [class.warn]="safeLater">
                                        <i class="fas fa-prescription-bottle-alt" aria-hidden="true"></i>
                                        <span>
                                            Earliest safe harvest, after treatment withdrawal: <strong>{{ b.earliestSafeHarvestDate | farmDate }}</strong>{{ safeLater ? '. A harvest before then saves with a warning.' : ' (passed).' }}
                                        </span>
                                    </li>
                                }
                            </ul>
                        }
                    </section>

                    <div class="fpms-tabs no-print" role="tablist" aria-label="Batch pages">
                        @for (x of sections; track x.id) {
                            @if (x.id !== 'sec-calendar' || calMonths.length) {
                                <button type="button" role="tab" [attr.aria-selected]="tab === x.id" (click)="setTab(x.id)">{{ x.label }}</button>
                            }
                        }
                    </div>

                    <div class="fpms-grid-row">
                        <div class="fpms-col-12">
                            @if (tab === 'sec-stocking') {
                            <!-- Stocking details as grouped facts, with the batch's record counts beside them (DEC-99). -->
                            <div class="fpms-split" id="sec-stocking">
                                <div class="fpms-panel">
                                    <div class="fpms-panel-body">
                                        <h3 class="fpms-section-h">Fry</h3>
                                        <dl class="fpms-facts">
                                            <div><dt>Fry delivery</dt><dd>@if (b.fryFarmReference) { <fpms-ref [text]="b.fryFarmReference" [link]="['/app/resources/fry-deliveries', b.fryDeliveryId]" [title]="b.hatcheryName" /> · }@for (x of L.fryDeliveryParts({ reference: b.fryFarmReference, hatcheryShortCode: b.hatcheryShortCode, receivedAtUtc: b.fryReceivedAtUtc, deliveryDate: b.fryDeliveryDate, fryReceiptNo: b.fryReceiptNo }); track $index) {@if (!$first) { · }<span class="fpms-nowrap">{{ x }}</span>}</dd></div>
                                            <div><dt>PL age</dt><dd>{{ b.plAgeDays != null ? 'PL' + b.plAgeDays : '—' }}</dd></div>
                                            <div><dt>Shrimp Fry Source Certificate no.</dt><dd>{{ b.sfscNo ?? '—' }}</dd></div>
                                            <!-- DEC-209: the hatchery's accreditation in force on the stocking day, kept with the batch. -->
                                            <div>
                                                <dt>Hatchery BFAR accreditation at stocking</dt>
                                                <dd>
                                                    @if (b.hatcheryAccreditation; as a) {
                                                        {{ a.certificateNo }}{{ a.expiryDate ? ' · valid to ' + (a.expiryDate | farmDate) : '' }}
                                                        @if (a.expiredAtStocking) { <span class="fpms-warning-text fpms-weight-bold fpms-block"><i class="fas fa-exclamation-triangle fpms-icon-gap" aria-hidden="true"></i>Expired before stocking</span> }
                                                    } @else {
                                                        <span class="fpms-muted">None on record when stocked</span>
                                                    }
                                                </dd>
                                            </div>
                                        </dl>
                                        <h3 class="fpms-section-h">Stocking</h3>
                                        <dl class="fpms-facts">
                                            <div><dt>Stocked</dt><dd>{{ b.stockedAtUtc | farmDateTime }}</dd></div>
                                            <div><dt>Stocking count</dt><dd>{{ b.plCountStocked | num: 0 }} PL</dd></div>
                                            <div>
                                                <dt>Density</dt>
                                                <dd>
                                                    {{ b.stockingDensityPerM2 | num: 2 }} PL/m²
                                                    @if (b.densityFlag) {
                                                        <span class="fpms-label fpms-icon-gap" [class.fpms-label-success]="b.densityFlag === 1" [class.fpms-label-warning]="b.densityFlag !== 1">{{ b.densityFlag | label: L.DensityFlags }}</span>
                                                    }
                                                </dd>
                                            </div>
                                            <div><dt>Initial survival est.</dt><dd>{{ b.initialSurvivalEstimatePct != null ? b.initialSurvivalEstimatePct + '%' : '—' }}</dd></div>
                                            <div><dt>Acclimation</dt><dd>{{ b.acclimationMinutes != null ? b.acclimationMinutes + ' min' : '—' }}</dd></div>
                                        </dl>
                                        <h3 class="fpms-section-h">Harvest targets</h3>
                                        <dl class="fpms-facts">
                                            <div><dt>Target harvest ABW</dt><dd>{{ b.targetHarvestAbwG != null ? (b.targetHarvestAbwG | num: 1) + ' g' : 'Not configured' }}</dd></div>
                                            <div><dt>Maximum culture duration</dt><dd>{{ b.maxCultureDays != null ? b.maxCultureDays + ' DOC' : '—' }}</dd></div>
                                        </dl>
                                        <h3 class="fpms-section-h">Pond at stocking</h3>
                                        <dl class="fpms-facts">
                                            <div><dt>Pond</dt><dd><a [routerLink]="['/app/ponds', b.pondId]">{{ b.pondCode }}</a> · {{ b.pondAreaM2AtStocking | num: 0 }} m²</dd></div>
                                            <div><dt>Farming system</dt><dd>{{ b.farmingSystemAtStocking ? (b.farmingSystemAtStocking | label: L.FarmingSystems) : '—' }}</dd></div>
                                            <div><dt>Pond construction</dt><dd>{{ b.constructionTypeAtStocking ? (b.constructionTypeAtStocking | label: L.ConstructionTypes) : '—' }}</dd></div>
                                        </dl>
                                        <!-- The pond water read before the fry went in, as saved with the stocking. -->
                                        <h3 class="fpms-section-h">Water at stocking</h3>
                                        @if (b.stockingReadings?.length) {
                                            <dl class="fpms-facts">
                                                @for (m of b.stockingReadings; track m.parameterCode) {
                                                    <div>
                                                        <dt>{{ m.parameterName }}</dt>
                                                        <dd>
                                                            {{ m.value | num: 2 : true }}@if (m.unitCode && m.unitCode !== m.parameterName) { {{ ' ' + m.unitCode }} }
                                                            @if (m.isOutOfRange) {
                                                                <span class="fpms-warning-text fpms-icon-gap"><i class="fas fa-exclamation-triangle fpms-icon-gap" aria-hidden="true"></i>Out of range{{ m.optimalRange ? ' (' + m.optimalRange + ')' : '' }}</span>
                                                            }
                                                        </dd>
                                                    </div>
                                                }
                                            </dl>
                                        } @else {
                                            <p class="fpms-muted">No readings were saved with the stocking.</p>
                                        }
                                    </div>
                                </div>
                                <aside>
                                    <div class="fpms-panel">
                                        <div class="fpms-panel-body">
                                            <h3 class="fpms-section-h">Records</h3>
                                            <dl class="fpms-counts">
                                                <div><dt>Feedings</dt><dd>{{ feedPager.total | num: 0 }}</dd></div>
                                                @for (t of logTypeKeys; track t.key) {
                                                    @if (L.NewLogTypes.includes(t.value) || (b.logCounts[t.key] ?? b.logCounts[t.camel] ?? 0) > 0) {
                                                        <div><dt>{{ t.label }}</dt><dd>{{ b.logCounts[t.key] ?? b.logCounts[t.camel] ?? 0 }}</dd></div>
                                                    }
                                                }
                                            </dl>
                                            @if (b.reopenings?.length) {
                                                <h3 class="fpms-section-h">Reopened</h3>
                                                <ul class="fpms-list-unstyled fpms-no-bottom">
                                                    @for (r of b.reopenings; track $index) {
                                                        <li class="fpms-space-bottom-2">{{ r.reopenedAtUtc | farmDateTime }} by {{ r.reopenedBy }}<div class="fpms-muted">{{ r.reason }}</div></li>
                                                    }
                                                </ul>
                                            }
                                        </div>
                                    </div>
                                </aside>
                            </div>
                            }
                        </div>
                        <div class="fpms-col-12">
                            <!-- DEC-198: the batch's own culture plan, its history, and a change from a chosen day. -->
                            @if (tab === 'sec-plan') {
                                <div id="sec-plan">
                                    @let cp = plan();
                                    @if (!cp) {
                                        <fpms-loading></fpms-loading>
                                    } @else if (planEdit) {
                                        <form #pf="ngForm" class="fpms-panel" (ngSubmit)="savePlan()" fpmsReview="culture plan change" novalidate>
                                            <div class="fpms-panel-head"><h3 class="fpms-panel-title">Change the culture plan of {{ b.pondCode }}</h3></div>
                                            <fieldset class="fpms-panel-body" [disabled]="busy()">
                                                <div class="fpms-field">
                                                    <label for="pfrom">Applies from <span class="fpms-danger">*</span></label>
                                                    <input id="pfrom" type="date" class="fpms-control tw:max-w-xs" name="effectiveFrom" [(ngModel)]="planEdit.effectiveFrom" [min]="cp.earliestChange" required />
                                                    <small class="fpms-help fpms-muted">Today or a later day{{ planEdit.effectiveFrom ? ' (DOC ' + docOf(planEdit.effectiveFrom) + ')' : '' }}. Days before it keep the plan they were recorded under.</small>
                                                </div>
                                                <fpms-culture-plan [plan]="planEdit.plan" [parameters]="cp.waterParameters" idPrefix="bp"></fpms-culture-plan>
                                                <div class="fpms-field fpms-space-top-4 fpms-no-bottom">
                                                    <label for="preason">Reason <span class="fpms-weight-normal fpms-muted">(optional)</span></label>
                                                    <input id="preason" class="fpms-control" name="reason" maxlength="300" [(ngModel)]="planEdit.reason" placeholder="e.g. Added a night feeding from week 6" />
                                                </div>
                                            </fieldset>
                                            <div class="fpms-panel-foot">
                                                <button class="fpms-button fpms-button-primary" type="submit" [disabled]="busy()">Save change</button>
                                                <button class="fpms-button fpms-button-secondary" type="button" [disabled]="busy()" (click)="planEdit = null">Cancel</button>
                                                <fpms-form-hint [form]="pf"></fpms-form-hint>
                                            </div>
                                        </form>
                                    } @else {
                                        <div class="fpms-panel">
                                            <div class="fpms-panel-head fpms-flex fpms-align-center-items">
                                                <h3 class="fpms-panel-title fpms-margin-auto-end">Culture plan</h3>
                                                @if (cp.canChange) {
                                                    <button type="button" class="fpms-button fpms-button-compact fpms-button-outline" (click)="startPlanEdit()">Change plan</button>
                                                }
                                            </div>
                                            <div class="fpms-panel-body">
                                                <p class="fpms-muted">What this batch's daily records expect. Changing Farm settings does not change it; a change here applies from a chosen day on.</p>
                                                <fpms-culture-plan-summary [plan]="cp.current" [parameters]="cp.waterParameters"></fpms-culture-plan-summary>
                                            </div>
                                            @if (cp.followsFarmSettings || cp.upcoming) {
                                                <ul class="fpms-notices">
                                                    @if (cp.upcoming) {
                                                        <li><i class="fas fa-calendar-alt" aria-hidden="true"></i><span>A change starts {{ cp.upcoming.effectiveFrom | farmDate }} (DOC {{ docOf(cp.upcoming.effectiveFrom) }}). It is in the plan history below.</span></li>
                                                    }
                                                    @if (cp.followsFarmSettings) {
                                                        <li><i class="fas fa-info-circle" aria-hidden="true"></i><span>Stocked before batches kept their own plan: it follows Farm settings until its plan is changed here or Farm settings change.</span></li>
                                                    }
                                                </ul>
                                            }
                                        </div>
                                        @if (cp.versions.length) {
                                            <div class="fpms-panel">
                                                <div class="fpms-panel-head"><h3 class="fpms-panel-title">Plan history</h3></div>
                                                <div class="fpms-panel-body fpms-space-0 fpms-table-scroll">
                                                    <table class="fpms-data-table fpms-table-compact fpms-no-bottom fpms-table-cards">
                                                        <thead><tr><th>From</th><th>Feedings</th><th>Tray checks</th><th>Water tests</th><th>Changed by</th></tr></thead>
                                                        <tbody>
                                                            @for (v of cp.versions; track v.id) {
                                                                <tr>
                                                                    <td data-label="From" class="fpms-nowrap">{{ v.effectiveFrom | farmDate }}<div class="fpms-muted">DOC {{ docOf(v.effectiveFrom) }}{{ v.effectiveFrom > today ? ' · upcoming' : '' }}</div></td>
                                                                    <td data-label="Feedings">{{ feedTimes(v).length }} a day<div class="fpms-muted">{{ feedTimes(v).join(', ') }}</div></td>
                                                                    <td data-label="Tray checks">{{ v.trayCheckEveryFeeding ? 'Every feeding' : 'Optional' }}</td>
                                                                    <td data-label="Water tests">
                                                                        @for (i of v.waterSchedule; track i.code) { <div>{{ waterName(i.code) }}: {{ describeWater(i).toLowerCase() }}</div> } @empty { <span class="fpms-muted">None scheduled</span> }
                                                                    </td>
                                                                    <td data-label="Changed by">{{ v.reason ? v.changedBy : 'At stocking' }}<div class="fpms-muted">{{ v.reason ?? v.changedBy }}</div></td>
                                                                </tr>
                                                            }
                                                        </tbody>
                                                    </table>
                                                </div>
                                            </div>
                                        }
                                    }
                                </div>
                            }
                            @if (tab === 'sec-daily') {
                                <div id="sec-daily">
                                    <fpms-batch-daily-record
                                        [date]="dayParam"
                                        [batch]="b"
                                        [calendar]="calendar"
                                        [canRecord]="!b.isReadOnly && b.allowedLogTypes.length > 0 && can('Farm.Logs.Create')"
                                        (record)="drawer.open({ batchId: b.id, date: $event })"></fpms-batch-daily-record>
                                </div>
                            }
                            @if (tab === 'sec-calendar' && calMonths.length) {
                                <div class="fpms-panel" id="sec-calendar">
                                    <div class="fpms-panel-head fpms-flex fpms-align-center-items fpms-wrap">
                                        <h3 class="fpms-panel-title fpms-margin-auto-end">Log calendar</h3>
                                        <span class="fpms-small fpms-muted">{{ calStats.days }} days of culture</span>
                                    </div>
                                    <div class="fpms-panel-body">
                                        <div class="cal-stats">
                                            <div class="cal-stat"><span class="cal-stat-n fpms-success">{{ calStats.full }}</span><span class="cal-stat-l">All fed</span></div>
                                            <div class="cal-stat"><span class="cal-stat-n cal-text-partial">{{ calStats.partial }}</span><span class="cal-stat-l">Partly fed</span></div>
                                            <div class="cal-stat"><span class="cal-stat-n cal-text-partial">{{ calStats.empty }}</span><span class="cal-stat-l">Nothing fed</span></div>
                                            <div class="cal-stat cal-stat-wide">
                                                <span class="cal-stat-l">Days fully fed: {{ calStats.pct }}%</span>
                                                <div class="cal-bar" role="img" [attr.aria-label]="calStats.pct + '% of days fully logged'">
                                                    <span class="cal-bar-full" [style.width.%]="calStats.fullPct"></span><span class="cal-bar-partial" [style.width.%]="calStats.partialPct"></span><span class="cal-bar-empty" [style.width.%]="calStats.emptyPct"></span>
                                                </div>
                                            </div>
                                        </div>
                                        <div class="cal-months">
                                            @for (m of calMonths; track m.key) {
                                                <section class="cal-month-block" [attr.aria-label]="m.title">
                                                    <h4 class="cal-month-title">{{ m.title }}</h4>
                                                    <div class="cal-grid" role="grid">
                                                        @for (n of weekdayNames; track $index) { <span class="cal-wd" role="columnheader">{{ n }}</span> }
                                                        @for (c of m.cells; track $index) {
                                                            @if (!c.day) {
                                                                <span class="cal-day cal-out" aria-hidden="true">{{ c.dayOfMonth || '' }}</span>
                                                            } @else {
                                                                <a [class]="'cal-day ' + calClass(c.day)" [class.cal-today]="c.isToday" [class.cal-static]="b.isReadOnly"
                                                                    [title]="calTip(c.day, c.doc)" [attr.aria-label]="calTip(c.day, c.doc)"
                                                                    [attr.role]="b.isReadOnly ? null : 'button'" [attr.tabindex]="b.isReadOnly ? null : 0"
                                                                    (click)="openDay(c.day)" (keydown.enter)="openDay(c.day)">
                                                                    <span class="cal-num">{{ c.dayOfMonth }}</span>
                                                                    <span class="cal-doc">D{{ c.doc }}</span>
                                                                    @if (c.day.hasMortality || c.day.hasGrowthSampling || c.day.hasStockApplication) {
                                                                        <span class="cal-events">
                                                                            @if (c.day.hasMortality) { <i class="cal-dot cal-m"></i> }
                                                                            @if (c.day.hasGrowthSampling) { <i class="cal-dot cal-g"></i> }
                                                                            @if (c.day.hasStockApplication) { <i class="cal-dot cal-c"></i> }
                                                                        </span>
                                                                    }
                                                                    <span class="cal-segs">
                                                                        @for (f of c.day.feedings; track $index) { <i [class]="'cal-seg ' + segClass(f)"></i> }@if (c.day.water !== 3) { <i [class]="'cal-seg cal-seg-water ' + segClass(c.day.water)"></i> }
                                                                    </span>
                                                                </a>
                                                            }
                                                        }
                                                    </div>
                                                </section>
                                            }
                                        </div>
                                        <div class="cal-legend fpms-small fpms-muted fpms-space-top-3">
                                            <span><span class="cal-swatch cal-s3"></span>All feedings</span>
                                            <span><span class="cal-swatch cal-s1"></span>Some feedings</span>
                                            <span><span class="cal-swatch cal-s0"></span>No feedings</span>
                                            <span><span class="cal-segs cal-segs-legend"><i class="cal-seg cal-seg-in"></i><i class="cal-seg cal-seg-notfed"></i><i class="cal-seg cal-seg-missing"></i></span>A bar per feeding, then water on farms that test daily: entered, not fed, missing</span>
                                            <span><i class="cal-dot cal-m"></i>Mortality</span>
                                            <span><i class="cal-dot cal-g"></i>Growth sample</span>
                                            <span><i class="cal-dot cal-c"></i>Stock application</span>
                                            <span><span class="cal-swatch cal-swatch-today"></span>Today</span>
                                        </div>
                                        <div class="fpms-small fpms-muted fpms-space-top-1">D is the day of culture. Each feeding in the farm's schedule has a bar ("Not fed" counts as entered); water has one only when the farm tests it every day.{{ b.isReadOnly ? '' : ' Click a day to open its log.' }}</div>
                                    </div>
                                </div>
                            }
                            @if (tab === 'sec-feeding') {
                            <div class="fpms-panel" id="sec-feeding">
                                <div class="fpms-panel-head fpms-flex fpms-align-center-items">
                                    <h3 class="fpms-panel-title fpms-margin-auto-end">Feeding</h3>
                                    <span class="fpms-small fpms-muted">{{ b.indicators.cumulativeFeedKg | num: 1 }} kg in {{ feedPager.total }} feeding{{ feedPager.total === 1 ? '' : 's' }}</span>
                                </div>
                                <div class="fpms-panel-body fpms-space-0 fpms-table-scroll fpms-scroll">
                                    <table class="fpms-data-table fpms-table-compact fpms-no-bottom">
                                        <thead><tr><th fpmsSort="feedDate" [pager]="feedPager" (sorted)="loadFeeding()">Date</th><th fpmsSort="session" [pager]="feedPager" (sorted)="loadFeeding()">Feeding</th><th class="fpms-align-end">Kg</th><th>Feed lots</th><th>By</th></tr></thead>
                                        <tbody>
                                            @for (s of sessions; track s.id) {
                                                <tr>
                                                    <td class="fpms-nowrap">
                                                        <a href="javascript:;" (click)="drawer.open({ kind: 'feeding', batchId: b.id, date: String(s.feedDate).substring(0, 10) })">{{ s.feedDate | farmDate }}</a>
                                                        <div class="fpms-muted">Day {{ docOf(s.feedDate) }}</div>
                                                    </td>
                                                    <td>{{ s.session | label: L.FeedingSessions }}</td>
                                                    <td class="fpms-align-end">@if (s.status === 2) { <span class="fpms-muted">Not fed</span> } @else { {{ s.kg | num: feedDecimals() }} }</td>
                                                    <td>
                                                        @for (l of s.lines; track l.lotId) { <div>{{ l.label }}{{ s.lines.length > 1 ? ': ' + (l.kg | num: 3 : true) + ' kg' : '' }}</div> }
                                                    </td>
                                                    <td><span class="fpms-nowrap">{{ s.recordedBy }}</span><div class="fpms-muted">entered {{ entered(s.creationTime, s.feedDate) }}</div></td>
                                                </tr>
                                            } @empty {
                                                <tr><td colspan="5" class="fpms-align-center fpms-muted fpms-space-y-3">No feeding recorded yet.</td></tr>
                                            }
                                        </tbody>
                                    </table>
                                </div>
                                <fpms-pager [state]="feedPager" (changed)="loadFeeding()"></fpms-pager>
                            </div>
                            }
                            @if (tab === 'sec-logs') {
                            <div class="fpms-panel" id="sec-logs">
                                <div class="fpms-panel-head fpms-flex fpms-align-center-items">
                                    <h3 class="fpms-panel-title fpms-margin-auto-end">Logs</h3>
                                    <fpms-select class="fpms-width-auto" ariaLabel="Filter log type" [compact]="true" [(ngModel)]="logType" (ngModelChange)="logPager.reset(); loadLogs()" [options]="Options.logType | options: 'label' : { value: 'value', lead: [{ value: null, label: 'All types' }] }" />
                                </div>
                                <div class="fpms-panel-body fpms-space-0 fpms-table-scroll fpms-scroll">
                                    <table class="fpms-data-table fpms-table-compact fpms-no-bottom">
                                        <thead><tr><th fpmsSort="observedAt" [pager]="logPager" (sorted)="loadLogs()" title="When it was tested, sampled, applied, done or observed">When</th><th fpmsSort="logType" [pager]="logPager" (sorted)="loadLogs()">Type</th><th>Details</th><th>By</th></tr></thead>
                                        <tbody>
                                            @for (l of logs; track l.id) {
                                                <tr [fpmsRowNavigation]="['/app/logbook', l.id]" [fpmsRowNavigationLabel]="'Open log entry ' + (l.observedAtUtc | farmDate)">
                                                    <td class="fpms-nowrap">
                                                        <a [routerLink]="['/app/logbook', l.id]">{{ l.observedAtUtc | farmDate }}</a>
                                                        <div class="fpms-muted">{{ time(l.observedAtUtc) }} · Day {{ docOf(isoDateOf(l.observedAtUtc)) }}</div>
                                                    </td>
                                                    <td>
                                                        {{ l.logType | label: L.LogTypes }}
                                                        @if (l.hasOutOfRange) { <i class="fas fa-exclamation-triangle fpms-warning-text fpms-icon-gap" title="Out of range"></i> }
                                                    </td>
                                                    <td>{{ summary(l) }}</td>
                                                    <td><span class="fpms-nowrap">{{ l.recordedBy }}</span><div class="fpms-muted">entered {{ entered(l.creationTime, isoDateOf(l.observedAtUtc)) }}</div></td>
                                                </tr>
                                            } @empty {
                                                <tr><td colspan="4" class="fpms-align-center fpms-muted fpms-space-y-3">No log entries yet.</td></tr>
                                            }
                                        </tbody>
                                    </table>
                                </div>
                                <fpms-pager [state]="logPager" (changed)="loadLogs()"></fpms-pager>
                            </div>
                            }
                            @if (tab === 'sec-harvests') {
                            <!-- Harvests (DEC-104): the kg balance as one figures band with a one-line note, then a table that fits a
                                 1,000 px screen: sold, not sold and still to account for share one "Where it went" cell. -->
                            <div class="fpms-panel" id="sec-harvests">
                                <div class="fpms-panel-head fpms-flex fpms-align-center-items">
                                    <h3 class="fpms-panel-title fpms-margin-auto-end">Harvests</h3>
                                    @if (b.canAddHarvest && can('Farm.Harvests.Create')) {
                                        <a class="fpms-button fpms-button-compact fpms-button-outline" routerLink="/app/harvests/new" [queryParams]="{ batchId: b.id }"><i class="fas fa-plus fpms-icon-gap" aria-hidden="true"></i>Record harvest</a>
                                    }
                                </div>
                                @let remainingIndicators = b.indicators;
                                <div class="fpms-panel-body fpms-space-y-2">
                                    <dl class="fpms-figures fpms-figures-sm fpms-no-bottom" aria-label="Estimated shrimp remaining in pond">
                                        <div class="fpms-figure">
                                            <dt class="l">Estimated shrimp remaining</dt>
                                            <dd class="v">
                                                @if (remainingIndicators?.estimatedPopulation != null) {
                                                    {{ remainingIndicators.estimatedPopulation | num: 0 }}<span class="u">pcs</span>
                                                } @else {
                                                    Not available
                                                }
                                            </dd>
                                        </div>
                                        <div class="fpms-figure">
                                            <dt class="l">Estimated remaining biomass</dt>
                                            <dd class="v">
                                                @if (remainingIndicators?.estimatedBiomassKg != null) {
                                                    {{ remainingIndicators.estimatedBiomassKg | num: 1 }}<span class="u">kg</span>
                                                } @else {
                                                    Not available
                                                }
                                            </dd>
                                        </div>
                                    </dl>
                                    @if (remainingIndicators?.estimatedBiomassKg != null) {
                                        <p class="fpms-small fpms-muted fpms-no-bottom">
                                            Biomass uses {{ remainingIndicators.biomassAbwSource === 'Harvest' ? 'the selected partial-harvest ABW' : 'the latest growth sample' }}: ABW {{ remainingIndicators.biomassAbwG | num: 2 }} g
                                            @if (remainingIndicators.biomassAbwSourceDate) { · {{ remainingIndicators.biomassAbwSource === 'Harvest' ? 'harvested' : 'sampled' }} {{ remainingIndicators.biomassAbwSourceDate | farmDate }} }.
                                            This is an estimate, not a physical count.
                                        </p>
                                    } @else {
                                        <p class="fpms-small fpms-muted fpms-no-bottom">Remaining biomass needs a stocking count and an ABW from a growth sample or a selected partial harvest.</p>
                                    }
                                </div>
                                @if (harvests.length) {
                                    @let ht = hTotals();
                                    <dl class="fpms-figures fpms-figures-sm fpms-no-bottom">
                                        <div class="fpms-figure"><dt class="l">Harvested ({{ harvests.length }})</dt><dd class="v">{{ ht.kg | harvestWeight: true }}<span class="u">{{ weightUnit }}</span></dd></div>
                                        <div class="fpms-figure"><dt class="l">Sold</dt><dd class="v">{{ ht.sold | num: 2 : true }}<span class="u">kg</span></dd></div>
                                        <div class="fpms-figure"><dt class="l">Not sold</dt><dd class="v">{{ ht.notSold | num: 2 : true }}<span class="u">kg</span></dd><dd class="s">kept, given or spoiled</dd></div>
                                        <div class="fpms-figure" [class.warn]="ht.left > 0"><dt class="l">Still to account for</dt><dd class="v">{{ ht.left | num: 2 : true }}<span class="u">kg</span></dd></div>
                                    </dl>
                                    <ul class="fpms-notices">
                                        @if (ht.left > 0) {
                                            <li class="warn" role="status">
                                                <i class="fas fa-exclamation-triangle" aria-hidden="true"></i>
                                                <span>
                                                    {{ ht.left | num: 2 : true }} kg is neither sold nor recorded as not sold.
                                                    @if (can('Farm.Sales')) { To sell it, use <strong>Sell</strong> on its row. }
                                                    Kept, given away or spoiled: open the harvest and add it under <em>Not sold</em>.
                                                </span>
                                            </li>
                                        } @else {
                                            <li><i class="fas fa-check fpms-success" aria-hidden="true"></i><span>Every harvested kilogram is sold or recorded as not sold.</span></li>
                                        }
                                    </ul>
                                }
                                <div class="fpms-panel-body fpms-space-0 fpms-table-scroll">
                                    <!-- DEC-175: on a phone each harvest is a card (date and lot as its title, a label per figure). -->
                                    <table class="fpms-data-table fpms-table-compact fpms-no-bottom fpms-table-cards">
                                        <thead>
                                            <tr>
                                                <th>Harvested · lot</th><th>Type</th><th class="fpms-align-end">{{ weightUnit === 't' ? 'Tonnes' : 'Kg' }}</th><th class="fpms-align-end">ABW (g)</th>
                                                <th>Where it went</th><th class="fpms-align-end"><span class="fpms-visually-hidden">Actions</span></th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            @for (h of harvests; track h.id) {
                                                <tr [fpmsRowNavigation]="['/app/harvests', h.id]" [fpmsRowNavigationLabel]="'Open harvest ' + (h.harvestedAtUtc | farmDate)">
                                                    <td class="fpms-nowrap">
                                                        <a [routerLink]="['/app/harvests', h.id]">{{ h.harvestedAtUtc | farmDateTime }}</a>
                                                        @if (h.lotCode) {
                                                            <div class="fpms-small fpms-monospace">
                                                                @if (can('Farm.Reports')) { <a [routerLink]="['/app/reports/trace/lot', h.lotCode]" title="Trace this lot">{{ h.lotCode }}</a> } @else { {{ h.lotCode }} }
                                                            </div>
                                                        }
                                                    </td>
                                                    <td data-label="Type">{{ h.harvestType | label: L.HarvestTypes }}</td>
                                                    <td class="fpms-align-end fpms-weight-bold" [attr.data-label]="weightUnit === 't' ? 'Tonnes' : 'Kg'">{{ h.totalKg | harvestWeight: true }}@if (h.crates?.length) { <div class="fpms-small fpms-muted fpms-weight-normal">{{ h.crates.length }} crates</div> }</td>
                                                    <td class="fpms-align-end" data-label="ABW (g)">{{ h.abwG != null ? (h.abwG | num: 2) : '—' }}</td>
                                                    <td class="fpms-card-wide" data-label="Where it went" style="min-width: 8.5rem">
                                                        <div class="fpms-balance" aria-hidden="true">
                                                            @if (h.soldKg > 0) { <div class="sold" [style.flex-grow]="h.soldKg"></div> }
                                                            @if (h.notSoldKg > 0) { <div class="notsold" [style.flex-grow]="h.notSoldKg"></div> }
                                                            @if (h.unaccountedKg > 0) { <div class="open" [style.flex-grow]="h.unaccountedKg"></div> }
                                                        </div>
                                                        <div class="fpms-small fpms-muted fpms-space-top-1">
                                                            Sold {{ h.soldKg | num: 2 : true }} kg{{ h.notSoldKg > 0 ? ' · not sold ' + (h.notSoldKg | num: 2 : true) + ' kg' : '' }}
                                                            @if (h.unaccountedKg > 0) {
                                                                <div class="fpms-warning-text fpms-weight-bold"><i class="fas fa-exclamation-triangle fpms-icon-gap" aria-hidden="true"></i>{{ h.unaccountedKg | num: 2 : true }} kg available to sell@if (h.followUpDue) { · follow-up due }</div>
                                                            } @else {
                                                                <div class="fpms-success"><i class="fas fa-check fpms-icon-gap" aria-hidden="true"></i>All accounted for</div>
                                                            }
                                                        </div>
                                                    </td>
                                                    <td class="fpms-align-end fpms-nowrap">
                                                        <span class="fpms-actions-stack">
                                                        @if (sellableOf(h) > 0 && can('Farm.Sales')) {
                                                            <a class="fpms-button fpms-button-compact fpms-button-outline fpms-icon-gap" routerLink="/app/sales/new" [queryParams]="{ harvestId: h.id }" [title]="'Sell the ' + (sellableOf(h) | num: 2) + ' kg left'">Sell</a>
                                                        }
                                                        <a class="fpms-button fpms-button-compact fpms-button-secondary" [routerLink]="['/app/harvests', h.id, 'tally']"><i class="fas fa-clipboard-list fpms-icon-gap" aria-hidden="true"></i>Tally sheet</a>
                                                        </span>
                                                    </td>
                                                </tr>
                                            } @empty {
                                                <tr>
                                                    <td colspan="7" class="fpms-align-center fpms-muted fpms-space-y-3">
                                                        No harvests yet.
                                                        @if (b.canAddHarvest && can('Farm.Harvests.Create')) {
                                                            <div class="fpms-small fpms-space-top-1">Use <strong>Record harvest</strong>: a <em>Partial</em> harvest leaves shrimp in the pond; the <em>Final</em> harvest is the last one and marks the batch Harvested. An <em>Emergency</em> harvest is for an urgent situation; it is not a batch failure.</div>
                                                        }
                                                    </td>
                                                </tr>
                                            }
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                            }
                        </div>
                    </div>
                }
            </div>
        </section>
    `,
    styles: [
        `
            .fpms-tabs {
                display: flex;
                flex-wrap: wrap;
                gap: var(--s1);
                margin: var(--s1) 0 var(--s4);
                border-bottom: 1px solid var(--fpms-line);
            }
            .fpms-tabs button {
                min-height: var(--fpms-control-height);
                padding: var(--s1) var(--s3);
                border: 0;
                border-bottom: 2px solid transparent;
                margin-bottom: -1px;
                background: transparent;
                color: var(--fpms-text);
                font-size: var(--fpms-control-font-size);
                cursor: pointer;
            }
            .fpms-tabs button:hover {
                background: var(--fpms-ground);
                color: var(--fpms-primary-dark);
            }
            .fpms-tabs button[aria-selected='true'] {
                border-bottom-color: var(--fpms-primary);
                color: var(--fpms-primary);
                font-weight: 600;
            }
            .fpms-panel[id^='sec-'] {
                scroll-margin-top: 1rem;
            }
        `,
        `
            .cal-stats { display: flex; flex-wrap: wrap; gap: 0.75rem; margin-bottom: 1rem; }
            .cal-stat { display: flex; flex-direction: column; min-width: 96px; padding: 0.5rem 0.75rem; border: 1px solid var(--fpms-line); border-radius: var(--fpms-r-tile); }
            .cal-stat-wide { flex: 1 1 220px; justify-content: center; }
            .cal-stat-n { font-size: 1.35rem; font-weight: 600; line-height: 1.2; }
            .cal-stat-l { font-size: var(--fpms-text-label); color: var(--fpms-muted); }
            .cal-text-partial { color: var(--fpms-warning-text); }
            .cal-bar { display: flex; height: 8px; margin-top: 6px; border-radius: var(--fpms-r-control); overflow: hidden; background: var(--fpms-ground-muted); }
            .cal-bar-full { background: var(--fpms-success); }
            .cal-bar-partial { background: var(--fpms-warn-line); }
            .cal-bar-empty { background: var(--fpms-blank-fill); }
            .cal-months { display: grid; grid-template-columns: repeat(auto-fill, minmax(440px, 1fr)); gap: 1.5rem 2.5rem; }
            .cal-month-block { min-width: 0; }
            .cal-month-title { font-size: 1.0625rem; font-weight: 600; margin: 0 0 0.5rem; color: var(--fpms-primary); }
            .cal-grid { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 6px; }
            .cal-wd { font-size: var(--fpms-text-label); font-weight: 600; text-align: center; color: var(--fpms-muted); text-transform: uppercase; letter-spacing: 0.03em; }
            .cal-day { position: relative; display: block; min-height: 64px; padding: 6px 8px; border-radius: var(--fpms-r-control); border: 1px solid transparent; color: var(--fpms-text); text-decoration: none; }
            a.cal-day:not(.cal-static) { cursor: pointer; }
            a.cal-day:not(.cal-static):hover, a.cal-day:focus-visible { outline: 2px solid var(--fpms-info); outline-offset: 1px; text-decoration: none; color: var(--fpms-text); }
            .cal-out { color: var(--fpms-line-strong); font-size: 0.875rem; background: transparent; }
            .cal-num { font-size: 0.9375rem; font-weight: 600; line-height: 1; }
            .cal-doc { position: absolute; right: 8px; top: 7px; font-size: 0.875rem; color: var(--fpms-muted); line-height: 1; }
            .cal-events { position: absolute; left: 8px; top: 30px; display: flex; gap: 3px; }
            .cal-segs { position: absolute; left: 8px; right: 8px; bottom: 7px; display: flex; gap: 3px; }
            .cal-seg { flex: 1; height: 5px; border-radius: 2px; }
            .cal-seg-in { background: var(--fpms-success); }
            .cal-seg-notfed { background: repeating-linear-gradient(45deg, var(--fpms-muted), var(--fpms-muted) 2px, var(--fpms-line-strong) 2px, var(--fpms-line-strong) 4px); }
            .cal-seg-missing { background: transparent; box-shadow: inset 0 0 0 1px var(--fpms-warning); }
            .cal-s3 { background: var(--fpms-success-100); border-color: var(--fpms-success-300); }
            .cal-s1, .cal-s2 { background: var(--fpms-warn-bg); border-color: var(--fpms-warn-line); }
            .cal-s0 { background: var(--fpms-blank-fill); border-color: var(--fpms-blank-fill); }
            .cal-open { background: var(--fpms-surface); border: 1px dashed var(--fpms-control-border); }
            .cal-today { box-shadow: 0 0 0 2px var(--fpms-primary); }
            .cal-dot { display: inline-block; width: 6px; height: 6px; border-radius: 50%; }
            .cal-m { background: var(--fpms-error); }
            .cal-g { background: var(--fpms-primary); }
            .cal-c { background: var(--fpms-chemical); }
            .cal-legend { display: flex; flex-wrap: wrap; gap: 0.4rem 1rem; align-items: center; }
            .cal-legend > span { display: inline-flex; align-items: center; gap: 0.35rem; }
            .cal-swatch { display: inline-block; width: 14px; height: 14px; border-radius: var(--fpms-r-control); border: 1px solid transparent; }
            .cal-swatch-today { box-shadow: 0 0 0 2px var(--fpms-primary); background: var(--fpms-surface); }
            .cal-segs-legend { position: static; width: 34px; }
            @media print { .cal-day { aspect-ratio: auto; min-height: 30px; } .cal-today { box-shadow: none; } }
        `,
    ],
})
export class BatchDetailComponent extends FpmsPage implements OnInit {
    readonly sections = [
        { id: 'sec-stocking', label: 'Stocking details' },
        { id: 'sec-plan', label: 'Culture plan' },
        { id: 'sec-daily', label: 'Daily record' },
        { id: 'sec-calendar', label: 'Log calendar' },
        { id: 'sec-feeding', label: 'Feeding' },
        { id: 'sec-logs', label: 'Logs' },
        { id: 'sec-harvests', label: 'Harvests' },
    ];

    /** The batch page shows one section at a time, chosen from the tab bar (as in the mockup). */
    tab = 'sec-stocking';
    /** The day the Daily record opens on, from ?date= (empty: the last day of culture). */
    dayParam = '';

    b: any = null;
    logs: any[] = [];
    sessions: any[] = [];
    harvests: any[] = [];
    feedPager = new PagerState('feedDate desc');
    logPager = new PagerState('observedAt desc');
    logType: number | null = null;
    closing: any = null;
    readonly nowInput = FarmTime.nowInput();
    closeCheck: any = null;
    reopening: { reason: string } | null = null;
    calendar: any = null;
    calMonths: CalMonth[] = [];
    calStats = { days: 0, full: 0, partial: 0, empty: 0, pct: 0, fullPct: 0, partialPct: 0, emptyPct: 0 };
    readonly weekdayNames = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];


    assigning: { technicianUserIds: number[]; coverUserId: number | null; coverUntil: string | null } | null = null;
    people: any[] | null = null;
    /** Cover for days off: anyone not already assigned, searchable once the farm has many people (DEC-241). */
    readonly personLabel = (p: any): string => `${p.name} · ${p.roleName}`;
    readonly notAssigned = (p: any): boolean => !this.assigning?.technicianUserIds?.includes(p.id);
    /** The server's PondBatch.MaxTechnicians. */
    readonly maxTechnicians = 4;

    /** The cover is named and today is on or before their last day. */
    coverActive(): boolean {
        return !!this.b?.coverActive;
    }

    /** Ticks or unticks a person. A cover cannot also be ticked, and needs someone ticked to stand in for. */
    toggleTech(id: number): void {
        const a = this.assigning!;
        a.technicianUserIds = a.technicianUserIds.includes(id) ? a.technicianUserIds.filter((x) => x !== id) : [...a.technicianUserIds, id];
        if (!a.technicianUserIds.length || (a.coverUserId != null && a.technicianUserIds.includes(a.coverUserId))) {
            a.coverUserId = null;
            a.coverUntil = null;
        }
    }

    /** DEC-198: the batch's culture plan and its history. */
    readonly plan = signal<any>(null);
    planEdit: { effectiveFrom: string; plan: CulturePlanModel; reason: string } | null = null;

    async loadPlan(): Promise<void> {
        if (!this.b?.id) {
            return;
        }
        this.plan.set(await this.run(() => this.api.get<any>('Batch', 'GetCulturePlan', { id: this.b.id })));
    }

    startPlanEdit(): void {
        const cp = this.plan();
        const c = cp.current;
        this.planEdit = {
            effectiveFrom: String(cp.earliestChange).substring(0, 10),
            plan: { feedingTimes: c.feedingTimes, trayCheckEveryFeeding: c.trayCheckEveryFeeding, waterSchedule: [...(c.waterSchedule ?? [])] },
            reason: '',
        };
    }

    async savePlan(): Promise<void> {
        const e = this.planEdit!;
        const input = { batchId: this.b.id, effectiveFrom: e.effectiveFrom, plan: e.plan, reason: e.reason?.trim() || null };
        if (await this.act(() => this.api.post('Batch', 'ChangeCulturePlan', input))) {
            this.notifySaved(`Culture plan changed from ${FarmTime.date(e.effectiveFrom)}.`);
            this.planEdit = null;
            await this.loadPlan();
            this.loadCalendar();
        }
    }

    feedTimes(v: any): string[] {
        return String(v?.feedingTimes ?? '').split(',').map((t) => t.trim()).filter((t) => t);
    }

    waterName(code: string): string {
        return (this.plan()?.waterParameters ?? []).find((w: any) => w.code === code)?.name ?? code;
    }

    describeWater(i: any): string {
        return describeWaterTest(i);
    }

    async startAssign(): Promise<void> {
        this.assigning = {
            technicianUserIds: [...(this.b.technicianUserIds ?? [])],
            coverUserId: this.coverActive() ? (this.b.coverUserId ?? null) : null,
            coverUntil: this.coverActive() && this.b.coverUntil ? String(this.b.coverUntil).substring(0, 10) : null,
        };
        this.people ??= (await this.run(() => this.api.get<any[]>('Batch', 'GetTechnicianOptions'))) ?? [];
    }

    async saveAssign(): Promise<void> {
        const a = this.assigning!;
        const has = a.technicianUserIds.length > 0;
        const input = { id: this.b.id, technicianUserIds: a.technicianUserIds, coverUserId: has ? a.coverUserId : null, coverUntil: has && a.coverUserId ? a.coverUntil || null : null };
        if (await this.act(() => this.api.post('Batch', 'SetTechnician', input))) {
            const names = joinNames((this.people ?? []).filter((p) => a.technicianUserIds.includes(p.id)).map((p) => p.name));
            this.notifySaved(names ? `${names} ${a.technicianUserIds.length > 1 ? 'look' : 'looks'} after ${this.b.pondCode}.` : `No one named for ${this.b.pondCode}.`);
            this.assigning = null;
            this.load();
        }
    }

    async reopen(): Promise<void> {
        if (await this.act(() => this.api.post('Batch', 'Reopen', { id: this.b.id, reason: this.reopening!.reason.trim(), rowVersion: this.b.rowVersion }))) {
            this.notifySaved('Batch reopened.');
            this.load();
        }
    }
    readonly logTypeKeys = Object.keys(this.L.LogTypeNames).map((key) => ({ key, value: this.L.LogTypeNames[key], camel: key[0].toLowerCase() + key.slice(1), label: this.L.LogTypes[this.L.LogTypeNames[key]] }));

    get canManage(): boolean {
        return this.can('Farm.Production.Manage');
    }

    /** Reloads the batch when something is saved in the log drawer beside it. */
    private readonly reloadOnDrawerSave = (() => {
        let first = true;
        return effect(() => {
            this.drawer.saved();
            if (first) {
                first = false;
                return;
            }
            untracked(() => {
                if (this.b) {
                    void this.load();
                }
            });
        });
    })();

    protected readonly String = String;

    ngOnInit(): void {
        // Detail routes reuse this component when only the :id changes, so reload on every change.
        this.route.paramMap.subscribe(() => this.init());
    }

    async init(): Promise<void> {
        // ?tab=harvests (or another section) opens that tab, e.g. after recording a harvest.
        const wanted = this.query('tab');
        this.tab = this.sections.find((x) => x.id === wanted || x.id === 'sec-' + wanted)?.id ?? 'sec-stocking';
        // ?tab=daily&date=yyyy-MM-dd opens the Daily record on that day (a square on Daily log status).
        this.dayParam = /^\d{4}-\d{2}-\d{2}$/.test(this.query('date') ?? '') ? this.query('date')! : '';
        this.load();
    }

    /** Day of culture of a farm date (yyyy-MM-dd or ISO), counted from the stocking day (day 0). */
    docOf(date: string): number | string {
        const stocked = this.b?.stockingDate ? String(this.b.stockingDate).substring(0, 10) : '';
        const day = String(date ?? '').substring(0, 10);
        if (!stocked || !day) {
            return '—';
        }
        return Math.round((Date.parse(day + 'T00:00:00Z') - Date.parse(stocked + 'T00:00:00Z')) / 86400000);
    }

    time(value: string): string {
        return FarmTime.time(value);
    }

    /** One decimal for the feeding column, or three when a feeding on the page was weighed to the gram: one width per column. */
    feedDecimals(): number {
        return this.sessions.some((x) => Math.abs(Number(x.kg) * 10 - Math.round(Number(x.kg) * 10)) > 1e-6) ? 3 : 1;
    }

    isoDateOf(value: string): string {
        return FarmTime.isoDateOf(value);
    }

    /** When a record was entered: the time alone on its own day, else the day and time ("Nov 13, 10:20 PM"). */
    entered(value: string, onDate: string): string {
        const day = FarmTime.isoDateOf(value);
        return day === String(onDate ?? '').substring(0, 10) ? FarmTime.time(value) : `${shortDate(day)}, ${FarmTime.time(value)}`;
    }

    /** Kg of a harvest neither sold nor recorded as not sold: what a sale can still take (DEC-191). */
    sellableOf(h: any): number {
        return h.unaccountedKg || 0;
    }

    /** The batch's harvest totals, as the server computes them per harvest (sold, not sold, unaccounted = total − both). */
    hTotals(): { kg: number; sold: number; notSold: number; left: number } {
        const sum = (f: (h: any) => number) => Math.round(this.harvests.reduce((s, h) => s + (f(h) || 0), 0) * 1000) / 1000;
        return {
            kg: sum((h) => h.totalKg),
            sold: sum((h) => h.soldKg),
            notSold: sum((h) => h.notSoldKg),
            left: sum((h) => h.unaccountedKg),
        };
    }

    /** Keeps the tab in the address, so a refresh or Back returns to it (as on the pond page). */
    setTab(id: string): void {
        this.tab = id;
        if (id === 'sec-plan') {
            void this.loadPlan();
        }
        this.router.navigate([], { relativeTo: this.route, queryParams: { tab: id.replace(/^sec-/, '') }, queryParamsHandling: 'merge', replaceUrl: true });
    }

    async load(): Promise<void> {
        const id = this.param('id');
        this.b = await this.api.get<any>('Batch', 'Get', { id });
        this.setPageTitle(this.b ? `${this.b.pondCode} · ${this.b.cycleCode}` : null);
        this.closing = null;
        this.reopening = null;
        this.loadLogs();
        this.loadFeeding();
        this.loadCalendar();
        if (this.tab === 'sec-plan') {
            void this.loadPlan();
        }
        if (this.can('Farm.Harvests')) {
            // A batch has a handful of harvests, so the first 100 cover it.
            this.harvests = (await this.api.get<any>('Harvest', 'GetList', { batchId: id, maxResultCount: 100, sorting: 'harvestedAt desc' })).items;
        }
    }

    /**
     * Log calendar: a month grid (Monday first) per month of culture, one cell per day from stocking to the end of culture.
     * A cell shows the date, the day of culture, its feeding and water records as bars (one per feeding, DEC-61), and dots for other entries.
     */
    async loadCalendar(): Promise<void> {
        const cal = await this.run(() => this.api.get<any>('Batch', 'GetLogCalendar', { id: this.b.id }));
        this.calendar = cal;
        const days: any[] = cal?.days ?? [];
        const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
        const ymd = (d: any): string => String(d.date).substring(0, 10);
        const utc = (iso: string): Date => new Date(iso + 'T00:00:00Z');
        const byDate = new Map<string, any>(days.map((d) => [ymd(d), d]));
        const first = days.length ? utc(ymd(days[0])) : null;
        const months: CalMonth[] = [];
        if (first) {
            const last = utc(ymd(days[days.length - 1]));
            const end = last.getUTCFullYear() * 12 + last.getUTCMonth();
            for (let index = first.getUTCFullYear() * 12 + first.getUTCMonth(); index <= end; index++) {
                const y = Math.floor(index / 12);
                const m = index % 12;
                const lead = (new Date(Date.UTC(y, m, 1)).getUTCDay() + 6) % 7;
                const length = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
                const cells: CalCell[] = [];
                for (let i = 0; i < lead; i++) {
                    cells.push({ day: null, dayOfMonth: 0, doc: 0, isToday: false });
                }

                for (let dom = 1; dom <= length; dom++) {
                    const iso = `${y}-${String(m + 1).padStart(2, '0')}-${String(dom).padStart(2, '0')}`;
                    const day = byDate.get(iso) ?? null;
                    const doc = Math.round((utc(iso).getTime() - first.getTime()) / 86400000);
                    cells.push({ day, dayOfMonth: dom, doc, isToday: iso === this.today });
                }

                // Whole weeks with no culture day (before stocking, after the last day) are left out, so a month starts and
                // ends on the weeks that matter.
                const weeks: CalCell[][] = [];
                for (let i = 0; i < cells.length; i += 7) {
                    weeks.push(cells.slice(i, i + 7));
                }
                const kept = weeks.filter((w) => w.some((c) => !!c.day));
                months.push({ key: `${y}-${m}`, title: `${monthNames[m]} ${y}`, cells: kept.flat() });
            }
        }

        this.calMonths = months;
        const full = days.filter((d) => this.calScore(d) === 3).length;
        const empty = days.filter((d) => this.calScore(d) === 0).length;
        const partial = days.length - full - empty;
        const pct = (n: number): number => (days.length ? Math.round((n / days.length) * 1000) / 10 : 0);
        this.calStats = { days: days.length, full, partial, empty, pct: Math.round(pct(full)), fullPct: pct(full), partialPct: pct(partial), emptyPct: pct(empty) };
    }

    /** One of the three daily records: 0 missing, 1 in, 2 Not fed. */
    segClass(v: number): string {
        return v === 0 ? 'cal-seg-missing' : v === 2 ? 'cal-seg-notfed' : v === 3 ? 'cal-seg-off' : 'cal-seg-in';
    }

    openDay(d: any): void {
        if (!this.b.isReadOnly) {
            this.drawer.open({ batchId: this.b.id, date: String(d.date).substring(0, 10) });
        }
    }

    /** Shade of the day (0 nothing … 3 all): how many of its daily records (each feeding, water) are in; Not fed counts as in. */
    calScore(d: any): number {
        // Feedings decide a day's colour; water quality is its own bar (DEC-89).
        const r = dayFeedings(d);
        return recordScale(r.count, r.total);
    }

    calClass(d: any): string {
        // Today is still open until its feedings are in: white with a dashed border, as on the dashboard.
        const score = this.calScore(d);
        return String(d.date).substring(0, 10) === this.today && score < 3 ? 'cal-open' : 'cal-s' + score;
    }

    calTip(d: any, doc?: number): string {
        const missing = [feedingList(d, 0), d.water === 0 ? (waterDue(d) ? `water quality (${waterDue(d)})` : 'water quality') : '', trayDue(d)].filter((x) => x);
        const notFed = [feedingList(d, 2)].filter((x) => x);
        const events = [d.hasMortality ? 'mortality' : '', d.hasGrowthSampling ? 'growth sample' : '', d.hasStockApplication ? 'stock application' : ''].filter((x) => x);
        return [
            String(d.date).substring(0, 10) + (doc != null ? ` (day ${doc})` : ''),
            missing.length ? 'Missing: ' + missing.join(', ') : 'All daily records in',
            notFed.length ? 'Not fed: ' + notFed.join(', ') : '',
            events.length ? 'Also: ' + events.join(', ') : '',
        ].filter((x) => x).join(' · ');
    }

    async loadLogs(): Promise<void> {
        const r = await this.api.get<any>('Log', 'GetList', { batchId: this.b.id, logType: this.logType, ...this.logPager.params });
        this.logs = r.items;
        if (this.logPager.update(r.totalCount)) {
            await this.loadLogs();
        }
    }

    async loadFeeding(): Promise<void> {
        const r = await this.api.get<any>('Feeding', 'GetList', { batchId: this.b.id, ...this.feedPager.params });
        this.sessions = r.items;
        if (this.feedPager.update(r.totalCount)) {
            await this.loadFeeding();
        }
    }

    summary(l: any): string {
        return logSummary(l);
    }

    feedKg(sessions: any[]): number {
        return sessions.reduce((sum, x) => sum + (x.kg ?? 0), 0);
    }

    async startClose(): Promise<void> {
        this.closing = { confirm: false, at: FarmTime.nowInput() };
        this.closeCheck = null;
        this.closeCheck = await this.run(() => this.api.get<any>('Batch', 'GetCloseCheck', { id: this.b.id }));
    }

    async close(): Promise<void> {
        let result: any;
        if (await this.act(async () => (result = await this.api.post('Batch', 'Close', { id: this.b.id, confirmReadOnly: true, closedAt: FarmTime.fromLocalInput(this.closing.at), rowVersion: this.b.rowVersion })))) {
            this.notifySaved(`Batch closed. Final FCR ${result?.finalFcr?.toFixed?.(2) ?? '—'}, survival ${result?.survivalRatePct?.toFixed?.(1) ?? '—'}%.`);
            this.load();
        }
    }
}
