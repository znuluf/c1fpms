import { Component, OnInit } from '@angular/core';
import { FpmsPage } from '@shared/fpms/fpms-page';
import { FarmTime, newGuid } from '@shared/fpms/farm-time';
import { WizardSteps } from '@shared/fpms/wizard-steps';
import { joinNames } from '@shared/fpms/labels';
import { FPMS_IMPORTS } from '../shared-imports';
import { optimalState } from './water-quality';
import { CulturePlanEditorComponent, CulturePlanModel, samePlan } from './culture-plan-editor.component';

interface Allocation {
    pond: any;
    selected: boolean;
    plCount: number | null;
    stockedAt: string;
    acclimationMinutes: number | null;
    technicianUserIds: number[];
    initialSurvivalEstimatePct: number | null;
    targetHarvestAbwG: number | null;
    maxCultureDays: number;
    plan: CulturePlanModel;
    readings: Record<string, number | null>;
}

/** What a batch aims for and expects (DEC-198): its harvest targets and culture plan. */
interface PlanTarget {
    targetHarvestAbwG: number | null;
    maxCultureDays: number;
    plan: CulturePlanModel;
}

/**
 * Stock a batch, a page with one continuous stepper (Refs 5.1–5.3; AC-08 to AC-10; DEC-198):
 * Fry delivery → Ponds → Pond details (with pre-stocking water quality) → Culture plan → Review → Create.
 * Entered data is kept when moving back. Nothing is saved until Create.
 */
