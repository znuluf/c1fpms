import { Component, OnInit } from '@angular/core';
import { FpmsPage } from '@shared/fpms/fpms-page';
import { FarmTime } from '@shared/fpms/farm-time';
import { FPMS_IMPORTS } from '../shared-imports';
import { DocumentsComponent } from '@shared/fpms/documents.component';
import { PlCostComponent } from '@shared/fpms/pl-cost.component';
import { FryCountComponent, fryCountBody, fryCountFrom, fryCountReviewTables } from '@shared/fpms/fry-count.component';
import { ReviewTable } from '@shared/fpms/feedback';

/** One fry delivery: details (Owner edits), status updates with notes (Owner or Technician), dated history (AC-06). */
/** One step of the delivery's timeline (DEC-257). `latest` marks the step an undo would take back. */
interface TimelineStep {
    key: 'ordered' | 'received' | 'ended' | 'stocked' | 'finished';
    label: string;
    state: 'done' | 'now' | 'todo' | 'ended';
    meta?: string;
    detail?: string;
    note?: string;
    latest?: boolean;
    /** What was not stocked, recorded at Finish stocking (DEC-63): one line per reason. */
    notStocked?: { reason: string; count: number; note?: string }[];
}

@Component({
    standalone: true,
    imports: [...FPMS_IMPORTS, DocumentsComponent, PlCostComponent, FryCountComponent],
    template: `
        <!-- DEC-265: the farm's reference names the delivery once the fry arrive; the hatchery's receipt number is in the subtitle. -->
        <fpms-page-header [title]="d ? (d.farmReference ? 'Fry delivery ' + d.farmReference : d.fryReceiptNo || 'Fry order') : 'Fry order'" [subtitle]="d ? 'Post-larvae from ' + d.hatcheryName + (arrived() ? '. Arrived ' + (d.receivedAtUtc ? (d.receivedAtUtc | farmDateTime) : (d.deliveryDate | farmDate)) : '. Expected ' + (d.deliveryDate | farmDate)) + (d.farmReference && d.fryReceiptNo ? ', hatchery receipt ' + d.fryReceiptNo : '') + '.' : ''" backLink="/app/resources/fry-deliveries" backLabel="Fry deliveries">
            @if (d) {
                <fpms-badge [text]="'Delivery: ' + (d.status | label: L.FryDeliveryStatuses)"></fpms-badge>
                <fpms-badge [text]="'Stocking: ' + (d.isStocked ? 'Stocked' : 'Not stocked')"></fpms-badge>
                <!-- DEC-260: a delivery partly stocked says how many PL are still to stock or account for. -->
                @if (d.isStocked && !d.isStockingFinished && d.plLeft > 0) {
                    <fpms-badge tone="warning" [text]="(d.plLeft | num: 0) + ' PL left to stock'"></fpms-badge>
                }
                @if (d.isStockingFinished) { <span class="fpms-label fpms-label-dark fpms-icon-gap">Stocking finished</span> }
            }
        </fpms-page-header>
        <section class="fpms-page">
            <div class="fpms-page-inner">
                @if (!d) {
                    <fpms-loading></fpms-loading>
                } @else {
                    @if (receiving) {
                        <!-- DEC-131: arrival is its own step: when, the farm's count, and the papers and trip that came with the fry. -->
                        <div class="fpms-dialog-backdrop" fpmsDialog (fpmsDialogEscape)="receiving = null"><div class="fpms-dialog" role="dialog" aria-modal="true" aria-labelledby="rv-h"><div class="fpms-dialog-body fpms-space-0"><div class="fpms-panel fpms-panel-outline fpms-panel-primary fpms-no-bottom fpms-no-border">
                            <div class="fpms-panel-head"><h3 class="fpms-panel-title" id="rv-h"><i class="fas fa-box-open" aria-hidden="true"></i>Receive fry</h3></div>
                            <form #rf="ngForm" (ngSubmit)="saveReceive()" fpmsReview="arrival" [fpmsReviewNew]="true" [fpmsReviewTables]="receiveTables" novalidate>
                                <div class="fpms-panel-body">
                                    <div class="fpms-grid-row">
                                        <div class="fpms-field fpms-col-md-6">
                                            <label for="r-bn">Receipt number <span class="fpms-danger">*</span></label>
                                            <input id="r-bn" class="fpms-control" name="fryReceiptNo" [(ngModel)]="receiving.fryReceiptNo" required maxlength="100" />
                                        </div>
                                        <div class="fpms-field fpms-col-md-6">
                                            <fpms-pl-cost [m]="receiving" [plCounted]="receiving.plReceived" inputId="r-cost"></fpms-pl-cost>
                                        </div>
                                    </div>
                                    <div class="fpms-grid-row">
                                        <div class="fpms-field fpms-col-md-6">
                                            <label for="r-at">Arrived <span class="fpms-danger">*</span></label>
                                            <input id="r-at" type="datetime-local" class="fpms-control" name="receivedAt" [(ngModel)]="receiving.receivedAt" [max]="nowInput" required />
                                        </div>
                                        <div class="fpms-field fpms-col-md-6">
                                            <label for="r-age">PL age (days)</label>
                                            <input id="r-age" type="number" min="1" max="60" step="1" class="fpms-control" name="plAgeDays" [(ngModel)]="receiving.plAgeDays" />
                                        </div>
                                    </div>
                                    <!-- DEC-256: the count, as one total or bag by bag. -->
                                    <fpms-fry-count [m]="receiving" idPrefix="rc">
                                        @if (d.plOrdered && receiving.plReceived > 0) {
                                            <small class="fpms-help fpms-muted">{{ extraText({ plReceived: receiving.plReceived, plOrdered: d.plOrdered }) }}</small>
                                        } @else {
                                            <small class="fpms-help fpms-muted">Stocking, survival and density use this count.</small>
                                        }
                                    </fpms-fry-count>
                                    <div class="fpms-grid-row">
                                        <div class="fpms-field fpms-col-md-4">
                                            <label for="r-sfsc">Shrimp Fry Source Certificate no.</label>
                                            <input id="r-sfsc" class="fpms-control" name="sfscNo" [(ngModel)]="receiving.sfscNo" maxlength="100" placeholder="optional" />
                                        </div>
                                    </div>
                                    <div class="fpms-grid-row">
                                        <div class="fpms-field fpms-col-md-4">
                                            <label for="r-n">Note</label>
                                            <input id="r-n" class="fpms-control" name="note" [(ngModel)]="receiving.note" maxlength="500" placeholder="e.g. 2 bags damaged" />
                                        </div>
                                    </div>
                                    <p class="fpms-small fpms-muted fpms-no-bottom">Dead or discarded fry are accounted for later, with Finish stocking.</p>
                                </div>
                                <div class="fpms-panel-foot">
                                    <button type="submit" class="fpms-button fpms-button-primary fpms-icon-gap" [disabled]="busy() || !rf.form.valid">Save arrival</button>
                                    <button type="button" class="fpms-button fpms-button-secondary" (click)="receiving = null">Cancel</button>
                                    <fpms-form-hint [form]="rf"></fpms-form-hint>
                                </div>
                            </form>
                        </div></div></div></div>
                    }
                    <!-- Summary band (DEC-99, DEC-111): where the delivery's PL went, then where it stands. -->
                    <section class="fpms-summary" aria-label="Summary">
                        <dl class="fpms-figures">
                            @if (d.plReceived) {
                                <div class="fpms-figure"><dt class="l">PL counted</dt><dd class="v">{{ d.plReceived | num: 0 }}</dd><dd class="s">{{ d.plOrdered ? extraText(d) : 'No ordered count recorded' }}</dd></div>
                            } @else {
                                <div class="fpms-figure"><dt class="l">PL ordered</dt><dd class="v">{{ d.plOrdered ? (d.plOrdered | num: 0) : '—' }}</dd><dd class="s">Counted when the fry arrive</dd></div>
                            }
                            <!-- DEC-180: an order has nothing stocked yet, so its figures are what was ordered, its age and its cost. -->
                            @if (d.plReceived) {
                                <div class="fpms-figure"><dt class="l">Stocked</dt><dd class="v">{{ d.plStocked | num: 0 }}</dd></div>
                                <div class="fpms-figure"><dt class="l">{{ d.isStockingFinished ? 'Not stocked' : 'Left to stock' }}</dt><dd class="v">{{ (d.isStockingFinished ? d.plNotStocked : d.plLeft) | num: 0 }}</dd></div>
                            }
                            <!-- DEC-256: the bags the fry came in and how they were counted. -->
                            @if (d.bagCount) {
                                <div class="fpms-figure"><dt class="l">Bags</dt><dd class="v">{{ d.bagCount | num: 0 }}</dd><dd class="s">{{ bagText(d) }}</dd></div>
                            }
                            <div class="fpms-figure"><dt class="l">PL age</dt><dd class="v">{{ d.plAgeDays != null ? 'PL' + d.plAgeDays : '—' }}</dd></div>
                            <!-- DEC-202: the amount on the hatchery's receipt, with what it comes to per PL counted as a guide. -->
                            <div class="fpms-figure"><dt class="l">Fry cost</dt><dd class="v">{{ d.costPhp != null ? (d.costPhp | php) : '—' }}</dd><dd class="s">{{ costPerText(d) }}</dd></div>
                        </dl>
                    </section>
                    <!-- DEC-258: the page in tabs, one thing at a time: the status, the delivery's details with its papers, and
                         what it holds (its bags, or an order's planned ponds). The figures stay above them. -->
                    <div class="fpms-tabs no-print" role="tablist" aria-label="Delivery pages">
                        @for (t of tabs(); track t.id) {
                            <button type="button" role="tab" [attr.aria-selected]="tab === t.id" (click)="setTab(t.id)">{{ t.label }}</button>
                        }
                    </div>
                    @if (tab === 'status') {
                        <!-- DEC-131, DEC-180, DEC-257: the delivery's status as a timeline, left to right (top to bottom on a phone), each step with its
                             details and the action that moves it on. -->
                        <div class="fpms-panel">
                        <div class="fpms-panel-head"><h3 class="fpms-panel-title">Status</h3></div>
                        <div class="fpms-panel-body">
                            <ol class="fpms-timeline" aria-label="Delivery status">
                                @for (s of timeline(); track s.key) {
                                    <li [class]="s.state" [attr.aria-current]="s.state === 'now' ? 'step' : null">
                                        <span class="fpms-timeline-dot" aria-hidden="true">
                                            @if (s.state === 'done') { <i class="fas fa-check"></i> }
                                            @if (s.state === 'ended') { <i class="fas fa-times"></i> }
                                        </span>
                                        <div class="fpms-timeline-body">
                                            <div class="fpms-timeline-title">{{ s.label }}@if (s.state === 'now') { <span class="fpms-timeline-tag">Next</span> }</div>
                                            @if (s.meta) { <div class="fpms-timeline-meta">{{ s.meta }}</div> }
                                            @if (s.detail) { <div class="fpms-timeline-detail">{{ s.detail }}</div> }
                                            @if (s.key === 'stocked' && d.cycleId) {
                                                <div class="fpms-timeline-detail">Cycle <a [routerLink]="['/app/production/cycles', d.cycleId]">{{ d.cycleCode }}</a></div>
                                            }
                                            @if (s.notStocked?.length) {
                                                <ul class="fpms-timeline-list" aria-label="PL not stocked">
                                                    @for (x of s.notStocked; track $index) {
                                                        <li>
                                                            {{ x.reason }}: <strong>{{ x.count | num: 0 }} PL</strong>
                                                            @if (x.note) { <div class="fpms-timeline-note">{{ x.note }}</div> }
                                                        </li>
                                                    }
                                                </ul>
                                            }
                                            @if (s.note) { <div class="fpms-timeline-note">{{ s.note }}</div> }
                                            @if (!step && !finishing) {
                                                @if (s.state === 'now') {
                                                    <div class="fpms-step-actions tw:mt-2">
                                                        @if (s.key === 'received' && d.canUpdateStatus && next().includes(3)) {
                                                            <button type="button" class="fpms-button fpms-button-primary" (click)="startReceive()"><i class="fas fa-box-open fpms-icon-gap" aria-hidden="true"></i>Receive fry</button>
                                                        }
                                                        @if (s.key === 'stocked' && canStock()) {
                                                            <a class="fpms-button fpms-button-primary" routerLink="/app/production/create-batch" [queryParams]="{ deliveryId: d.id }"><i class="fas fa-shrimp fpms-icon-gap" aria-hidden="true"></i>Stock a batch</a>
                                                        }
                                                        @if (s.key === 'finished' && d.canFinishStocking) {
                                                            <button type="button" class="fpms-button fpms-button-primary" (click)="finishing = true"><i class="fas fa-clipboard-check fpms-icon-gap" aria-hidden="true"></i>Finish stocking</button>
                                                        }
                                                        @if (s.key === 'finished' && canStock() && d.plLeft > 0) {
                                                            <a class="fpms-button fpms-button-outline" routerLink="/app/production/create-batch" [queryParams]="{ deliveryId: d.id }">Stock more ponds</a>
                                                        }
                                                        @if (d.canUpdateStatus && next().includes(5)) {
                                                            <button type="button" class="fpms-button fpms-button-danger" (click)="startStep(5)">Cancel order</button>
                                                        }
                                                        @if (d.canUpdateStatus && next().includes(4)) {
                                                            <button type="button" class="fpms-button fpms-button-danger" (click)="startStep(4)">Reject fry</button>
                                                        }
                                                    </div>
                                                }
                                                @if (s.latest && d.canEdit && d.canUpdateStatus && d.history.length > 1) {
                                                    <button type="button" class="fpms-button fpms-button-link fpms-padding-inline-0 tw:mt-1" (click)="startStep(0)"><i class="fas fa-undo fpms-icon-gap" aria-hidden="true"></i>{{ undoLabel() }}</button>
                                                }
                                            }
                                        </div>
                                    </li>
                                }
                            </ol>
                            @if (step) {
                                <form #sf="ngForm" class="fpms-step-form tw:mt-4" (ngSubmit)="saveStep()" novalidate>
                                    <h4 class="fpms-section-h">{{ stepTitle() }}</h4>
                                    @if (step.status !== 0) {
                                        <div class="fpms-field">
                                            <label for="sw">When</label>
                                            <input id="sw" type="datetime-local" class="fpms-control" name="when" [(ngModel)]="step.when" [max]="nowInput" />
                                        </div>
                                    }
                                    <div class="fpms-field">
                                        <label for="sr">Reason <span class="fpms-danger">*</span></label>
                                        <input id="sr" class="fpms-control" name="note" [(ngModel)]="step.note" maxlength="500" required minlength="3"
                                            [placeholder]="step.status === 5 ? 'e.g. hatchery had no stock' : step.status === 4 ? 'e.g. weak fry, failed the stress test' : 'e.g. recorded on the wrong delivery'" />
                                        @if (step.status === 0) {
                                            <small class="fpms-help fpms-muted">{{ undoHelp() }}</small>
                                        }
                                    </div>
                                    <button type="submit" class="fpms-button fpms-icon-gap" [class.fpms-button-danger-solid]="step.status !== 0" [class.fpms-button-primary]="step.status === 0" [disabled]="busy() || !sf.form.valid">{{ stepTitle() }}</button>
                                    <button type="button" class="fpms-button fpms-button-secondary" (click)="step = null">Cancel</button>
                                </form>
                            }
                            @if (finishing) {
                                <!-- DEC-259: what was not stocked is one figure, PL counted minus stocked, with the reason typed. Farms do not
                                     count dead or discarded fry, so the form does not ask them to split it. -->
                                <form #ff="ngForm" class="fpms-step-form tw:mt-4" (ngSubmit)="finishStocking()" novalidate>
                                    <h4 class="fpms-section-h">Finish stocking</h4>
                                    <p class="fpms-small">Afterwards no more ponds can be stocked from this delivery.</p>
                                    <p class="tw:mb-3">
                                        {{ d.plReceived | num: 0 }} PL counted − {{ d.plStocked | num: 0 }} stocked =
                                        <strong>{{ leftOver() | num: 0 }} PL not stocked</strong>
                                    </p>
                                    @if (leftOver() > 0) {
                                        <div class="fpms-field">
                                            <label for="lo">Reason <span class="fpms-danger">*</span></label>
                                            <input id="lo" class="fpms-control" name="leftOverNote" [(ngModel)]="leftOverNote" required minlength="3" maxlength="500"
                                                placeholder="e.g. dead in the bags, weak PL discarded, extra fry not needed" />
                                            <small class="fpms-help fpms-muted">Why these PL were not stocked, in your own words.</small>
                                        </div>
                                    } @else {
                                        <p class="fpms-small fpms-success"><i class="fas fa-check fpms-icon-gap" aria-hidden="true"></i>Every PL counted was stocked.</p>
                                    }
                                    <!-- DEC-262: when stocking was finished; a past time for records written up later. -->
                                    <div class="fpms-field tw:max-w-xs">
                                        <label for="fo">Finished on <span class="fpms-danger">*</span></label>
                                        <input id="fo" type="datetime-local" class="fpms-control" name="finishedAt" [(ngModel)]="finishedAt" required [min]="receivedInput()" [max]="nowInput" />
                                        <small class="fpms-help fpms-muted">Not before the last pond was stocked.</small>
                                    </div>
                                    <button type="submit" class="fpms-button fpms-button-primary fpms-icon-gap" [disabled]="busy() || !ff.form.valid">Finish stocking</button>
                                    <button type="button" class="fpms-button fpms-button-secondary" (click)="finishing = false">Cancel</button>
                                </form>
                            }
                        </div>
                    </div>
                    }
                    @if (tab === 'bags') {
                    <!-- DEC-256: each bag's count, when the fry were counted bag by bag. -->
                    @if (d.bags?.length) {
                        <div class="fpms-panel">
                            <div class="fpms-panel-head"><h3 class="fpms-panel-title">Bags</h3></div>
                            <div class="fpms-panel-body fpms-space-0 fpms-table-scroll fpms-tally-scroll" [class.is-long]="d.bags.length > 10">
                                <table class="fpms-data-table fpms-table-compact fpms-no-bottom">
                                    <caption class="fpms-visually-hidden">PL counted in each bag</caption>
                                    <thead><tr><th scope="col">Bag no.</th><th scope="col" class="fpms-align-end">PL counted</th></tr></thead>
                                    <tbody>
                                        @for (b of d.bags; track b.bagNo) {
                                            <tr><td>{{ b.bagNo }}</td><td class="fpms-align-end">{{ b.plCount | num: 0 }}</td></tr>
                                        }
                                    </tbody>
                                    <tfoot>
                                        <tr class="fpms-weight-bold"><td>{{ d.bags.length }} {{ d.bags.length === 1 ? 'bag' : 'bags' }}</td><td class="fpms-align-end">{{ d.plReceived | num: 0 }}</td></tr>
                                    </tfoot>
                                </table>
                            </div>
                        </div>
                    }
                    }
                    @if (tab === 'ponds') {
                        <!-- DEC-260: where the fry went: each pond stocked from the delivery, with an order's planned ponds beside
                             what was stocked, so a hatchery problem can be traced to its ponds at once. -->
                        @let rows = pondRows();
                        @let planned = d.pondAllocations?.length > 0;
                        <div class="fpms-panel">
                            <div class="fpms-panel-head">
                                <h3 class="fpms-panel-title fpms-margin-auto-end">Ponds</h3>
                                @if (canPlan() && !plan) {
                                    <button type="button" class="fpms-button fpms-button-compact fpms-button-outline" (click)="startPlan()"><i class="fas fa-pen fpms-icon-gap" aria-hidden="true"></i>{{ hasPlan() ? 'Change plan' : 'Plan ponds' }}</button>
                                }
                            </div>
                            @if (plan) {
                                <!-- DEC-261: the plan changes until stocking from the delivery is finished. Ponds already stocked keep theirs. -->
                                <form #pf="ngForm" class="fpms-panel-body fpms-step-form" (ngSubmit)="savePlan()" novalidate>
                                    <h4 class="fpms-section-h">{{ hasPlan() ? 'Change plan' : 'Plan ponds' }}</h4>
                                    <p class="fpms-small fpms-muted">Only ponds being prepared or already prepared can be planned. A planned pond is reserved for this delivery; it is stocked only when it is prepared.</p>
                                    @for (row of plan; track $index) {
                                        <div class="fpms-grid-row fpms-align-end-items">
                                            <div class="fpms-field fpms-col-md-6">
                                                <label [for]="'pp-' + $index">Pond</label>
                                                <fpms-select [inputId]="'pp-' + $index" [name]="'planPond' + $index" [(ngModel)]="row.pondId" required placeholder="Choose pond" [options]="planChoices($index)" />
                                            </div>
                                            <div class="fpms-field fpms-col-md-4">
                                                <label [for]="'pl-' + $index">Planned PL</label>
                                                <input [id]="'pl-' + $index" type="number" inputmode="numeric" min="1" step="1" class="fpms-control" [name]="'planPl' + $index" [(ngModel)]="row.plannedPlCount" required />
                                            </div>
                                            <div class="fpms-field fpms-col-md-2">
                                                <button type="button" class="fpms-button fpms-button-link fpms-danger fpms-padding-inline-0" (click)="plan.splice($index, 1)">Remove</button>
                                            </div>
                                        </div>
                                    }
                                    <button type="button" class="fpms-button fpms-button-compact fpms-button-link fpms-padding-inline-0" (click)="plan.push({ pondId: '', plannedPlCount: null })"><i class="fas fa-plus fpms-icon-gap" aria-hidden="true"></i>Add a pond</button>
                                    <p class="fpms-small tw:mt-2" [class.fpms-danger]="planTotal() > planCap()">
                                        Planned {{ planTotal() | num: 0 }} of {{ planCap() | num: 0 }} {{ d.status === 1 ? 'PL ordered' : 'PL left to stock' }}{{ planTotal() > planCap() ? ': too many.' : '.' }}
                                    </p>
                                    <button type="submit" class="fpms-button fpms-button-primary" [disabled]="busy() || !pf.form.valid || planTotal() > planCap()">Save plan</button>
                                    <button type="button" class="fpms-button fpms-button-secondary" (click)="plan = null">Cancel</button>
                                </form>
                            }
                            @if (!rows.length) {
                                @if (!plan) { <div class="fpms-panel-body"><fpms-empty text="No ponds planned or stocked yet. Plan the ponds this delivery is for, so they are reserved for it."></fpms-empty></div> }
                            } @else {
                            <div class="fpms-panel-body fpms-space-0 fpms-table-scroll">
                                <table class="fpms-data-table fpms-table-compact fpms-no-bottom">
                                    <caption class="fpms-visually-hidden">Ponds stocked or planned from this delivery</caption>
                                    <thead>
                                        <tr>
                                            <th scope="col">Pond</th><th scope="col">Batch</th><th scope="col">Stocked on</th>
                                            @if (planned) { <th scope="col" class="fpms-align-end">Planned PL</th> }
                                            <th scope="col" class="fpms-align-end">PL stocked</th><th scope="col">Status</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        @for (r of rows; track r.key) {
                                            <tr [fpmsRowNavigation]="r.batchId ? ['/app/production/batches', r.batchId] : ['/app/ponds', r.pondId]" [fpmsRowNavigationLabel]="(r.batchId ? 'Open batch in ' : 'Open pond ') + r.pondCode">
                                                <td><a [routerLink]="['/app/ponds', r.pondId]">{{ r.pondCode }}</a><div class="fpms-small fpms-muted">{{ r.pondName }}</div></td>
                                                <td>@if (r.batchId) { <a [routerLink]="['/app/production/batches', r.batchId]">{{ r.batchCode }}</a> } @else { — }</td>
                                                <td class="fpms-nowrap">{{ r.date ? (r.date | farmDate) : '—' }}</td>
                                                @if (planned) { <td class="fpms-align-end">{{ r.planned != null ? (r.planned | num: 0) : '—' }}</td> }
                                                <td class="fpms-align-end">{{ r.stocked != null ? (r.stocked | num: 0) : '—' }}</td>
                                                <td>
                                                    <fpms-badge [text]="r.state"></fpms-badge>
                                                    @if (r.preparation) {
                                                        <div class="fpms-small" [class.fpms-muted]="r.preparation !== 'Not being prepared'" [class.fpms-danger]="r.preparation === 'Not being prepared'">{{ r.preparation }}</div>
                                                    }
                                                </td>
                                            </tr>
                                        }
                                    </tbody>
                                    <tfoot>
                                        <tr class="fpms-weight-bold">
                                            <td colspan="3">{{ stockedPondCount() }} {{ stockedPondCount() === 1 ? 'pond' : 'ponds' }} stocked</td>
                                            @if (planned) { <td class="fpms-align-end">{{ plannedTotal() | num: 0 }}</td> }
                                            <td class="fpms-align-end">{{ d.plStocked | num: 0 }}</td>
                                            <td class="fpms-weight-normal fpms-muted">{{ d.plReceived ? 'of ' + (d.plReceived | num: 0) + ' counted' : '' }}</td>
                                        </tr>
                                    </tfoot>
                                </table>
                            </div>
                            }
                        </div>
                    }
                    @if (tab === 'delivery') {
                        <div class="tw:grid tw:gap-4 tw:items-start tw:xl:grid-cols-12">
                            <div class="tw:min-w-0 tw:xl:col-span-8">
                                <form #f="ngForm" (ngSubmit)="save()" fpmsReview="delivery" [fpmsReviewTables]="editTables" novalidate>
                                    <fieldset [disabled]="!d.canEdit">
                                        <div class="fpms-panel">
                                            <div class="fpms-panel-head"><h3 class="fpms-panel-title">Delivery</h3></div>
                                            <div class="fpms-panel-body">
                                                                                            <div class="fpms-grid-row">
                                                    @if (arrived()) {
                                                        <div class="fpms-field fpms-col-md-4">
                                                            <label for="bn">Receipt number <span class="fpms-danger">*</span></label>
                                                            <input id="bn" class="fpms-control" name="fryReceiptNo" [(ngModel)]="m.fryReceiptNo" required maxlength="100" />
                                                        </div>
                                                    }
                                                    <div class="fpms-field" [class.fpms-col-md-4]="arrived()" [class.fpms-col-md-6]="!arrived()">
                                                        <label for="dd">{{ arrived() ? 'Delivery date' : 'Expected' }} <span class="fpms-danger">*</span></label>
                                                        <input id="dd" type="date" class="fpms-control" name="deliveryDate" [(ngModel)]="m.deliveryDate" required [min]="arrived() ? null : today" [max]="arrived() ? today : latestExpected" />
                                                    </div>
                                                    @if (arrived()) {
                                                        <div class="fpms-field fpms-col-md-4">
                                                            <fpms-pl-cost [m]="m" [plCounted]="m.plReceived"></fpms-pl-cost>
                                                        </div>
                                                    }
                                                </div>
                                                <div class="fpms-grid-row">
                                                    <!-- DEC-131, DEC-180: an order has no count until Receive fry, so the field appears once the fry arrive. -->
                                                    <div class="fpms-field fpms-col-md-6">
                                                        <label for="plo">PL ordered (pcs)</label>
                                                        <input id="plo" type="number" min="1" max="10000000" class="fpms-control" name="plOrdered" [(ngModel)]="m.plOrdered" />
                                                        @if (m.plOrdered > 0 && m.plReceived > 0) {
                                                            <small class="fpms-help fpms-muted">{{ extraText(m) }}</small>
                                                        }
                                                    </div>
                                                    <div class="fpms-field fpms-col-md-6">
                                                        <label for="age">PL age (days)</label>
                                                        <input id="age" type="number" min="1" max="60" class="fpms-control" name="plAgeDays" [(ngModel)]="m.plAgeDays" />
                                                    </div>
                                                </div>
                                                <!-- DEC-256: the count, as one total or bag by bag; fixed after Finish stocking. -->
                                                @if (arrived()) {
                                                    <fpms-fry-count [m]="m" idPrefix="ec" [locked]="d.isStockingFinished">
                                                        @if (d.isStocked) {
                                                            <small class="fpms-help fpms-muted">{{ d.plStocked | num: 0 }} PL already stocked.{{ d.isStockingFinished ? ' Fixed after Finish stocking.' : '' }}</small>
                                                        }
                                                    </fpms-fry-count>
                                                }
                                                @if (arrived()) {
                                                <div class="fpms-grid-row">
                                                    <div class="fpms-field fpms-col-md-4">
                                                        <label for="sfsc">Shrimp Fry Source Certificate no.</label>
                                                        <input id="sfsc" class="fpms-control" name="sfscNo" [(ngModel)]="m.sfscNo" maxlength="100" placeholder="optional" />
                                                    </div>
                                                </div>
                                                } @else {
                                                    <p class="fpms-muted">The receipt number and papers are entered with <strong>Receive fry</strong> when the fry arrive.</p>
                                                }
                                                <div class="fpms-grid-row">
                                                    <div class="fpms-field fpms-col-md-12">
                                                        <label for="n">Notes</label>
                                                        <input id="n" class="fpms-control" name="notes" [(ngModel)]="m.notes" maxlength="500" />
                                                    </div>
                                                </div>

                                            </div>
                                            @if (d.canEdit) {
                                                <div class="fpms-panel-foot">
                                                    <button type="submit" class="fpms-button fpms-button-primary" [disabled]="busy() || !f.form.valid">Save</button>
                                                    <fpms-form-hint [form]="f"></fpms-form-hint>
                                                </div>
                                            }
                                        </div>
                                    </fieldset>
                                </form>
                            </div>
                            <div class="tw:min-w-0 tw:xl:col-span-4">
                                <!-- DEC-162: the papers that came with the fry (the SFSC first), as photos or PDFs. -->
                                <fpms-documents [ownerType]="1" [ownerId]="d.id" [kinds]="[1, 3, 4, 5, 6]" emptyText="No documents yet. Add a photo or PDF of the hatchery's receipt, the SFSC and any other papers that came with the fry."></fpms-documents>
                            </div>
                        </div>
                    }
                }
            </div>
        </section>
    `,
})
export class FryDeliveryDetailComponent extends FpmsPage implements OnInit {
    d: any = null;
    m: any = {};
    /** Reject (4), Cancel (5), or undo the latest step (0); DEC-131, DEC-180. */
    step: { status: number; when: string; note: string } | null = null;
    receiving: any = null;
    /** Finish stocking's form is open under its step (DEC-257). */
    finishing = false;
    /** DEC-258: the open tab, kept in the address as ?tab= so a refresh or a shared link opens the same one. */
    tab = 'status';
    /** DEC-261: the plan being changed on the Ponds tab, and the ponds it may use. */
    plan: { pondId: string; plannedPlCount: number | null }[] | null = null;
    planOptions: any[] = [];
    /** DEC-259: why these PL were not stocked, typed at Finish stocking. */
    leftOverNote = '';
    finishedAt = FarmTime.nowInput();
    readonly nowInput = FarmTime.nowInput();
    /** DEC-187: an order is expected within 60 days (the server's limit). */
    readonly latestExpected = FarmTime.addDays(FarmTime.today(), 60);

