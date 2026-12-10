import { Component, DestroyRef, OnInit, ViewChild, inject, signal } from '@angular/core';
import { NgForm } from '@angular/forms';
import { FpmsPage } from '@shared/fpms/fpms-page';
import { FarmTime, newGuid } from '@shared/fpms/farm-time';
import { FormDrafts } from '@shared/fpms/drafts';
import { FPMS_IMPORTS } from '../shared-imports';
import { EntryCheckComponent } from '../entry-check.component';
import { estimatedPieces } from '@shared/fpms/pieces';
import { HarvestWeight, WeightUnit } from '@shared/fpms/harvest-weight';

/**
 * Harvest entry and detail (Ref 7.1, AC-14, step E): Partial or Total, optional counted shrimp, not-sold entries (DEC-67). DEC-140: Emergency harvests, and Weighed on, the quality checks and dead at harvest
 * are no longer on the form (saved values are kept and sent back unchanged). Optional crate tally and
 * ABW sample (DEC-80): with crates, the total kg and boxes come from them. Optional customer and scale (DEC-81). A
 * harvest's sales are added from its page with Add sale (DEC-158); this form no longer records a sale with the harvest.
 * Harvests are not size-graded (DEC-160, DEC-191). A saved harvest prints as a tally sheet.
 * The Total harvest marks the batch Harvested. A new harvest keeps a browser draft until it is saved (AC-25).
 */