@Component({
    standalone: true,
    imports: [...FPMS_IMPORTS, CulturePlanEditorComponent],
    template: `
        <!-- DEC-198: a page, not a dialog: room for several ponds, its own address, and Back moves between steps. -->
        <fpms-page-header [title]="cycleCode ? 'Stock a batch · ' + cycleCode : 'Stock a batch'" subtitle="Stock fry from one delivery into prepared ponds. Nothing is saved until the last step."
            [backLink]="closeLink" [backLabel]="cycleId ? 'Cycle' : 'Batches'"></fpms-page-header>
        <section class="fpms-page">
            <div class="fpms-page-inner">
                <ol class="fpms-steps fpms-stepper fpms-space-bottom-4" aria-label="Progress">
                    @for (s of stepNames; track $index) {
                        <li [class.active]="step === $index" [class.done]="step > $index" [attr.aria-current]="step === $index ? 'step' : null">
                            <span class="n">
                                @if (step > $index) { <i class="fas fa-check" aria-hidden="true"></i><span class="fpms-visually-hidden">Done:</span> } @else { {{ $index + 1 }} }
                            </span>
                            <span class="t">{{ s }}</span>
                        </li>
                    }
                </ol>
                @if (loading) {
                    <fpms-loading></fpms-loading>
                } @else if (loadError) {
                    <div class="fpms-alert fpms-alert-danger" role="alert">
                        <p>Stocking options could not be loaded. Check your connection and try again.</p>
                        <button type="button" class="fpms-button fpms-button-compact fpms-button-danger" [disabled]="loading" (click)="init()">Try again</button>
                    </div>
                } @else {
                    @switch (step) {
                        @case (0) {
                            <div class="fpms-panel">
                                <div class="fpms-panel-head"><h3 class="fpms-panel-title">Fry source</h3></div>
                                <div class="fpms-panel-body">
                                    @if (!options.deliveries.length) {
                                        <fpms-empty text="No Received fry delivery is waiting to be stocked. Record a delivery and set its status to Received first." icon="fas fa-truck">
                                            @if (can('Farm.FryDeliveries')) {
                                                <a routerLink="/app/resources/fry-deliveries" class="fpms-button fpms-button-compact fpms-button-primary">Go to fry deliveries</a>
                                            }
                                        </fpms-empty>
                                    }
                                    @if (options.deliveries.length) {
                                        <p class="fpms-muted">Newest first. Choose the delivery you are stocking from; you can enter the record on any day.</p>
                                    }
                                    <!-- Each delivery as a tile: what it is, then how much is left to stock (DEC-114). -->
                                    <div class="fpms-choices" role="radiogroup" aria-label="Fry delivery">
                                        @for (d of shownDeliveries; track d.id) {
                                            <div class="fpms-check fpms-check-radio fpms-choice-row">
                                                <input type="radio" class="fpms-check-input" [id]="'d' + d.id" name="delivery" [value]="d.id" [(ngModel)]="deliveryId" (ngModelChange)="confirmDelivery = false" [disabled]="!!cycleId" />
                                                <label class="fpms-check-label" [for]="'d' + d.id">
                                                    <span class="fpms-choice-title">@if (d.fryFarmReference) { <span class="fpms-ref">{{ d.fryFarmReference }}</span> } @else { {{ d.fryReceiptNo }} } <span class="fpms-label fpms-label-info fpms-icon-gap">{{ ago(d.daysSinceReceived) }}</span></span>
                                                    <span class="fpms-block">{{ d.hatcheryName }} <span class="fpms-pond-tag">{{ d.hatcheryShortCode }}</span> · arrived {{ d.receivedAtUtc ? (d.receivedAtUtc | farmDateTime) : (d.deliveryDate | farmDate) }}@if (d.fryFarmReference && d.fryReceiptNo) { · receipt {{ d.fryReceiptNo }} }</span>
                                                    <span class="fpms-block"><strong>{{ d.plLeft | num: 0 }} PL left</strong> of {{ d.plReceived | num: 0 }} · {{ d.plAgeDays != null ? 'PL' + d.plAgeDays : 'PL age not recorded' }}</span>
                                                </label>
                                            </div>
                                        }
                                    </div>
                                </div>
                                <div class="fpms-panel-foot fpms-wizard-foot">
                                    <button class="fpms-button fpms-button-primary" [disabled]="!delivery" (click)="go(1)">Next: ponds</button>
                                    <button class="fpms-button fpms-button-secondary" type="button" (click)="close()">Cancel</button>
                                </div>
                            </div>
                        }
                        @case (1) {
                            <div class="fpms-panel">
                                <div class="fpms-panel-head fpms-flex fpms-align-center-items">
                                    <h3 class="fpms-panel-title fpms-margin-auto-end">Ponds and PL allocation</h3>
                                    <span [class.fpms-danger]="remaining < 0">Remaining: <strong>{{ remaining | num: 0 }}</strong> of {{ delivery.plLeft | num: 0 }} PL</span>
                                </div>
                                <div class="fpms-panel-body fpms-space-0 fpms-table-scroll">
                                    @if (!allocations.length) {
                                        <fpms-empty text="No pond is marked Prepared. Record its preparation and select Mark prepared on the pond page." icon="fas fa-water">
                                            <a routerLink="/app/ponds" class="fpms-button fpms-button-compact fpms-button-primary">Go to ponds</a>
                                        </fpms-empty>
                                    } @else {
                                        @if (delivery.plannedPonds?.length) {
                                            <p class="fpms-small fpms-padding-inline-3 fpms-space-top-2 fpms-space-bottom-0">
                                                <i class="fas fa-clipboard-list fpms-icon-gap" aria-hidden="true"></i>This delivery's planned ponds are chosen with their planned PL. Change them to what you actually stock; a pond outside the plan can be stocked too.
                                            </p>
                                        }
                                        @for (m of missingPlanned(); track m.pondId) {
                                            <p class="fpms-small fpms-warning-text fpms-padding-inline-3 fpms-space-top-1 fpms-space-bottom-0">
                                                <i class="fas fa-exclamation-triangle fpms-icon-gap" aria-hidden="true"></i>{{ m.pondCode }} is planned but {{ m.preparationState === 'Not being prepared' ? 'not being prepared' : 'still being prepared' }}. Mark it prepared on its pond page before stocking it, or stock another pond.
                                            </p>
                                        }
                                        <p class="fpms-small fpms-muted fpms-padding-inline-3 fpms-space-top-2 fpms-space-bottom-2">Enter the actual PL counted at the farm for each pond (not the hatchery order/PO quantity). Survival and stocking density use this actual PL stocked count.</p>
                                        <!-- Four columns: the pond with its size, system and preparation; the count; the density against its band (DEC-114). -->
                                        <table class="fpms-data-table fpms-no-bottom">
                                            <thead><tr><th>Pond</th><th>Prepared</th><th class="fpms-align-end" style="width: 10rem">Stocking count (PL)</th><th class="fpms-align-end" style="width: 13rem">Density</th></tr></thead>
                                            <tbody>
                                                @for (a of allocations; track a.pond.id) {
                                                    <tr [class.fpms-row-selected]="a.selected">
                                                        <td>
                                                            <div class="fpms-check fpms-check-box">
                                                                <input type="checkbox" class="fpms-check-input" [id]="'al' + a.pond.id" [(ngModel)]="a.selected" [disabled]="reservedElsewhere(a)" />
                                                                <label class="fpms-check-label" [for]="'al' + a.pond.id"><span class="fpms-pond-tag">{{ a.pond.pondCode }}</span> {{ a.pond.name }}</label>
                                                            </div>
                                                            <!-- DEC-261: the plan is a guide; a pond planned for another delivery cannot be used. -->
                                                            @if (plannedFor(a); as pl) {
                                                                <span class="fpms-label fpms-label-info">Planned · {{ pl.plannedPlCount | num: 0 }} PL</span>
                                                            } @else if (reservedElsewhere(a)) {
                                                                <div class="fpms-small fpms-muted">Planned for another delivery</div>
                                                            } @else if (a.selected && delivery.plannedPonds?.length) {
                                                                <div class="fpms-small fpms-muted">Not in this delivery's plan</div>
                                                            }
                                                            <div class="fpms-muted">{{ a.pond.areaM2 | num: 0 }} m² · {{ a.pond.farmingSystem | label: L.FarmingSystems }}</div>
                                                        </td>
                                                        <td>{{ a.pond.preparedAtUtc | farmDateTime }}</td>
                                                        <td><input type="number" min="1" step="1" class="fpms-control fpms-align-end" [(ngModel)]="a.plCount" [disabled]="!a.selected" [attr.aria-label]="'PL for ' + a.pond.pondCode" /></td>
                                                        <td class="fpms-align-end">
                                                            @if (a.selected && a.plCount) {
                                                                <span class="fpms-nowrap" [class.fpms-warning-text]="densityState(a) !== 'within'" [class.fpms-weight-bold]="densityState(a) !== 'within'">{{ a.plCount / a.pond.areaM2 | num: 1 }} PL/m²@if (densityState(a) !== 'within') { <i class="fas fa-exclamation-triangle fpms-icon-gap" aria-hidden="true"></i> }</span>
                                                                @if (densityState(a) !== 'within') {
                                                                    <div class="fpms-warning-text fpms-wrap-text">{{ densityState(a) === 'above' ? 'Above' : 'Below' }} the {{ bandText(a.pond) }}</div>
                                                                    <div class="fpms-muted fpms-wrap-text">You can still save.</div>
                                                                } @else {
                                                                    <div class="fpms-muted fpms-wrap-text">{{ bandText(a.pond) }}</div>
                                                                }
                                                            } @else {
                                                                <span class="fpms-muted">—</span>
                                                                <div class="fpms-muted fpms-wrap-text">{{ bandText(a.pond) }}</div>
                                                            }
                                                        </td>
                                                    </tr>
                                                }
                                            </tbody>
                                        </table>
                                    }
                                </div>
                                @if (options.blockedPonds.length) {
                                    <div class="fpms-panel-body fpms-border-top">
                                        <strong>Prepared but not available:</strong>
                                        <ul class="fpms-no-bottom">
                                            @for (p of options.blockedPonds; track p.id) {
                                                <li>{{ p.pondCode }}: {{ p.blockedReason }}</li>
                                            }
                                        </ul>
                                    </div>
                                }
                                <div class="fpms-panel-foot fpms-wizard-foot">
                                    <button class="fpms-button fpms-button-secondary" (click)="go(0)">Back</button>
                                    <button class="fpms-button fpms-button-primary" [disabled]="!selected.length || remaining < 0 || selected.some(badCount)" (click)="go(2)">Next: pond details</button>
                                    @if (remaining < 0) { <span class="fpms-danger fpms-small fpms-space-start-2">The allocations exceed the PL left in this delivery.</span> }
                                </div>
                            </div>
                        }
                        @case (2) {
                            @for (a of selected; track a.pond.id; let first = $first) {
                                <div class="fpms-panel">
                                    <div class="fpms-panel-head fpms-flex fpms-align-center-items">
                                        <h3 class="fpms-panel-title fpms-margin-auto-end">{{ a.pond.pondCode }} · {{ a.plCount | num: 0 }} PL · {{ a.plCount / a.pond.areaM2 | num: 1 }} PL/m²</h3>
                                        <span class="fpms-muted">{{ a.pond.areaM2 | num: 0 }} m² · max depth {{ a.pond.maxDepthM | num: 2 }} m · {{ a.pond.farmingSystem | label: L.FarmingSystems }}</span>
                                        @if (!first) {
                                            <button class="fpms-button fpms-button-compact fpms-button-secondary fpms-space-start-2" (click)="copyFromFirst(a)">Copy from {{ selected[0].pond.pondCode }}</button>
                                        }
                                    </div>
                                    <div class="fpms-panel-body">
                                        <div class="fpms-grid-row">
                                            <div class="fpms-field fpms-col-md-6">
                                                <label [for]="'sa' + a.pond.id">Stocking date and time <span class="fpms-danger">*</span></label>
                                                <input [id]="'sa' + a.pond.id" type="datetime-local" class="fpms-control" [(ngModel)]="a.stockedAt" [min]="windowMin" [max]="windowMax" required />
                                                <small class="fpms-help" [class.fpms-danger]="!inWindow(a)" [class.fpms-muted]="inWindow(a)">
                                                    From {{ delivery.deliveryDate | farmDate }} (received) to now.
                                                </small>
                                            </div>
                                            @if (people.length) {
                                                <fieldset class="fpms-field fpms-col-md-6" role="group" [attr.aria-labelledby]="'tu' + a.pond.id">
                                                    <legend [id]="'tu' + a.pond.id" class="fpms-group-label">Assigned technician(s)</legend>
                                                    <div class="fpms-people">
                                                        @for (p of people; track p.id) {
                                                            <div class="fpms-check fpms-check-box">
                                                                <input type="checkbox" class="fpms-check-input" [id]="'tu' + a.pond.id + '-' + p.id" [checked]="a.technicianUserIds.includes(p.id)" (change)="toggleTech(a, p.id)"
                                                                    [disabled]="!a.technicianUserIds.includes(p.id) && a.technicianUserIds.length >= 4" />
                                                                <label class="fpms-check-label" [for]="'tu' + a.pond.id + '-' + p.id">{{ p.name }}</label>
                                                            </div>
                                                        }
                                                    </div>
                                                    <small class="fpms-help fpms-muted">One person, or two who share the pond. You can change it, or add a cover, on the batch page.</small>
                                                </fieldset>
                                            } @else if (!can('Farm.Production.Manage')) {
                                                <div class="fpms-field fpms-col-md-6">
                                                    <span class="fpms-group-label">Assigned technician(s)</span>
                                                    <p class="fpms-no-bottom"><i class="fas fa-user fpms-icon-gap" aria-hidden="true"></i>You. The pond is added to My pond; the Farm Owner can name someone else.</p>
                                                </div>
                                            }
                                        </div>
                                        <h4 class="fpms-section-h fpms-space-top-3">Pond water before stocking</h4>
                                        <div class="fpms-grid-row">
                                            @for (p of stockingParams; track p.code) {
                                                <div class="fpms-field fpms-col-6 fpms-col-md-3">
                                                    <label [for]="'wq' + p.code + a.pond.id">{{ p.name }} <span class="fpms-danger">*</span></label>
                                                    <div class="fpms-input-group">
                                                        <input [id]="'wq' + p.code + a.pond.id" type="number" step="any" class="fpms-control" [(ngModel)]="a.readings[p.code]" required [min]="p.physicalMin" [max]="p.physicalMax" />
                                                        <div class="fpms-input-group-append"><span class="fpms-input-group-addon">{{ p.unitCode }}</span></div>
                                                    </div>
                                                    <small class="fpms-help" [class.fpms-muted]="state(p, a) === 'ok' || state(p, a) === 'empty'" [class.fpms-warning-text]="state(p, a) === 'out'" [class.fpms-danger]="state(p, a) === 'invalid'">
                                                        @switch (state(p, a)) {
                                                            @case ('out') { <i class="fas fa-exclamation-triangle fpms-icon-gap"></i>Outside {{ p.optimalRange }}; saved and flagged. {{ advice(p, a) }} }
                                                            @case ('invalid') { Not physically possible ({{ p.physicalMin }}–{{ p.physicalMax }}). }
                                                            @default { Optimal {{ p.optimalRange }} }
                                                        }
                                                    </small>
                                                </div>
                                            }
                                        </div>
                                        <details class="fpms-fold" [open]="a.acclimationMinutes != null || a.initialSurvivalEstimatePct != null">
                                            <summary>More details <span class="fpms-fold-hint">acclimation, survival estimate</span></summary>
                                            <div class="fpms-grid-row">
                                                <div class="fpms-field fpms-col-md-6">
                                                    <label [for]="'ac' + a.pond.id">Acclimation (minutes)</label>
                                                    <input [id]="'ac' + a.pond.id" type="number" min="0" max="600" class="fpms-control" [(ngModel)]="a.acclimationMinutes" />
                                                </div>
                                                <div class="fpms-field fpms-col-md-6">
                                                    <label [for]="'is' + a.pond.id">Initial survival estimate (%)</label>
                                                    <input [id]="'is' + a.pond.id" type="number" min="0" max="100" step="0.1" class="fpms-control" [(ngModel)]="a.initialSurvivalEstimatePct" />
                                                </div>
                                            </div>
                                        </details>
                                    </div>
                                </div>
                            }
                            <div class="fpms-wizard-foot">
                                <button class="fpms-button fpms-button-secondary" (click)="go(1)">Back</button>
                                <button class="fpms-button fpms-button-primary" [disabled]="!detailsValid()" (click)="go(3)">Next: culture plan</button>
                                @if (!detailsValid()) { <span class="fpms-wizard-note">Enter a stocking time within the delivery's window and DO, temperature, pH and salinity for every pond.</span> }
                            </div>
                        }
                        @case (3) {
                            <!-- DEC-198: the culture plan each batch keeps. Starts from Farm settings; changes here apply to these batches only. -->
                            <form #pf="ngForm" novalidate (ngSubmit)="planValid() && go(4)">
                                <div class="fpms-panel">
                                    <div class="fpms-panel-head"><h3 class="fpms-panel-title">Culture plan</h3></div>
                                    <div class="fpms-panel-body">
                                        <p class="fpms-muted">What each batch aims for and what its daily records will expect. It starts from Farm settings; a change here applies to these batches only. After stocking, a batch's plan can be changed from a chosen day on its page.</p>
                                        @if (selected.length > 1) {
                                            <div class="fpms-field">
                                                <span class="fpms-group-label" id="pm-l">Plan for {{ selected.length }} ponds</span>
                                                <div class="fpms-radio-row" role="radiogroup" aria-labelledby="pm-l">
                                                    <div class="fpms-check fpms-check-radio fpms-check-inline">
                                                        <input type="radio" class="fpms-check-input" id="pm0" name="planPerPond" [value]="false" [(ngModel)]="planPerPond" (ngModelChange)="onPlanMode()" />
                                                        <label class="fpms-check-label" for="pm0">One plan for all</label>
                                                    </div>
                                                    <div class="fpms-check fpms-check-radio fpms-check-inline">
                                                        <input type="radio" class="fpms-check-input" id="pm1" name="planPerPond" [value]="true" [(ngModel)]="planPerPond" (ngModelChange)="onPlanMode()" />
                                                        <label class="fpms-check-label" for="pm1">A plan for each pond</label>
                                                    </div>
                                                </div>
                                            </div>
                                        }
                                    </div>
                                </div>
                                @for (t of planTargets(); track t.key) {
                                    <div class="fpms-panel">
                                        <div class="fpms-panel-head fpms-flex fpms-align-center-items">
                                            <h3 class="fpms-panel-title fpms-margin-auto-end">{{ t.title }}</h3>
                                            <fpms-badge [text]="isDefault(t.target) ? 'Farm settings' : 'Changed for this batch'" [tone]="isDefault(t.target) ? 'secondary' : 'info'"></fpms-badge>
                                        </div>
                                        <div class="fpms-panel-body">
                                            <h4 class="fpms-section-h">Harvest targets</h4>
                                            <div class="fpms-grid-row">
                                                <div class="fpms-field fpms-col-md-6">
                                                    <label [for]="'ta-' + t.key">Target harvest ABW (g) <span class="fpms-danger">*</span></label>
                                                    <input [id]="'ta-' + t.key" [name]="'ta-' + t.key" type="number" min="0.1" max="60" step="0.1" class="fpms-control" [(ngModel)]="t.target.targetHarvestAbwG" required />
                                                    <small class="fpms-help fpms-muted">{{ options.defaultHarvestTargetAbwG != null ? 'Farm settings: ' + options.defaultHarvestTargetAbwG + ' g.' : 'No farm default set. Enter the target before stocking.' }}</small>
                                                </div>
                                                <div class="fpms-field fpms-col-md-6">
                                                    <label [for]="'mc-' + t.key">Maximum days of culture (DOC) <span class="fpms-danger">*</span></label>
                                                    <div class="fpms-input-group">
                                                        <input [id]="'mc-' + t.key" [name]="'mc-' + t.key" type="number" min="1" max="180" step="1" class="fpms-control" [(ngModel)]="t.target.maxCultureDays" required />
                                                        <div class="fpms-input-group-append"><span class="fpms-input-group-addon">days</span></div>
                                                    </div>
                                                    <small class="fpms-help fpms-muted">Farm settings: {{ options.defaultMaxCultureDays }} days. A limit, not a required wait: harvest earlier when the target ABW is reached.</small>
                                                </div>
                                            </div>
                                            <h4 class="fpms-section-h fpms-space-top-3">Daily records</h4>
                                            <fpms-culture-plan [plan]="t.target.plan" [parameters]="options.waterParameters" [idPrefix]="'cp-' + t.key"></fpms-culture-plan>
                                            @if (!isDefault(t.target)) {
                                                <button type="button" class="fpms-button fpms-button-compact fpms-button-link fpms-padding-inline-0 fpms-space-top-3" (click)="resetPlan(t.target)">Use Farm settings again</button>
                                            }
                                        </div>
                                    </div>
                                }
                                <div class="fpms-wizard-foot">
                                    <button type="button" class="fpms-button fpms-button-secondary" (click)="go(2)">Back</button>
                                    <button type="submit" class="fpms-button fpms-button-primary" [disabled]="!planValid()">Next: review</button>
                                    @if (!planValid()) { <span class="fpms-wizard-note">Enter the target ABW (0.1 to 60 g), the maximum DOC (1 to 180), 1 to 8 feeding times, and a number for each scheduled water test.</span> }
                                </div>
                            </form>
                        }
                        @case (4) {
                            <div class="fpms-panel">
                                <div class="fpms-panel-head"><h3 class="fpms-panel-title">Review</h3></div>
                                <div class="fpms-panel-body">
                                    <div class="fpms-alert fpms-alert-neutral fpms-border fpms-space-bottom-3">
                                        <div>
                                            Fry delivery <fpms-ref [text]="delivery.fryFarmReference || delivery.fryReceiptNo" [link]="['/app/resources/fry-deliveries', delivery.id]" /> from {{ delivery.hatcheryName }}@if (delivery.fryFarmReference && delivery.fryReceiptNo) { (receipt {{ delivery.fryReceiptNo }}) },
                                            arrived <strong>{{ delivery.receivedAtUtc ? (delivery.receivedAtUtc | farmDateTime) : (delivery.deliveryDate | farmDate) }}</strong> ({{ ago(delivery.daysSinceReceived) }}),
                                            {{ delivery.plAgeDays != null ? 'PL' + delivery.plAgeDays : 'PL age not recorded' }}.
                                        </div>
                                        <div class="fpms-check fpms-check-box fpms-space-top-2">
                                            <input type="checkbox" class="fpms-check-input" id="confirmDelivery" [(ngModel)]="confirmDelivery" />
                                            <label class="fpms-check-label" for="confirmDelivery">These are the fry from this delivery.</label>
                                        </div>
                                    </div>
                                    <p class="fpms-space-bottom-2">
                                        @if (cycleCode) { Adds batches to cycle <strong>{{ cycleCode }}</strong>. } @else { Starts a new production cycle (Active); its code is generated when you create it. }
                                    </p>
                                    <p class="fpms-muted">Each batch keeps this culture plan. A later change to Farm settings does not change it; it can be changed from a chosen day on the batch page.</p>
                                    <div class="fpms-table-scroll">
                                    <table class="fpms-data-table fpms-table-compact">
                                        <thead><tr><th>Pond · stocked</th><th>Culture plan</th><th class="fpms-align-end">PL · PL/m²</th><th>DO / Temp / pH / Sal</th></tr></thead>
                                        <tbody>
                                            @for (a of selected; track a.pond.id) {
                                                <tr>
                                                    <td><span class="fpms-pond-tag">{{ a.pond.pondCode }}</span><div class="fpms-muted fpms-nowrap">{{ stockedText(a.stockedAt) }}</div>@if (people.length) { <div class="fpms-muted">{{ peopleNames(a.technicianUserIds) }}</div> } @else if (!can('Farm.Production.Manage')) { <div class="fpms-muted">Assigned to you</div> }</td>
                                                    @let pt = targetOf(a);
                                                    <td>
                                                        {{ pt.targetHarvestAbwG | num: 1 }} g ABW · max {{ pt.maxCultureDays }} DOC
                                                        <div class="fpms-muted">{{ planLine(pt.plan) }}</div>
                                                        <fpms-badge [text]="isDefault(pt) ? 'Farm settings' : 'Changed for this batch'" [tone]="isDefault(pt) ? 'secondary' : 'info'"></fpms-badge>
                                                    </td>
                                                    <td class="fpms-align-end">
                                                        {{ a.plCount | num: 0 }}
                                                        <div class="fpms-nowrap" [class.fpms-muted]="densityState(a) === 'within'" [class.fpms-warning-text]="densityState(a) !== 'within'">{{ a.plCount / a.pond.areaM2 | num: 1 }} PL/m²@if (densityState(a) !== 'within') { <i class="fas fa-exclamation-triangle fpms-icon-gap" aria-hidden="true"></i><span class="fpms-visually-hidden">outside the range</span> }</div>
                                                    </td>
                                                    <td>{{ readingsLine(a) }}</td>
                                                </tr>
                                            }
                                        </tbody>
                                        <tfoot>
                                            <tr><th colspan="2">Total allocated</th><th class="fpms-align-end">{{ allocated | num: 0 }}</th><th colspan="2">PL left after this: {{ remaining | num: 0 }}</th></tr>
                                        </tfoot>
                                    </table>
                                    </div>
                                </div>
                                <div class="fpms-panel-foot fpms-wizard-foot">
                                    <button class="fpms-button fpms-button-secondary" (click)="go(3)">Back</button>
                                    <button class="fpms-button fpms-button-primary fpms-button-large" [disabled]="busy() || !confirmDelivery" (click)="create()">
                                        @if (busy()) { <i class="fas fa-spinner fa-spin fpms-icon-gap"></i> }
                                        Create {{ selected.length === 1 ? 'batch' : selected.length + ' batches' }}
                                    </button>
                                </div>
                            </div>
                        }
                        @case (5) {
                            <div class="fpms-panel fpms-panel-outline fpms-panel-success">
                                <div class="fpms-panel-head"><h3 class="fpms-panel-title">Created</h3></div>
                                <div class="fpms-panel-body">
                                    <p>
                                        Cycle <a [routerLink]="['/app/production/cycles', result.cycleId]"><strong>{{ result.cycleCode }}</strong></a>
                                        {{ result.cycleCreated ? 'started (Active)' : 'updated' }}. PL left in the delivery: {{ result.plLeft | num: 0 }}.
                                    </p>
                                    <ul>
                                        @for (b of result.batches; track b.id) {
                                            <li><a [routerLink]="['/app/production/batches', b.id]">{{ b.pondCode }}</a> · {{ b.stockingDensityPerM2 | num: 1 }} PL/m²</li>
                                        }
                                    </ul>
                                    <fpms-warnings [warnings]="result.warnings"></fpms-warnings>
                                </div>
                            </div>
                        }
                    }
                }
            </div>
        </section>
    `,
})
export class CreateBatchComponent extends FpmsPage implements OnInit {
    /** Step names in the step bar. The created batches (step 4) are the result of Review, not a step of their own (DEC-96). */
    readonly stepNames = ['Fry delivery', 'Ponds', 'Pond details', 'Culture plan', 'Review'];
    readonly nowInput = FarmTime.nowInput();
    step = 0;
    options: any = null;
    loading = true;
    loadError = false;
    cycleId: string | null = null;
    private planAppliedFor: string | null = null;

