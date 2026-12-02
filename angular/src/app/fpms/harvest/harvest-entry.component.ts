import { Component, OnInit, signal } from '@angular/core';
import { FpmsPage } from '@shared/fpms/fpms-page';
import { FarmTime, newGuid } from '@shared/fpms/farm-time';
import { FormDrafts } from '@shared/fpms/drafts';
import { FPMS_IMPORTS } from '../shared-imports';
import { PRICE_METHODS, countFromAbw, isBelowBaseAbw, num, pricingBody, referencePrice } from '@shared/fpms/pricing';
import { PriceTermsComponent, SalePaymentComponent, initialPaymentOf } from '@shared/fpms/pricing-ui';
import { estimatedPieces } from '@shared/fpms/pieces';
import { DisposalReasons } from '@shared/fpms/labels';

/**
 * Harvest entry and detail (Ref 7.1, AC-14, step E): Partial or Total, grade lines on the farm's size grades, optional
 * counted shrimp, not-sold entries (DEC-67). DEC-140: Emergency harvests, and Weighed on, the quality checks and dead at harvest
 * are no longer on the form (saved values are kept and sent back unchanged). Optional crate tally and
 * ABW sample (DEC-80): with crates, the total kg and boxes come from them. Optional buyer and scale (DEC-81); for a new
 * harvest with a buyer, the sale can be recorded on the same form, like the paper tally sheet, and both save together;
 * its price terms and payment fields are the blocks the Sales form uses, with the same review step (DEC-85).
 * Crates can be graded one by one; the grade lines are then their sums (DEC-82). A saved harvest prints as a tally sheet.
 * The Total harvest marks the batch Harvested. A new harvest keeps a browser draft until it is saved (AC-25).
 */