@Component({
    standalone: true,
    imports: [...FPMS_IMPORTS, EntryCheckComponent],
    template: `
        <fpms-page-header [narrow]="true" [title]="isNew ? 'Record harvest' : 'Harvest' + (batch ? ' · ' + batch.pondCode + ' ' + (batch.letter ? 'Batch ' + batch.letter : batch.batchCode) : '')" [subtitle]="isNew ? (batch ? batch.pondCode + ' · ' + (batch.letter ? 'Batch ' + batch.letter : batch.batchCode) : '') : (h ? (h.lotCode ? 'Lot ' + h.lotCode + ' · ' : '') + (h.harvestType | label: L.HarvestTypes) + ' harvest on ' + (h.harvestedAtUtc | farmDate) + '. Edit it here until the batch is closed.' : '')" backLink="/app/harvests" backLabel="Harvests">
            @if (!isNew && h) {
                <a class="fpms-button fpms-button-outline fpms-icon-gap" [routerLink]="['/app/harvests', h.id, 'tally']"><i class="fas fa-clipboard-list fpms-icon-gap" aria-hidden="true"></i>Tally sheet</a>
            }
            @if (!isNew && h?.lotCode && can('Farm.Reports')) {
                <a class="fpms-button fpms-button-secondary fpms-icon-gap" [routerLink]="['/app/reports/trace/lot', h.lotCode]" [queryParams]="{ from: 'harvests' }"><i class="fas fa-project-diagram fpms-icon-gap"></i>Trace this lot</a>
            }
        </fpms-page-header>
        <section class="fpms-page">
            <div class="fpms-page-inner fpms-narrow">
                @if (loading) {
                    <fpms-loading></fpms-loading>
                } @else if (isNew && !batches.length) {
                    <div class="fpms-panel"><div class="fpms-panel-body"><fpms-empty text="No batch can take a harvest. Harvests are recorded for Stocked batches, or Failed batches as a salvage harvest." icon="fas fa-shrimp"></fpms-empty></div></div>
                } @else {
                    @if (!isNew && h) {
                        <!-- DEC-158: the harvest at a glance, then its sales. A sale is added here, from the harvest it sells. -->
                        <div class="fpms-stat-strip" aria-label="Harvest summary">
                            <div class="fpms-stat-card">
                                <div class="fpms-stat-head"><span class="fpms-stat-label">Harvest type</span><span class="fpms-stat-icon is-orange"><i class="fas fa-shrimp" aria-hidden="true"></i></span></div>
                                <div class="fpms-stat-value">{{ h.harvestType | label: L.HarvestTypes }}</div>
                                <div class="fpms-stat-sub">{{ h.harvestedAtUtc | farmDate }}{{ h.lotCode ? ' · lot ' + h.lotCode : '' }}</div>
                            </div>
                            <div class="fpms-stat-card">
                                <div class="fpms-stat-head"><span class="fpms-stat-label">Total harvested</span><span class="fpms-stat-icon is-blue"><i class="fas fa-weight-hanging" aria-hidden="true"></i></span></div>
                                <div class="fpms-stat-value">{{ h.totalKg | harvestWeight }}</div>
                                <div class="fpms-stat-sub">{{ h.crates?.length ? h.crates.length + ' crates on the tally' : 'Total weighed' }}</div>
                            </div>
                            <div class="fpms-stat-card">
                                <div class="fpms-stat-head"><span class="fpms-stat-label">ABW</span><span class="fpms-stat-icon"><i class="fas fa-ruler" aria-hidden="true"></i></span></div>
                                <div class="fpms-stat-value">{{ h.abwG ? (h.abwG | num: 2) + ' g' : '—' }}</div>
                                <div class="fpms-stat-sub">{{ h.abwG ? 'About ' + (1000 / h.abwG | num: 0) + ' pcs per kg' : 'No harvest sample' }}</div>
                            </div>
                            <div class="fpms-stat-card">
                                <div class="fpms-stat-head">
                                    <span class="fpms-stat-label">Unsold</span>
                                    <span class="fpms-stat-icon" [class.is-green]="h.saleStatus === 3" [class.is-amber]="h.saleStatus !== 3"><i class="fas" [class.fa-check]="h.saleStatus === 3" [class.fa-hourglass-half]="h.saleStatus !== 3" aria-hidden="true"></i></span>
                                </div>
                                <div class="fpms-stat-value">{{ h.unaccountedKg | num: 2 }} kg</div>
                                <div class="fpms-stat-sub">
                                    {{ h.saleStatus | label: L.HarvestSaleStatuses }}
                                    @if (h.followUpOn) { · <span [class.fpms-danger]="h.followUpDue">follow up {{ h.followUpDue ? 'since' : 'by' }} {{ h.followUpOn | farmDate }}</span> }
                                </div>
                            </div>
                        </div>

                        <section class="fpms-panel fpms-table-card" aria-labelledby="sales-h">
                            <div class="fpms-table-card-head">
                                <h2 id="sales-h" class="fpms-table-card-title">Sales</h2>
                                @if (can('Farm.Sales') && h.unaccountedKg > 0) {
                                    <a class="fpms-button fpms-button-primary fpms-button-compact fpms-table-card-action" routerLink="/app/sales/new" [queryParams]="{ harvestId: h.id }"><i class="fas fa-plus fpms-icon-gap" aria-hidden="true"></i>Add sale</a>
                                }
                                <p class="fpms-table-card-sub">Sold {{ h.soldKg | num: 2 }} kg{{ h.notSoldKg > 0 ? ', not sold ' + (h.notSoldKg | number: '1.0-2') + ' kg' : '' }} of {{ h.totalKg | num: 2 }} kg.</p>
                            </div>
                            <div class="fpms-table-card-body">
                                @if (!can('Farm.Sales')) {
                                    <p class="fpms-muted fpms-no-bottom">Sales are recorded by the Farm Owner.</p>
                                } @else if (sales() === null) {
                                    <fpms-loading></fpms-loading>
                                } @else if (!sales()!.length) {
                                    <fpms-empty [text]="h.unaccountedKg > 0 ? 'No sale from this harvest yet. Add one when shrimp are sold.' : 'No sale from this harvest.'" icon="fas fa-receipt"></fpms-empty>
                                } @else {
                                    <div class="fpms-table-scroll">
                                        <table class="fpms-data-table fpms-table-compact fpms-table-hover fpms-no-bottom fpms-table-cards">
                                            <thead><tr><th scope="col">Date · receipt</th><th scope="col">Customer</th><th scope="col" class="fpms-align-end">Kg</th><th scope="col" class="fpms-align-end">Amount</th><th scope="col">Payment</th></tr></thead>
                                            <tbody>
                                                @for (s of sales(); track s.id) {
                                                    <tr [fpmsRowNavigation]="['/app/sales', s.id]" [fpmsRowNavigationLabel]="'Open dispatch receipt ' + s.dispatchReceiptNo">
                                                        <td class="fpms-nowrap"><a [routerLink]="['/app/sales', s.id]">{{ s.saleDate | farmDate }}</a><div class="fpms-muted">{{ s.dispatchReceiptNo }}</div></td>
                                                        <td data-label="Customer">{{ s.customerName }}</td>
                                                        <td class="fpms-align-end" data-label="Kg">{{ s.totalKg | num: 2 }}</td>
                                                        <td class="fpms-align-end" data-label="Amount">{{ s.total | php }}</td>
                                                        <td data-label="Payment"><span class="fpms-badge-stack"><fpms-badge [text]="s.paymentStatus | label: L.PaymentStatuses"></fpms-badge>@if (s.isOverdue) { <fpms-badge text="Overdue" tone="danger"></fpms-badge> }</span></td>
                                                    </tr>
                                                }
                                            </tbody>
                                        </table>
                                    </div>
                                }
                                @if (h.disposals?.length) {
                                    <p class="fpms-small fpms-muted fpms-no-bottom">
                                        Not sold:
                                        @for (d of h.disposals; track $index) { {{ $index ? '; ' : '' }}{{ d.kg | num: 2 }} kg {{ (d.reason | label: L.DisposalReasons).toLowerCase() }} }
                                    </p>
                                }
                                @if (h.crates?.length) {
                                    <p class="fpms-small fpms-muted fpms-no-bottom">{{ h.crates.length }} crates on the tally: {{ dispatchedCrates() }} on a dispatch receipt, {{ h.crates.length - dispatchedCrates() }} on none.</p>
                                }
                            </div>
                        </section>
                    }
                    @if (readOnly) {
                        <div class="fpms-alert fpms-alert-neutral fpms-small"><i class="fas fa-lock fpms-icon-gap"></i>{{ batch?.isReadOnly ? 'The batch is Closed; this harvest is read-only.' : 'You can only edit harvests you recorded.' }}</div>
                    }
                    @if (!isNew && h) {
                        <fpms-entry-check [record]="3" [recordId]="h.id" [version]="checkVersion" [canCorrect]="!readOnly" (correct)="focusForm()"></fpms-entry-check>
                    }
                    @if (restoredAt) {
                        <div class="fpms-alert fpms-alert-info fpms-flex fpms-align-center-items" role="status">
                            <i class="fas fa-history fpms-icon-gap"></i>
                            <span class="fpms-margin-auto-end">Your unsaved harvest from {{ restoredAt | farmDateTime }} was restored.</span>
                            <button type="button" class="fpms-button fpms-button-compact fpms-button-secondary" (click)="discardDraft()">Discard draft</button>
                        </div>
                    }
                    @if (batch?.earliestSafeHarvestDate && isNew) {
                        <div class="fpms-alert fpms-alert-warning fpms-small"><i class="fas fa-prescription-bottle-alt fpms-icon-gap"></i>Earliest safe harvest date from treatment withdrawal periods: <strong>{{ batch.earliestSafeHarvestDate | farmDate }}</strong>.</div>
                    }
                    <!-- One panel (DEC-107): the harvest's parts are sections of it, with Save as its footer. -->
                    <!-- DEC-229: on a phone the form is four steps; everything stays one form, so the review and the checks are unchanged. -->
                    @if (stepped()) {
                        <ol id="harvest-steps" class="fpms-steps fpms-stepper fpms-space-bottom-4" aria-label="Progress">
                            @for (s of stepNames; track $index) {
                                <li [class.active]="step() === $index" [class.done]="step() > $index" [attr.aria-current]="step() === $index ? 'step' : null">
                                    <span class="n">
                                        @if (step() > $index) { <i class="fas fa-check" aria-hidden="true"></i><span class="fpms-visually-hidden">Done:</span> } @else { {{ $index + 1 }} }
                                    </span>
                                    <span class="t">{{ s }}</span>
                                </li>
                            }
                        </ol>
                    }
                    <form #f="ngForm" class="fpms-form-stack" (ngSubmit)="save()" fpmsReview="harvest" [fpmsReviewNew]="isNew" [fpmsReviewFigures]="reviewFigures" novalidate>
                        <fieldset [disabled]="readOnly">
                            <div class="fpms-panel" id="hs-0" data-review-section="Harvest" [class.off-step]="offStep(0)">
                                <div class="fpms-panel-body">
                                    <div class="fpms-grid-row">
                                        <div class="fpms-field fpms-col-md-8">
                                            <label for="b">Batch <span class="fpms-danger">*</span></label>
                                            <fpms-select inputId="b" name="batchId" [(ngModel)]="m.batchId" (ngModelChange)="onBatch()" required [disabled]="!isNew" placeholder="Choose a batch" [options]="batches | options: batchLabel : { hint: batchHint }" />
                                        </div>
                                        <div class="fpms-field fpms-col-md-4">
                                            <span class="fpms-group-label" id="ht-l">Harvest type <span class="fpms-danger">*</span></span>
                                            <div class="fpms-radio-row" role="radiogroup" aria-labelledby="ht-l">
                                                @for (o of Options.harvestType; track o.value) {
                                                    <div class="fpms-check fpms-check-radio fpms-check-inline">
                                                        <input type="radio" class="fpms-check-input" [id]="'ht' + o.value" name="harvestType" [value]="o.value" [(ngModel)]="m.harvestType" (ngModelChange)="keepDraft()" />
                                                        <label class="fpms-check-label" [for]="'ht' + o.value">{{ o.label }}</label>
                                                    </div>
                                                }
                                            </div>
                                            <small class="fpms-help fpms-muted">
                                                @if (m.harvestType === 2) {
                                                    The last harvest: the batch becomes Harvested. No harvest or log can be dated after it. You are asked whether any shrimp are left when you save.
                                                } @else if (m.harvestType === 3) {
                                                    Emergency Harvest: record why it is urgent and whether shrimp remain. The batch becomes Harvested only when no shrimp remain.
                                                } @else {
                                                    Some shrimp stay in the pond.
                                                }
                                            </small>
                                        </div>
                                    </div>
                                    @if (m.harvestType === 3) {
                                        <div class="fpms-grid-row">
                                            <div class="fpms-field fpms-col-md-4">
                                                <label for="er">Emergency harvest reason <span class="fpms-danger">*</span></label>
                                                <select id="er" class="fpms-control" name="emergencyReason" [(ngModel)]="m.emergencyReason" (ngModelChange)="keepDraft()" required>
                                                    <option [ngValue]="null">Choose a reason</option>
                                                    @for (o of Options.emergencyReason; track o.value) {
                                                        <option [ngValue]="o.value">{{ o.label }}</option>
                                                    }
                                                </select>
                                            </div>
                                            <div class="fpms-field fpms-col-md-4">
                                                <span class="fpms-group-label" id="sl-l">Shrimp left in the pond? <span class="fpms-danger">*</span></span>
                                                <div class="fpms-radio-row" role="radiogroup" aria-labelledby="sl-l">
                                                    <div class="fpms-check fpms-check-radio fpms-check-inline">
                                                        <input type="radio" class="fpms-check-input" id="sl1" name="shrimpLeft" [value]="true" [(ngModel)]="m.shrimpLeft" (ngModelChange)="keepDraft()" required />
                                                        <label class="fpms-check-label" for="sl1">Yes</label>
                                                    </div>
                                                    <div class="fpms-check fpms-check-radio fpms-check-inline">
                                                        <input type="radio" class="fpms-check-input" id="sl0" name="shrimpLeft" [value]="false" [(ngModel)]="m.shrimpLeft" (ngModelChange)="keepDraft()" required />
                                                        <label class="fpms-check-label" for="sl0">No</label>
                                                    </div>
                                                </div>
                                                <small class="fpms-help fpms-muted">
                                                    {{ m.shrimpLeft === false ? 'No shrimp left: the batch becomes Harvested and no harvest or log can be dated after it.' : 'The batch stays active.' }}
                                                </small>
                                            </div>
                                            <div class="fpms-field fpms-col-md-4">
                                                <label for="en">Short explanation @if (m.emergencyReason === 5) { <span class="fpms-danger">*</span> }</label>
                                                <input id="en" type="text" class="fpms-control" name="emergencyNote" [(ngModel)]="m.emergencyNote" (ngModelChange)="keepDraft()" maxlength="300" [required]="m.emergencyReason === 5" />
                                            </div>
                                        </div>
                                    }
                                    <div class="fpms-grid-row">
                                        <div class="fpms-field fpms-col-md-8">
                                            <label for="customer">Customer</label>
                                            <fpms-select inputId="customer" name="customerId" [(ngModel)]="m.customerId" (ngModelChange)="onCustomer()" [options]="customers | options: pickCustomerName : { lead: [{ value: '', label: 'Not one customer / not decided' }], disabled: customerOff } : h?.customerId" />
                                        </div>
                                        <div class="fpms-field fpms-col-md-4">
                                            <label for="dr">Delivery receipt no.</label>
                                            <input id="dr" type="text" class="fpms-control" name="deliveryReceiptNo" [(ngModel)]="m.deliveryReceiptNo" (ngModelChange)="keepDraft()" maxlength="30" placeholder="e.g. 5589" autocomplete="off" />
                                            <small class="fpms-help fpms-muted">The number printed on the paper receipt, so the two can be matched.</small>
                                        </div>
                                    </div>
                                    <!-- DEC-229: when the harvest started and ended. An end earlier than the start is the next morning. -->
                                    <div class="fpms-grid-row">
                                        <div class="fpms-field fpms-col-md-4">
                                            <label for="at">Date and time started <span class="fpms-danger">*</span></label>
                                            <input id="at" type="datetime-local" class="fpms-control" name="harvestedAt" [(ngModel)]="m.harvestedAt" (ngModelChange)="keepDraft()" required [min]="stockedMin()" [max]="nowInput" />
                                        </div>
                                        <div class="fpms-field fpms-col-md-4">
                                            <label for="et">Time ended</label>
                                            <input id="et" type="time" class="fpms-control" name="endedTime" [(ngModel)]="m.endedTime" (ngModelChange)="keepDraft()" [attr.aria-describedby]="'et-h'" />
                                            @let ended = endedAt();
                                            <small id="et-h" class="fpms-help" [class.fpms-muted]="!endedLate()" [class.fpms-danger]="endedLate()">
                                                @if (endedLate()) {
                                                    <i class="fas fa-exclamation-circle fpms-icon-gap" aria-hidden="true"></i>That is later than now. Check the time, or leave it blank until the harvest ends.
                                                } @else if (ended && endsNextDay()) {
                                                    Ended the next day, {{ ended.substring(0, 10) | farmDate }}, after {{ durationText() }}.
                                                } @else if (ended) {
                                                    Took {{ durationText() }}.
                                                } @else {
                                                    Optional. A time before the start means the next day.
                                                }
                                            </small>
                                        </div>
                                    </div>
                                    @if (crewOptions.length) {
                                        <div class="fpms-field" data-review-row="Harvest crew" [attr.data-review-text]="crewText()">
                                            <span class="fpms-group-label" id="crew-l">Harvest crew</span>
                                            <div class="tw:flex tw:flex-wrap tw:gap-2" role="group" aria-labelledby="crew-l">
                                                @for (u of crewOptions; track u.id) {
                                                    <button type="button" class="fpms-chip" [attr.aria-pressed]="onCrew(u.id)" (click)="toggleCrew(u.id)">
                                                        @if (onCrew(u.id)) { <i class="fas fa-check" aria-hidden="true"></i> }
                                                        {{ u.name }}
                                                    </button>
                                                }
                                            </div>
                                            <small class="fpms-help fpms-muted">Tap the people who worked the harvest. {{ m.crewUserIds?.length ? m.crewUserIds.length + ' chosen.' : 'No one chosen yet.' }}</small>
                                        </div>
                                    }
                                </div>
                            </div>
                            <!-- DEC-192: crates first. The number of crates makes the rows, each at the usual kg; change the ones that differ. -->
                            <div class="fpms-panel" id="hs-1" [class.off-step]="offStep(1)">
                                <div class="fpms-panel-head"><h3 class="fpms-panel-title">Weight</h3></div>
                                <div class="fpms-panel-body">
                                    <div class="fpms-field">
                                        <span class="fpms-group-label" id="wm-l">How it was weighed</span>
                                        <div class="fpms-radio-row" role="radiogroup" aria-labelledby="wm-l">
                                            <div class="fpms-check fpms-check-radio fpms-check-inline">
                                                <input type="radio" class="fpms-check-input" id="wm0" name="weighByTotal" [value]="false" [(ngModel)]="m.weighByTotal" (ngModelChange)="onWeighMode()" />
                                                <label class="fpms-check-label" for="wm0">By container</label>
                                            </div>
                                            <div class="fpms-check fpms-check-radio fpms-check-inline">
                                                <input type="radio" class="fpms-check-input" id="wm1" name="weighByTotal" [value]="true" [(ngModel)]="m.weighByTotal" (ngModelChange)="onWeighMode()" />
                                                <label class="fpms-check-label" for="wm1">Total weight only</label>
                                            </div>
                                        </div>
                                    </div>
                                    <div class="fpms-grid-row">
                                        <div class="fpms-field fpms-col-md-4" data-review-skip>
                                            <label for="bulkC">Container</label>
                                            <select id="bulkC" class="fpms-control" name="bulkC" [(ngModel)]="bulk.containerTypeId" (ngModelChange)="onBulkContainer()" [ngModelOptions]="{ standalone: true }">
                                                <option value="">Container (no type)</option>
                                                @for (t of usableContainers(); track t.id) { <option [value]="t.id">{{ t.name }}</option> }
                                            </select>
                                            @if (canManageContainers) { <small class="fpms-help fpms-muted"><a routerLink="/app/farm/settings/harvest-containers">Harvest containers</a> set each one's usual kg and empty weight.</small> }
                                        </div>
                                        <div class="fpms-field fpms-col-md-4" data-review-skip>
                                            <label for="bulkKg">{{ bulkTare() > 0 ? 'Scale kg per container (with the container)' : 'Kg per container' }}</label>
                                            <input id="bulkKg" type="number" min="0.001" step="0.001" class="fpms-control" name="bulkKg" [(ngModel)]="bulk.kg" (ngModelChange)="applyPlan()" [ngModelOptions]="{ standalone: true }" />
                                            <small class="fpms-help fpms-muted">{{ m.weighByTotal ? 'How much one full container holds.' : 'The usual reading. Containers you have not changed follow it.' }}</small>
                                        </div>
                                        @if (m.weighByTotal) {
                                            <div class="fpms-field fpms-col-md-4">
                                                <label for="kg">Total weight ({{ totalUnit }}) <span class="fpms-danger">*</span></label>
                                                <!-- DEC-195: entered in the farm's unit, or the other one for this harvest; always saved in kg. -->
                                                <div class="fpms-input-group">
                                                    <input id="kg" type="number" min="0.001" step="0.001" inputmode="decimal" class="fpms-control" name="totalKg" [ngModel]="totalShown()" (ngModelChange)="setTotal($event)" required />
                                                    <div class="fpms-input-group-append">
                                                        <button type="button" class="fpms-button fpms-button-outline" (click)="toggleTotalUnit()" [attr.aria-label]="totalUnit === 't' ? 'Tonnes. Switch to kg' : 'Kg. Switch to tonnes'" title="Switch between kg and tonnes">{{ totalUnit }}</button>
                                                    </div>
                                                </div>
                                                <small class="fpms-help fpms-muted">Weight of all the shrimp harvested.@if (totalUnit === 't' && m.totalKg > 0) { That is {{ m.totalKg | num: 3 : true }} kg.}</small>
                                            </div>
                                        } @else {
                                            <div class="fpms-field fpms-col-md-4" data-review-row="Containers" [attr.data-review-text]="containerSummary()">
                                                <label for="crateN">Number of containers <span class="fpms-danger">*</span></label>
                                                <input id="crateN" type="number" inputmode="numeric" min="1" [max]="maxCrates" step="1" class="fpms-control" name="crateN" [ngModel]="m.crates.length || null" (ngModelChange)="setCrateCount($event)" [ngModelOptions]="{ standalone: true }" />
                                                <small class="fpms-help fpms-muted">{{ hasCrates() ? 'One row per container below. Change the weight of any container that differs.' : 'Enter it to make one row per container.' }}</small>
                                            </div>
                                        }
                                    </div>
                                    @if (m.weighByTotal) {
                                        <!-- DEC-193: the total is tallied into full containers and one part-full container. -->
                                        @let tt = totalTally();
                                        <div class="fpms-grid-row fpms-space-top-3">
                                            <div class="fpms-field fpms-col-md-4">
                                                <label for="bx">Number of containers</label>
                                                <input id="bx" type="number" min="0" step="1" class="fpms-control" name="boxes" [(ngModel)]="m.boxes" (ngModelChange)="onBoxes()" />
                                                <small class="fpms-help fpms-muted">{{ tt && m.boxesAuto ? 'Worked out from the total and the kg per container. Change it if you counted a different number.' : 'How many containers the shrimp filled.' }}</small>
                                            </div>
                                            @if (tt) {
                                                <div class="fpms-field fpms-col-md-8" role="status">
                                                    <span class="fpms-group-label">Estimated tally</span>
                                                    <p class="fpms-space-bottom-2">
                                                        @if (tt.full) { {{ tt.full }} × {{ tt.per | num: 3 }} kg }
                                                        @if (tt.full && tt.rest) { and }
                                                        @if (tt.rest) { 1 × {{ tt.rest | num: 3 }} kg }
                                                        = {{ m.totalKg | num: 3 }} kg in {{ tt.count }} {{ tt.count === 1 ? 'container' : 'containers' }}
                                                    </p>
                                                    <button type="button" class="fpms-button fpms-button-compact fpms-button-secondary" (click)="fillFromTotal()" [disabled]="tt.count > maxCrates"><i class="fas fa-th-list fpms-icon-gap" aria-hidden="true"></i>Fill in each container</button>
                                                    <small class="fpms-help fpms-muted">Makes one row per container with these weights, to change any that differ.</small>
                                                </div>
                                            }
                                        </div>
                                    } @else {
                                        @if (hasCrates()) {
                                            <div class="fpms-table-scroll tally-scroll fpms-space-top-3 fpms-space-bottom-2" data-review-skip [class.tally-long]="m.crates.length > 12">
                                                <table class="fpms-data-table fpms-table-compact fpms-table-hover fpms-no-bottom tally-table" [class.is-mixed]="mixedContainers()">
                                                    <thead>
                                                        <tr>
                                                            <th scope="col" class="fpms-align-end">#</th>
                                                            @if (showCrateType()) { <th scope="col" class="tally-type">Container</th> }
                                                            <th scope="col" class="fpms-align-end">{{ crateTare() > 0 ? 'Gross (kg)' : 'Kg' }}</th>
                                                            @if (crateTare() > 0) {
                                                                <th scope="col" class="fpms-align-end">Tare (kg)</th>
                                                                <th scope="col" class="fpms-align-end">Net shrimp (kg)</th>
                                                            }
                                                            <th scope="col" class="fpms-align-end">Running total</th>
                                                            <th scope="col" class="fpms-align-end"><span class="fpms-visually-hidden">Remove</span></th>
                                                        </tr>
                                                    </thead>
                                                    <tbody>
                                                        @for (c of m.crates; track $index; let i = $index) {
                                                            <tr [class.fpms-row-danger]="c.kg > 0 && netOf(c) <= 0">
                                                                <td class="fpms-align-end fpms-muted align-middle">{{ i + 1 }}</td>
                                                                @if (showCrateType()) {
                                                                    <td class="tally-type">
                                                                        <select class="custom-select custom-select-sm" [name]="'ct' + i" [(ngModel)]="c.containerTypeId" (ngModelChange)="setCrateType(c)" [attr.aria-label]="'Type of container ' + (i + 1)">
                                                                            <option value="">Container (no type)</option>
                                                                            @if (c.containerTypeId && !containerKnown(c.containerTypeId)) { <option [value]="c.containerTypeId">{{ c.containerName }}</option> }
                                                                            @for (t of usableContainers(); track t.id) { <option [value]="t.id">{{ t.name }}</option> }
                                                                        </select>
                                                                    </td>
                                                                }
                                                                <td class="tally-kg">
                                                                    <input [id]="'cr' + i" type="number" inputmode="decimal" min="0.001" step="0.001" class="fpms-control fpms-control-compact fpms-align-end" [name]="'cr' + i" [(ngModel)]="c.kg" (ngModelChange)="syncCrates()" (keydown.enter)="nextCrate($event, i)" required [attr.aria-label]="'Kg of container ' + (i + 1)" />
                                                                </td>
                                                                @if (crateTare() > 0) {
                                                                    <td class="fpms-align-end fpms-muted align-middle">{{ c.tareKg > 0 ? '− ' + (c.tareKg | num: 3) : '' }}</td>
                                                                    <td class="fpms-align-end align-middle" [class.fpms-danger]="c.kg > 0 && netOf(c) <= 0">{{ c.kg > 0 ? (netOf(c) | num: 3) : '' }}</td>
                                                                }
                                                                <td class="fpms-align-end fpms-muted align-middle">{{ runningKg(i) | num: 3 }}</td>
                                                                <td class="fpms-align-end">
                                                                    <button type="button" class="fpms-button fpms-button-compact fpms-button-link fpms-danger" (click)="removeCrate(i)" [attr.aria-label]="'Remove container ' + (i + 1)"><i class="fas fa-times"></i></button>
                                                                </td>
                                                            </tr>
                                                        }
                                                    </tbody>
                                                    <tfoot>
                                                        <tr class="fpms-weight-bold">
                                                            <td class="fpms-align-end">{{ m.crates.length }}</td>
                                                            @if (showCrateType()) { <td class="tally-type"></td> }
                                                            <td class="fpms-align-end">{{ m.crates.length === 1 ? 'container' : 'containers' }}{{ crateTare() > 0 ? ' · ' + (scaleTotalKg() | num: 3) + ' kg on the scale' : '' }}</td>
                                                            @if (crateTare() > 0) {
                                                                <td class="fpms-align-end fpms-muted">− {{ crateTare() | num: 3 }}</td>
                                                                <td class="fpms-align-end">{{ crateKg() | num: 3 }}</td>
                                                            }
                                                            <td class="fpms-align-end">{{ crateKg() | num: 3 }} kg</td>
                                                            <td></td>
                                                        </tr>
                                                    </tfoot>
                                                </table>
                                            </div>
                                            <p class="fpms-small fpms-muted fpms-space-bottom-2">Press Enter after each weight to go to the next container; on the last one, Enter adds another of the same kind. A container's empty weight is subtracted when it has one.</p>
                                        }
                                        @if (hasCrates()) {
                                            <button type="button" class="fpms-button fpms-button-compact fpms-button-secondary" (click)="addOneCrate()" [disabled]="m.crates.length >= maxCrates"><i class="fas fa-plus fpms-icon-gap" aria-hidden="true"></i>Add container</button>
                                        }
                                    }
                                    <!-- DEC-229: the totals so far, as the tally is written. -->
                                    @let t = liveTotals();
                                    <div class="fpms-stat-strip tw:mt-4 tw:mb-0" aria-label="Harvest so far" data-review-skip>
                                        <div class="fpms-stat-card">
                                            <span class="fpms-stat-label">Total weight</span>
                                            <div class="fpms-stat-value">{{ t.kg > 0 ? (t.kg | num: 2) + ' kg' : '—' }}</div>
                                            <div class="fpms-stat-sub">{{ m.weighByTotal ? 'As weighed' : 'Net, from the tally' }}</div>
                                        </div>
                                        <div class="fpms-stat-card">
                                            <span class="fpms-stat-label">Containers</span>
                                            <div class="fpms-stat-value">{{ t.count > 0 ? (t.count | num: 0) : '—' }}</div>
                                            <div class="fpms-stat-sub">{{ t.count > 0 ? 'Weighed' : 'None weighed yet' }}</div>
                                        </div>
                                        <div class="fpms-stat-card">
                                            <span class="fpms-stat-label">Average per container</span>
                                            <div class="fpms-stat-value">{{ t.avg != null ? (t.avg | num: 2) + ' kg' : '—' }}</div>
                                            <div class="fpms-stat-sub">{{ t.avg != null ? 'Total ÷ containers' : 'Needs a total and a count' }}</div>
                                        </div>
                                        <div class="fpms-stat-card">
                                            <span class="fpms-stat-label">Estimated pieces</span>
                                            <div class="fpms-stat-value">{{ t.pieces != null ? (t.pieces | num: 0) : '—' }}</div>
                                            <div class="fpms-stat-sub">{{ t.pieces != null ? 'From the ABW of ' + (m.abwG | num: 2) + ' g' : 'Weigh a size sample to estimate' }}</div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                            <div class="fpms-panel" id="hs-2" [class.off-step]="offStep(2)">
                                <div class="fpms-panel-head"><h3 class="fpms-panel-title">Size</h3></div>
                                <div class="fpms-panel-body">
                                    <div class="fpms-grid-row">
                                        <div class="fpms-field fpms-col-md-4">
                                            <label for="sw">Sample weight (kg) <span class="fpms-danger">*</span></label>
                                            <input id="sw" type="number" inputmode="decimal" min="0.001" step="0.001" class="fpms-control" name="abwSampleKg" [(ngModel)]="m.abwSampleKg" (ngModelChange)="onSample()" required placeholder="e.g. 5" />
                                            <small class="fpms-help fpms-muted">The sample the customer asked for, such as 5 kg.</small>
                                        </div>
                                        <div class="fpms-field fpms-col-md-4">
                                            <label for="sp">Pieces in the sample <span class="fpms-danger">*</span></label>
                                            <input id="sp" type="number" min="1" step="1" class="fpms-control" name="abwSamplePieces" [(ngModel)]="m.abwSamplePieces" (ngModelChange)="onSample()" required placeholder="e.g. 414" />
                                            @if (sampleHalf()) { <small class="fpms-help fpms-danger">Enter both the weight and the pieces.</small> }
                                        </div>
                                        <div class="fpms-field fpms-col-md-4">
                                            <label for="abw">ABW (g)</label>
                                            <input id="abw" type="number" min="0.01" max="60" step="0.01" class="fpms-control" name="abwG" [(ngModel)]="m.abwG" (ngModelChange)="keepDraft()" readonly />
                                            @if (sampleComplete()) {
                                                <small class="fpms-help fpms-muted">Worked out: {{ m.abwSampleKg | num: 3 }} kg × 1,000 ÷ {{ m.abwSamplePieces | num: 0 }} pieces</small>
                                            } @else {
                                                <small class="fpms-help fpms-muted">Average body weight, worked out from the sample weight and pieces.</small>
                                            }
                                        </div>
                                    </div>
                                    <div class="fpms-field" role="status">
                                        <span class="fpms-block">Estimated pieces</span>
                                        @let pieces = piecesEstimate();
                                        <strong>{{ pieces == null ? '—' : (pieces | num: 0) }}</strong>
                                        <small class="fpms-help fpms-muted">
                                            @if (pieces == null) {
                                                Worked out from the total weight and the ABW.
                                            } @else if (m.finalCount != null && m.finalCount !== '') {
                                                Estimate only. Your counted {{ m.finalCount | num: 0 }} pieces are used instead.
                                            } @else {
                                                About this many shrimp, worked out from the weight. It is not a physical count.
                                            }
                                        </small>
                                    </div>
                                    <details #moreHarvest class="fpms-fold" [open]="moreHarvest.open || hasHarvestExtras()">
                                        <summary>More details <span class="fpms-fold-hint">counted shrimp</span></summary>
                                        <div class="fpms-grid-row">
                                            <div class="fpms-field fpms-col-md-4">
                                                <label for="fc">Total shrimp counted (pcs)</label>
                                                <input id="fc" type="number" min="0" step="1" class="fpms-control" name="finalCount" [(ngModel)]="m.finalCount" (ngModelChange)="keepDraft()" placeholder="only if you counted them all" />
                                                <small class="fpms-help fpms-muted">Leave empty to use the estimate from the ABW. A real count replaces the estimate.</small>
                                            </div>
                                        </div>
                                        @if (m.harvestType === 1 && m.abwG > 0) {
                                            <div class="fpms-field fpms-space-top-2 fpms-space-bottom-3">
                                                <div class="fpms-check fpms-check-box">
                                                    <input type="checkbox" class="fpms-check-input" id="useHarvestAbwForBiomass" name="useHarvestAbwForBiomass" [(ngModel)]="m.useHarvestAbwForBiomass" (ngModelChange)="keepDraft()" />
                                                    <label class="fpms-check-label" for="useHarvestAbwForBiomass">Use this harvest ABW for the pond's remaining-biomass estimate</label>
                                                </div>
                                                <small class="fpms-help fpms-muted">Yes is selected by default. Clear it if the shrimp harvested may be larger than those left in the pond. A later growth sample will replace this ABW basis.</small>
                                            </div>
                                        }
                                    </details>
                                </div>
                            </div>
                            <div class="fpms-panel" id="hs-3" [class.off-step]="offStep(3)">
                                <div class="fpms-panel-head"><h3 class="fpms-panel-title">Record what was not sold (optional)</h3></div>
                                <div class="fpms-panel-body">
                                    <p class="fpms-small fpms-muted">Use this only for shrimp that will no longer be sold: staff or home use, given away, spoiled, or lost. Shrimp kept for a later sale stay in the unsold balance and remain available to sell. You can record their outcome later without changing the original harvest.</p>
                                    @if (isNew || h?.unaccountedKg > 0) {
                                        <div class="fpms-grid-row">
                                            <div class="fpms-field fpms-col-md-4">
                                                <label for="fu">Follow up unsold shrimp on</label>
                                                <input id="fu" type="date" class="fpms-control" name="followUpOn" [(ngModel)]="m.followUpOn" (ngModelChange)="keepDraft()" [min]="(m.harvestedAt || '').substring(0, 10)" />
                                                <small class="fpms-help fpms-muted">
                                                    Leave empty to use the farm's follow-up days (Farm settings).
                                                    @if (!isNew && h?.followUpOn) { Now: {{ h.followUpOn | farmDate }}{{ h.followUpDue ? ', due' : '' }}. }
                                                </small>
                                            </div>
                                        </div>
                                    }
                                    @if (isNew) {
                                        @for (d of m.disposals; track $index) {
                                            <div class="fpms-grid-row fpms-align-end-items">
                                                <div class="fpms-field fpms-col-4">
                                                    <label class="fpms-small" [for]="'dk' + $index">Kg</label>
                                                    <input [id]="'dk' + $index" type="number" min="0.001" step="0.001" class="fpms-control fpms-control-compact" [name]="'dk' + $index" [(ngModel)]="d.kg" (ngModelChange)="keepDraft()" required />
                                                </div>
                                                <div class="fpms-field fpms-col-4">
                                                    <label class="fpms-small" [for]="'dr' + $index">Reason</label>
                                                    <select [id]="'dr' + $index" class="fpms-control fpms-control-compact" [name]="'dr' + $index" [(ngModel)]="d.reason" (ngModelChange)="keepDraft()">
                                                        @for (o of Options.disposalReason; track o.value) { <option [ngValue]="o.value">{{ o.label }}</option> }
                                                    </select>
                                                </div>
                                                <div class="fpms-field fpms-col-3">
                                                    <label class="fpms-small" [for]="'dn' + $index">Note</label>
                                                    <input [id]="'dn' + $index" class="fpms-control fpms-control-compact" [name]="'dn' + $index" [(ngModel)]="d.note" (ngModelChange)="keepDraft()" maxlength="300" />
                                                </div>
                                                <div class="fpms-field fpms-col-1">
                                                    <button type="button" class="fpms-button fpms-button-compact fpms-button-link fpms-danger fpms-padding-inline-0" (click)="m.disposals.splice($index, 1); keepDraft()" aria-label="Remove"><i class="fas fa-times"></i></button>
                                                </div>
                                            </div>
                                        }
                                        <button type="button" class="fpms-button fpms-button-compact fpms-button-secondary" (click)="m.disposals.push({ kg: null, reason: 1, note: '' }); keepDraft()"><i class="fas fa-plus fpms-icon-gap"></i>Add not-sold entry</button>
                                    } @else {
                                        @if (h.disposals?.length) {
                                            <div class="fpms-table-scroll fpms-space-bottom-3">
                                                <table class="fpms-data-table fpms-table-compact fpms-no-bottom">
                                                    <thead><tr><th>Recorded outcome</th><th>Note</th><th class="fpms-align-end">Kg</th><th>Recorded by</th><th>Recorded</th></tr></thead>
                                                    <tbody>
                                                        @for (d of h.disposals; track d.id) {
                                                            <tr>
                                                                <td>{{ L.DisposalReasons[d.reason] || 'Other' }}</td>
                                                                <td>{{ d.note || '—' }}</td>
                                                                <td class="fpms-align-end">{{ d.kg | num: 3 }}</td>
                                                                <td>{{ d.recordedBy || '—' }}</td>
                                                                <td>{{ d.creationTime | farmDateTime }}</td>
                                                            </tr>
                                                        }
                                                    </tbody>
                                                </table>
                                            </div>
                                        } @else {
                                            <p class="fpms-small fpms-muted">No not-sold outcomes have been recorded.</p>
                                        }
                                        @if (h.unaccountedKg > 0 && !readOnly) {
                                            <div class="fpms-grid-row fpms-align-end-items">
                                                <div class="fpms-field fpms-col-md-3">
                                                    <label for="newDisposalKg">Kg to record</label>
                                                    <input id="newDisposalKg" name="newDisposalKg" type="number" min="0.001" [max]="h.unaccountedKg" step="0.001" class="fpms-control" [(ngModel)]="disposalKg" />
                                                    <small class="fpms-help fpms-muted">Up to {{ h.unaccountedKg | num: 3 }} kg remains unaccounted for.</small>
                                                </div>
                                                <div class="fpms-field fpms-col-md-3">
                                                    <label for="newDisposalReason">Outcome</label>
                                                    <select id="newDisposalReason" name="newDisposalReason" class="fpms-control" [(ngModel)]="disposalReason">
                                                        @for (o of Options.disposalReason; track o.value) { <option [ngValue]="o.value">{{ o.label }}</option> }
                                                    </select>
                                                </div>
                                                <div class="fpms-field fpms-col-md-4">
                                                    <label for="newDisposalNote">Note (optional)</label>
                                                    <input id="newDisposalNote" name="newDisposalNote" class="fpms-control" [(ngModel)]="disposalNote" maxlength="300" />
                                                </div>
                                                <div class="fpms-field fpms-col-md-2">
                                                    <button type="button" class="fpms-button fpms-button-primary fpms-button-block" (click)="recordDisposal()" [disabled]="!disposalKg || disposalKg <= 0 || disposalKg > h.unaccountedKg">Record outcome</button>
                                                </div>
                                            </div>
                                        }
                                    }
                                </div>
                            </div>
                        </fieldset>
                        @if (!isNew && h) {
                            <p class="fpms-small fpms-muted">
                                Recorded by {{ h.recordedBy }}, {{ h.creationTime | farmDateTime }} · {{ h.harvestedPieces | num: 0 }} pieces ·
                                sold {{ h.soldKg | num: 2 }} kg · not sold {{ h.notSoldKg | num: 2 }} kg
                                @if (h.unaccountedKg > 0) { · <span class="fpms-warning-text">{{ h.unaccountedKg | num: 2 }} kg available to sell · follow up {{ h.followUpDue ? 'was due' : 'by' }} {{ h.followUpOn | farmDate }}</span> }
                            </p>
                        }
                        @if (!readOnly) {
                                <div class="fpms-form-foot">
                                    @if (stepped() && step() < stepNames.length - 1) {
                                        <button type="button" class="fpms-button fpms-button-primary fpms-button-large" (click)="nextStep()">Next: {{ stepNames[step() + 1] }}</button>
                                    } @else {
                                        <button type="submit" class="fpms-button fpms-button-primary fpms-button-large" [disabled]="busy() || !f.form.valid || sampleHalf() || weightMissing() || endedLate()">{{ isNew ? 'Save harvest' : 'Save changes' }}</button>
                                    }
                                    @if (stepped() && step() > 0) {
                                        <button type="button" class="fpms-button fpms-button-secondary fpms-button-large" (click)="goStep(step() - 1)">Back</button>
                                    } @else {
                                        <a class="fpms-button fpms-button-secondary fpms-button-large" routerLink="/app/harvests">Cancel</a>
                                    }
                                    @if (!stepped() || step() === stepNames.length - 1) {
                                        <fpms-form-hint [form]="f"></fpms-form-hint>
                                    }
                                </div>
                        }
                    </form>
                }
            </div>
        </section>
    `,
    styles: [
        `
            .tally-table th {
                white-space: nowrap;
            }
            /* DEC-229: a phone step that is not the current one. Its fields stay in the form. */
            .off-step {
                display: none;
            }
            .tally-table td {
                vertical-align: middle;
            }
            .tally-table .tally-kg {
                width: 8rem;
                min-width: 6.5rem;
            }
            /* DEC-192: on a phone, one container for every crate is shown once, in the Container field above. */
            @media (max-width: 575.98px) {
                .tally-table:not(.is-mixed) .tally-type {
                    display: none;
                }
            }
            .tally-table tfoot td {
                border-top: 2px solid var(--fpms-line-strong);
            }
            .tally-long {
                max-height: 26rem;
                overflow-y: auto;
            }
            .tally-long thead th {
                position: sticky;
                top: 0;
                background: var(--fpms-surface);
                z-index: 1;
            }
            .tally-long tfoot td {
                position: sticky;
                bottom: 0;
                background: var(--fpms-surface);
            }
        `,
    ],
})
export class HarvestEntryComponent extends FpmsPage implements OnInit {
    /** Unsaved entries are kept as a browser draft, so leaving never needs to ask. */
    protected override keepsDrafts = true;
    loading = true;
    isNew = true;
    readOnly = false;
    /** DEC-188: bumped after a save so the harvest's checks load again. */
    checkVersion = 0;
    readonly maxCrates = 1000;
    /** DEC-192: the container and usual kg new crate rows take. */
    bulk: any = { containerTypeId: '', kg: null };
    private planApplied: any = { containerTypeId: '', kg: null };
    /** Active crate types (DEC-80); the default is picked first in the quick add. "" = a plain crate. */
    containers: any[] = [];
    customers: any[] = [];
    h: any = null;
    /** DEC-224: labels of the searchable pickers, as the options listed them. */
    readonly batchLabel = (x: any): string => `${x.pondCode} · ${x.letter ? 'Batch ' + x.letter : x.batchCode} (${this.L.BatchStatuses[x.status as keyof typeof this.L.BatchStatuses] ?? ''})`;
    readonly batchHint = (x: any): string => x.batchCode;
    readonly pickCustomerName = (b: any): string => b.name + (b.isActive ? '' : ' (removed)');
    readonly customerOff = (b: any): boolean => !b.isActive && b.id !== this.h?.customerId;
    batch: any = null;

