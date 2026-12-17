import { Component, DestroyRef, OnInit, ViewChild, inject, signal } from '@angular/core';
import { NgForm } from '@angular/forms';
import { FpmsPage } from '@shared/fpms/fpms-page';
import { FarmTime, newGuid } from '@shared/fpms/farm-time';
import { FormDrafts } from '@shared/fpms/drafts';
import { FPMS_IMPORTS } from '../shared-imports';
import { ReviewTable } from '@shared/fpms/feedback';
import { EntryCheckComponent } from '../entry-check.component';
import { TallyRow, TallyTableComponent } from '@shared/fpms/tally-table.component';
import { summarizeContainers } from '@shared/fpms/crates';
import { estimatedPieces } from '@shared/fpms/pieces';
import { HarvestWeight, WeightUnit } from '@shared/fpms/harvest-weight';

/**
 * Harvest entry and detail (Ref 7.1, AC-14, step E): Partial or Total, optional counted shrimp, not-sold entries (DEC-67). DEC-140: Emergency harvests, and Weighed on, the quality checks and dead at harvest
 * are no longer on the form (saved values are kept and sent back unchanged). Optional crate tally and
 * ABW sample (DEC-80): with crates, the total kg and boxes come from them. Optional scale (DEC-81); no customer: customers are chosen on each sale (DEC-231). A
 * harvest's sales are added from its page with Add sale (DEC-158); this form no longer records a sale with the harvest.
 * Harvests are not size-graded (DEC-160, DEC-191). A saved harvest prints as a tally sheet.
 * The Total harvest marks the batch Harvested. A new harvest keeps a browser draft until it is saved (AC-25).
 */