    close(): void {
        void this.router.navigate(this.closeLink);
    }

    /** Cancel returns to the cycle it was opened from, or to the batch list. */
    get closeLink(): any[] {
        return this.cycleId ? ['/app/production/cycles', this.cycleId] : ['/app/production/batches'];
    }
    cycleCode: string | null = null;
    deliveryId: string | null = null;
    allocations: Allocation[] = [];
    stockingParams: any[] = [];
    result: any = null;
    confirmDelivery = false;
    private clientRequestId = newGuid();

    /** DEC-76: every received, open delivery is offered, newest first, whatever its age. */
    get shownDeliveries(): any[] {
        return this.options?.deliveries ?? [];
    }

    /** The stocking date can be any time from the delivery's received date up to now. */
    get windowMin(): string {
        return this.delivery ? `${this.delivery.deliveryDate}T00:00` : '';
    }

    get windowMax(): string {
        return this.nowInput;
    }

    /** The stocking time as the farm reads it: "Sep 13, 2026 7:30 AM". */
    stockedText(local: string): string {
        return local ? FarmTime.dateTime(FarmTime.fromLocalInput(local)) : '—';
    }

    inWindow(a: Allocation): boolean {
        return !!a.stockedAt && a.stockedAt >= this.windowMin && a.stockedAt <= this.windowMax;
    }