    /** DEC-259: PL counted minus PL stocked, recorded at Finish stocking as not stocked. */
    leftOver(): number {
        return this.d ? Math.max(0, this.d.plReceived - this.d.plStocked) : 0;
    }

    /** The fry's arrival, as a datetime-local value: the earliest Finished on (DEC-262). */
    receivedInput(): string {
        return this.d?.receivedAtUtc ? FarmTime.toLocalInput(this.d.receivedAtUtc) : '';
    }

    async finishStocking(): Promise<void> {
        const body = {
            deliveryId: this.d.id,
            rowVersion: this.d.rowVersion,
            shortfalls: this.leftOver() > 0 ? [{ reason: 5, count: this.leftOver(), note: this.leftOverNote }] : [],
            finishedAt: FarmTime.fromLocalInput(this.finishedAt),
        };
        if (await this.act(() => this.api.post('FryDelivery', 'FinishStocking', body))) {
            this.notifySaved('Stocking finished. The delivery is accounted for.');
            this.load();
        }
    }

    ngOnInit(): void {
        this.route.paramMap.subscribe(() => this.load());
    }

    /** DEC-258: the page's tabs. Bags only when the fry were counted bag by bag; planned ponds only when an order has them. */
    tabs(): { id: string; label: string }[] {
        const d = this.d;
        const list = [{ id: 'status', label: 'Status' }, { id: 'delivery', label: 'Delivery and documents' }];
        if (d?.bags?.length) {
            list.push({ id: 'bags', label: `Bags (${d.bags.length})` });
        }
        if (d?.stockedBatches?.length || d?.pondAllocations?.length || this.canPlan()) {
            const count = this.pondRows().length;
            list.push({ id: 'ponds', label: count ? `Ponds (${count})` : 'Ponds' });
        }
        return list;
    }