    /** DEC-187: an entry cannot be dated before the batch was stocked (the server checks the same). */
    stockedMin(): string | null {
        const d = this.batch?.stockingDate;
        return d ? `${String(d).substring(0, 10)}T00:00` : null;
    }
    batches: any[] = [];
    m: any = {};
    restoredAt: string | null = null;
    disposalKg: number | null = null;
    disposalReason = 1;
    disposalNote = '';
    readonly nowInput = FarmTime.nowInput();
    /** DEC-229: active farm users who can be on the harvest crew, with any saved member no longer active. */
    crewOptions: { id: number; name: string }[] = [];
    private crewLoaded = false;
    readonly stepNames = ['Harvest details', 'Weight', 'Size', 'Not sold'];
    readonly step = signal(0);
    @ViewChild('f') private form?: NgForm;
    private readonly phoneQuery = matchMedia('(max-width: 767.98px)');
    private readonly phone = signal(this.phoneQuery.matches);
    /** DEC-229: on a phone an editable harvest is entered in steps; wider screens keep the one form. */
    readonly stepped = (): boolean => this.phone() && !this.readOnly && !this.loading;

    constructor() {
        super();
        const onChange = (e: MediaQueryListEvent) => this.phone.set(e.matches);
        this.phoneQuery.addEventListener('change', onChange);
        inject(DestroyRef).onDestroy(() => this.phoneQuery.removeEventListener('change', onChange));
    }