    ago(days: number): string {
        return days === 0 ? 'today' : days === 1 ? '1 day ago' : `${days} days ago`;
    }

    densityState(a: Allocation): 'within' | 'below' | 'above' {
        const d = (Number(a.plCount) || 0) / a.pond.areaM2;
        if (a.pond.bandMinPlM2 != null && d < a.pond.bandMinPlM2) {
            return 'below';
        }
        if (a.pond.bandMaxPlM2 != null && d > a.pond.bandMaxPlM2) {
            return 'above';
        }
        return 'within';
    }

    bandText(p: any): string {
        if (p.bandMinPlM2 == null && p.bandMaxPlM2 == null) {
            return 'no range set (Farm standards)';
        }
        return `range ${p.bandMinPlM2 ?? 0}–${p.bandMaxPlM2 ?? '∞'} PL/m² (${p.bandSource ?? 'standard'})`;
    }

    get delivery(): any {
        return this.options?.deliveries.find((d: any) => d.id === this.deliveryId);
    }

    get selected(): Allocation[] {
        return this.allocations.filter((a) => a.selected);
    }

    get allocated(): number {
        return this.selected.reduce((sum, a) => sum + (Number(a.plCount) || 0), 0);
    }

    get remaining(): number {
        return (this.delivery?.plLeft ?? 0) - this.allocated;
    }

