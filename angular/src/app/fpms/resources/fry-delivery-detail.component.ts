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
        <fpms-page-header [title]="d?.fryReceiptNo || 'Fry order'" [subtitle]="d ? 'Post-larvae from ' + d.hatcheryName + (arrived() ? '. Arrived ' : '. Expected ') + (d.deliveryDate | farmDate) + '.' : ''" backLink="/app/resources/fry-deliveries" backLabel="Fry deliveries">
            @if (d) {
                <fpms-badge [text]="'Delivery: ' + (d.status | label: L.FryDeliveryStatuses)"></fpms-badge>
                <fpms-badge [text]="'Stocking: ' + (d.isStocked ? 'Stocked' : 'Not stocked')"></fpms-badge>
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
                                <div class="fpms-step-form tw:mt-4">
                                    <h4 class="fpms-section-h">Finish stocking</h4>
                                    <p class="fpms-small">
                                        Record the PL from this delivery that were not stocked, so the delivery adds up. Afterwards no more ponds can be stocked from it.
                                        <strong>{{ d.plReceived - d.plStocked | num: 0 }} PL</strong> to account for ({{ d.plReceived | num: 0 }} received − {{ d.plStocked | num: 0 }} stocked).
                                    </p>
                                    @for (s of shortfalls; track $index) {
                                        <div class="fpms-grid-row fpms-align-end-items">
                                            <div class="fpms-field fpms-col-5">
                                                <label class="fpms-small" [for]="'sr' + $index">Reason</label>
                                                <select [id]="'sr' + $index" class="fpms-control fpms-control-compact" [(ngModel)]="s.reason">
                                                    @for (o of Options.shortfallReason; track o.value) { <option [ngValue]="o.value">{{ o.label }}</option> }
                                                </select>
                                            </div>
                                            <div class="fpms-field fpms-col-3">
                                                <label class="fpms-small" [for]="'sc' + $index">PL not stocked</label>
                                                <input [id]="'sc' + $index" type="number" min="1" step="1" class="fpms-control fpms-control-compact" [(ngModel)]="s.count" />
                                            </div>
                                            <div class="fpms-field fpms-col-3">
                                                <label class="fpms-small" [for]="'sn' + $index">Note</label>
                                                <input [id]="'sn' + $index" class="fpms-control fpms-control-compact" [(ngModel)]="s.note" maxlength="500" />
                                            </div>
                                            <div class="fpms-field fpms-col-1">
                                                <button type="button" class="fpms-button fpms-button-compact fpms-button-link fpms-danger fpms-padding-inline-0" (click)="shortfalls.splice($index, 1)" aria-label="Remove this reason" title="Remove"><i class="fas fa-times" aria-hidden="true"></i></button>
                                            </div>
                                        </div>
                                    }
                                    <button type="button" class="fpms-button fpms-button-compact fpms-button-link fpms-padding-inline-0" (click)="addShortfall()"><i class="fas fa-plus fpms-icon-gap" aria-hidden="true"></i>Add a reason</button>
                                    <div class="fpms-small fpms-space-top-1" [class.fpms-danger]="shortfallGap !== 0" [class.fpms-success]="shortfallGap === 0">
                                        Stocked {{ d.plStocked | num: 0 }} + not stocked {{ shortfallTotal | num: 0 }} = {{ d.plStocked + shortfallTotal | num: 0 }} of {{ d.plReceived | num: 0 }} received
                                        {{ shortfallGap === 0 ? '✓' : '(' + (shortfallGap | num: 0) + ' still to account for)' }}
                                    </div>
                                    <div class="tw:mt-3">
                                        <button type="button" class="fpms-button fpms-button-primary fpms-icon-gap" [disabled]="busy() || shortfallGap !== 0 || !shortfallsValid()" (click)="finishStocking()">Finish stocking</button>
                                        <button type="button" class="fpms-button fpms-button-secondary" (click)="finishing = false">Cancel</button>
                                    </div>
                                </div>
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
                    @if (d.pondAllocations?.length) {
                        <div class="fpms-panel">
                            <div class="fpms-panel-head"><h3 class="fpms-panel-title">Planned destination ponds</h3></div>
                            <div class="fpms-panel-body fpms-space-0 fpms-table-scroll">
                                <table class="fpms-data-table fpms-table-compact fpms-no-bottom">
                                    <thead><tr><th>Pond</th><th class="fpms-align-end">Planned PL</th><th>Status</th></tr></thead>
                                    <tbody>
                                        @for (a of d.pondAllocations; track a.id) {
                                            <tr [fpmsRowNavigation]="['/app/ponds', a.pondId]" [fpmsRowNavigationLabel]="'Open pond ' + a.pondCode">
                                                <td><a [routerLink]="['/app/ponds', a.pondId]">{{ a.pondCode }}</a><div class="fpms-small fpms-muted">{{ a.pondName }}</div></td>
                                                <td class="fpms-align-end">{{ a.plannedPlCount | num: 0 }}</td>
                                                <td>{{ a.fulfilledAtUtc ? 'Stocked' : a.releasedAtUtc ? 'Released' : 'Reserved' }}</td>
                                            </tr>
                                        }
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    }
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
    shortfalls: { reason: number; count: number | null; note: string }[] = [];
    readonly nowInput = FarmTime.nowInput();
    /** DEC-187: an order is expected within 60 days (the server's limit). */
    readonly latestExpected = FarmTime.addDays(FarmTime.today(), 60);

    get shortfallTotal(): number {
        return this.shortfalls.reduce((sum, s) => sum + (Number(s.count) || 0), 0);
    }

    get shortfallGap(): number {
        return this.d ? this.d.plReceived - this.d.plStocked - this.shortfallTotal : 0;
    }

    shortfallsValid(): boolean {
        const reasons = this.shortfalls.map((s) => s.reason);
        return new Set(reasons).size === reasons.length && this.shortfalls.every((s) => s.reason && Number(s.count) > 0);
    }

    addShortfall(): void {
        const used = this.shortfalls.map((s) => s.reason);
        const next = this.Options.shortfallReason.find((o) => !used.includes(o.value));
        this.shortfalls.push({ reason: next?.value ?? 1, count: null, note: '' });
    }

    async finishStocking(): Promise<void> {
        const body = {
            deliveryId: this.d.id,
            rowVersion: this.d.rowVersion,
            shortfalls: this.shortfalls.map((s) => ({ reason: s.reason, count: Number(s.count), note: s.note })),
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
        if (d?.pondAllocations?.length) {
            list.push({ id: 'ponds', label: `Planned ponds (${d.pondAllocations.length})` });
        }
        return list;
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
        const gap = d.plReceived - d.plStocked;
        this.shortfalls = gap > 0 ? [{ reason: 1, count: gap, note: '' }] : [];
        this.d = d;
        const wanted = this.query('tab');
        this.tab = wanted && this.tabs().some((t) => t.id === wanted) ? wanted : 'status';
        // DEC-213: "Receive fry" on the list or the overview opens the receive form on the chosen order.
        if (this.route.snapshot.queryParamMap.get('receive') && d.canUpdateStatus && d.status === 1) {
            this.startReceive();
            this.tab = 'status';
            this.router.navigate([], { relativeTo: this.route, queryParams: {}, replaceUrl: true });
        }
        this.setPageTitle(d ? (d.fryReceiptNo ? `Fry delivery ${d.fryReceiptNo}` : 'Fry order') : null);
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
        if (await this.act(async () => (result = await this.api.put<any>('FryDelivery', 'Update', this.arrived() ? { ...this.m, ...fryCountBody(this.m) } : this.m)))) {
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
            const notStocked = (d.shortfalls ?? []).map((x: any) => ({ reason: this.labelOf(x.reason), count: x.count, note: x.note }));
            steps.push({
                key: 'finished', label: 'Stocking finished', state: 'done', meta: [this.farmDateTime(d.stockingFinishedAtUtc), d.stockingFinishedBy].filter(Boolean).join(' · '),
                detail: notStocked.length ? `${n(d.plNotStocked)} PL not stocked:` : 'Every PL received was stocked.',
                notStocked,
            });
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