    /** DEC-260: each pond stocked from the delivery, then an order's planned ponds not stocked (reserved or released). */
    pondRows(): { key: string; pondId: string; pondCode: string; pondName: string; batchId?: string; batchCode?: string; date?: string; planned?: number; stocked?: number; state: string; preparation?: string }[] {
        const d = this.d;
        if (!d) {
            return [];
        }
        const plans: any[] = d.pondAllocations ?? [];
        const stocked = (d.stockedBatches ?? []).map((b: any) => {
            const plan = plans.find((a) => a.pondBatchId === b.batchId);
            return {
                key: 'b' + b.batchId, pondId: b.pondId, pondCode: b.pondCode, pondName: b.pondName, batchId: b.batchId, batchCode: b.batchCode,
                date: b.stockingDate, planned: plan?.plannedPlCount, stocked: b.plStocked, state: 'Stocked',
            };
        });
        const open = plans.filter((a) => !a.fulfilledAtUtc).map((a) => ({
            key: 'a' + a.id, pondId: a.pondId, pondCode: a.pondCode, pondName: a.pondName, planned: a.plannedPlCount, state: a.releasedAtUtc ? 'Released' : 'Reserved',
            preparation: a.releasedAtUtc ? undefined : a.preparationState,
        }));
        return [...stocked, ...open];
    }

