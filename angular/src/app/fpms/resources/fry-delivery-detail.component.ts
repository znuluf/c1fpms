import { Component, OnInit } from '@angular/core';
import { FpmsPage } from '@shared/fpms/fpms-page';
import { FarmTime } from '@shared/fpms/farm-time';
import { FPMS_IMPORTS } from '../shared-imports';
import { DocumentsComponent } from '@shared/fpms/documents.component';
import { PlCostComponent } from '@shared/fpms/pl-cost.component';
import { FryCountComponent, fryCountBody, fryCountFrom, fryCountReviewTables } from '@shared/fpms/fry-count.component';
import { ReviewTable } from '@shared/fpms/feedback';

/** One fry delivery: details (Owner edits), status updates with notes (Owner or Technician), dated history (AC-06). */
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
                        @if (d.cycleId || d.isStockingFinished) {
                            <ul class="fpms-notices">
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
                            <div class="fpms-panel-head"><h3 class="fpms-panel-title">Status</h3></div>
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
                                                [placeholder]="step.status === 5 ? 'e.g. hatchery had no stock' : step.status === 4 ? 'e.g. weak fry, failed the stress test' : 'e.g. recorded on the wrong delivery'" />
                                            @if (step.status === 0) {
                                                <small class="fpms-help fpms-muted">{{ undoHelp() }}</small>
                                            }
                                        </div>
                                        <button type="submit" class="fpms-button fpms-icon-gap" [class.fpms-button-danger-solid]="step.status !== 0" [class.fpms-button-primary]="step.status === 0" [disabled]="busy() || !sf.form.valid">{{ stepTitle() }}</button>
                                        <button type="button" class="fpms-button fpms-button-secondary" (click)="step = null">Cancel</button>
                                    </form>
                                }
                                @if (d.canEdit && d.canUpdateStatus && d.history.length > 1 && !step) {
                                    <button type="button" class="fpms-button fpms-button-link fpms-padding-inline-0 fpms-space-top-2" (click)="startStep(0)"><i class="fas fa-undo fpms-icon-gap" aria-hidden="true"></i>{{ undoLabel() }}</button>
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
                    <!-- DEC-256: each bag's count, when the fry were counted bag by bag. -->
                    @if (d.bags?.length) {
                        <div class="fpms-panel">
                            <div class="fpms-panel-head"><h3 class="fpms-panel-title">Bags</h3></div>
                            <div class="fpms-panel-body fpms-space-0 fpms-table-scroll fpms-tally-scroll" [class.is-long]="d.bags.length > 12">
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
                    <!-- DEC-162: the papers that came with the fry (the SFSC first), as photos or PDFs. -->
                    <fpms-documents [ownerType]="1" [ownerId]="d.id" [kinds]="[1, 3, 4, 5, 6]" emptyText="No documents yet. Add a photo or PDF of the hatchery's receipt, the SFSC and any other papers that came with the fry."></fpms-documents>
                    <div class="fpms-grid-row">
                        <div class="fpms-col-xl-8">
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
                                    </div>
                                    <div class="fpms-panel-foot">
                                        <button class="fpms-button fpms-button-primary" [disabled]="busy() || shortfallGap !== 0 || !shortfallsValid()" (click)="finishStocking()">Finish stocking</button>
                                    </div>
                                </div>
                            } @else if (d.status === 3 && can('Farm.Production.Stock')) {
                                <a class="fpms-button fpms-button-outline fpms-space-bottom-3" routerLink="/app/production/create-batch" [queryParams]="{ deliveryId: d.id }"><i class="fas fa-shrimp fpms-icon-gap"></i>Stock a batch from this delivery</a>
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
    /** Reject (4), Cancel (5), or undo the latest step (0); DEC-131, DEC-180. */
    step: { status: number; when: string; note: string } | null = null;
    receiving: any = null;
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

    async load(): Promise<void> {
        const d = await this.api.get<any>('FryDelivery', 'Get', { id: this.param('id') });
        this.m = { ...d, ...fryCountFrom(d) };
        this.step = null;
        this.receiving = null;
        const gap = d.plReceived - d.plStocked;
        this.shortfalls = gap > 0 ? [{ reason: 1, count: gap, note: '' }] : [];
        this.d = d;
        // DEC-213: "Receive fry" on the list or the overview opens the receive form on the chosen order.
        if (this.route.snapshot.queryParamMap.get('receive') && d.canUpdateStatus && d.status === 1) {
            this.startReceive();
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
}