    readonly badCount = (a: Allocation): boolean => !a.plCount || a.plCount < 1 || !Number.isInteger(Number(a.plCount));

    /** The step lives in the address (?step=n), so the browser Back button goes one step back. */
    private wizard = new WizardSteps(0, () => this.furthestStep(), (n) => this.showStep(n));
    private started = false;

    /** DEC-261: the chosen delivery's plan for this pond, if it has one. */
    plannedFor(a: Allocation): any {
        return this.delivery?.plannedPonds?.find((x: any) => x.pondId === a.pond.id) ?? null;
    }

    reservedElsewhere(a: Allocation): boolean {
        return !!a.pond.reservedForDeliveryId && a.pond.reservedForDeliveryId !== this.deliveryId;
    }

    /** Planned ponds that cannot be stocked yet: not prepared, so not in the list. */
    missingPlanned(): any[] {
        return (this.delivery?.plannedPonds ?? []).filter((x: any) => !this.allocations.some((a) => a.pond.id === x.pondId));
    }

    ngOnInit(): void {
        this.route.queryParamMap.subscribe(async (q) => {
            if (!this.started || q.get('cycleId') !== this.cycleId) {
                this.started = true;
                await this.init();
            }
            this.wizard.sync(q);
        });
    }

    /** The furthest step the current answers allow (a reload starts again at the first step). */
    private furthestStep(): number {
        if (this.result) {
            return 5;
        }
        if (!this.options || !this.delivery) {
            return 0;
        }
        if (!this.selected.length || this.remaining < 0 || this.selected.some(this.badCount)) {
            return 1;
        }
        if (!this.detailsValid()) {
            return 2;
        }
        return this.planValid() ? 4 : 3;
    }