    /** DEC-261: an order or a received delivery not finished can have its planned ponds changed. */
    canPlan(): boolean {
        const d = this.d;
        return !!d?.canEdit && !d.isStockingFinished && (d.status === 1 || d.status === 3);
    }

    hasPlan(): boolean {
        return (this.d?.pondAllocations ?? []).some((a: any) => !a.releasedAtUtc && !a.fulfilledAtUtc);
    }

    async startPlan(): Promise<void> {
        const options = await this.api.get<any[]>('FryDelivery', 'GetPondAllocationOptions');
        this.planOptions = options.filter((o) => !o.isReserved || o.reservedByDeliveryId === this.d.id);
        const open = (this.d.pondAllocations ?? []).filter((a: any) => !a.releasedAtUtc && !a.fulfilledAtUtc);
        this.plan = open.length ? open.map((a: any) => ({ pondId: a.pondId, plannedPlCount: a.plannedPlCount })) : [{ pondId: '', plannedPlCount: null }];
    }

    planChoices(index: number): { value: string; label: string; disabled?: boolean }[] {
        const taken = (this.plan ?? []).filter((_, i) => i !== index).map((x) => x.pondId);
        return this.planOptions.map((o) => ({ value: o.id, label: `${o.pondCode} — ${o.name} · ${o.preparationState.toLowerCase()}`, disabled: taken.includes(o.id) || undefined }));
    }