@Component({
    standalone: true,
    imports: [...FPMS_IMPORTS, EntryCheckComponent, TallyTableComponent],
    template: `
        <fpms-page-header [narrow]="true" [title]="isNew ? 'Record harvest' : 'Harvest' + (batch ? ' · ' + batch.pondCode + ' · ' + batch.cycleCode : '')" [subtitle]="isNew ? (batch ? batch.pondCode + ' · ' + batch.cycleCode : '') : (h ? (h.lotCode ? 'Lot ' + h.lotCode + ' · ' : '') + (h.harvestType | label: L.HarvestTypes) + ' harvest on ' + (h.harvestedAtUtc | farmDate) + '. Edit it here until the batch is closed.' : '')" backLink="/app/harvests" backLabel="Harvests">
            @if (!isNew && h) {
                <a class="fpms-button fpms-button-outline fpms-icon-gap" [routerLink]="['/app/harvests', h.id, 'tally']"><i class="fas fa-clipboard-list fpms-icon-gap" aria-hidden="true"></i>Tally sheet</a>
            }
            @if (!isNew && h?.lotCode && can('Farm.Reports')) {
                <a class="fpms-button fpms-button-secondary fpms-icon-gap" [routerLink]="['/app/reports/trace/lot', h.lotCode]" [queryParams]="{ from: 'harvests' }"><i class="fas fa-project-diagram fpms-icon-gap"></i>Trace this lot</a>
            }
            @if (!isNew && h?.canVoid) {
                <button type="button" class="fpms-button fpms-button-danger fpms-icon-gap" (click)="startVoid()" [disabled]="!!voiding">Void</button>
            }
        </fpms-page-header>
        <section class="fpms-page">
            <div class="fpms-page-inner fpms-narrow">
                @if (loading) {
                    <fpms-loading></fpms-loading>
                } @else if (loadError) {
                    <div class="fpms-alert fpms-alert-danger" role="alert">
                        <p>The harvest could not be loaded. Check your connection and try again. Entries already typed are kept as a draft.</p>
                        <button type="button" class="fpms-button fpms-button-compact fpms-button-danger" [disabled]="loading" (click)="init()">Try again</button>
                    </div>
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
                                <div class="fpms-stat-sub">{{ h.crates?.length ? h.crates.length + ' containers on the tally' : 'Total weighed' }}</div>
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
                        <p class="fpms-small fpms-muted">Recorded by {{ h.recordedBy }}, {{ h.creationTime | farmDateTime }} · {{ h.harvestedPieces | num: 0 }} pieces · sold {{ h.soldKg | num: 2 }} kg · not sold {{ h.notSoldKg | num: 2 }} kg.</p>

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
                                                    <tr [fpmsRowNavigation]="['/app/sales', s.id]" [fpmsRowNavigationLabel]="'Open sale ' + s.dispatchReceiptNo">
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
                            </div>
                        </section>
                        @if (h.crates?.length) {
                            <!-- DEC-235: the tally in the same table as each sale's, with the sale each container went to. -->
                            <section class="fpms-panel fpms-table-card" aria-labelledby="tally-h">
                                <div class="fpms-table-card-head">
                                    <h2 id="tally-h" class="fpms-table-card-title">Tally</h2>
                                    <p class="fpms-table-card-sub">{{ h.crates.length }} containers: {{ dispatchedCrates() }} on a sale, {{ h.crates.length - dispatchedCrates() }} on none. The kg are the farm's weighing; a customer's own weighing shows under its sale.</p>
                                </div>
                                <div class="fpms-table-card-body">
                                    <fpms-tally-table [rows]="tallyRows()" [showSale]="can('Farm.Sales')" caption="Containers on this harvest's tally"></fpms-tally-table>
                                </div>
                            </section>
                        }
                    }
                    @if (readOnly) {
                        <div class="fpms-alert fpms-alert-neutral fpms-small"><i class="fas fa-lock fpms-icon-gap"></i>{{ batch?.isReadOnly ? 'The batch is Closed; this harvest is read-only.' : 'You can only edit harvests you recorded.' }}</div>
                    }
                    @if (!isNew && h) {
                        <fpms-entry-check [record]="3" [recordId]="h.id" [version]="checkVersion" [canCorrect]="!readOnly" [canVoid]="!!h.canVoid" (correct)="focusForm()" (voidIt)="startVoid()"></fpms-entry-check>
                        <!-- DEC-243: a harvest entered by mistake is voided with a reason, never deleted; its lot code is not reused. -->
                        @if (voiding) {
                            <div class="fpms-panel fpms-panel-outline fpms-panel-danger">
                                <div class="fpms-panel-body">
                                    @if (sales()?.length) {
                                        <p class="fpms-danger fpms-no-bottom" role="alert">
                                            <i class="fas fa-exclamation-circle fpms-icon-gap" aria-hidden="true"></i>This harvest is on {{ sales()!.length === 1 ? 'a sale' : sales()!.length + ' sales' }} ({{ saleNumbers() }}). Void {{ sales()!.length === 1 ? 'that sale' : 'those sales' }} first, then the harvest.
                                        </p>
                                    } @else {
                                        <label for="vr">Why is this harvest void? <span class="fpms-danger">*</span></label>
                                        <input id="vr" class="fpms-control" [(ngModel)]="voiding.reason" maxlength="500" placeholder="e.g. entered twice, wrong batch" />
                                        <small class="fpms-help fpms-muted">
                                            It leaves the harvest list and its kg leave the batch's totals. The lot code {{ h.lotCode }} is not reused.
                                            @if (emptiedPond()) { The batch becomes Stocked again. }
                                        </small>
                                    }
                                </div>
                                <div class="fpms-panel-foot fpms-flex fpms-wrap fpms-align-center-items tw:gap-2">
                                    @if (!sales()?.length) {
                                        <button type="button" class="fpms-button fpms-button-danger-solid" [disabled]="busy() || !voiding.reason.trim()" (click)="voidHarvest()">Void harvest</button>
                                    }
                                    <button type="button" class="fpms-button fpms-button-secondary" (click)="voiding = null">Cancel</button>
                                </div>
                            </div>
                        }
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
                    <!-- A saved harvest is read first; Edit opens its fields, and Cancel puts them back (MSU demo run). -->
                    @if (!isNew && h) {
                        <div class="tw:flex tw:items-center tw:gap-2 tw:mt-2">
                            <h2 class="fpms-section-h tw:mb-0 tw:mr-auto">{{ editing ? 'Edit the harvest' : 'Harvest details' }}@if (editing) {<span class="fpms-section-aside">Changes are checked against its sales</span>}</h2>
                            @if (!readOnly && !editing) {
                                <button type="button" class="fpms-button fpms-button-secondary" (click)="startEdit()"><i class="fas fa-pen fpms-icon-gap" aria-hidden="true"></i>Edit</button>
                            }
                        </div>
                    }
                    <form #f="ngForm" class="fpms-form-stack" (ngSubmit)="save()" fpmsReview="harvest" [fpmsReviewNew]="isNew" [fpmsReviewFigures]="reviewFigures" [fpmsReviewTables]="reviewTables" novalidate>
                        <fieldset [disabled]="readOnly || (!isNew && !editing)">
                            <div class="fpms-panel" id="hs-0" data-review-section="Harvest" [class.off-step]="offStep(0)">
                                <div class="fpms-panel-body">
                                    <div class="fpms-grid-row">
                                        <div class="fpms-field fpms-col-md-8">
                                            <label for="b">Batch <span class="fpms-danger">*</span></label>
                                            <fpms-select inputId="b" name="batchId" [(ngModel)]="m.batchId" (ngModelChange)="onBatch()" required [disabled]="!isNew" placeholder="Choose a batch" [options]="batches | options: batchLabel" />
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
                                        <div class="fpms-field fpms-col-md-4">
                                            <label for="at">Harvest date and time <span class="fpms-danger">*</span></label>
                                            <input id="at" type="datetime-local" class="fpms-control" name="harvestedAt" [(ngModel)]="m.harvestedAt" (ngModelChange)="keepDraft()" required [min]="stockedMin()" [max]="maxHarvestAt()" aria-describedby="at-h" />
                                            @if (timeProblem(); as p) {
                                                <!-- The field says what is wrong, so Save is never disabled for a reason the person cannot see. -->
                                                <small id="at-h" class="fpms-help fpms-danger" role="alert">{{ p }}</small>
                                            } @else if (firstSaleDate()) {
                                                <small id="at-h" class="fpms-help fpms-muted">Not after its first sale, on {{ firstSaleDate() | farmDate }}.</small>
                                            }
                                        </div>
                                    </div>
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
                                                <input type="radio" class="fpms-check-input" id="wm1" name="weighByTotal" [value]="true" [(ngModel)]="m.weighByTotal" (ngModelChange)="onWeighMode()" [disabled]="dispatchedInForm() > 0" />
                                                <label class="fpms-check-label" for="wm1">Total weight only</label>
                                            </div>
                                        </div>
                                        @if (dispatchedInForm() > 0) {
                                            <small class="fpms-help fpms-muted"><i class="fas fa-lock fpms-icon-gap" aria-hidden="true"></i>{{ dispatchedInForm() }} {{ dispatchedInForm() === 1 ? 'container is' : 'containers are' }} on a dispatch receipt. Those rows cannot be changed or removed; take them off the sale first.</small>
                                        }
                                    </div>
                                    <!-- DEC-278: the kind of container, chosen or typed here; a new one joins the farm's list. Only the name is kept. -->
                                    <div class="fpms-grid-row">
                                        <div class="fpms-field fpms-col-md-6">
                                            <label for="cn">Container</label>
                                            <input id="cn" class="fpms-control" name="containerName" [(ngModel)]="m.containerName" (ngModelChange)="keepDraft()" maxlength="40" list="harvestContainers" placeholder="e.g. Tub" autocomplete="off" />
                                            <datalist id="harvestContainers">
                                                @for (n of containerNames(); track n) { <option [value]="n"></option> }
                                            </datalist>
                                            <small class="fpms-help fpms-muted">Optional. Choose one of the farm's containers or type another; a new one is added to the list.</small>
                                        </div>
                                        @if (!m.weighByTotal) {
                                            <div class="fpms-field fpms-col-md-6 tw:md:pt-7">
                                                <div class="fpms-check fpms-check-box">
                                                    <input type="checkbox" class="fpms-check-input" id="mixedContainers" name="mixedContainers" [(ngModel)]="m.mixedContainers" (ngModelChange)="keepDraft()" />
                                                    <label class="fpms-check-label" for="mixedContainers">Mixed containers</label>
                                                </div>
                                                <small class="fpms-help fpms-muted">Adds a Container column to the tally, for the rows in another kind.</small>
                                            </div>
                                        }
                                    </div>
                                    @if (m.weighByTotal) {
                                        <div class="fpms-grid-row">
                                            <div class="fpms-field fpms-col-md-4" data-review-skip>
                                                <label for="bulkKg">Kg per container</label>
                                                <input id="bulkKg" type="number" min="0.001" step="0.001" class="fpms-control" name="bulkKg" [(ngModel)]="bulk.kg" (ngModelChange)="applyPlan()" [ngModelOptions]="{ standalone: true }" />
                                                <small class="fpms-help fpms-muted">How much one full container holds.</small>
                                            </div>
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
                                        </div>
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
                                                        @if (tt.full) { {{ tt.full }} × {{ tt.per | num: 3 : true }} kg }
                                                        @if (tt.full && tt.rest) { and }
                                                        @if (tt.rest) { 1 × {{ tt.rest | num: 3 : true }} kg }
                                                        = {{ m.totalKg | num: 3 : true }} kg in {{ tt.count }} {{ tt.count === 1 ? 'container' : 'containers' }}
                                                    </p>
                                                    <button type="button" class="fpms-button fpms-button-compact fpms-button-secondary" (click)="fillFromTotal()" [disabled]="tt.count > maxCrates"><i class="fas fa-th-list fpms-icon-gap" aria-hidden="true"></i>Fill in each container</button>
                                                    <small class="fpms-help fpms-muted">Makes one row per container with these weights, to change any that differ.</small>
                                                </div>
                                            }
                                        </div>
                                    } @else {
                                        <!-- DEC-236: the tally as on the paper sheet: each container's number and its weight, one row each. -->
                                        <div class="fpms-table-scroll tally-scroll fpms-space-top-2 fpms-space-bottom-2" data-review-row="Containers" [attr.data-review-text]="containerSummary()" [class.tally-long]="m.crates.length > 12">
                                            <table class="fpms-data-table fpms-table-compact fpms-no-bottom tally-table">
                                                <thead>
                                                    <tr>
                                                        <th scope="col" class="fpms-align-end tally-no"><abbr title="Container number">No.</abbr></th>
                                                        <th scope="col">Weight (kg)</th>
                                                        @if (m.mixedContainers) { <th scope="col">Container</th> }
                                                        <th scope="col" class="fpms-align-end"><span class="fpms-visually-hidden">Remove</span></th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    @for (c of m.crates; track $index; let i = $index) {
                                                        <tr>
                                                            <td class="fpms-align-end fpms-muted align-middle tally-no">{{ i + 1 }}</td>
                                                            <td class="tally-kg">
                                                                <input [id]="'cr' + i" type="number" inputmode="decimal" min="0.001" step="0.001" class="fpms-control fpms-control-compact" [name]="'cr' + i" [(ngModel)]="c.kg" (ngModelChange)="syncCrates()" (keydown.enter)="nextCrate($event, i)" placeholder="0.0" [attr.aria-label]="'Weight of container ' + (i + 1) + ', kg'" [disabled]="!!c.saleId" [title]="c.saleId ? 'On ' + c.dispatchReceiptNo : ''" />
                                                            </td>
                                                            @if (m.mixedContainers) {
                                                                <td class="tally-name">
                                                                    <input type="text" class="fpms-control fpms-control-compact" [name]="'cn' + i" [(ngModel)]="c.containerName" (ngModelChange)="keepDraft()" maxlength="40" list="harvestContainers" autocomplete="off" [placeholder]="m.containerName || 'Container'" [attr.aria-label]="'Container ' + (i + 1) + ', kind'" />
                                                                </td>
                                                            }
                                                            <td class="fpms-align-end">
                                                                @if (c.saleId) {
                                                                    <span class="fpms-small fpms-muted fpms-nowrap" [title]="'On dispatch receipt ' + c.dispatchReceiptNo"><i class="fas fa-lock fpms-icon-gap" aria-hidden="true"></i>{{ c.dispatchReceiptNo }}</span>
                                                                } @else {
                                                                    <button type="button" class="fpms-button fpms-button-compact fpms-button-link fpms-muted" (click)="removeCrate(i)" [disabled]="i < lastDispatchedIndex()" [attr.aria-label]="'Remove container ' + (i + 1)" [title]="i < lastDispatchedIndex() ? 'Removing it would renumber containers on a dispatch receipt' : 'Remove'"><i class="fas fa-trash-alt" aria-hidden="true"></i></button>
                                                                }
                                                            </td>
                                                        </tr>
                                                    }
                                                </tbody>
                                            </table>
                                        </div>
                                        <button type="button" class="fpms-button fpms-button-compact fpms-button-primary" (click)="addOneCrate()" [disabled]="m.crates.length >= maxCrates"><i class="fas fa-plus fpms-icon-gap" aria-hidden="true"></i>Add container</button>
                                        <p class="fpms-small fpms-muted fpms-space-top-2 fpms-no-bottom">Type the kg of shrimp in each container, from the tally sheet. Enter goes to the next one, and on the last one adds another.</p>
                                    }
                                    <!-- DEC-229: the totals so far, as the tally is written. -->
                                    @let t = liveTotals();
                                    <div class="fpms-stat-strip is-compact tw:mt-4 tw:mb-0" aria-label="Harvest so far" data-review-skip>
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
                                            <!-- The one place the estimate shows; a typed count (More details) is used instead of it. -->
                                            <div class="fpms-stat-sub">
                                                @if (t.pieces == null) {
                                                    Weigh a size sample to estimate
                                                } @else if (m.finalCount != null && m.finalCount !== '') {
                                                    Your count of {{ m.finalCount | num: 0 }} is used instead
                                                } @else {
                                                    From the ABW of {{ m.abwG | num: 2 }} g, not a count
                                                }
                                            </div>
                                        </div>
                                    </div>
                                    <!-- A saved harvest cannot weigh less than what is already sold and not sold (DEC-67). -->
                                    @if (belowUsed()) {
                                        <div class="fpms-alert fpms-alert-danger fpms-small tw:mt-3 tw:mb-0" role="alert">
                                            <i class="fas fa-exclamation-circle fpms-icon-gap" aria-hidden="true"></i>{{ usedKg() | num: 2 }} kg of this harvest is already {{ h.notSoldKg > 0 ? 'sold or recorded as not sold' : 'sold' }}, so it cannot weigh {{ harvestKg() | num: 2 }} kg. Check the weight, or change the sales first.
                                        </div>
                                    }
                                </div>
                            </div>
                            <div class="fpms-panel" id="hs-2" [class.off-step]="offStep(2)">
                                <div class="fpms-panel-head"><h3 class="fpms-panel-title">Size</h3></div>
                                <div class="fpms-panel-body">
                                    <div class="fpms-grid-row">
                                        <div class="fpms-field fpms-col-md-4">
                                            <label for="sw">Sample weight (kg) <span class="fpms-danger">*</span></label>
                                            <input id="sw" type="number" inputmode="decimal" min="0.001" step="0.001" class="fpms-control" name="abwSampleKg" [(ngModel)]="m.abwSampleKg" (ngModelChange)="onSample()" required placeholder="e.g. 5" />
                                            <small class="fpms-help fpms-muted">The sample weighed for the ABW, such as 5 kg.</small>
                                        </div>
                                        <div class="fpms-field fpms-col-md-4">
                                            <label for="sp">Pieces in the sample <span class="fpms-danger">*</span></label>
                                            <input id="sp" type="number" min="1" step="1" class="fpms-control" name="abwSamplePieces" [(ngModel)]="m.abwSamplePieces" (ngModelChange)="onSample()" required placeholder="e.g. 414" />
                                            @if (sampleHalf()) { <small class="fpms-help fpms-danger">Enter both the weight and the pieces.</small> }
                                        </div>
                                        <!-- The ABW is worked out, never typed, so it shows as a figure, not a field (DEC-234 review). -->
                                        <div class="fpms-field fpms-col-md-4" role="status">
                                            <span class="fpms-group-label">ABW</span>
                                            <div class="fpms-worked-out">{{ m.abwG > 0 ? (m.abwG | num: 2) + ' g' : '—' }}</div>
                                            @if (sampleComplete()) {
                                                <small class="fpms-help fpms-muted">Worked out: {{ m.abwSampleKg | num: 3 : true }} kg × 1,000 ÷ {{ m.abwSamplePieces | num: 0 }} pieces</small>
                                            } @else {
                                                <small class="fpms-help fpms-muted">Average body weight, worked out from the sample weight and pieces.</small>
                                            }
                                        </div>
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
                                        <div class="fpms-grid-row tw:mb-3">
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
                                        <!-- DEC-255: the review shows these as a table (reviewTables), so their fields are left out of its rows. -->
                                        <div data-review-skip>
                                        @for (d of m.disposals; track $index) {
                                            <div class="fpms-grid-row fpms-align-end-items">
                                                <div class="fpms-field fpms-col-md-3">
                                                    <label class="fpms-small" [for]="'dk' + $index">Kg</label>
                                                    <input [id]="'dk' + $index" type="number" min="0.001" step="0.001" class="fpms-control fpms-control-compact" [name]="'dk' + $index" [(ngModel)]="d.kg" (ngModelChange)="keepDraft()" required />
                                                </div>
                                                <div class="fpms-field fpms-col-md-4">
                                                    <label class="fpms-small" [for]="'dr' + $index">Reason</label>
                                                    <select [id]="'dr' + $index" class="fpms-control fpms-control-compact" [name]="'dr' + $index" [(ngModel)]="d.reason" (ngModelChange)="keepDraft()">
                                                        @for (o of Options.disposalReason; track o.value) { <option [ngValue]="o.value">{{ o.label }}</option> }
                                                    </select>
                                                </div>
                                                <div class="fpms-field fpms-col-md-4">
                                                    <label class="fpms-small" [for]="'dn' + $index">Note</label>
                                                    <input [id]="'dn' + $index" class="fpms-control fpms-control-compact" [name]="'dn' + $index" [(ngModel)]="d.note" (ngModelChange)="keepDraft()" maxlength="300" />
                                                </div>
                                                <div class="fpms-field fpms-col-md-1">
                                                    <button type="button" class="fpms-button fpms-button-compact fpms-button-link fpms-danger fpms-padding-inline-0" (click)="m.disposals.splice($index, 1); keepDraft()" aria-label="Remove this entry" title="Remove"><i class="fas fa-times" aria-hidden="true"></i></button>
                                                </div>
                                            </div>
                                        }
                                        </div>
                                        @if (notSoldKg() > 0) {
                                            <!-- Not sold is part of the harvest total, so it cannot be more than the total (DEC-67). -->
                                            @if (notSoldOver()) {
                                                <div class="fpms-alert fpms-alert-danger fpms-small" role="alert">
                                                    <i class="fas fa-exclamation-circle fpms-icon-gap" aria-hidden="true"></i>{{ notSoldKg() | num: 2 }} kg not sold is more than the {{ harvestKg() | num: 2 }} kg harvested. Check the kg of each entry, or the harvest's weight.
                                                </div>
                                            } @else {
                                                <p class="fpms-small fpms-muted" role="status">{{ notSoldKg() | num: 2 }} kg not sold of {{ harvestKg() | num: 2 }} kg harvested. {{ harvestKg() - notSoldKg() | num: 2 }} kg left to sell.</p>
                                            }
                                        }
                                        <button type="button" class="fpms-button fpms-button-compact fpms-button-secondary" (click)="m.disposals.push({ kg: null, reason: 1, note: '' }); keepDraft()"><i class="fas fa-plus fpms-icon-gap"></i>Add not-sold entry</button>
                                    } @else {
                                        @if (h.disposals?.length) {
                                            <div class="fpms-table-scroll fpms-space-bottom-3">
                                                <table class="fpms-data-table fpms-table-compact fpms-no-bottom">
                                                    <thead><tr><th>Outcome</th><th>Note</th><th class="fpms-align-end">Kg</th><th>Recorded by</th><th>Recorded</th></tr></thead>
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
                                            <!-- DEC-243: recorded at once, apart from Save changes; the limit sits under the row so the fields line up. -->
                                            <div class="tw:rounded-tile tw:border tw:border-line tw:bg-ground tw:p-4" data-review-skip>
                                                <h4 class="fpms-section-h fpms-small">Record an outcome now</h4>
                                                <div class="fpms-grid-row">
                                                    <div class="fpms-field fpms-col-md-3">
                                                        <label for="newDisposalKg">Kg</label>
                                                        <input id="newDisposalKg" name="newDisposalKg" type="number" min="0.001" [max]="h.unaccountedKg" step="0.001" class="fpms-control" [(ngModel)]="disposalKg" />
                                                    </div>
                                                    <div class="fpms-field fpms-col-md-4">
                                                        <label for="newDisposalReason">Outcome</label>
                                                        <select id="newDisposalReason" name="newDisposalReason" class="fpms-control" [(ngModel)]="disposalReason">
                                                            @for (o of Options.disposalReason; track o.value) { <option [ngValue]="o.value">{{ o.label }}</option> }
                                                        </select>
                                                    </div>
                                                    <div class="fpms-field fpms-col-md-5">
                                                        <label for="newDisposalNote">Note (optional)</label>
                                                        <input id="newDisposalNote" name="newDisposalNote" class="fpms-control" [(ngModel)]="disposalNote" maxlength="300" />
                                                    </div>
                                                </div>
                                                <div class="fpms-flex fpms-wrap fpms-align-center-items tw:gap-3 tw:mt-3">
                                                    <button type="button" class="fpms-button fpms-button-primary" (click)="recordDisposal()" [disabled]="busy() || !disposalKg || disposalKg <= 0 || disposalKg > h.unaccountedKg">Record outcome</button>
                                                    <small class="fpms-small" [class.fpms-danger]="disposalKg > h.unaccountedKg" [class.fpms-muted]="!(disposalKg > h.unaccountedKg)">
                                                        Up to {{ h.unaccountedKg | num: 3 : true }} kg. Saved straight away; it does not wait for Save changes.
                                                    </small>
                                                </div>
                                            </div>
                                        }
                                    }
                                </div>
                            </div>
                        </fieldset>
                        @if (!readOnly && (isNew || editing)) {
                                <div class="fpms-form-foot">
                                    @if (stepped() && step() < stepNames.length - 1) {
                                        <button type="button" class="fpms-button fpms-button-primary fpms-button-large" (click)="nextStep()">Next: {{ stepNames[step() + 1] }}</button>
                                    } @else {
                                        <button type="submit" class="fpms-button fpms-button-primary fpms-button-large" [disabled]="busy() || !f.form.valid || sampleHalf() || weightMissing() || notSoldOver() || belowUsed()">{{ isNew ? 'Save harvest' : 'Save changes' }}</button>
                                    }
                                    @if (stepped() && step() > 0) {
                                        <button type="button" class="fpms-button fpms-button-secondary fpms-button-large" (click)="goStep(step() - 1)">Back</button>
                                    } @else if (!isNew) {
                                        <button type="button" class="fpms-button fpms-button-secondary fpms-button-large" (click)="cancelEdit()" [disabled]="busy()">Cancel</button>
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
            /* DEC-236: the number is narrow and the weight takes the row, as on the paper tally sheet. */
            .tally-table .tally-no {
                width: 1%;
                white-space: nowrap;
            }
            .tally-table .tally-kg {
                min-width: 6.5rem;
            }
            .tally-table .tally-name {
                min-width: 8rem;
            }
            @media (max-width: 575.98px) {
                .tally-table th,
                .tally-table td {
                    padding-left: 0.375rem;
                    padding-right: 0.375rem;
                }
                .tally-table .tally-kg {
                    min-width: 5rem;
                }
            }
            .tally-table abbr {
                text-decoration: none;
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
        `,
    ],
})
export class HarvestEntryComponent extends FpmsPage implements OnInit {
    /** Unsaved entries are kept as a browser draft, so leaving never needs to ask. */
    protected override keepsDrafts = true;
    loading = true;
    /** What the form needs could not be read; the page offers Try again. */
    loadError = false;
    isNew = true;
    readOnly = false;
    /** A saved harvest's fields open for changes (Edit); a new harvest is always open. */
    editing = false;
    /** DEC-188: bumped after a save so the harvest's checks load again. */
    checkVersion = 0;
    readonly maxCrates = 1000;
    /** DEC-192: the container and usual kg new crate rows take. */
    bulk: any = { kg: null };
    /** Active crate types (DEC-80); the default is picked first in the quick add. "" = a plain crate. */
    h: any = null;
    /** DEC-224: labels of the searchable pickers, as the options listed them. */
    readonly batchLabel = (x: any): string => `${x.pondCode} · ${x.cycleCode ?? x.batchCode} (${this.L.BatchStatuses[x.status as keyof typeof this.L.BatchStatuses] ?? ''})`;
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
    readonly stepNames = ['Harvest details', 'Weight', 'Size', 'Not sold'];
    readonly step = signal(0);
    @ViewChild('f') private form?: NgForm;
    private readonly phoneQuery = matchMedia('(max-width: 767.98px)');
    private readonly phone = signal(this.phoneQuery.matches);
    /** DEC-229: on a phone an editable harvest is entered in steps; wider screens keep the one form. */
    readonly stepped = (): boolean => this.phone() && !this.readOnly && !this.loading && (this.isNew || this.editing);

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
        } else if (i === 1 && this.belowUsed()) {
            field = panel?.querySelector<HTMLElement>('input:not([type=radio]):not(:disabled)') ?? null;
            message = 'The harvest weighs less than what is already sold. Check the weight.';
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

    /** The harvest's weight: the tally's net kg, or the total weighed. */
    harvestKg(): number {
        return !this.m.weighByTotal && this.hasCrates() ? this.crateKg() : Number(this.m.totalKg) || 0;
    }

    /** Not-sold kg typed on a new harvest. */
    notSoldKg(): number {
        return (this.m.disposals ?? []).reduce((s: number, d: any) => s + (Number(d.kg) || 0), 0);
    }

    /** A new harvest has no sales yet, so its not-sold kg can be up to its whole weight (DEC-67). */
    notSoldOver(): boolean {
        return this.isNew && this.notSoldKg() > this.harvestKg() + 0.0005;
    }

    /** Kg of a saved harvest already sold or recorded as not sold. */
    usedKg(): number {
        return this.isNew || !this.h ? 0 : (Number(this.h.soldKg) || 0) + (Number(this.h.notSoldKg) || 0);
    }

    /** A correction that leaves the harvest lighter than what is already sold and not sold; the server refuses it too. */
    belowUsed(): boolean {
        const kg = this.harvestKg();
        return kg > 0 && kg < this.usedKg() - 0.0005;
    }

    /** DEC-229: the totals so far. With a tally they come from the containers; weighed by total, from the total and count. */
    liveTotals(): { kg: number; count: number; avg: number | null; pieces: number | null } {
        const tally = !this.m.weighByTotal && this.hasCrates();
        const kg = tally ? this.crateKg() : Number(this.m.totalKg) || 0;
        const count = tally ? this.m.crates.filter((c: any) => Number(c.kg) > 0).length : Number(this.m.boxes) || 0;
        return { kg, count, avg: kg > 0 && count > 0 ? kg / count : null, pieces: kg > 0 ? estimatedPieces(kg, this.m.abwG) : null };
    }

    ngOnInit(): void {
        void this.loadContainerNames();
        // Detail routes reuse this component when only the :id changes, so reload on every change.
        this.route.paramMap.subscribe(() => this.init());
    }

    private get draftKey(): string {
        return `harvest.${this.m.batchId}`;
    }

    async init(): Promise<void> {
        FormDrafts.purgeExpired();
        this.loading = true;
        this.loadError = false;
        try {
            const id = this.param('id');
            this.isNew = !id;
            this.editing = false;
            this.restoredAt = null;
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
                this.m = {
                    ...h,
                    useHarvestAbwForBiomass: h.useHarvestAbwForBiomass ?? false,
                    harvestedAt: FarmTime.toLocalInput(h.harvestedAtUtc),
                    disposals: h.disposals.map((d: any) => ({ ...d })),
                    // Only a day the farmer chose is kept; the farm's default day is shown but never saved as a choice (DEC-140).
                    followUpOn: h.followUpChosenOn ?? '',
                    // DEC-278: a row keeps its own container only when it differs from the harvest's.
                    containerName: h.containerName ?? '',
                    crates: (h.crates ?? []).map((c: any) => ({
                        kg: c.kg,
                        containerName: c.containerName && c.containerName !== h.containerName ? c.containerName : '',
                        saleId: c.saleId ?? null,
                        dispatchReceiptNo: c.dispatchReceiptNo ?? null,
                    })),
                    mixedContainers: (h.crates ?? []).some((c: any) => !!c.containerName && c.containerName !== h.containerName),
                    weighByTotal: !(h.crates ?? []).length,
                    abwSampleKg: h.abwSampleWeightG != null ? Number(h.abwSampleWeightG) / 1000 : null,
                    boxesAuto: false,
                };
                this.bulkFromCrates();
            }
        } catch (error) {
            console.warn(error);
            this.loadError = true;
        } finally {
            this.loading = false;
        }
        if (this.m) {
            this.ensureCrateRow();
        }
    }

    private blank(batchId: string): any {
        return {
            batchId, harvestType: 1, harvestedAt: FarmTime.nowInput(), totalKg: null, boxes: null, abwG: null, useHarvestAbwForBiomass: true, abwSampleKg: null, abwSamplePieces: null, boxesAuto: true,
            finalCount: null, shrimpLeft: null, pondEmptiedConfirmed: false, emergencyReason: null, emergencyNote: '', followUpOn: '', disposals: [], crates: [], weighByTotal: false,
            containerName: '', mixedContainers: false,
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
                this.bulkFromCrates();
            } else {
                this.restoredAt = null;
            }
            this.ensureCrateRow();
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
        this.ensureCrateRow();
        this.restoredAt = null;
    }

    /** At least one container weighed (an empty row to type in does not count). */
    hasCrates(): boolean {
        return (this.m.crates ?? []).some((c: any) => Number(c.kg) > 0);
    }

    crateKg(): number {
        return (this.m.crates ?? []).reduce((s: number, c: any) => s + (Number(c.kg) || 0), 0);
    }

    /** Enter in a crate's kg: go to the next crate, or add one (no weight) after the last. Never submits the form. */
    nextCrate(event: Event, i: number): void {
        event.preventDefault();
        if (i === this.m.crates.length - 1) {
            if (!(this.m.crates[i].kg > 0) || this.m.crates.length >= this.maxCrates) {
                return;
            }
            this.m.crates.push(this.blankCrate());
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

    /** Weighed by total: the kg one full container holds starts blank. */
    resetBulk(): void {
        this.bulk = { kg: null };
    }

    /** A saved or restored tally keeps its first container's kg as the kg per container, for weighing by total. */
    private bulkFromCrates(): void {
        const first = (this.m.crates ?? []).find((c: any) => Number(c.kg) > 0);
        if (first) {
            this.bulk = { kg: Math.round((Number(first.kg) || 0) * 1000) / 1000 };
        }
    }

    /** A new row: the next container number, no weight yet (DEC-236). */
    private blankCrate(): any {
        return { kg: null };
    }

    /** The tally always has a row to type in. */
    private ensureCrateRow(): void {
        if (!this.m.weighByTotal && !(this.m.crates ?? []).length) {
            this.m.crates = [this.blankCrate()];
        }
    }

    /** "Add container" adds the next numbered row and puts the cursor in it. */
    addOneCrate(): void {
        if (this.m.crates.length >= this.maxCrates) {
            return;
        }
        this.m.crates.push(this.blankCrate());
        this.syncCrates();
        this.focusCrate(this.m.crates.length - 1);
    }

    /** Weighed by total: the kg per container works out the number of containers (DEC-193). */
    applyPlan(): void {
        this.suggestBoxes();
        this.keepDraft();
    }

    /** By container or by total only. Back to containers, the total comes from the rows again. */
    onWeighMode(): void {
        if (!this.m.weighByTotal) {
            this.ensureCrateRow();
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
    /** DEC-255: what a new harvest records as not sold, one row per entry: kg, reason and note. */
    readonly reviewTables = (): ReviewTable[] => {
        const rows = this.isNew ? (this.m.disposals ?? []).filter((d: any) => Number(d.kg) > 0) : [];
        if (!rows.length) {
            return [];
        }
        const kg = (n: number) => `${n.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 3 })} kg`;
        const reason = (v: any) => this.Options.disposalReason.find((o: any) => o.value === v)?.label ?? '';
        return [
            {
                title: 'Not sold',
                columns: [{ label: 'Reason' }, { label: 'Kg', end: true }, { label: 'Note' }],
                rows: rows.map((d: any) => [reason(d.reason), kg(Number(d.kg)), (d.note ?? '').trim() || '—']),
                foot: rows.length > 1 ? ['Total', kg(rows.reduce((n: number, d: any) => n + Number(d.kg), 0)), ''] : undefined,
            },
        ];
    };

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

    /** DEC-194: the container rows in one line for the review: "5 × 30 kg and 1 × 28.4 kg". */
    containerSummary(): string {
        const parts = new Map<number, { n: number; kg: number }>();
        for (const c of this.m.crates ?? []) {
            if (!(Number(c.kg) > 0)) {
                continue;
            }
            const kg = Math.round((Number(c.kg) || 0) * 1000) / 1000;
            const part = parts.get(kg) ?? { n: 0, kg };
            part.n++;
            parts.set(kg, part);
        }
        const list = [...parts.values()];
        if (!list.length) {
            return '';
        }
        const text = list.map((p) => `${p.n} × ${fmt(p.kg)} kg`);
        const weights = text.length > 1 ? `${text.slice(0, -1).join(', ')} and ${text[text.length - 1]}` : text[0];
        // DEC-278: the kinds of container, e.g. "· 10 Banyera · 1 Tub".
        const harvestName = (this.m.containerName ?? '').trim();
        const kinds = summarizeContainers(
            (this.m.crates ?? []).filter((c: any) => Number(c.kg) > 0).map((c: any) => ({ containerName: (this.m.mixedContainers && (c.containerName ?? '').trim()) || harvestName })),
        );
        return kinds.mixed ? `${weights} · ${kinds.breakdownText}` : kinds.breakdown.length ? `${weights} · ${kinds.singular}` : weights;
    }

    /** DEC-193: the total as full containers at the usual kg and one part-full container; null without both. */
    totalTally(): { full: number; per: number; rest: number; count: number } | null {
        const total = Number(this.m.totalKg) || 0;
        const per = Math.round((Number(this.bulk?.kg) || 0) * 1000) / 1000;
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

    /** The estimated tally as container rows, to change any that differ. */
    fillFromTotal(): void {
        const tt = this.totalTally();
        if (!tt) {
            return;
        }
        const row = (kg: number) => ({ kg: Math.round(kg * 1000) / 1000 });
        this.m.crates = [...Array.from({ length: tt.full }, () => row(tt.per)), ...(tt.rest > 0 ? [row(tt.rest)] : [])];
        this.m.weighByTotal = false;
        this.syncCrates();
    }

    /** The weight a save needs: a total, or at least one container when weighing by container. */
    weightMissing(): boolean {
        return this.m.weighByTotal ? !(Number(this.m.totalKg) > 0) : !(this.crateKg() > 0);
    }

    removeCrate(i: number): void {
        if (this.m.crates[i]?.saleId || i < this.lastDispatchedIndex()) {
            return;
        }
        this.m.crates.splice(i, 1);
        this.ensureCrateRow();
        this.syncCrates();
    }

    /** By container, the total kg is the weighed rows' sum (rounded to grams) and the boxes their number, as the server does. */
    syncCrates(): void {
        if (!this.m.weighByTotal) {
            const weighed = (this.m.crates ?? []).filter((c: any) => Number(c.kg) > 0).length;
            this.m.totalKg = weighed ? Math.round(this.crateKg() * 1000) / 1000 : null;
            this.m.boxes = weighed || null;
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
    /** DEC-278: the farm's harvest containers, offered on the Container field; empty when they cannot be read. */
    readonly containerNames = signal<string[]>([]);

    // ---- Void and the limits a saved harvest keeps (DEC-243)

    voiding: { reason: string } | null = null;

    /** The first day a sale of this harvest was made; the harvest cannot be dated after it. */
    firstSaleDate(): string | null {
        const dates = (this.sales() ?? []).map((s) => String(s.saleDate ?? '').slice(0, 10)).filter((d) => d);
        return dates.length ? dates.sort()[0] : null;
    }

    /** The latest harvest time allowed: now, or the end of its first sale's day if earlier. */
    /** What is wrong with the harvest time, in words: later than now, after the first sale, or before stocking. */
    timeProblem(): string | null {
        const at = this.m?.harvestedAt;
        if (!at) {
            return null;
        }
        const now = FarmTime.nowInput();
        if (at > now) {
            return `Can't be later than now (${FarmTime.dateTime(FarmTime.fromLocalInput(now))}). For a harvest still going on, enter the time it started.`;
        }
        const first = this.firstSaleDate();
        if (first && at > `${first}T23:59`) {
            return `Can't be after its first sale, on ${FarmTime.date(first)}.`;
        }
        const min = this.stockedMin();
        if (min && at < min) {
            return `Can't be before stocking (${FarmTime.dateTime(FarmTime.fromLocalInput(min))}).`;
        }
        return null;
    }

    maxHarvestAt(): string {
        const first = this.firstSaleDate();
        const limit = first ? `${first}T23:59` : this.nowInput;
        return limit < this.nowInput ? limit : this.nowInput;
    }

    /** True when the saved harvest emptied the pond (Final, or Emergency with none left). */
    emptiedPond(): boolean {
        return this.h?.harvestType === 2 || (this.h?.harvestType === 3 && this.h?.shrimpLeft === false);
    }

    saleNumbers(): string {
        return (this.sales() ?? []).map((s) => s.dispatchReceiptNo).join(', ');
    }

    /** Containers in the form that are on a dispatch receipt; the server refuses changing them. */
    dispatchedInForm(): number {
        return (this.m?.crates ?? []).filter((c: any) => c.saleId).length;
    }

    /** Index of the last container on a receipt: removing any row before it would renumber it. */
    lastDispatchedIndex(): number {
        const crates: any[] = this.m?.crates ?? [];
        for (let i = crates.length - 1; i >= 0; i--) {
            if (crates[i].saleId) return i;
        }
        return -1;
    }

    startVoid(): void {
        this.voiding = { reason: '' };
        setTimeout(() => document.getElementById('vr')?.focus());
    }

    async voidHarvest(): Promise<void> {
        const h = this.h;
        if (!this.voiding || !h) return;
        const body = { id: h.id, reason: this.voiding.reason.trim(), rowVersion: h.rowVersion };
        if (await this.act(() => this.api.post('Harvest', 'Void', body))) {
            FormDrafts.clear(this.draftKey);
            this.notifySaved(h.lotCode ? `Harvest ${h.lotCode} voided.` : 'Harvest voided.');
            void this.router.navigate(['/app/harvests']);
        }
    }


    private tallyFor: any = null;
    private tallyCache: TallyRow[] = [];

    /** DEC-235: the saved tally for the Tally card, with each container's sale; built once per loaded harvest. */
    tallyRows(): TallyRow[] {
        if (this.tallyFor !== this.h) {
            this.tallyFor = this.h;
            this.tallyCache = (this.h?.crates ?? []).map((c: any) => ({
                crateNo: c.crateNo,
                containerName: c.containerName ?? null,
                kg: Number(c.kg),
                customerKg: c.saleKg ?? null,
                saleId: c.saleId ?? null,
                saleLabel: c.saleId ? [c.dispatchReceiptNo, c.customerName].filter((x: any) => !!x).join(' · ') || 'Sale' : null,
            }));
        }
        return this.tallyCache;
    }

    dispatchedCrates(): number {
        return (this.h?.crates ?? []).filter((c: any) => c.saleId).length;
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
            harvestType: this.m.harvestType,
            followUpOn: this.m.followUpOn || null,
            shrimpLeft: this.m.harvestType === 3 ? this.m.shrimpLeft : null,
            pondEmptiedConfirmed: this.m.harvestType === 2 && this.m.pondEmptiedConfirmed === true,
            emergencyReason: this.m.harvestType === 3 ? this.m.emergencyReason : null,
            emergencyNote: this.m.harvestType === 3 ? this.m.emergencyNote || null : null,
            totalKg: this.m.totalKg,
            boxes: this.m.boxes,
            abwG: this.m.abwG || null,
            useHarvestAbwForBiomass: this.m.harvestType === 1 && this.m.useHarvestAbwForBiomass === true,
            // DEC-193: the sample is weighed in kg; the server keeps grams.
            abwSampleWeightG: this.sampleComplete() ? Math.round(Number(this.m.abwSampleKg) * 1000 * 1000) / 1000 : null,
            abwSamplePieces: this.sampleComplete() ? Number(this.m.abwSamplePieces) : null,
            containerName: (this.m.containerName ?? '').trim() || null,
            crates: this.m.weighByTotal ? [] : (this.m.crates ?? []).filter((c: any) => c.kg > 0)
                .map((c: any) => ({ kg: Number(c.kg), containerName: this.m.mixedContainers ? (c.containerName ?? '').trim() || null : null })),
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
                this.editing = false;
            }
            this.notifySaved(body.harvestType === 2 ? 'Final harvest saved.' : body.harvestType === 3 ? 'Emergency harvest saved.' : 'Harvest saved.');
            if (saved?.warnings?.length) {
                this.showWarnings(saved.warnings);
            }
            // DEC-158: a new harvest opens on its own page, where its sales are added; a correction returns there too.
            this.router.navigate(saved?.id ? ['/app/harvests', saved.id] : ['/app/production/batches', body.batchId], { replaceUrl: true });
        }
    }


    startEdit(): void {
        this.editing = true;
        setTimeout(() => this.focusForm(), 0);
    }

    /** Puts the saved values back and closes the fields. */
    async cancelEdit(): Promise<void> {
        await this.init();
    }

    /** Correct it (DEC-188): the form is the harvest; go to the dead-at-harvest count, or the first field. */
    focusForm(): void {
        if (!this.isNew && !this.editing) {
            this.startEdit();
            return;
        }
        const field = document.getElementById('dah') ?? document.querySelector<HTMLElement>('form fieldset input:not(:disabled), form fieldset select:not(:disabled)');
        field?.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
        field?.focus({ preventScroll: true });
    }

    /** Whether a folded harvest field holds something, so its section opens by itself (DEC-96). */
    hasHarvestExtras(): boolean {
        return (this.m.finalCount != null && this.m.finalCount !== '') || this.m.useHarvestAbwForBiomass === false;
    }

    private async loadContainerNames(): Promise<void> {
        try {
            this.containerNames.set((await this.api.get<string[]>('Harvest', 'GetContainerNames')) ?? []);
        } catch {
            this.containerNames.set([]);
        }
    }
}

/** A number as typed: up to 3 decimals, no trailing zeros, thousands separated. */
function fmt(n: number): string {
    return Number(n).toLocaleString('en-US', { maximumFractionDigits: 3 });
}