    private showStep(step: number): void {
        if (this.result && step < 5) {
            // Back from the result page starts a new stocking rather than returning to a submitted review.
            this.init().then(() => this.wizard.sync());
            return;
        }
        this.step = step;
        window.scrollTo({ top: 0 });
    }

    async init(): Promise<void> {
        this.loading = true;
        this.loadError = false;
        this.options = null;
        try {
            this.cycleId = this.query('cycleId');
            this.step = 0;
            this.wizard.reset();
            this.result = null;
            this.clientRequestId = newGuid();
            const [options, params] = await Promise.all([
                this.api.get<any>('Cycle', 'GetStockingOptions', { cycleId: this.cycleId }),
                this.api.get<any[]>('Log', 'GetParameters'),
            ]);
            this.stockingParams = params.filter((p) => p.requiredAtStocking && p.isActive);
            this.cycleCode = options.cycleCode;
            // Opened from a delivery's page, that delivery is chosen; otherwise the only one waiting is.
            const fromDelivery = this.query('deliveryId');
            this.deliveryId = options.deliveries.some((d: any) => d.id === fromDelivery) ? fromDelivery : options.deliveries.length === 1 ? options.deliveries[0].id : null;
            this.confirmDelivery = false;
            this.planAppliedFor = null;
            this.allocations = options.ponds.map((pond: any) => ({
                pond,
                selected: false,
                plCount: null,
                stockedAt: FarmTime.nowInput(),
                acclimationMinutes: null,
                technicianUserIds: [],
                initialSurvivalEstimatePct: null,
                ...this.defaultTarget(options),
                readings: Object.fromEntries(this.stockingParams.map((p) => [p.code, null])),
            }));
            this.options = options;
            this.options.waterParameters ??= [];
            this.shared = this.defaultTarget(options);
            this.planPerPond = false;
            // DEC-127: the Owner names who looks after each new batch; anyone stocking without that right skips the choice.
            this.people = this.can('Farm.Production.Manage') ? await this.api.get<any[]>('Batch', 'GetTechnicianOptions') : [];
            const techs = this.people.filter((x) => x.isTechnician);
            if (techs.length === 1) {
                this.allocations.forEach((a) => (a.technicianUserIds = [techs[0].id]));
            }
        } catch (error) {
            console.warn(error);
            this.loadError = true;
        } finally {
            this.loading = false;
        }
    }