    planTotal(): number {
        return (this.plan ?? []).reduce((sum, x) => sum + (Number(x.plannedPlCount) || 0), 0);
    }

    planCap(): number {
        return this.d?.status === 1 ? Number(this.d.plOrdered) || 0 : Math.max(0, Number(this.d?.plLeft) || 0);
    }

    async savePlan(): Promise<void> {
        const body = { deliveryId: this.d.id, pondAllocations: (this.plan ?? []).map((x) => ({ pondId: x.pondId, plannedPlCount: Number(x.plannedPlCount) })) };
        if (await this.act(() => this.api.put('FryDelivery', 'UpdatePondPlan', body))) {
            this.notifySaved(body.pondAllocations.length ? 'Plan saved. The ponds are reserved for this delivery.' : 'Plan saved. No ponds are reserved for this delivery.');
            this.load();
        }
    }

    stockedPondCount(): number {
        return this.d?.stockedBatches?.length ?? 0;
    }

    plannedTotal(): number {
        return (this.d?.pondAllocations ?? []).filter((a: any) => !a.releasedAtUtc).reduce((sum: number, a: any) => sum + a.plannedPlCount, 0);
    }

    setTab(id: string): void {
        this.tab = id;
        this.router.navigate([], { relativeTo: this.route, queryParams: { tab: id }, queryParamsHandling: 'merge', replaceUrl: true });
    }