@Component({
    standalone: true,
    imports: [...FPMS_IMPORTS, PriceTermsComponent, SalePaymentComponent],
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
                                <div class="fpms-stat-value">{{ h.totalKg | num: 2 }} kg</div>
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
                                                        <td data-label="Customer">{{ s.buyerName }}</td>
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
                    <form #f="ngForm" class="fpms-form-stack" (ngSubmit)="save()" fpmsReview="harvest" [fpmsReviewNew]="isNew" novalidate>
                        <fieldset [disabled]="readOnly">
                            <div class="fpms-panel">
                                <div class="fpms-panel-body">
                                    <div class="fpms-grid-row">
                                        <div class="fpms-field fpms-col-md-8">
                                            <label for="b">Batch <span class="fpms-danger">*</span></label>
                                            <select id="b" class="fpms-control" name="batchId" [(ngModel)]="m.batchId" (ngModelChange)="onBatch()" required [disabled]="!isNew">
                                                @for (x of batches; track x.id) {
                                                    <option [value]="x.id">{{ x.pondCode }} · {{ x.letter ? 'Batch ' + x.letter : x.batchCode }} ({{ x.status | label: L.BatchStatuses }})</option>
                                                }
                                            </select>
                                        </div>
                                        <div class="fpms-field fpms-col-md-4">
                                            <label class="fpms-block">Harvest type <span class="fpms-danger">*</span></label>
                                            @for (o of Options.harvestType; track o.value) {
                                                <div class="fpms-check fpms-check-radio fpms-check-inline">
                                                    <input type="radio" class="fpms-check-input" [id]="'ht' + o.value" name="harvestType" [value]="o.value" [(ngModel)]="m.harvestType" (ngModelChange)="keepDraft()" />
                                                    <label class="fpms-check-label" [for]="'ht' + o.value">{{ o.label }}</label>
                                                </div>
                                            }
                                            <small class="fpms-help fpms-muted">
                                                @if (m.harvestType === 2) {
                                                    The last harvest: the batch becomes Harvested. No harvest or log can be dated after it.
                                                } @else if (m.harvestType === 3) {
                                                    Emergency Harvest: record why it is urgent and whether shrimp remain. The batch becomes Harvested only when no shrimp remain.
                                                } @else {
                                                    Some shrimp stay in the pond.
                                                }
                                            </small>
                                        </div>
                                    </div>
                                    @if (m.harvestType === 2) {
                                        <div class="fpms-field fpms-space-top-2 fpms-space-bottom-3">
                                            <div class="fpms-check fpms-check-box">
                                                <input type="checkbox" class="fpms-check-input" id="pc" name="pondEmptiedConfirmed" [(ngModel)]="m.pondEmptiedConfirmed" (ngModelChange)="keepDraft()" required />
                                                <label class="fpms-check-label" for="pc">I confirm that no shrimp remain in the pond after this Final harvest. <span class="fpms-danger">*</span></label>
                                            </div>
                                            <small class="fpms-help fpms-muted">The batch will be marked Harvested only after this confirmation and the Final harvest are saved. Do not rely on the estimated remaining population alone.</small>
                                        </div>
                                    }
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
                                                <label class="fpms-block">Shrimp left in the pond? <span class="fpms-danger">*</span></label>
                                                <div class="fpms-check fpms-check-radio fpms-check-inline">
                                                    <input type="radio" class="fpms-check-input" id="sl1" name="shrimpLeft" [value]="true" [(ngModel)]="m.shrimpLeft" (ngModelChange)="keepDraft()" required />
                                                    <label class="fpms-check-label" for="sl1">Yes</label>
                                                </div>
                                                <div class="fpms-check fpms-check-radio fpms-check-inline">
                                                    <input type="radio" class="fpms-check-input" id="sl0" name="shrimpLeft" [value]="false" [(ngModel)]="m.shrimpLeft" (ngModelChange)="keepDraft()" required />
                                                    <label class="fpms-check-label" for="sl0">No</label>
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
                                            <label for="buyer">Customer</label>
                                            <select id="buyer" class="fpms-control" name="buyerId" [(ngModel)]="m.buyerId" (ngModelChange)="onBuyer()">
                                                <option value="">Not one customer / not decided</option>
                                                @for (b of buyers; track b.id) {
                                                    <option [value]="b.id" [disabled]="!b.isActive && b.id !== h?.buyerId">{{ b.name }}{{ b.isActive ? '' : ' (inactive)' }}</option>
                                                }
                                            </select>
                                            <small class="fpms-help fpms-muted">When one customer harvests or orders it. Their usual crate and price terms are filled in.</small>
                                        </div>
                                    </div>
                                    <div class="fpms-grid-row">
                                        <div class="fpms-field fpms-col-md-4">
                                            <label for="at">Harvest date and time <span class="fpms-danger">*</span></label>
                                            <input id="at" type="datetime-local" class="fpms-control" name="harvestedAt" [(ngModel)]="m.harvestedAt" (ngModelChange)="keepDraft()" required [max]="nowInput" />
                                        </div>
                                        <div class="fpms-field fpms-col-md-4">
                                            <label for="kg">Total weight (kg) <span class="fpms-danger">*</span></label>
                                            <input id="kg" type="number" min="0.001" step="0.001" class="fpms-control" name="totalKg" [(ngModel)]="m.totalKg" (ngModelChange)="keepDraft()" required [readonly]="hasCrates()" />
                                            <small class="fpms-help fpms-muted">{{ hasCrates() ? 'Added up from the crate tally.' : 'Weight of all the shrimp harvested.' }}</small>
                                        </div>
                                        <div class="fpms-field fpms-col-md-4">
                                            <label for="bx">Number of crates</label>
                                            <input id="bx" type="number" min="0" step="1" class="fpms-control" name="boxes" [(ngModel)]="m.boxes" (ngModelChange)="keepDraft()" [readonly]="hasCrates()" />
                                        </div>
                                    </div>
                                    <div class="fpms-grid-row">
                                        <div class="fpms-field fpms-col-md-4">
                                            <label for="sw">Harvest sample weight (g) <span class="fpms-danger">*</span></label>
                                            <input id="sw" type="number" min="0.01" step="0.01" class="fpms-control" name="abwSampleWeightG" [(ngModel)]="m.abwSampleWeightG" (ngModelChange)="onSample()" required placeholder="e.g. 5002" />
                                        </div>
                                        <div class="fpms-field fpms-col-md-4">
                                            <label for="sp">Harvest sample shrimp (pcs) <span class="fpms-danger">*</span></label>
                                            <input id="sp" type="number" min="1" step="1" class="fpms-control" name="abwSamplePieces" [(ngModel)]="m.abwSamplePieces" (ngModelChange)="onSample()" required placeholder="e.g. 414" />
                                            @if (sampleHalf()) { <small class="fpms-help fpms-danger">Enter both the weight and the pieces.</small> }
                                        </div>
                                        <div class="fpms-field fpms-col-md-4">
                                            <label for="abw">Average body weight (ABW, g)</label>
                                            <input id="abw" type="number" min="0.01" max="60" step="0.01" class="fpms-control" name="abwG" [(ngModel)]="m.abwG" (ngModelChange)="keepDraft()" readonly />
                                            @if (sampleComplete()) {
                                                <small class="fpms-help fpms-muted">Worked out: {{ m.abwSampleWeightG | num: 2 }} g ÷ {{ m.abwSamplePieces | num: 0 }} pieces</small>
                                            } @else {
                                                <small class="fpms-help fpms-muted">Worked out from the sample weight and pieces.</small>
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
                            <div class="fpms-panel">
                                <div class="fpms-panel-head">
                                    <a href="javascript:;" class="fpms-panel-title fpms-text-reset" role="button" (click)="showCrates = !showCrates" [attr.aria-expanded]="showCrates">
                                        <i class="fas fpms-icon-gap" [class.fa-chevron-right]="!showCrates" [class.fa-chevron-down]="showCrates" aria-hidden="true"></i>Crate tally (optional)
                                        @if (hasCrates()) { <span class="fpms-label fpms-label-secondary fpms-icon-gap">{{ m.crates.length }} · {{ m.totalKg | num: 3 }} kg</span> }
                                    </a>
                                </div>
                                @if (showCrates) {
                                    <div class="fpms-panel-body">
                                        @if (showGrades()) {
                                        <div class="fpms-check custom-switch fpms-space-bottom-2">
                                            <input type="checkbox" class="fpms-check-input" id="gradeCrates" name="gradeCrates" [(ngModel)]="m.gradeCrates" (ngModelChange)="syncCrates()" />
                                            <label class="fpms-check-label" for="gradeCrates">Grade each crate</label>
                                            <small class="fpms-help fpms-muted fpms-space-top-0">The size grading below then adds up the crates of each grade; ungraded crates go to "Ungraded / mixed".</small>
                                        </div>
                                        }
                                        <p class="fpms-small fpms-muted">Weigh crate by crate, as on the harvest tally sheet. The total kg and boxes then come from the crates. Leave empty to enter only the total. A crate with no type is just "Crate"; a crate type with an empty weight is weighed with the crate, and the crate's weight is subtracted.</p>
                                        @if (hasCrates()) {
                                            <div class="fpms-table-scroll tally-scroll fpms-space-bottom-2" [class.tally-long]="m.crates.length > 12">
                                                <table class="fpms-data-table fpms-table-compact fpms-table-hover fpms-no-bottom tally-table">
                                                    <thead>
                                                        <tr>
                                                            <th scope="col" class="fpms-align-end">#</th>
                                                            @if (showCrateType()) { <th scope="col">Crate type</th> }
                                                            @if (m.gradeCrates) { <th scope="col">Grade</th> }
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
                                                                    <td>
                                                                        <select class="custom-select custom-select-sm" [name]="'ct' + i" [(ngModel)]="c.containerTypeId" (ngModelChange)="setCrateType(c)" [attr.aria-label]="'Crate type of crate ' + (i + 1)">
                                                                            <option value="">Crate</option>
                                                                            @if (c.containerTypeId && !containerKnown(c.containerTypeId)) { <option [value]="c.containerTypeId">{{ c.containerName }}</option> }
                                                                            @for (t of containers; track t.id) { <option [value]="t.id">{{ t.name }}</option> }
                                                                        </select>
                                                                    </td>
                                                                }
                                                                @if (m.gradeCrates) {
                                                                    <td>
                                                                        <select class="custom-select custom-select-sm" [name]="'cg' + i" [(ngModel)]="c.sizeGradeId" (ngModelChange)="syncCrates()" [attr.aria-label]="'Size grade of crate ' + (i + 1)">
                                                                            <option value="">Ungraded</option>
                                                                            @for (o of gradedOptions(); track o.id) { <option [value]="o.id">{{ o.label }}</option> }
                                                                        </select>
                                                                    </td>
                                                                }
                                                                <td class="tally-kg">
                                                                    <input [id]="'cr' + i" type="number" inputmode="decimal" min="0.001" step="0.001" class="fpms-control fpms-control-compact fpms-align-end" [name]="'cr' + i" [(ngModel)]="c.kg" (ngModelChange)="syncCrates()" (keydown.enter)="nextCrate($event, i)" required [attr.aria-label]="'Kg of crate ' + (i + 1)" />
                                                                </td>
                                                                @if (crateTare() > 0) {
                                                                    <td class="fpms-align-end fpms-muted align-middle">{{ c.tareKg > 0 ? '− ' + (c.tareKg | num: 3) : '' }}</td>
                                                                    <td class="fpms-align-end align-middle" [class.fpms-danger]="c.kg > 0 && netOf(c) <= 0">{{ c.kg > 0 ? (netOf(c) | num: 3) : '' }}</td>
                                                                }
                                                                <td class="fpms-align-end fpms-muted align-middle">{{ runningKg(i) | num: 3 }}</td>
                                                                <td class="fpms-align-end">
                                                                    <button type="button" class="fpms-button fpms-button-compact fpms-button-link fpms-danger" (click)="removeCrate(i)" [attr.aria-label]="'Remove crate ' + (i + 1)"><i class="fas fa-times"></i></button>
                                                                </td>
                                                            </tr>
                                                        }
                                                    </tbody>
                                                    <tfoot>
                                                        <tr class="fpms-weight-bold">
                                                            <td class="fpms-align-end">{{ m.crates.length }}</td>
                                                            <td [attr.colspan]="(showCrateType() ? 1 : 0) + (m.gradeCrates ? 1 : 0) + 1" class="fpms-align-end">{{ m.crates.length === 1 ? 'crate' : 'crates' }}{{ crateTare() > 0 ? ' · ' + (scaleTotalKg() | num: 3) + ' kg on the scale' : '' }}</td>
                                                            @if (crateTare() > 0) {
                                                                <td class="fpms-align-end fpms-muted">− {{ crateTare() | num: 3 }}</td>
                                                                <td class="fpms-align-end">{{ crateKg() | num: 3 }}</td>
                                                            }
                                                            <td class="fpms-align-end">{{ crateKg() | num: 3 }} kg</td>
                                                            <td></td>
                                                        </tr>
                                                        @if (m.gradeCrates && crateGradeSums().length > 1) {
                                                            <tr class="fpms-small fpms-muted">
                                                                <td></td>
                                                                <td [attr.colspan]="(showCrateType() ? 1 : 0) + 1 + 1 + (crateTare() > 0 ? 2 : 0) + 2">
                                                                    @for (g of crateGradeSums(); track g.label) { <span class="fpms-space-end-3">{{ g.label }}: {{ g.count }} × · {{ g.kg | num: 3 }} kg</span> }
                                                                </td>
                                                            </tr>
                                                        }
                                                    </tfoot>
                                                </table>
                                            </div>
                                            <p class="fpms-small fpms-muted fpms-space-bottom-2">Press Enter after each weight to go to the next crate; on the last crate, Enter adds a new one of the same type and grade.</p>
                                        }
                                        <div class="fpms-grid-row fpms-align-end-items">
                                            <div class="fpms-field fpms-col-auto fpms-space-bottom-2">
                                                <button type="button" class="fpms-button fpms-button-compact fpms-button-secondary" (click)="addOneCrate()" [disabled]="m.crates.length >= maxCrates"><i class="fas fa-plus fpms-icon-gap"></i>Add crate</button>
                                            </div>
                                            <div class="fpms-field fpms-col-auto fpms-space-bottom-2">
                                                <label class="fpms-small fpms-no-bottom" for="bulkN">Add</label>
                                                <input id="bulkN" type="number" min="1" max="200" step="1" class="fpms-control fpms-control-compact" style="width: 5rem" name="bulkN" [(ngModel)]="bulk.count" [ngModelOptions]="{ standalone: true }" />
                                            </div>
                                            <div class="fpms-field fpms-col-auto fpms-space-bottom-2">
                                                <label class="fpms-small fpms-no-bottom" for="bulkC">Crate type</label>
                                                <select id="bulkC" class="custom-select custom-select-sm" style="min-width: 9rem" name="bulkC" [(ngModel)]="bulk.containerTypeId" (ngModelChange)="onBulkContainer()" [ngModelOptions]="{ standalone: true }">
                                                    <option value="">Crate</option>
                                                    @for (t of containers; track t.id) { <option [value]="t.id">{{ t.name }}</option> }
                                                </select>
                                            </div>
                                            @if (m.gradeCrates) {
                                                <div class="fpms-field fpms-col-auto fpms-space-bottom-2">
                                                    <label class="fpms-small fpms-no-bottom" for="bulkG">grade</label>
                                                    <select id="bulkG" class="custom-select custom-select-sm" name="bulkG" [(ngModel)]="bulk.sizeGradeId" [ngModelOptions]="{ standalone: true }">
                                                        <option value="">Ungraded</option>
                                                        @for (o of gradedOptions(); track o.id) { <option [value]="o.id">{{ o.label }}</option> }
                                                    </select>
                                                </div>
                                            }
                                            <div class="fpms-field fpms-col-auto fpms-space-bottom-2">
                                                <label class="fpms-small fpms-no-bottom" for="bulkKg">{{ bulkTare() > 0 ? 'scale kg each (with the crate)' : 'kg each' }}</label>
                                                <input id="bulkKg" type="number" min="0.001" step="0.001" class="fpms-control fpms-control-compact" style="width: 6rem" name="bulkKg" [(ngModel)]="bulk.kg" [ngModelOptions]="{ standalone: true }" />
                                            </div>
                                            <div class="fpms-field fpms-col-auto fpms-space-bottom-2">
                                                <button type="button" class="fpms-button fpms-button-compact fpms-button-secondary" (click)="addBulk()" [disabled]="!(bulk.count > 0) || !(bulk.kg > 0) || m.crates.length + bulk.count > maxCrates">Add</button>
                                            </div>
                                            @if (canManageContainers) {
                                                <div class="fpms-field fpms-col-auto fpms-space-bottom-2 fpms-margin-auto-start fpms-small"><a routerLink="/app/farm/settings/crate-types">Crate types</a></div>
                                            }
                                        </div>
                                    </div>
                                }
                            </div>
                            <!-- Size grading only on farms that grade, or on a harvest graded before grading was turned off (DEC-100). -->
                            @if (showGrades()) {
                            <div class="fpms-panel">
                                <div class="fpms-panel-head"><h3 class="fpms-panel-title">Size grading</h3></div>
                                <div class="fpms-panel-body fpms-space-0">
                                    <div class="fpms-table-scroll">
                                    <table class="fpms-data-table fpms-table-compact fpms-no-bottom">
                                        <thead><tr><th>Size grade</th><th class="fpms-align-end" style="width: 9rem">Kg</th>@if (!isNew) {<th class="fpms-align-end">Sold</th>}<th class="fpms-align-end"><span class="fpms-visually-hidden">Actions</span></th></tr></thead>
                                        <tbody>
                                            @for (g of m.gradeLines; track $index) {
                                                <tr>
                                                    <td>
                                                        <select class="fpms-control fpms-control-compact" [name]="'gs' + $index" [(ngModel)]="g.sizeGradeId" (ngModelChange)="keepDraft()" required aria-label="Size grade" [disabled]="g.soldKg > 0 || gradedByCrate()">
                                                            @for (o of grades; track o.id) {
                                                                <option [value]="o.id" [disabled]="usedGrade(o.id, g)">{{ o.label }}{{ o.isUngraded ? ' (pieces from ABW)' : '' }}</option>
                                                            }
                                                        </select>
                                                    </td>
                                                    <td><input type="number" [min]="g.soldKg || 0.001" step="0.001" class="fpms-control fpms-control-compact fpms-align-end" [name]="'gk' + $index" [(ngModel)]="g.kg" (ngModelChange)="keepDraft()" required aria-label="Kg" [readonly]="gradedByCrate()" /></td>
                                                    @if (!isNew) { <td class="fpms-align-end fpms-small">{{ g.soldKg | num: 3 }}</td> }
                                                    <td class="fpms-align-end">
                                                        @if (!(g.soldKg > 0) && !gradedByCrate()) {
                                                            <button type="button" class="fpms-button fpms-button-compact fpms-button-danger" (click)="m.gradeLines.splice($index, 1); keepDraft()" aria-label="Remove"><i class="fas fa-times"></i></button>
                                                        }
                                                    </td>
                                                </tr>
                                            }
                                        </tbody>
                                        <tfoot>
                                            <tr>
                                                <td><button type="button" class="fpms-button fpms-button-compact fpms-button-secondary" (click)="addGrade()" [disabled]="m.gradeLines.length >= grades.length || gradedByCrate()"><i class="fas fa-plus fpms-icon-gap"></i>Add grade</button></td>
                                                <td [class.fpms-danger]="gradeOver()" colspan="3"><strong>{{ gradeKg() | num: 3 }}</strong> of {{ m.totalKg || 0 | num: 3 }} kg graded</td>
                                            </tr>
                                        </tfoot>
                                    </table>
                                    </div>
                                    @if (gradeOver()) {
                                        <p class="fpms-danger fpms-small fpms-padding-inline-3 fpms-space-bottom-2">Graded kilograms cannot exceed the harvest total.</p>
                                    } @else if (m.totalKg > 0 && gradeKg() > 0 && gradeKg() < m.totalKg) {
                                        <p class="fpms-warning-text fpms-small fpms-padding-inline-3 fpms-space-bottom-2">{{ m.totalKg - gradeKg() | num: 3 }} kg is not graded. Only graded kg can be sold; add it as "Ungraded / mixed" to sell it.</p>
                                    }
                                </div>
                            </div>
                            }
                            <div class="fpms-panel">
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
                                                                <td>{{ DisposalReasons[d.reason] || 'Other' }}</td>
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
                            @if (isNew && m.buyerId && canSell) {
                                <div class="fpms-panel fpms-panel-outline fpms-panel-primary">
                                    <div class="fpms-panel-head">
                                        <div class="fpms-check custom-switch">
                                            <input type="checkbox" class="fpms-check-input" id="sell" name="sell" [(ngModel)]="m.sell" (ngModelChange)="keepDraft()" />
                                            <label class="fpms-check-label" for="sell">Record the sale to {{ buyerName() }} now (tally sheet)</label>
                                        </div>
                                    </div>
                                    @if (m.sell) {
                                        <div class="fpms-panel-body">
                                            <p class="fpms-small fpms-muted">@if (showGrades()) { All {{ sellKg() | num: 3 }} kg are sold to this customer at one price{{ gradeKg() > 0 ? ', on every grade line' : ' as "Ungraded / mixed"' }}. Splitting between customers or grades at different prices: save the harvest alone, then record each sale. } @else { All {{ sellKg() | num: 3 }} kg are sold to this customer at one price. Splitting between customers at different prices: save the harvest alone, then record each sale. }</p>
                                            @if (m.sale.priceMethod === 2 && abwSchemes.length) {
                                                <div class="fpms-field">
                                                    <label for="absale">Farm pricing scheme</label>
                                                    <select id="absale" class="fpms-control" name="saleAbwScheme" [(ngModel)]="m.sale.abwSchemeId" (ngModelChange)="applyAbwScheme($event)">
                                                        <option value="">Choose a scheme or enter custom terms</option>
                                                        @for (s of abwSchemes; track s.id) { <option [value]="s.id">{{ s.name }} · base {{ s.baseAbwG }}g</option> }
                                                    </select>
                                                </div>
                                            }
                                            <div class="fpms-grid-row">
                                                <div class="fpms-field fpms-col-md-4">
                                                    <label for="spm">Price</label>
                                                    <select id="spm" class="fpms-control" name="salePriceMethod" [(ngModel)]="m.sale.priceMethod" (ngModelChange)="onSaleMethod()">
                                                        @for (o of methodsFor(m.sale); track o.value) { <option [ngValue]="o.value">{{ o.label }}</option> }
                                                    </select>
                                                </div>
                                                <div class="fpms-field fpms-col-md-4">
                                                    <label for="spp">Price per kg (₱) @if (!perGradePricing()) {<span class="fpms-danger">*</span>}</label>
                                                    <input id="spp" type="number" min="0" step="0.01" class="fpms-control" name="salePrice" [(ngModel)]="m.sale.pricePerKg" (ngModelChange)="keepDraft()" [required]="!perGradePricing()" [placeholder]="perGradePricing() ? 'per grade' : ''" />
                                                </div>
                                                <div class="fpms-field fpms-col-md-4">
                                                    <label>Total amount</label>
                                                    <div class="fpms-control-plain fpms-weight-bold">{{ saleTotal() | php }}</div>
                                                </div>
                                            </div>
                                            <fpms-price-terms [t]="m.sale" key="sale" [tables]="saleTables()" [abw]="saleAbw()" [count]="saleCount()" [editShrimp]="false" shrimpSource="from the sample above" (changed)="applySaleFormula()"></fpms-price-terms>
                                            @if (m.sale.priceMethod > 1 && perGradePricing()) {
                                                <p class="fpms-small fpms-muted fpms-space-bottom-2">Several grades: each grade is priced from its own count, as listed. The price above applies to none of them.</p>
                                                <ul class="fpms-small fpms-space-bottom-2">
                                                    @for (x of saleLines(); track x.label) { <li>{{ x.label }}: {{ x.kg | num: 3 }} kg × {{ x.price != null ? (x.price | php) : '—' }}</li> }
                                                </ul>
                                            }
                                            <fpms-sale-payment [m]="m.sale" key="salepay" [total]="saleTotal()" [minDue]="saleDay()" (changed)="keepDraft()"></fpms-sale-payment>
                                            <p class="fpms-small fpms-muted fpms-no-bottom">Both are saved together, and the dispatch receipt opens. Edit them later on their own pages.</p>
                                        </div>
                                    }
                                </div>
                            }
                        </fieldset>
                        @if (!isNew && h) {
                            <p class="fpms-small fpms-muted">
                                Recorded by {{ h.recordedBy }}, {{ h.creationTime | farmDateTime }} · {{ h.harvestedPieces | num: 0 }} pieces ·
                                sold {{ h.soldKg | num: 2 }} kg · not sold {{ h.notSoldKg | num: 2 }} kg
                                @if (h.unaccountedKg > 0) { · <span class="fpms-warning-text">{{ h.unaccountedKg | num: 2 }} kg available to sell · follow up {{ h.followUpDue ? 'was due' : 'by' }} {{ h.followUpOn | farmDate }}</span> }
                            </p>
                        }
                        @if (!readOnly) {
                            @if (selling() && review) {
                                <div class="fpms-panel fpms-panel-outline fpms-panel-primary">
                                    <div class="fpms-panel-head"><h3 class="fpms-panel-title">Check before saving</h3></div>
                                    <div class="fpms-panel-body">
                                        <p class="fpms-space-bottom-1">{{ buyerName() }} · {{ saleDay() | farmDate }} · {{ showGrades() ? saleLines().length + ' grade line(s)' : (sellKg() | num: 3 : true) + ' kg' }}{{ m.sale.dueDate ? ' · due ' + (m.sale.dueDate | farmDate) : '' }}</p>
                                        <ul class="fpms-small fpms-space-bottom-1">
                                            @for (x of saleLines(); track x.label) { <li>{{ x.label }}: {{ x.kg | num: 3 }} kg × {{ x.price != null ? (x.price | php) : '—' }}</li> }
                                        </ul>
                                        <p class="fpms-space-bottom-1">Total <strong>{{ sellKg() | num: 3 }} kg</strong> for <strong>{{ saleTotal() | php }}</strong>; paid now {{ (m.sale.paidInFull ? saleTotal() : m.sale.paidNow || 0) | php }}.</p>
                                        <p class="fpms-small fpms-muted fpms-no-bottom">The harvest and the sale are saved together, and a dispatch receipt number is assigned. The dispatch receipt is for the farm's records, not an official receipt.</p>
                                    </div>
                                    <div class="fpms-panel-foot">
                                        <button type="button" class="fpms-button fpms-button-primary fpms-icon-gap" [disabled]="busy() || !f.form.valid || gradeOver() || sampleHalf() || saleBelowBaseAbw()" (click)="save(true)">Save harvest and sale</button>
                                        <button type="button" class="fpms-button fpms-button-secondary" (click)="review = false">Back</button>
                                    </div>
                                </div>
                            } @else {
                                <div class="fpms-form-foot">
                                    <button type="submit" class="fpms-button fpms-button-primary fpms-button-large" [disabled]="busy() || !f.form.valid || gradeOver() || sampleHalf() || saleBelowBaseAbw()">{{ isNew ? (selling() ? 'Review harvest and sale' : 'Save harvest') : 'Save changes' }}</button>
                                    <a class="fpms-button fpms-button-secondary fpms-button-large" routerLink="/app/harvests">Cancel</a>
                                    <fpms-form-hint [form]="f"></fpms-form-hint>
                                </div>
                            }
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
            .tally-table td {
                vertical-align: middle;
            }
            .tally-table .tally-kg {
                width: 8rem;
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
    showCrates = false;
    readonly maxCrates = 1000;
    bulk: any = { count: null, containerTypeId: '', kg: null };
    /** Active crate types (DEC-80); the default is picked first in the quick add. "" = a plain crate. */
    containers: any[] = [];
    buyers: any[] = [];
    h: any = null;
    batch: any = null;
    batches: any[] = [];
    grades: any[] = [];
    m: any = {};
    restoredAt: string | null = null;
    disposalKg: number | null = null;
    disposalReason = 1;
    disposalNote = '';
    readonly nowInput = FarmTime.nowInput();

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
        this.grades = await this.api.get<any[]>('Harvest', 'GetGradeOptions');
        this.containers = (await this.api.get<any[]>('ContainerType', 'GetAll')).filter((t) => t.isActive);
        this.buyers = await this.api.get<any[]>('TallySheet', 'GetBuyerOptions');
        this.tables = []; // price tables are no longer offered (DEC-158)
        this.abwSchemes = this.can('Farm.Sales') ? await this.api.get<any[]>('Sale', 'GetBaseAbwPricingSchemes') : [];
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
                gradeLines: h.gradeLines.map((g: any) => ({ sizeGradeId: g.sizeGradeId, kg: g.kg, soldKg: g.soldKg })),
                disposals: h.disposals.map((d: any) => ({ ...d })),
                // The scale reading is shown again: gross when a container weight was subtracted, else net.
                buyerId: h.buyerId ?? '',
                // Only a day the farmer chose is kept; the farm's default day is shown but never saved as a choice (DEC-140).
                followUpOn: h.followUpChosenOn ?? '',
                crates: (h.crates ?? []).map((c: any) => ({ kg: c.grossKg ?? c.kg, containerTypeId: c.containerTypeId ?? '', containerName: c.containerName, tareKg: c.tareKg, sizeGradeId: c.sizeGradeId ?? '' })),
                gradeCrates: (h.crates ?? []).some((c: any) => c.sizeGradeId),
            };
            // A saved harvest opens on "Where it went"; its crate tally is one click away (DEC-86).
            this.showCrates = false;
            // A grade that has since been deactivated stays selectable for this harvest.
            for (const g of h.gradeLines) {
                if (!this.grades.some((o) => o.id === g.sizeGradeId)) {
                    this.grades = [...this.grades, { id: g.sizeGradeId, label: g.sizeLabel, isUngraded: g.isUngraded }];
                }
            }
        }
        this.loading = false;
    }

    private blank(batchId: string): any {
        return {
            batchId, harvestType: 1, harvestedAt: FarmTime.nowInput(), totalKg: null, boxes: null, abwG: null, useHarvestAbwForBiomass: true, abwSampleWeightG: null, abwSamplePieces: null,
            finalCount: null, deadAtHarvest: null, shrimpLeft: null, pondEmptiedConfirmed: false, emergencyReason: null, emergencyNote: '', followUpOn: '', smoothShell: null, intactAppendages: null, noNecrosis: null, qualityNotes: '', gradeLines: [], disposals: [], crates: [],
            buyerId: '', weighedBy: null, sell: false, sale: this.blankSale(), gradeCrates: false,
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
                this.m.sale = { ...this.blankSale(), ...(this.m.sale ?? {}) };
                this.showCrates = this.m.crates.length > 0;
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

    usedGrade(id: string, self: any): boolean {
        return this.m.gradeLines.some((g: any) => g !== self && g.sizeGradeId === id);
    }

    addGrade(): void {
        const free = this.grades.find((o) => !this.m.gradeLines.some((g: any) => g.sizeGradeId === o.id));
        this.m.gradeLines.push({ sizeGradeId: free?.id ?? '', kg: null, soldKg: 0 });
        this.keepDraft();
    }

    gradeKg(): number {
        return (this.m.gradeLines ?? []).reduce((s: number, g: any) => s + (Number(g.kg) || 0), 0);
    }

    gradeOver(): boolean {
        return this.m.totalKg > 0 && this.gradeKg() > Number(this.m.totalKg) + 0.0005;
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

    /** Graded crates: count and shrimp kg per grade, for the table footer. */
    crateGradeSums(): { label: string; count: number; kg: number }[] {
        const by = new Map<string, { label: string; count: number; kg: number }>();
        for (const c of this.m.crates ?? []) {
            const label = this.gradedOptions().find((o) => o.id === c.sizeGradeId)?.label ?? 'Ungraded';
            const row = by.get(label) ?? { label, count: 0, kg: 0 };
            row.count++;
            row.kg += Math.max(0, this.netOf(c));
            by.set(label, row);
        }
        return Array.from(by.values());
    }

    /** Enter in a crate's kg: go to the next crate, or add one (same type and grade, no weight) after the last. Never submits the form. */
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

    private container(id: string): any {
        return this.containers.find((t) => t.id === id);
    }

    /** The quick add starts on the default container with its usual kg; the count is always typed. */
    resetBulk(): void {
        const d = this.containers.find((t) => t.isDefault);
        this.bulk = { count: null, containerTypeId: d?.id ?? '', kg: d ? this.scaleKg(d) : null, sizeGradeId: '' };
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

    addBulk(): void {
        this.pushCrates(this.bulk.count, this.bulk.containerTypeId, this.bulk.kg);
        this.bulk.count = null;
    }

    private pushCrates(count: any, containerTypeId: string, kg: any): void {
        const t = this.container(containerTypeId);
        const n = Math.min(Number(count) || 0, this.maxCrates - this.m.crates.length);
        for (let i = 0; i < n; i++) {
            this.m.crates.push({
                kg: kg > 0 ? Number(kg) : null, containerTypeId: t?.id ?? '', containerName: t?.name ?? null, tareKg: t?.tareKg ?? null,
                sizeGradeId: this.m.gradeCrates ? this.bulk.sizeGradeId || '' : '',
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
        if (this.hasCrates()) {
            this.m.totalKg = Math.round(this.crateKg() * 1000) / 1000;
            this.m.boxes = this.m.crates.length;
        }
        if (this.gradedByCrate()) {
            this.gradeLinesFromCrates();
        }
        this.keepDraft();
    }

    /** Grades a crate can take: the farm's count grades ("Ungraded" is the empty choice). */
    gradedOptions(): any[] {
        return this.grades.filter((g) => !g.isUngraded);
    }

    /**
     * Size grades are shown on farms that grade (DEC-100), and on a harvest that already has a real grade line or a graded
     * crate (graded before the farm turned grading off), so its grades can still be read and corrected.
     */
    showGrades(): boolean {
        return (
            this.grading ||
            (this.m?.gradeLines ?? []).some((g: any) => g.sizeGradeId && !this.grades.find((o) => o.id === g.sizeGradeId)?.isUngraded) ||
            (this.m?.crates ?? []).some((c: any) => !!c.sizeGradeId)
        );
    }

    /** True when crates are graded one by one: the grade lines then come from the crates (DEC-82). */
    gradedByCrate(): boolean {
        return !!this.m.gradeCrates && this.hasCrates();
    }

    /** The grade lines as the server will set them: net kg per crate grade, ungraded crates on "Ungraded / mixed". */
    private gradeLinesFromCrates(): void {
        const ungraded = this.grades.find((g) => g.isUngraded)?.id ?? '';
        const sums = new Map<string, number>();
        for (const c of this.m.crates) {
            const id = c.sizeGradeId || ungraded;
            sums.set(id, (sums.get(id) ?? 0) + this.netOf(c));
        }
        const sold = new Map<string, number>((this.m.gradeLines ?? []).map((g: any) => [g.sizeGradeId, g.soldKg || 0]));
        this.m.gradeLines = Array.from(sums, ([sizeGradeId, kg]) => ({ sizeGradeId, kg: Math.round(kg * 1000) / 1000, soldKg: sold.get(sizeGradeId) ?? 0 }));
    }

    sampleComplete(): boolean {
        return this.m.abwSampleWeightG > 0 && this.m.abwSamplePieces > 0;
    }

    sampleHalf(): boolean {
        const w = this.m.abwSampleWeightG, p = this.m.abwSamplePieces;
        const has = (v: any) => v !== null && v !== '' && v !== undefined;
        return has(w) !== has(p);
    }

    /** ABW = sample weight ÷ pieces, rounded to 0.01 g like the paper tally (5,002 g ÷ 414 = 12.08 g). */
    onSample(): void {
        if (this.sampleComplete()) {
            this.m.abwG = Math.round((Number(this.m.abwSampleWeightG) / Number(this.m.abwSamplePieces)) * 100) / 100;
        }
        this.keepDraft();
    }

    get canSell(): boolean {
        return this.can('Farm.Sales');
    }

    readonly methods = PRICE_METHODS;

    /** Price by count is offered only when the sale already uses it: the partner farm always sells by kg (DEC-90). */
    methodsFor(t: any): typeof PRICE_METHODS {
        return PRICE_METHODS.filter((o) => o.value !== 3 || t?.priceMethod === 3);
    }
    /** True while the harvest-form sale is shown for a last check before saving (DEC-85). */
    review = false;
    /** The harvest's sales (DEC-158); null while loading. */
    readonly sales = signal<any[] | null>(null);


    dispatchedCrates(): number {
        return (this.h?.crates ?? []).filter((c: any) => c.saleId).length;
    }
    /** Active price tables (DEC-82), loaded only for users who can sell. */
    tables: any[] = [];
    /** Active farm-level Base ABW presets, selected for this sale rather than inherited from a buyer. */
    abwSchemes: any[] = [];

    blankSale(): any {
        return {
            priceMethod: 1, pricePerKg: null, basePricePerKg: null, baseAbwG: null, stepPerG: null, priceAbwG: null, baseCountPerKg: null, stepPerCount: null, priceTableId: '',
            paymentTerms: '', dueDate: '', paidNow: null, paidMethod: '', paidInFull: true,
        };
    }

    buyerName(): string {
        return this.buyers.find((b) => b.id === this.m.buyerId)?.name ?? 'the customer';
    }

    /** A new harvest's buyer suggests their usual crate type, scale and terms (from their last harvest and sale). */
    async onBuyer(): Promise<void> {
        this.keepDraft();
        if (!this.isNew || !this.m.buyerId) {
            this.m.sell = false;
            return;
        }
        // The buyer is found and the price agreed before harvest (DEC-90), so choosing the buyer turns on recording the sale.
        this.m.sell = this.canSell;
        const d = await this.api.get<any>('TallySheet', 'GetBuyerDefaults', { buyerId: this.m.buyerId });
        if (d?.containerTypeId && this.containers.some((t) => t.id === d.containerTypeId) && !this.hasCrates()) {
            this.bulk.containerTypeId = d.containerTypeId;
            this.onBulkContainer();
        }
        if (this.m.weighedBy == null && d?.weighedBy) {
            this.m.weighedBy = d.weighedBy;
        }
        const sale = this.m.sale;
        if (!sale.paymentTerms && d?.paymentTerms) {
            sale.paymentTerms = d.paymentTerms;
        }
        // Pricing is selected per sale from the farm's configured schemes, never inherited from buyer defaults.
        this.keepDraft();
    }

    selling(): boolean {
        return this.isNew && !!this.m.buyerId && this.canSell && !!this.m.sell;
    }

    /** Graded kg, or the whole total when nothing is graded (it is sold as "Ungraded / mixed"). */
    sellKg(): number {
        return this.gradeKg() > 0 ? this.gradeKg() : Number(this.m.totalKg) || 0;
    }

    /** DEC-140: shrimp in this harvest, estimated from its weight and ABW (graded lines by their grade's middle count). */
    piecesEstimate(): number | null {
        const lines = (this.m.gradeLines ?? []).map((l: any) => {
            const grade = this.grades.find((g) => g.id === l.sizeGradeId);
            const saved = this.h?.gradeLines?.find((g: any) => g.sizeGradeId === l.sizeGradeId);
            return {
                kg: l.kg,
                minCountPerKg: grade?.minCountPerKg ?? saved?.minCountPerKg,
                maxCountPerKg: grade?.maxCountPerKg ?? saved?.maxCountPerKg,
            };
        });
        return estimatedPieces(this.m.totalKg, this.m.abwG, lines);
    }

    /** The harvest's count from its ABW (whole pieces per kg), used by count and table pricing. */
    saleCount(): number | null {
        return countFromAbw(num(this.m.abwG));
    }

    saleFormula(): number | null {
        return referencePrice(this.m.sale, num(this.m.abwG), this.saleCount(), this.tables);
    }

    /** The harvest's sampled ABW as a number, for the shared price terms. */
    saleAbw(): number | null {
        return num(this.m.abwG);
    }

    /** True when selling via Base ABW while the harvest ABW is below the base ABW floor (C-09). */
    saleBelowBaseAbw(): boolean {
        return this.selling() && isBelowBaseAbw(this.m.sale, this.saleAbw());
    }

    /** The sale date of a harvest-form sale: the farm-local harvest date. */
    saleDay(): string {
        return String(this.m.harvestedAt ?? '').slice(0, 10);
    }

    saleTables(): any[] {
        return this.tables
            .filter((t) => !t.buyerId || t.buyerId === this.m.buyerId || t.id === this.m.sale?.priceTableId)
            .sort((a, b) => Number(b.buyerId === this.m.buyerId) - Number(a.buyerId === this.m.buyerId));
    }

    onSaleMethod(): void {
        // Pricing is selected for this sale, not inherited from the buyer or another transaction.
        this.applySaleFormula();
    }

    applyAbwScheme(schemeId: string): void {
        const scheme = this.abwSchemes.find((x) => x.id === schemeId);
        if (!scheme) return;
        Object.assign(this.m.sale, {
            basePricePerKg: scheme.basePricePerKg,
            baseAbwG: scheme.baseAbwG,
            stepPerG: scheme.stepPerG,
            priceAbwG: null,
        });
        this.applySaleFormula();
    }

    /** Count and table pricing with several grades: each grade follows its own count (as the server does). */
    perGradePricing(): boolean {
        return (this.m.sale.priceMethod === 3 || this.m.sale.priceMethod === 4) && this.gradeLinesForSale().length > 1;
    }

    private gradeLinesForSale(): any[] {
        return (this.m.gradeLines ?? []).filter((g: any) => g.sizeGradeId && g.kg > 0);
    }

    /** What the sale will sell: one line per grade (or the whole total as ungraded), with its price per kg. */
    saleLines(): { label: string; kg: number; price: number | null }[] {
        const lines = this.gradeLinesForSale();
        if (!lines.length) {
            return [{ label: 'Ungraded / mixed', kg: Number(this.m.totalKg) || 0, price: num(this.m.sale.pricePerKg) }];
        }
        return lines.map((g: any) => {
            const grade = this.grades.find((o) => o.id === g.sizeGradeId);
            let price = num(this.m.sale.pricePerKg);
            if (this.perGradePricing()) {
                const mid = grade?.minCountPerKg && grade?.maxCountPerKg ? (grade.minCountPerKg + grade.maxCountPerKg) / 2 : (grade?.minCountPerKg ?? grade?.maxCountPerKg ?? null);
                price = referencePrice(this.m.sale, num(this.m.abwG), mid ?? this.saleCount(), this.tables);
                price = price == null ? null : Math.max(0, price);
            }
            return { label: grade?.label ?? '', kg: Number(g.kg) || 0, price };
        });
    }

    applySaleFormula(): void {
        const p = this.saleFormula();
        if (p !== null && p >= 0) {
            this.m.sale.pricePerKg = p;
        }
        this.keepDraft();
    }

    saleTotal(): number {
        return this.saleLines().reduce((sum, x) => sum + Math.round(x.kg * (x.price ?? 0) * 100) / 100, 0);
    }

    sellableKg(): number {
        return (this.h?.gradeLines ?? []).reduce((s: number, g: any) => s + (g.unsoldKg || 0), 0);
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

    /** `confirmed` is true only from the review card's button, so Enter in a field never saves a sale unchecked. */
    async save(confirmed = false): Promise<void> {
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
            buyerId: this.m.buyerId || null,
            weighedBy: this.m.weighedBy ?? null,
            totalKg: this.m.totalKg,
            boxes: this.m.boxes,
            abwG: this.m.abwG || null,
            useHarvestAbwForBiomass: this.m.harvestType === 1 && this.m.useHarvestAbwForBiomass === true,
            abwSampleWeightG: this.sampleComplete() ? Number(this.m.abwSampleWeightG) : null,
            abwSamplePieces: this.sampleComplete() ? Number(this.m.abwSamplePieces) : null,
            // Every crate sends its tare (0 when none), so a later change to the container's empty weight does not alter it.
            crates: (this.m.crates ?? []).filter((c: any) => c.kg > 0)
                .map((c: any) => ({
                    kg: Number(c.kg), containerTypeId: c.containerTypeId || null, tareKg: Number(c.tareKg) || 0,
                    sizeGradeId: this.m.gradeCrates ? c.sizeGradeId || null : null,
                })),
            finalCount: this.m.finalCount === '' ? null : this.m.finalCount,
            deadAtHarvest: this.m.deadAtHarvest === '' ? null : this.m.deadAtHarvest,
            smoothShell: this.m.smoothShell,
            intactAppendages: this.m.intactAppendages,
            noNecrosis: this.m.noNecrosis,
            qualityNotes: this.m.qualityNotes,
            gradeLines: this.m.gradeLines.filter((g: any) => g.sizeGradeId && g.kg > 0).map((g: any) => ({ sizeGradeId: g.sizeGradeId, kg: Number(g.kg) })),
            disposals: this.m.disposals.filter((d: any) => d.kg > 0).map((d: any) => ({ kg: Number(d.kg), reason: d.reason, note: d.note })),
        };
        if (this.selling()) {
            // The sale is checked before it is saved, as on the Sales form (DEC-85).
            if (!this.review || !confirmed) {
                this.review = true;
                return;
            }
            await this.saveWithSale(body);
            return;
        }
        let saved: any;
        const ok = await this.act(async () => (saved = this.isNew ? await this.api.post<any>('Harvest', 'Create', body) : await this.api.put<any>('Harvest', 'Update', body)));
        if (ok) {
            if (this.isNew) {
                FormDrafts.clear(this.draftKey);
            }
            this.notifySaved(body.harvestType === 2 ? 'Final harvest saved.' : body.harvestType === 3 ? 'Emergency harvest saved.' : 'Harvest saved.');
            if (saved?.warnings?.length) {
                this.showWarnings(saved.warnings);
            }
            this.router.navigate(['/app/production/batches', saved?.batchId ?? body.batchId], { queryParams: { tab: 'harvests' }, replaceUrl: true });
        }
    }

    /** Tally sheet (DEC-81): the harvest and its sale save together, then the dispatch receipt opens. */
    private async saveWithSale(body: any): Promise<void> {
        if (!body.gradeLines.length) {
            const ungraded = this.grades.find((g) => g.isUngraded);
            if (ungraded) {
                body.gradeLines = [{ sizeGradeId: ungraded.id, kg: Number(this.m.totalKg) }];
            }
        }
        const s = this.m.sale;
        const sale: any = {
            ...pricingBody(s),
            pricePerKg: num(s.pricePerKg) ?? 0,
            paymentTerms: s.paymentTerms, dueDate: s.dueDate || null,
        };
        // Paid on the farm-local harvest date, which is the sale date.
        const paid = initialPaymentOf(s, this.saleTotal(), String(this.m.harvestedAt).slice(0, 10));
        if (paid) {
            sale.initialPayment = paid;
        }
        let saved: any;
        if (await this.act(async () => (saved = await this.api.post<any>('TallySheet', 'Save', { harvest: body, sale })))) {
            FormDrafts.clear(this.draftKey);
            this.notifySaved(`Harvest and sale saved as ${saved.sale.dispatchReceiptNo}.`);
            if (saved.warnings?.length) {
                this.showWarnings(saved.warnings);
            }
            this.router.navigate(['/app/sales', saved.sale.id], { replaceUrl: true });
        }
    }

    /** Whether a folded harvest field holds something, so its section opens by itself (DEC-96). */
    hasHarvestExtras(): boolean {
        return (this.m.finalCount != null && this.m.finalCount !== '') || this.m.useHarvestAbwForBiomass === false;
    }
}
