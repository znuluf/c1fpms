import { Component, OnInit } from '@angular/core';
import { FpmsPage } from '@shared/fpms/fpms-page';
import { FarmTime } from '@shared/fpms/farm-time';
import { FPMS_IMPORTS } from '../shared-imports';
import { DocumentsComponent } from '@shared/fpms/documents.component';
import { PlCostComponent } from '@shared/fpms/pl-cost.component';

/** One fry delivery: details (Owner edits), status updates with notes (Owner or Technician), dated history (AC-06). */
@Component({
    standalone: true,
    imports: [...FPMS_IMPORTS, DocumentsComponent, PlCostComponent],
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
                            <form #rf="ngForm" (ngSubmit)="saveReceive()" fpmsReview="arrival" [fpmsReviewNew]="true" novalidate>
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
                                        <div class="fpms-field fpms-col-md-4">
                                            <label for="r-at">Arrived <span class="fpms-danger">*</span></label>
                                            <input id="r-at" type="datetime-local" class="fpms-control" name="receivedAt" [(ngModel)]="receiving.receivedAt" [max]="nowInput" required />
                                        </div>
                                        <div class="fpms-field fpms-col-md-4">
                                            <label for="r-pl">PL counted on arrival (pcs) <span class="fpms-danger">*</span></label>
                                            <input id="r-pl" type="number" min="1" max="10000000" step="1" class="fpms-control" name="plReceived" [(ngModel)]="receiving.plReceived" required />
                                            @if (d.plOrdered && receiving.plReceived > 0) {
                                                <small class="fpms-help fpms-muted">{{ extraText({ plReceived: receiving.plReceived, plOrdered: d.plOrdered }) }}</small>
                                            } @else {
                                                <small class="fpms-help fpms-muted">Stocking, survival and density use this count.</small>
                                            }
                                        </div>
                                        <div class="fpms-field fpms-col-md-4">
                                            <label for="r-age">PL age (days)</label>
                                            <input id="r-age" type="number" min="1" max="60" step="1" class="fpms-control" name="plAgeDays" [(ngModel)]="receiving.plAgeDays" />
                                        </div>
                                    </div>
                                    <!-- DEC-185: the trip, so the time the fry spent on the road is known (it adds to their stress). -->
                                    <div class="fpms-grid-row">
                                        <div class="fpms-field fpms-col-md-4">
                                            <label for="r-pk">Packed at the hatchery</label>
                                            <input id="r-pk" type="datetime-local" class="fpms-control" name="timePacked" [(ngModel)]="receiving.timePacked" [min]="packedMin()" [max]="receiving.receivedAt || nowInput" />
                                            <small class="fpms-help fpms-muted">From the hatchery's papers or the driver. Optional.</small>
                                        </div>
                                        <div class="fpms-field fpms-col-md-4">
                                            <label for="r-tm">How the fry came</label>
                                            <select id="r-tm" class="fpms-control" name="transportMode" [(ngModel)]="receiving.transportMode">
                                                <option [ngValue]="null">Not recorded</option>
                                                @for (o of Options.transportMode; track o.value) { <option [ngValue]="o.value">{{ o.label }}</option> }
                                            </select>
                                        </div>
                                        <div class="fpms-field fpms-col-md-4">
                                            <span class="fpms-group-label">Time on the road</span>
                                            @if (tripText(receiving.timePacked, receiving.receivedAt); as trip) {
                                                <div class="fpms-trip" [class.is-long]="tripHours(receiving.timePacked, receiving.receivedAt) >= longTripHours">
                                                    <strong>{{ trip }}</strong>
                                                    @if (tripHours(receiving.timePacked, receiving.receivedAt) >= longTripHours) {
                                                        <span class="fpms-block fpms-small"><i class="fas fa-exclamation-triangle fpms-icon-gap" aria-hidden="true"></i>A long trip. Check the fry closely at stocking.</span>
                                                    }
                                                </div>
                                            } @else {
                                                <div class="fpms-muted">Worked out from the packing time and arrival.</div>
                                            }
                                        </div>
                                    </div>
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
                            <div class="fpms-figure"><dt class="l">PL age</dt><dd class="v">{{ d.plAgeDays != null ? 'PL' + d.plAgeDays : '—' }}</dd></div>
                            <!-- DEC-202: the amount on the hatchery's receipt, with what it comes to per PL counted as a guide. -->
                            <div class="fpms-figure"><dt class="l">Fry cost</dt><dd class="v">{{ d.costPhp != null ? (d.costPhp | php) : '—' }}</dd><dd class="s">{{ costPerText(d) }}</dd></div>
                        </dl>
                        @if (d.cycleId || d.isStockingFinished || tripText(d.timePackedUtc, d.receivedAtUtc)) {
                            <ul class="fpms-notices">
                                <!-- DEC-185: how long the fry were on the road, with how they came. -->
                                @if (tripText(d.timePackedUtc, d.receivedAtUtc); as trip) {
                                    <li [class.warn]="tripHours(d.timePackedUtc, d.receivedAtUtc) >= longTripHours">
                                        <i class="fas" [class.fa-truck]="tripHours(d.timePackedUtc, d.receivedAtUtc) < longTripHours" [class.fa-exclamation-triangle]="tripHours(d.timePackedUtc, d.receivedAtUtc) >= longTripHours" aria-hidden="true"></i>
                                        <span>
                                            {{ trip }}{{ d.transportMode ? ' by ' + (d.transportMode | label: L.TransportModes).toLowerCase() : '' }}: packed {{ d.timePackedUtc | farmDateTime }}, arrived {{ d.receivedAtUtc | farmDateTime }}.
                                            @if (tripHours(d.timePackedUtc, d.receivedAtUtc) >= longTripHours) { A long trip; watch these fry closely in the first days. }
                                        </span>
                                    </li>
                                }
                                @if (d.cycleId) {
                                    <li><i class="fas fa-shrimp" aria-hidden="true"></i><span>Stocked into cycle <a [routerLink]="['/app/production/cycles', d.cycleId]">{{ d.cycleCode }}</a>.</span></li>
                                }
                                @if (d.isStockingFinished) {
                                    <li>
                                        <i class="fas fa-check" aria-hidden="true"></i>
                                        <span>
                                            Stocking finished {{ d.stockingFinishedAtUtc | farmDateTime }} by {{ d.stockingFinishedBy }}.
                                            @for (s of d.shortfalls; track s.reason) {
                                                {{ s.reason | label: L.ShortfallReasons }}: <strong>{{ s.count | num: 0 }} PL</strong>{{ s.note ? ' (' + s.note + ')' : '' }}.
                                            } @empty {
                                                Every PL received was stocked.
                                            }
                                        </span>
                                    </li>
                                }
                            </ul>
                        }
                    </section>
                        <!-- DEC-131, DEC-180: the delivery's steps and its next action, right under the figures. -->
                        <div class="fpms-panel">
                            <div class="fpms-panel-head"><h3 class="fpms-panel-title">Steps</h3></div>
                            <div class="fpms-panel-body">
                                <ol class="fpms-dsteps" aria-label="Delivery steps">
                                    @for (s of stepLine(); track s.label) {
                                        <li [class.done]="s.state === 'done'" [class.now]="s.state === 'now'" [class.ended]="s.state === 'ended'" [attr.aria-current]="s.state === 'now' ? 'step' : null">
                                            <i class="fas" [class.fa-check-circle]="s.state === 'done'" [class.fa-dot-circle]="s.state === 'now'" [class.fa-times-circle]="s.state === 'ended'" [class.fa-circle]="s.state === 'todo'" aria-hidden="true"></i>
                                            <span>{{ s.label }}</span>
                                            @if (s.when) { <small class="fpms-muted">{{ s.when | farmDateTime }}</small> }
                                        </li>
                                    }
                                </ol>
                                @if (d.canUpdateStatus && !step) {
                                    <div class="fpms-step-actions">
                                        @if (next().includes(3)) {
                                            <button type="button" class="fpms-button fpms-button-primary" (click)="startReceive()"><i class="fas fa-box-open fpms-icon-gap" aria-hidden="true"></i>Receive fry</button>
                                        }
                                        @if (next().includes(5)) {
                                            <button type="button" class="fpms-button fpms-button-danger" (click)="startStep(5)">Cancel order</button>
                                        }
                                        @if (next().includes(4)) {
                                            <button type="button" class="fpms-button fpms-button-danger" (click)="startStep(4)">Reject fry</button>
                                        }
                                    </div>
                                }
                                @if (step) {
                                    <form #sf="ngForm" class="fpms-step-form" (ngSubmit)="saveStep()" novalidate>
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
                                                [placeholder]="step.status === 5 ? 'e.g. hatchery had no stock' : step.status === 4 ? 'e.g. weak fry, failed the stress test' : 'e.g. marked Received by mistake'" />
                                        </div>
                                        <button type="submit" class="fpms-button fpms-icon-gap" [class.fpms-button-danger-solid]="step.status !== 0" [class.fpms-button-primary]="step.status === 0" [disabled]="busy() || !sf.form.valid">{{ stepTitle() }}</button>
                                        <button type="button" class="fpms-button fpms-button-secondary" (click)="step = null">Cancel</button>
                                    </form>
                                }
                                @if (d.canEdit && d.canUpdateStatus && d.history.length > 1 && !step) {
                                    <button type="button" class="fpms-button fpms-button-link fpms-padding-inline-0 fpms-space-top-2" (click)="startStep(0)">Take back the last step</button>
                                }
                            </div>
                        </div>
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
                    <!-- DEC-162: the papers that came with the fry (the SFSC first), as photos or PDFs. -->
                    <fpms-documents [ownerType]="1" [ownerId]="d.id" [kinds]="[1, 3, 4, 5, 6]" emptyText="No documents yet. Add a photo or PDF of the hatchery's receipt, the SFSC and any other papers that came with the fry."></fpms-documents>
                    <div class="fpms-grid-row">
                        <div class="fpms-col-xl-8">
                            <form #f="ngForm" (ngSubmit)="save()" fpmsReview="delivery" novalidate>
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
                                                @if (arrived()) {
                                                    <div class="fpms-field fpms-col-md-4">
                                                        <label for="pl">PL counted on arrival (pcs) <span class="fpms-danger">*</span></label>
                                                        <input id="pl" type="number" min="1" max="10000000" class="fpms-control" name="plReceived" [(ngModel)]="m.plReceived" required />
                                                        @if (d.isStocked) {
                                                            <small class="fpms-help fpms-muted">{{ d.plStocked | num: 0 }} PL already stocked.{{ d.isStockingFinished ? ' Fixed after Finish stocking.' : '' }}</small>
                                                        }
                                                    </div>
                                                }
                                                <div class="fpms-field" [class.fpms-col-md-4]="arrived()" [class.fpms-col-md-6]="!arrived()">
                                                    <label for="plo">PL ordered (pcs)</label>
                                                    <input id="plo" type="number" min="1" max="10000000" class="fpms-control" name="plOrdered" [(ngModel)]="m.plOrdered" />
                                                    @if (m.plOrdered > 0 && m.plReceived > 0) {
                                                        <small class="fpms-help fpms-muted">{{ extraText(m) }}</small>
                                                    }
                                                </div>
                                                <div class="fpms-field" [class.fpms-col-md-4]="arrived()" [class.fpms-col-md-6]="!arrived()">
                                                    <label for="age">PL age (days)</label>
                                                    <input id="age" type="number" min="1" max="60" class="fpms-control" name="plAgeDays" [(ngModel)]="m.plAgeDays" />
                                                </div>
                                            </div>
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
                            @if (!d.isStockingFinished && d.canFinishStocking) {
                                <div class="fpms-panel fpms-panel-outline fpms-panel-primary">
                                    <div class="fpms-panel-head"><h3 class="fpms-panel-title">Finish stocking</h3></div>
                                    <div class="fpms-panel-body">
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
                                                    <label class="fpms-small" [for]="'sc' + $index">PL short (pcs)</label>
                                                    <input [id]="'sc' + $index" type="number" min="1" step="1" class="fpms-control fpms-control-compact" [(ngModel)]="s.count" />
                                                </div>
                                                <div class="fpms-field fpms-col-3">
                                                    <label class="fpms-small" [for]="'sn' + $index">Note</label>
                                                    <input [id]="'sn' + $index" class="fpms-control fpms-control-compact" [(ngModel)]="s.note" maxlength="500" />
                                                </div>
                                                <div class="fpms-field fpms-col-1">
                                                    <button type="button" class="fpms-button fpms-button-compact fpms-button-link fpms-danger fpms-padding-inline-0" (click)="shortfalls.splice($index, 1)" aria-label="Remove line"><i class="fas fa-times"></i></button>
                                                </div>
                                            </div>
                                        }
                                        <button type="button" class="fpms-button fpms-button-compact fpms-button-link fpms-padding-inline-0" (click)="addShortfall()"><i class="fas fa-plus fpms-icon-gap"></i>Add a reason</button>
                                        <div class="fpms-small fpms-space-top-1" [class.fpms-danger]="shortfallGap !== 0" [class.fpms-success]="shortfallGap === 0">
                                            Stocked {{ d.plStocked | num: 0 }} + not stocked {{ shortfallTotal | num: 0 }} = {{ d.plStocked + shortfallTotal | num: 0 }} of {{ d.plReceived | num: 0 }} received
                                            {{ shortfallGap === 0 ? '✓' : '(' + (shortfallGap | num: 0) + ' still to account for)' }}
                                        </div>
                                    </div>
                                    <div class="fpms-panel-foot">
                                        <button class="fpms-button fpms-button-primary" [disabled]="busy() || shortfallGap !== 0 || !shortfallsValid()" (click)="finishStocking()">Finish stocking</button>
                                    </div>
                                </div>
                            } @else if (d.status === 3 && can('Farm.Production.Stock')) {
                                <a class="fpms-button fpms-button-outline fpms-space-bottom-3" routerLink="/app/production/create-batch"><i class="fas fa-shrimp fpms-icon-gap"></i>Stock a batch from this delivery</a>
                            }
                        </div>
                        <div class="fpms-col-xl-4">
                            <div class="fpms-panel">
                                <div class="fpms-panel-head"><h3 class="fpms-panel-title">History</h3></div>
                                <ul class="fpms-list-group fpms-list-group-flush">
                                    @for (h of d.history; track $index) {
                                        <li class="fpms-list-group-item fpms-space-y-2">
                                            <div><fpms-badge [text]="h.status | label: L.FryDeliveryStatuses"></fpms-badge> <span class="fpms-small fpms-muted fpms-icon-gap">{{ h.changedAtUtc | farmDateTime }} · {{ h.changedBy }}</span></div>
                                            @if (h.note) { <div class="fpms-small">{{ h.note }}</div> }
                                        </li>
                                    }
                                </ul>
                            </div>
                        </div>
                    </div>
                }
            </div>
        </section>
    `,
})
export class FryDeliveryDetailComponent extends FpmsPage implements OnInit {
    d: any = null;
    m: any = {};
    /** Reject (4), Cancel (5), or take back the last step (0); DEC-131, DEC-180. */
    step: { status: number; when: string; note: string } | null = null;
    receiving: any = null;
    shortfalls: { reason: number; count: number | null; note: string }[] = [];
    readonly nowInput = FarmTime.nowInput();
    /** DEC-187: an order is expected within 60 days (the server's limit). */
    readonly latestExpected = FarmTime.addDays(FarmTime.today(), 60);

    /** DEC-187: fry are on the road for hours, not days; a packed time more than 72 hours before arrival is a typo. */
    packedMin(): string | null {
        return this.receiving?.receivedAt ? FarmTime.addHoursInput(this.receiving.receivedAt, -72) : null;
    }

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

    async load(): Promise<void> {
        const d = await this.api.get<any>('FryDelivery', 'Get', { id: this.param('id') });
        this.m = { ...d, timePacked: d.timePackedUtc ? FarmTime.toLocalInput(d.timePackedUtc) : '' };
        this.step = null;
        this.receiving = null;
        const gap = d.plReceived - d.plStocked;
        this.shortfalls = gap > 0 ? [{ reason: 1, count: gap, note: '' }] : [];
        this.d = d;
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
        if (await this.act(async () => (result = await this.api.put<any>('FryDelivery', 'Update', { ...this.m, timePacked: this.m.timePacked ? FarmTime.fromLocalInput(this.m.timePacked) : null })))) {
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

    /** Ordered → Received → Stocked (DEC-180), with the time of each step reached; an ended delivery shows how it ended. */
    stepLine(): { label: string; state: 'done' | 'now' | 'todo' | 'ended'; when?: string }[] {
        const at = (status: number) => [...(this.d.history ?? [])].reverse().find((h: any) => h.status === status)?.changedAtUtc;
        const ended = this.d.status === 4 || this.d.status === 5;
        const reached = (status: number) => !!at(status);
        const line: { label: string; state: 'done' | 'now' | 'todo' | 'ended'; when?: string }[] = [
            { label: 'Ordered', state: reached(1) ? 'done' : 'todo', when: at(1) },
            { label: 'Received', state: reached(3) ? 'done' : 'todo', when: at(3) },
        ];
        if (ended) {
            line.push({ label: this.d.status === 5 ? 'Cancelled' : 'Rejected', state: 'ended', when: at(this.d.status) });
            // Steps never reached before the end are left out, so the line reads as it happened.
            return line.filter((x) => x.state !== 'todo');
        }
        line.push({ label: 'Stocked', state: this.d.isStocked ? 'done' : 'todo' });
        const current = this.d.isStocked ? 3 : line.findIndex((x) => x.label === (this.L.FryDeliveryStatuses as any)[this.d.status]);
        if (!this.d.isStocked && current >= 0) {
            line[current].state = 'now';
        }
        // A delivery logged at the gate never had an order step: start the line where it started.
        return line.filter((x, i) => x.state !== 'todo' || i > Math.max(0, current));
    }

    /** A trip this long or longer is pointed out (DEC-185): bagged PL are usually on the road well under half a day. */
    readonly longTripHours = 12;

    /** Hours between packing and arrival (farm-local inputs or UTC values); null when either is missing or out of order. */
    tripHours(packed: string | null | undefined, arrived: string | null | undefined): number {
        if (!packed || !arrived) {
            return NaN;
        }
        const h = (Date.parse(arrived) - Date.parse(packed)) / 3600000;
        return Number.isFinite(h) && h >= 0 ? h : NaN;
    }

    /** "9 h 30 min on the road"; empty when it cannot be worked out. */
    tripText(packed: string | null | undefined, arrived: string | null | undefined): string {
        const h = this.tripHours(packed, arrived);
        if (!Number.isFinite(h)) {
            return '';
        }
        const whole = Math.floor(h);
        const min = Math.round((h - whole) * 60);
        return `${whole} h${min ? ' ' + min + ' min' : ''} on the road`;
    }

    stepTitle(): string {
        return { 0: 'Take back the last step', 4: 'Reject fry', 5: 'Cancel order' }[this.step?.status ?? 0] ?? '';
    }

    startStep(status: number): void {
        this.step = { status, when: FarmTime.nowInput(), note: '' };
    }

    startReceive(): void {
        const d = this.d;
        this.receiving = {
            receivedAt: FarmTime.nowInput(), fryReceiptNo: d.fryReceiptNo ?? '', costPhp: d.costPhp ?? null, plReceived: null, plAgeDays: d.plAgeDays ?? null, note: '',
            plHealthCertificateNo: d.plHealthCertificateNo ?? '', transportPermitNo: d.transportPermitNo ?? '', sfscNo: d.sfscNo ?? '',
            transportMode: d.transportMode ?? null, timePacked: d.timePackedUtc ? FarmTime.toLocalInput(d.timePackedUtc) : '',
        };
    }

    async saveReceive(): Promise<void> {
        const r = this.receiving;
        const body = { ...r, deliveryId: this.d.id, receivedAt: FarmTime.fromLocalInput(r.receivedAt), timePacked: r.timePacked ? FarmTime.fromLocalInput(r.timePacked) : null };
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
            this.notifySaved({ 0: 'Last step taken back.', 4: 'Fry rejected.', 5: 'Order cancelled.' }[st.status] ?? 'Saved.');
            this.load();
        }
    }
}