    async load(): Promise<void> {
        const d = await this.api.get<any>('FryDelivery', 'Get', { id: this.param('id') });
        this.m = { ...d, ...fryCountFrom(d) };
        this.step = null;
        this.finishing = false;
        this.receiving = null;
        this.leftOverNote = '';
        this.finishedAt = FarmTime.nowInput();
        this.plan = null;
        this.d = d;
        const wanted = this.query('tab');
        this.tab = wanted && this.tabs().some((t) => t.id === wanted) ? wanted : 'status';
        // DEC-213: "Receive fry" on the list or the overview opens the receive form on the chosen order.
        if (this.route.snapshot.queryParamMap.get('receive') && d.canUpdateStatus && d.status === 1) {
            this.startReceive();
            this.tab = 'status';
            this.router.navigate([], { relativeTo: this.route, queryParams: {}, replaceUrl: true });
        }
        this.setPageTitle(d ? (d.farmReference || d.fryReceiptNo ? `Fry delivery ${d.farmReference || d.fryReceiptNo}` : 'Fry order') : null);
    }

    /** The farm's count against the hatchery's papers (DEC-93): "17,810 more than the papers (+17.8%)". */
    /** The receipt's total per PL counted, as a guide only (DEC-202): the cost itself is the amount on the receipt. */
    costPerText(d: any): string {
        const n = Number(d.plReceived) || 0;
        if (d.costPhp == null) {
            return 'Not recorded';
        }
        if (!n) {
            return "Total on the hatchery's receipt";
        }
        const peso = (v: number, digits: number) => '₱' + v.toLocaleString('en-PH', { minimumFractionDigits: digits, maximumFractionDigits: digits });
        return `On the receipt · ${peso(d.costPhp / n, 4)} per PL counted`;
    }