    offStep(i: number): boolean {
        return this.stepped() && this.step() !== i;
    }

    goStep(i: number): void {
        this.step.set(i);
        const top = document.getElementById('harvest-steps');
        top?.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    }

    /** Next checks the fields of this step only, and goes to the first one that needs attention. */
    nextStep(): void {
        const i = this.step();
        const panel = document.getElementById('hs-' + i);
        const bad = panel?.querySelector<HTMLElement>('.ng-invalid:not(form):not(fieldset)');
        let message: string | null = null;
        let field: HTMLElement | null = null;
        if (bad) {
            // Show the marks on this step's fields, as a save would.
            panel?.querySelectorAll<HTMLElement>('[name]').forEach((el) => this.form?.controls[el.getAttribute('name')!]?.markAsTouched());
            field = bad.matches('input, select, textarea') ? bad : bad.querySelector<HTMLElement>('input, select, textarea, button');
            message = 'Fill in the marked fields, then go on.';
        } else if (i === 0 && this.endedLate()) {
            field = document.getElementById('et');
            message = 'The time ended is later than now. Check it, or leave it blank.';
        } else if (i === 1 && this.weightMissing()) {
            field = panel?.querySelector<HTMLElement>('input:not([type=radio]):not(:disabled)') ?? null;
            message = this.m.weighByTotal ? 'Enter the total kg, then go on.' : 'Weigh at least one container, then go on.';
        } else if (i === 2 && this.sampleHalf()) {
            field = document.getElementById(this.m.abwSampleKg ? 'sp' : 'sw') ?? null;
            message = 'Enter both the sample weight and its pieces, or neither.';
        }
        if (message) {
            this.feedback.toast({ tone: 'info', text: 'Not done yet.', detail: message });
            field?.focus();
            return;
        }
        this.goStep(i + 1);
    }