    people: any[] = [];

    peopleNames(ids: number[]): string {
        return joinNames(this.people.filter((x) => ids.includes(x.id)).map((x) => x.name)) || 'No one named';
    }

    toggleTech(a: Allocation, id: number): void {
        a.technicianUserIds = a.technicianUserIds.includes(id) ? a.technicianUserIds.filter((x) => x !== id) : [...a.technicianUserIds, id];
    }

    go(step: number): void {
        if (step === 1) {
            this.applyPlan();
        }
        if (step === 2) {
            // A delivery received days ago defaults to the last moment of its window, never to "now" outside it.
            for (const a of this.selected) {
                if (!this.inWindow(a)) {
                    a.stockedAt = this.windowMax;
                }
            }
        }
        this.wizard.go(step, step === 5);
    }

    /** Starts the ponds step from the delivery's plan, once per delivery, so edits are kept when going back and forth. */
    private applyPlan(): void {
        if (!this.delivery || this.planAppliedFor === this.deliveryId) {
            return;
        }
        this.planAppliedFor = this.deliveryId;
        for (const a of this.allocations) {
            const pl = this.plannedFor(a);
            a.selected = !!pl;
            a.plCount = pl ? pl.plannedPlCount : null;
        }
    }

    state(p: any, a: Allocation): 'empty' | 'ok' | 'out' | 'invalid' {
        return optimalState(p, a.readings[p.code]);
    }

    advice(p: any, a: Allocation): string {
        const v = Number(a.readings[p.code]);
        return (p.optimalMin != null && v < p.optimalMin ? p.lowRecommendation : p.highRecommendation) ?? '';
    }

    detailsValid(): boolean {
        return this.selected.every(
            (a) =>
                !!a.stockedAt &&
                this.inWindow(a) &&
                this.stockingParams.every((p) => ['ok', 'out'].includes(this.state(p, a)))
        );
    }

    copyFromFirst(a: Allocation): void {
        const f = this.selected[0];
        a.stockedAt = f.stockedAt;
        a.acclimationMinutes = f.acclimationMinutes;
        a.initialSurvivalEstimatePct = f.initialSurvivalEstimatePct;
        a.technicianUserIds = [...f.technicianUserIds];
        a.readings = { ...f.readings };
    }