    extraText(x: any): string {
        const diff = Number(x.plReceived) - Number(x.plOrdered);
        if (!diff) {
            return 'Same as ordered.';
        }
        const pct = Math.round((Math.abs(diff) / Number(x.plOrdered)) * 1000) / 10;
        return `${Math.abs(diff).toLocaleString('en-US')} ${diff > 0 ? 'more' : 'fewer'} than ordered (${diff > 0 ? '+' : '−'}${pct}%).`;
    }

    async save(): Promise<void> {
        let result: any;
        if (await this.act(async () => (result = await this.api.put<any>('FryDelivery', 'Update', this.arrived() ? { ...this.m, ...fryCountBody(this.m), pondAllocations: null } : { ...this.m, pondAllocations: null })))) {
            this.notifySaved('Delivery saved.');
            if (result?.warnings?.length) {
                this.showWarnings(result.warnings);
            }
            this.load();
        }
    }

    /** The fry are at the farm (Received, or already stocked): only then is there a count to edit. */
    arrived(): boolean {
        return this.d?.status === 3 || !!this.d?.isStocked;
    }

    /** The steps a delivery may take next, as the server allows them (FryDeliveryFlow, DEC-131). */
    next(): number[] {
        return ({ 1: [2, 3, 5], 2: [3, 4], 3: [4] } as Record<number, number[]>)[this.d?.status] ?? [];
    }

    /**
     * DEC-257: the delivery's life as a timeline: Ordered, Received (or how it ended), Stocked, Stocking finished. Each
     * step carries its time, who recorded it and what it holds; the next step is marked "Next" and carries its action.
     * A delivery logged at the gate starts at Received; an ended one stops where it ended.
     */
    timeline(): TimelineStep[] {
        const d = this.d;
        const history: any[] = d.history ?? [];
        const latest = history[0];
        const entry = (status: number) => history.find((h) => h.status === status);
        const n = (v: number) => Number(v).toLocaleString('en-US');
        const meta = (h: any) => (h ? [this.farmDateTime(h.changedAtUtc), h.changedBy].filter(Boolean).join(' · ') : '');
        const steps: TimelineStep[] = [];
        const ordered = entry(1);
        if (ordered) {
            steps.push({
                key: 'ordered', label: 'Ordered', state: 'done', meta: meta(ordered), latest: latest === ordered,
                detail: [d.plOrdered ? `${n(d.plOrdered)} PL ordered` : '', !d.receivedAtUtc && d.status === 1 ? `Expected ${this.farmDate(d.deliveryDate)}` : ''].filter(Boolean).join(' · '),
                note: ordered.note && ordered.note !== 'Order recorded' ? ordered.note : '',
            });
        }
        const received = entry(3);
        if (received) {
            const bags = d.bagCount ? ` · ${n(d.bagCount)} ${d.bagCount === 1 ? 'bag' : 'bags'}${d.countMethod === 1 ? ', each counted' : ''}` : '';
            steps.push({
                key: 'received', label: 'Received', state: 'done', meta: meta(received), latest: latest === received,
                detail: `${n(d.plReceived)} PL counted${bags}`, note: received.note && received.note !== 'Recorded at arrival' ? received.note : '',
            });
        }
        if (d.status === 4 || d.status === 5) {
            const end = entry(d.status);
            steps.push({ key: 'ended', label: d.status === 5 ? 'Cancelled' : 'Rejected', state: 'ended', meta: meta(end), latest: latest === end, note: end?.note ? `Reason: ${end.note}` : '' });
            return steps;
        }
        if (!received) {
            steps.push({ key: 'received', label: 'Received', state: 'now', detail: 'The farm counts the fry when they arrive.' });
        }
        steps.push(
            d.isStocked
                ? { key: 'stocked', label: 'Stocked', state: 'done', detail: `${n(d.plStocked)} PL stocked` }
                : { key: 'stocked', label: 'Stocked', state: received ? 'now' : 'todo', detail: received ? `${n(d.plLeft)} PL to stock` : '' },
        );
        if (d.isStockingFinished) {
            const lines: any[] = d.shortfalls ?? [];
            const meta = [this.farmDateTime(d.stockingFinishedAtUtc), d.stockingFinishedBy].filter(Boolean).join(' · ');
            if (lines.length === 1 && lines[0].reason === 5) {
                // DEC-259: one figure, the PL not stocked, and the reason the farm typed.
                steps.push({ key: 'finished', label: 'Stocking finished', state: 'done', meta, detail: `${n(lines[0].count)} PL not stocked`, note: lines[0].note ? `Reason: ${lines[0].note}` : undefined });
            } else {
                // Older records split by reason (DEC-63).
                const notStocked = lines.map((x) => ({ reason: this.labelOf(x.reason), count: x.count, note: x.note }));
                steps.push({
                    key: 'finished', label: 'Stocking finished', state: 'done', meta,
                    detail: notStocked.length ? `${n(d.plNotStocked)} PL not stocked:` : 'Every PL received was stocked.',
                    notStocked,
                });
            }
        } else {
            steps.push({
                key: 'finished', label: 'Stocking finished', state: d.isStocked ? 'now' : 'todo',
                detail: d.isStocked ? `${n(d.plLeft)} PL left to stock or account for.` : 'Once every PL is stocked or accounted for.',
            });
        }
        return steps;
    }