    /** DEC-229: the end as a datetime-local value. A time before the start is the next day. */
    endedAt(): string | null {
        const start = this.m.harvestedAt as string;
        const time = this.m.endedTime as string;
        if (!start || !time) {
            return null;
        }
        const day = start.substring(0, 10);
        return time < start.substring(11, 16) ? `${FarmTime.addDays(day, 1)}T${time}` : `${day}T${time}`;
    }

    endsNextDay(): boolean {
        const e = this.endedAt();
        return !!e && e.substring(0, 10) !== String(this.m.harvestedAt).substring(0, 10);
    }

    endedLate(): boolean {
        const e = this.endedAt();
        return !!e && e > FarmTime.nowInput();
    }

    /** How long the harvest took, as "3 h 20 min". */
    durationText(): string {
        const e = this.endedAt();
        if (!e) {
            return '';
        }
        const mins = Math.round((new Date(e).getTime() - new Date(this.m.harvestedAt).getTime()) / 60000);
        const h = Math.floor(mins / 60), min = mins % 60;
        return h > 0 ? `${h} h${min ? ' ' + min + ' min' : ''}` : `${min} min`;
    }

    onCrew(id: number): boolean {
        return (this.m.crewUserIds ?? []).includes(id);
    }

    toggleCrew(id: number): void {
        const ids: number[] = this.m.crewUserIds ?? [];
        this.m.crewUserIds = ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id];
        this.keepDraft();
    }

    crewText(): string {
        const names = this.crewOptions.filter((u) => this.onCrew(u.id)).map((u) => u.name);
        return names.length ? names.join(', ') : 'None';
    }

    /** DEC-229: the totals so far. With a tally they come from the containers; weighed by total, from the total and count. */
    liveTotals(): { kg: number; count: number; avg: number | null; pieces: number | null } {
        const tally = !this.m.weighByTotal && this.hasCrates();
        const kg = tally ? this.crateKg() : Number(this.m.totalKg) || 0;
        const count = tally ? this.m.crates.filter((c: any) => Number(c.kg) > 0).length : Number(this.m.boxes) || 0;
        return { kg, count, avg: kg > 0 && count > 0 ? kg / count : null, pieces: kg > 0 ? estimatedPieces(kg, this.m.abwG) : null };
    }

    ngOnInit(): void {
        // Detail routes reuse this component when only the :id changes, so reload on every change.
        this.route.paramMap.subscribe(() => this.init());
    }

    private get draftKey(): string {
        return `harvest.${this.m.batchId}`;
    }

    async init(): Promise<void> {
        FormDrafts.purgeExpired();
        const id = this.param('id');
        this.isNew = !id;
        this.restoredAt = null;
        this.containers = (await this.api.get<any[]>('ContainerType', 'GetAll')).filter((t) => t.isActive);
        this.customers = await this.api.get<any[]>('TallySheet', 'GetCustomerOptions');
        // DEC-229: without the crew list the crew field is left out; the saved crew is kept (null is sent).
        const crew = await this.api.get<{ id: number; name: string }[]>('Harvest', 'GetCrewOptions').catch(() => null);
        this.crewLoaded = crew != null;
        this.crewOptions = crew ?? [];
        this.step.set(0);
        this.resetBulk();
        if (this.isNew) {
            const all = await this.api.get<any[]>('Batch', 'GetAll', { openOnly: true });
            this.batches = all.filter((b) => b.status === 2 || b.status === 4);
            this.m = this.blank(this.query('batchId') ?? this.batches[0]?.id ?? '');
            if (this.m.batchId) {
                await this.onBatch();
            }
        } else {
            const h = await this.api.get<any>('Harvest', 'Get', { id });
            this.h = h;
            // The harvest's sales (DEC-158), newest first. Left empty when they cannot be read.
            this.sales.set(null);
            if (this.can('Farm.Sales')) {
                void this.api
                    .get<any>('Sale', 'GetAll', { harvestId: h.id, maxResultCount: 100, skipCount: 0 })
                    .then((r) => this.sales.set(r?.items ?? []))
                    .catch(() => this.sales.set([]));
            }
            this.batch = await this.api.get<any>('Batch', 'Get', { id: h.batchId });
            this.batches = [this.batch];
            this.readOnly = !h.canEdit;
            for (const c of h.crew ?? []) {
                if (!this.crewOptions.some((u) => u.id === c.userId)) {
                    this.crewOptions.push({ id: c.userId, name: c.name + ' (inactive)' });
                }
            }
            this.m = {
                ...h,
                useHarvestAbwForBiomass: h.useHarvestAbwForBiomass ?? false,
                harvestedAt: FarmTime.toLocalInput(h.harvestedAtUtc),
                endedTime: h.endedAtUtc ? FarmTime.toLocalInput(h.endedAtUtc).substring(11, 16) : '',
                deliveryReceiptNo: h.deliveryReceiptNo ?? '',
                crewUserIds: (h.crew ?? []).map((c: any) => c.userId),
                disposals: h.disposals.map((d: any) => ({ ...d })),
                // The scale reading is shown again: gross when a container weight was subtracted, else net.
                customerId: h.customerId ?? '',
                // Only a day the farmer chose is kept; the farm's default day is shown but never saved as a choice (DEC-140).
                followUpOn: h.followUpChosenOn ?? '',
                crates: (h.crates ?? []).map((c: any) => ({ kg: c.grossKg ?? c.kg, containerTypeId: c.containerTypeId ?? '', containerName: c.containerName, tareKg: c.tareKg })),
                weighByTotal: !(h.crates ?? []).length,
                abwSampleKg: h.abwSampleWeightG != null ? Number(h.abwSampleWeightG) / 1000 : null,
                boxesAuto: false,
            };
        }
        this.loading = false;
    }

    private blank(batchId: string): any {
        return {
            batchId, harvestType: 1, harvestedAt: FarmTime.nowInput(), totalKg: null, boxes: null, abwG: null, useHarvestAbwForBiomass: true, abwSampleKg: null, abwSamplePieces: null, boxesAuto: true,
            finalCount: null, shrimpLeft: null, pondEmptiedConfirmed: false, emergencyReason: null, emergencyNote: '', followUpOn: '', disposals: [], crates: [], weighByTotal: false,
            customerId: '',
            // DEC-229: whoever records the harvest is usually on the crew, so they start chosen.
            endedTime: '', deliveryReceiptNo: '', crewUserIds: this.crewOptions.some((u) => u.id === this.session.userId) ? [this.session.userId] : [],
            // DEC-133: one id per new harvest, kept in the draft, so a retried save returns the harvest already saved.
            clientRequestId: newGuid(),
        };
    }

    async onBatch(): Promise<void> {
        this.batch = await this.api.get<any>('Batch', 'Get', { id: this.m.batchId });
        if (this.isNew) {
            const draft = FormDrafts.load<any>(this.draftKey);
            if (draft?.data) {
                this.m = { ...this.blank(this.m.batchId), ...draft.data, batchId: this.m.batchId };
                this.m.crates = this.m.crates ?? [];
                this.m.weighByTotal ??= false;
                if (this.m.abwSampleKg === undefined) {
                    this.m.abwSampleKg = this.m.abwSampleWeightG != null ? Number(this.m.abwSampleWeightG) / 1000 : null;
                }
                this.restoredAt = new Date(draft.savedAt).toISOString();
            } else {
                this.restoredAt = null;
            }
        }
    }

    keepDraft(): void {
        if (this.isNew && this.m.batchId) {
            FormDrafts.save(this.draftKey, this.m);
        }
    }

    discardDraft(): void {
        FormDrafts.clear(this.draftKey);
        this.m = this.blank(this.m.batchId);
        this.restoredAt = null;
    }

    hasCrates(): boolean {
        return (this.m.crates ?? []).length > 0;
    }

    crateKg(): number {
        return (this.m.crates ?? []).reduce((s: number, c: any) => s + this.netOf(c), 0);
    }

    get canManageContainers(): boolean {
        return this.can('Farm.Harvests.EditAny');
    }

    netOf(c: any): number {
        return (Number(c.kg) || 0) - (Number(c.tareKg) || 0);
    }

    /** Sum of the scale readings (with the crates). */
    scaleTotalKg(): number {
        return (this.m.crates ?? []).reduce((s: number, c: any) => s + (Number(c.kg) || 0), 0);
    }

    /** Shrimp kg of crates 1 … i, as the paper sheet's running total. */
    runningKg(i: number): number {
        return (this.m.crates ?? []).slice(0, i + 1).reduce((s: number, c: any) => s + Math.max(0, this.netOf(c)), 0);
    }

    /** The crate type column shows when the farm has crate types or a crate already has one. */
    showCrateType(): boolean {
        return this.containers.length > 0 || (this.m.crates ?? []).some((c: any) => c.containerTypeId);
    }

    /** Crates on more than one container (or not on the one chosen above). */
    mixedContainers(): boolean {
        const plan = this.bulk?.containerTypeId || '';
        return (this.m.crates ?? []).some((c: any) => (c.containerTypeId || '') !== plan);
    }

    containerKnown(id: string): boolean {
        return this.containers.some((t) => t.id === id);
    }

    /** Changing a crate's type takes that type's name and empty weight. */
    setCrateType(c: any): void {
        const t = this.container(c.containerTypeId);
        if (t) {
            c.containerName = t.name;
            c.tareKg = t.tareKg ?? null;
        } else if (!c.containerTypeId) {
            c.containerName = null;
            c.tareKg = null;
        }
        this.syncCrates();
    }

    /** Enter in a crate's kg: go to the next crate, or add one (same type, no weight) after the last. Never submits the form. */
    nextCrate(event: Event, i: number): void {
        event.preventDefault();
        if (i === this.m.crates.length - 1) {
            if (!(this.m.crates[i].kg > 0) || this.m.crates.length >= this.maxCrates) {
                return;
            }
            const last = this.m.crates[i];
            this.m.crates.push({ ...last, kg: null });
            this.syncCrates();
        }
        this.focusCrate(i + 1);
    }

    /** Focuses a crate's kg box once the row is on the page. */
    private focusCrate(i: number, tries = 10): void {
        const el = document.getElementById('cr' + i) as HTMLInputElement | null;
        if (el) {
            el.focus();
            el.select();
        } else if (tries > 0) {
            requestAnimationFrame(() => this.focusCrate(i, tries - 1));
        }
    }

    crateTare(): number {
        return (this.m.crates ?? []).reduce((s: number, c: any) => s + (Number(c.tareKg) || 0), 0);
    }

    /**
     * The containers this harvest can use (DEC-181): the farm's own, and the chosen customer's. Another customer's
     * containers are left out, so a tally never picks up the wrong customer's empty weight.
     */
    usableContainers(): any[] {
        const customer = this.m?.customerId || null;
        return this.containers.filter((t) => !t.customerId || t.customerId === customer);
    }

    private container(id: string): any {
        return this.containers.find((t) => t.id === id);
    }

    /** The quick add starts on the default container with its usual kg; the count is always typed. */
    resetBulk(): void {
        // The chosen customer's container first, when they have one; else the first in the farm's list order (DEC-181, DEC-208).
        const list = this.usableContainers();
        const d = list.find((t) => t.customerId && t.customerId === this.m?.customerId && t.kind === 'Crate') ?? list[0];
        this.bulk = { containerTypeId: d?.id ?? '', kg: d ? this.scaleKg(d) : null };
        this.planApplied = { containerTypeId: this.bulk.containerTypeId, kg: this.bulk.kg };
    }

    /** The usual reading for a container: its usual shrimp kg, plus the container when it is weighed with it. */
    private scaleKg(t: any): number | null {
        return t?.nominalKg > 0 ? Math.round((Number(t.nominalKg) + (Number(t.tareKg) || 0)) * 1000) / 1000 : null;
    }

    onBulkContainer(): void {
        const t = this.container(this.bulk.containerTypeId);
        if (t?.nominalKg > 0) {
            this.bulk.kg = this.scaleKg(t);
        }
        this.applyPlan();
    }

    bulkTare(): number {
        return Number(this.container(this.bulk.containerTypeId)?.tareKg) || 0;
    }

    /** "Add crate" repeats the last crate (same container and reading), or uses the quick add's container and kg. */
    addOneCrate(): void {
        const last = this.m.crates?.[this.m.crates.length - 1];
        if (last) {
            this.m.crates.push({ ...last });
            this.syncCrates();
        } else {
            this.pushCrates(1, this.bulk.containerTypeId, this.bulk.kg);
        }
    }

    /** DEC-192: the number of crates makes the rows: new ones at the container's usual kg, fewer drops the last ones. */
    setCrateCount(value: any): void {
        const n = Math.max(0, Math.min(Math.floor(Number(value) || 0), this.maxCrates));
        const have = this.m.crates.length;
        if (n > have) {
            this.pushCrates(n - have, this.bulk.containerTypeId, this.bulk.kg);
        } else if (n < have) {
            this.m.crates.splice(n);
            this.syncCrates();
        }
        if (!this.hasCrates()) {
            this.m.totalKg = null;
            this.m.boxes = null;
            this.keepDraft();
        }
    }

    /** Crates still at the last container and usual kg follow a change of either; crates already changed keep theirs. */
    applyPlan(): void {
        const was = this.planApplied;
        const t = this.container(this.bulk.containerTypeId);
        for (const c of this.m.crates ?? []) {
            if ((c.containerTypeId || '') === was.containerTypeId && Number(c.kg) === Number(was.kg)) {
                c.containerTypeId = t?.id ?? '';
                c.containerName = t?.name ?? null;
                c.tareKg = t?.tareKg ?? null;
                c.kg = this.bulk.kg > 0 ? Number(this.bulk.kg) : null;
            }
        }
        this.planApplied = { containerTypeId: this.bulk.containerTypeId || '', kg: this.bulk.kg };
        this.syncCrates();
        this.suggestBoxes();
    }

    /** By container or by total only. Back to containers, the total comes from the rows again. */
    onWeighMode(): void {
        if (!this.m.weighByTotal) {
            this.syncCrates();
        } else {
            this.suggestBoxes();
        }
    }

    /** DEC-195: the unit Total weight is typed in; starts as the farm's unit. m.totalKg stays in kg. */
    totalUnit: WeightUnit = HarvestWeight.unit;

    totalShown(): number | null {
        const v = HarvestWeight.from(this.m.totalKg, this.totalUnit);
        return v === null ? null : Math.round(v * 1000000) / 1000000;
    }

    setTotal(value: number | null): void {
        this.m.totalKg = HarvestWeight.toKg(value, this.totalUnit);
        this.suggestBoxes();
    }

    toggleTotalUnit(): void {
        this.totalUnit = this.totalUnit === 't' ? 'kg' : 't';
    }

    /** DEC-194: the harvest's key figures at the top of the save review. */
    readonly reviewFigures = (): { label: string; value: string }[] => {
        const kg = Number(this.m.totalKg) || 0;
        const n = this.m.weighByTotal ? Number(this.m.boxes) || 0 : (this.m.crates ?? []).length;
        const counted = this.m.finalCount != null && this.m.finalCount !== '';
        const pieces = counted ? Number(this.m.finalCount) : this.piecesEstimate();
        return [
            { label: 'Total weight', value: kg > 0 ? HarvestWeight.format(kg, this.totalUnit) : '' },
            { label: 'Containers', value: n > 0 ? String(n) : '' },
            { label: 'ABW', value: this.m.abwG > 0 ? `${fmt(this.m.abwG)} g` : '' },
            { label: counted ? 'Counted pieces' : 'Estimated pieces', value: pieces ? pieces.toLocaleString('en-US') : '' },
        ];
    };

    /** DEC-194: the container rows in one line for the review: "5 × 30 kg and 1 × 28.4 kg in Banyera 30 kg". */
    containerSummary(): string {
        const parts = new Map<string, { n: number; kg: number; name: string }>();
        for (const c of this.m.crates ?? []) {
            if (!(Number(c.kg) > 0)) {
                continue;
            }
            const kg = Math.round(this.netOf(c) * 1000) / 1000;
            const name = c.containerName || 'Container';
            const key = `${name}|${kg}`;
            const part = parts.get(key) ?? { n: 0, kg, name };
            part.n++;
            parts.set(key, part);
        }
        const list = [...parts.values()];
        if (!list.length) {
            return '';
        }
        const oneName = new Set(list.map((p) => p.name)).size === 1;
        const text = list.map((p) => `${p.n} × ${fmt(p.kg)} kg${oneName ? '' : ' ' + p.name}`);
        const joined = text.length > 1 ? `${text.slice(0, -1).join(', ')} and ${text[text.length - 1]}` : text[0];
        return oneName ? `${joined} in ${list[0].name}` : joined;
    }

    /** DEC-193: the total as full containers at the usual kg and one part-full container; null without both. */
    totalTally(): { full: number; per: number; rest: number; count: number } | null {
        const total = Number(this.m.totalKg) || 0;
        const per = Math.round(((Number(this.bulk?.kg) || 0) - this.bulkTare()) * 1000) / 1000;
        if (total <= 0 || per <= 0) {
            return null;
        }
        const full = Math.floor(total / per + 1e-9);
        let rest = Math.round((total - full * per) * 1000) / 1000;
        if (rest < 0.0005) {
            rest = 0;
        }
        return { full, per, rest, count: full + (rest > 0 ? 1 : 0) };
    }

    /** The number of containers follows the tally until it is typed; clearing it lets the tally fill it again. */
    suggestBoxes(): void {
        if (this.m.weighByTotal && this.m.boxesAuto !== false) {
            const tt = this.totalTally();
            if (tt) {
                this.m.boxes = tt.count;
            }
        }
        this.keepDraft();
    }

    onBoxes(): void {
        this.m.boxesAuto = this.m.boxes === null || this.m.boxes === '' || this.m.boxes === undefined;
        this.suggestBoxes();
    }

    /** The estimated tally as container rows (with the container's empty weight on each reading), to change any that differ. */
    fillFromTotal(): void {
        const tt = this.totalTally();
        if (!tt) {
            return;
        }
        const t = this.container(this.bulk.containerTypeId);
        const tare = this.bulkTare();
        const row = (net: number) => ({
            kg: Math.round((net + tare) * 1000) / 1000, containerTypeId: t?.id ?? '', containerName: t?.name ?? null, tareKg: t?.tareKg ?? null,
        });
        this.m.crates = [...Array.from({ length: tt.full }, () => row(tt.per)), ...(tt.rest > 0 ? [row(tt.rest)] : [])];
        this.m.weighByTotal = false;
        this.syncCrates();
    }

    /** The weight a save needs: a total, or at least one container when weighing by container. */
    weightMissing(): boolean {
        return this.m.weighByTotal ? !(Number(this.m.totalKg) > 0) : !(this.crateKg() > 0);
    }

    private pushCrates(count: any, containerTypeId: string, kg: any): void {
        const t = this.container(containerTypeId);
        const n = Math.min(Number(count) || 0, this.maxCrates - this.m.crates.length);
        for (let i = 0; i < n; i++) {
            this.m.crates.push({
                kg: kg > 0 ? Number(kg) : null, containerTypeId: t?.id ?? '', containerName: t?.name ?? null, tareKg: t?.tareKg ?? null,
            });
        }
        this.syncCrates();
    }

    removeCrate(i: number): void {
        this.m.crates.splice(i, 1);
        this.syncCrates();
    }

    /** With crates, the total kg is their sum (rounded to grams) and the boxes their number, as the server does. */
    syncCrates(): void {
        if (this.hasCrates() && !this.m.weighByTotal) {
            this.m.totalKg = Math.round(this.crateKg() * 1000) / 1000;
            this.m.boxes = this.m.crates.length;
        }
        this.keepDraft();
    }

    sampleComplete(): boolean {
        return this.m.abwSampleKg > 0 && this.m.abwSamplePieces > 0;
    }

    sampleHalf(): boolean {
        const w = this.m.abwSampleKg, p = this.m.abwSamplePieces;
        const has = (v: any) => v !== null && v !== '' && v !== undefined;
        return has(w) !== has(p);
    }

    /** ABW = sample weight ÷ pieces, rounded to 0.01 g like the paper tally (5,002 g ÷ 414 = 12.08 g). */
    onSample(): void {
        if (this.sampleComplete()) {
            this.m.abwG = Math.round(((Number(this.m.abwSampleKg) * 1000) / Number(this.m.abwSamplePieces)) * 100) / 100;
        }
        this.keepDraft();
    }



    /** The harvest's sales (DEC-158); null while loading. */
    readonly sales = signal<any[] | null>(null);


    dispatchedCrates(): number {
        return (this.h?.crates ?? []).filter((c: any) => c.saleId).length;
    }


    customerName(): string {
        return this.customers.find((b) => b.id === this.m.customerId)?.name ?? 'the customer';
    }

    /** A new harvest's customer suggests their usual crate type, scale and terms (from their last harvest and sale). */
    async onCustomer(): Promise<void> {
        this.keepDraft();
        // DEC-181: the quick add follows the customer: their crate when they have one, else the farm's default.
        if (!this.hasCrates() && this.bulk && !this.usableContainers().some((t) => t.id === this.bulk.containerTypeId)) {
            this.resetBulk();
        }
        if (!this.isNew || !this.m.customerId) {
            return;
        }
        const d = await this.api.get<any>('TallySheet', 'GetCustomerDefaults', { customerId: this.m.customerId });
        if (d?.containerTypeId && this.usableContainers().some((t) => t.id === d.containerTypeId) && !this.hasCrates()) {
            this.bulk.containerTypeId = d.containerTypeId;
            this.onBulkContainer();
        }
        this.keepDraft();
    }



    /** DEC-140: shrimp in this harvest, estimated from its weight and ABW. */
    piecesEstimate(): number | null {
        return estimatedPieces(this.m.totalKg, this.m.abwG);
    }















    async recordDisposal(): Promise<void> {
        if (!this.h || !this.disposalKg || this.disposalKg <= 0 || this.disposalKg > this.h.unaccountedKg) {
            return;
        }

        let saved: any;
        const ok = await this.act(async () => (saved = await this.api.post<any>('Harvest', 'RecordDisposal', {
            harvestId: this.h.id,
            kg: Number(this.disposalKg), reason: this.disposalReason, note: this.disposalNote || null,
        })));
        if (ok) {
            this.h = saved;
            this.disposalKg = null;
            this.disposalReason = 1;
            this.disposalNote = '';
            this.notifySaved('Not-sold outcome recorded.');
        }
    }

    async save(): Promise<void> {
        // DEC-166: a Final harvest asks, as the last step, whether any shrimp are left, instead of a box on the form.
        // A harvest already saved as Final was confirmed then, so a correction does not ask again.
        if (this.m.harvestType === 2) {
            if (this.h?.harvestType === 2) {
                this.m.pondEmptiedConfirmed = true;
            } else {
                const pond = this.batch?.pondCode ?? this.batches.find((b) => b.id === this.m.batchId)?.pondCode ?? 'the pond';
                const empty = await this.feedback.review({
                    title: `Any shrimp left in ${pond}?`,
                    message: 'A Final harvest empties the pond: the batch becomes Harvested and no harvest or log can be dated after it. Check the pond itself, not only the estimate.',
                    confirmText: 'No, the pond is empty',
                    cancelText: 'Yes, some are left',
                });
                if (!empty) {
                    this.m.pondEmptiedConfirmed = false;
                    this.feedback.toast({ tone: 'info', text: 'Not saved.', detail: 'If shrimp are left, choose Partial harvest, then save.' });
                    return;
                }
                this.m.pondEmptiedConfirmed = true;
            }
        }
        const body = {
            id: this.isNew ? null : this.h.id,
            clientRequestId: this.isNew ? (this.m.clientRequestId ??= newGuid()) : null,
            rowVersion: this.isNew ? null : this.h?.rowVersion,
            batchId: this.m.batchId,
            harvestedAt: FarmTime.fromLocalInput(this.m.harvestedAt),
            endedAt: this.endedAt() ? FarmTime.fromLocalInput(this.endedAt()!) : null,
            deliveryReceiptNo: (this.m.deliveryReceiptNo ?? '').trim() || null,
            crewUserIds: this.crewLoaded ? (this.m.crewUserIds ?? []) : null,
            harvestType: this.m.harvestType,
            followUpOn: this.m.followUpOn || null,
            shrimpLeft: this.m.harvestType === 3 ? this.m.shrimpLeft : null,
            pondEmptiedConfirmed: this.m.harvestType === 2 && this.m.pondEmptiedConfirmed === true,
            emergencyReason: this.m.harvestType === 3 ? this.m.emergencyReason : null,
            emergencyNote: this.m.harvestType === 3 ? this.m.emergencyNote || null : null,
            customerId: this.m.customerId || null,
            totalKg: this.m.totalKg,
            boxes: this.m.boxes,
            abwG: this.m.abwG || null,
            useHarvestAbwForBiomass: this.m.harvestType === 1 && this.m.useHarvestAbwForBiomass === true,
            // DEC-193: the sample is weighed in kg; the server keeps grams.
            abwSampleWeightG: this.sampleComplete() ? Math.round(Number(this.m.abwSampleKg) * 1000 * 1000) / 1000 : null,
            abwSamplePieces: this.sampleComplete() ? Number(this.m.abwSamplePieces) : null,
            // Every crate sends its tare (0 when none), so a later change to the container's empty weight does not alter it.
            crates: this.m.weighByTotal ? [] : (this.m.crates ?? []).filter((c: any) => c.kg > 0)
                .map((c: any) => ({ kg: Number(c.kg), containerTypeId: c.containerTypeId || null, tareKg: Number(c.tareKg) || 0 })),
            finalCount: this.m.finalCount === '' ? null : this.m.finalCount,
            disposals: this.m.disposals.filter((d: any) => d.kg > 0).map((d: any) => ({ kg: Number(d.kg), reason: d.reason, note: d.note })),
        };
        let saved: any;
        const ok = await this.act(async () => (saved = this.isNew ? await this.api.post<any>('Harvest', 'Create', body) : await this.api.put<any>('Harvest', 'Update', body)));
        if (ok) {
            if (this.isNew) {
                FormDrafts.clear(this.draftKey);
            } else {
                this.checkVersion++;
            }
            this.notifySaved(body.harvestType === 2 ? 'Final harvest saved.' : body.harvestType === 3 ? 'Emergency harvest saved.' : 'Harvest saved.');
            if (saved?.warnings?.length) {
                this.showWarnings(saved.warnings);
            }
            // DEC-158: a new harvest opens on its own page, where its sales are added; a correction returns there too.
            this.router.navigate(saved?.id ? ['/app/harvests', saved.id] : ['/app/production/batches', body.batchId], { replaceUrl: true });
        }
    }


    /** Correct it (DEC-188): the form is the harvest; go to the dead-at-harvest count, or the first field. */
    focusForm(): void {
        const field = document.getElementById('dah') ?? document.querySelector<HTMLElement>('form fieldset input:not(:disabled), form fieldset select:not(:disabled)');
        field?.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
        field?.focus({ preventScroll: true });
    }

    /** Whether a folded harvest field holds something, so its section opens by itself (DEC-96). */
    hasHarvestExtras(): boolean {
        return (this.m.finalCount != null && this.m.finalCount !== '') || this.m.useHarvestAbwForBiomass === false;
    }
}

/** A number as typed: up to 3 decimals, no trailing zeros, thousands separated. */
function fmt(n: number): string {
    return Number(n).toLocaleString('en-US', { maximumFractionDigits: 3 });
}