    // ---- DEC-198: culture plan
    shared: PlanTarget = { targetHarvestAbwG: null, maxCultureDays: 90, plan: { feedingTimes: '', trayCheckEveryFeeding: false, waterSchedule: [] } };
    planPerPond = false;

    private defaultTarget(options: any): PlanTarget {
        const d = options?.defaultPlan ?? {};
        return {
            targetHarvestAbwG: options?.defaultHarvestTargetAbwG ?? null,
            maxCultureDays: options?.defaultMaxCultureDays ?? 90,
            plan: { feedingTimes: d.feedingTimes ?? '', trayCheckEveryFeeding: !!d.trayCheckEveryFeeding, waterSchedule: [...(d.waterSchedule ?? [])] },
        };
    }

    /** The targets and plan a pond's batch gets: its own when each pond has a plan, else the shared one. */
    targetOf(a: Allocation): PlanTarget {
        return this.planPerPond && this.selected.length > 1 ? a : this.shared;
    }

    /** The plans shown on the Culture plan step: one for all ponds, or one per pond. */
    planTargets(): { key: string; title: string; target: PlanTarget }[] {
        if (this.planPerPond && this.selected.length > 1) {
            return this.selected.map((a) => ({ key: a.pond.id, title: `${a.pond.pondCode} · ${a.pond.areaM2.toLocaleString('en-PH')} m²`, target: a as PlanTarget }));
        }
        const names = this.selected.map((a) => a.pond.pondCode).join(', ');
        return [{ key: 'all', title: this.selected.length > 1 ? `All ponds · ${names}` : names, target: this.shared }];
    }

    /** Switching to a plan per pond starts each pond from the shared plan; switching back keeps the shared one. */
    onPlanMode(): void {
        if (this.planPerPond) {
            for (const a of this.selected) {
                this.copyTarget(this.shared, a);
            }
        }
    }

    private copyTarget(from: PlanTarget, to: PlanTarget): void {
        to.targetHarvestAbwG = from.targetHarvestAbwG;
        to.maxCultureDays = from.maxCultureDays;
        to.plan = { feedingTimes: from.plan.feedingTimes, trayCheckEveryFeeding: from.plan.trayCheckEveryFeeding, waterSchedule: [...from.plan.waterSchedule] };
    }

    resetPlan(t: PlanTarget): void {
        this.copyTarget(this.defaultTarget(this.options), t);
    }

    isDefault(t: PlanTarget): boolean {
        const d = this.defaultTarget(this.options);
        return t.targetHarvestAbwG === d.targetHarvestAbwG && Number(t.maxCultureDays) === Number(d.maxCultureDays) && samePlan(t.plan, d.plan);
    }

    private targetValid(t: PlanTarget): boolean {
        const times = String(t.plan.feedingTimes ?? '').split(',').filter((x) => x.trim());
        return (
            t.targetHarvestAbwG != null && t.targetHarvestAbwG >= 0.1 && t.targetHarvestAbwG <= 60 &&
            Number.isInteger(Number(t.maxCultureDays)) && t.maxCultureDays >= 1 && t.maxCultureDays <= 180 &&
            times.length >= 1 && times.length <= 8 &&
            t.plan.waterSchedule.every((i) => Number.isInteger(Number(i.times)) && i.times >= 1 && i.times <= (i.periodDays === 1 ? 8 : i.periodDays))
        );
    }

    planValid(): boolean {
        return this.planTargets().every((x) => this.targetValid(x.target));
    }

    /** "4 feedings · trays every feeding · 3 water tests". */
    planLine(p: CulturePlanModel): string {
        const feedings = String(p.feedingTimes ?? '').split(',').filter((x) => x.trim()).length;
        const tests = p.waterSchedule.length;
        return [`${feedings} ${feedings === 1 ? 'feeding' : 'feedings'} a day`, p.trayCheckEveryFeeding ? 'trays every feeding' : '', tests ? `${tests} water ${tests === 1 ? 'test' : 'tests'} scheduled` : 'no water tests scheduled']
            .filter((x) => x)
            .join(' · ');
    }

    readingsLine(a: Allocation): string {
        return this.stockingParams.map((p) => `${a.readings[p.code]}${this.state(p, a) === 'out' ? ' ⚠' : ''}`).join(' / ');
    }

    async create(): Promise<void> {
        const body = {
            fryDeliveryId: this.cycleId ? null : this.deliveryId,
            cycleId: this.cycleId,
            clientRequestId: this.clientRequestId,
            batches: this.selected.map((a) => ({
                pondId: a.pond.id,
                plCount: a.plCount,
                stockedAt: FarmTime.fromLocalInput(a.stockedAt),
                acclimationMinutes: a.acclimationMinutes,
                initialSurvivalEstimatePct: a.initialSurvivalEstimatePct,
                targetHarvestAbwG: this.targetOf(a).targetHarvestAbwG,
                maxCultureDays: this.targetOf(a).maxCultureDays,
                plan: this.targetOf(a).plan,
                technicianUserIds: a.technicianUserIds,
                readings: this.stockingParams.map((p) => ({ parameterCode: p.code, value: a.readings[p.code] })),
            })),
        };
        let result: any;
        if (await this.act(async () => (result = await this.api.post<any>('Cycle', 'CreateBatches', body)))) {
            this.result = result;
            this.notifySaved(result.cycleCreated ? `Cycle ${result.cycleCode} started.` : `Batches added to ${result.cycleCode}.`);
            this.go(5);
        }
    }
}