    canStock(): boolean {
        return this.d?.status === 3 && !this.d?.isStockingFinished && this.can('Farm.Production.Stock');
    }

    stepTitle(): string {
        return { 0: this.undoLabel(), 4: 'Reject fry', 5: 'Cancel order' }[this.step?.status ?? 0] ?? '';
    }

    /** The latest step, as the action that undoes it: "Undo receiving". */
    undoLabel(): string {
        return { 3: 'Undo receiving', 4: 'Undo rejection', 5: 'Undo cancellation' }[this.d?.history?.[0]?.status as number] ?? 'Undo the latest step';
    }

    /** What undoing the latest step changes. */
    undoHelp(): string {
        const s = this.d?.history?.[0]?.status;
        if (s === 3) {
            return 'The delivery goes back to Ordered. The count, the bags and the arrival time are cleared. The history keeps a note with your reason.';
        }
        return `The delivery goes back to ${this.d?.history?.[1]?.status === 3 ? 'Received' : 'Ordered'}. The history keeps a note with your reason.`;
    }

    startStep(status: number): void {
        this.step = { status, when: FarmTime.nowInput(), note: '' };
    }

    /** DEC-256: "Each bag counted" or "Total count". */
    bagText(d: any): string {
        const parts: string[] = [];
        if (d.countMethod === 1) {
            parts.push('Each bag counted');
        }
        return parts.join(' · ') || 'Bags received';
    }

    startReceive(): void {
        const d = this.d;
        this.receiving = {
            receivedAt: FarmTime.nowInput(), fryReceiptNo: d.fryReceiptNo ?? '', costPhp: d.costPhp ?? null, plReceived: null, plAgeDays: d.plAgeDays ?? null, note: '',
            sfscNo: d.sfscNo ?? '', ...fryCountFrom(null),
        };
    }

    async saveReceive(): Promise<void> {
        const r = this.receiving;
        const body = { ...r, ...fryCountBody(r), deliveryId: this.d.id, receivedAt: FarmTime.fromLocalInput(r.receivedAt) };
        if (await this.act(() => this.api.post('FryDelivery', 'Receive', body))) {
            this.notifySaved(`Fry received: ${Number(r.plReceived).toLocaleString('en-US')} PL counted.`);
            this.load();
        }
    }

    async saveStep(): Promise<void> {
        const st = this.step!;
        const ok = st.status === 0
            ? await this.act(() => this.api.post('FryDelivery', 'UndoLastStep', { deliveryId: this.d.id, reason: st.note }))
            : await this.act(() => this.api.put('FryDelivery', 'UpdateStatus', { deliveryId: this.d.id, status: st.status, changedAt: st.when ? FarmTime.fromLocalInput(st.when) : null, note: st.note }));
        if (ok) {
            this.notifySaved({ 0: 'Undone.', 4: 'Fry rejected.', 5: 'Order cancelled.' }[st.status] ?? 'Saved.');
            this.load();
        }
    }

    /** DEC-256: the count as a table in the arrival's review. */
    readonly receiveTables = (): ReviewTable[] => (this.receiving ? fryCountReviewTables(this.receiving, this.d?.plOrdered) : []);

    /** DEC-256: on an edit, the count's table only when the count changed. */
    readonly editTables = (): ReviewTable[] => {
        const m = this.m;
        const d = this.d;
        if (!this.arrived() || !d) {
            return [];
        }
        const same = (a: unknown, b: unknown) => (a == null || a === '' ? null : Number(a)) === (b == null || b === '' ? null : Number(b));
        const changed = m.countMethod !== (d.countMethod ?? 0) || !same(m.bagCount, d.bagCount) || !same(m.plReceived, d.plReceived) || !same(m.plOrdered, d.plOrdered)
            || m.bags.join() !== (d.bags ?? []).map((b: any) => b.plCount).join();
        return changed ? fryCountReviewTables(m, m.plOrdered) : [];
    };

    private labelOf(reason: number): string {
        return (this.L.ShortfallReasons as any)[reason] ?? 'Other';
    }

    private farmDateTime(utc: string | null | undefined): string {
        return utc ? FarmTime.dateTime(utc) : '';
    }

    private farmDate(date: string | null | undefined): string {
        return date ? FarmTime.date(date) : '';
    }
}
