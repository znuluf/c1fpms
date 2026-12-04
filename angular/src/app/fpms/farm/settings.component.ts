import { Component, OnInit } from '@angular/core';
import { FpmsPage } from '@shared/fpms/fpms-page';
import { FarmTime, newGuid } from '@shared/fpms/farm-time';
import { FPMS_IMPORTS } from '../shared-imports';
import { HarvestWeight } from '@shared/fpms/harvest-weight';
import { CulturePlanEditorComponent, CulturePlanModel, CulturePlanSummaryComponent, samePlan } from '../production/culture-plan-editor.component';

/**
 * Farm Settings: operational defaults and display preferences.
 * Uses the dedicated FarmSettings endpoint so operational preferences stay separate from farm identity.
 */
@Component({
    standalone: true,
    imports: [...FPMS_IMPORTS, CulturePlanEditorComponent, CulturePlanSummaryComponent],
    template: `
        <fpms-page-header [narrow]="true" title="Farm settings" subtitle="Production defaults, monitoring practices and system preferences."></fpms-page-header>
        <section class="fpms-page">
            <div class="fpms-page-inner fpms-narrow">
                @if (!p) {
                    <fpms-loading></fpms-loading>
                } @else {
                    @if (canEdit) {
                        <form #f="ngForm" class="fpms-form-stack" (ngSubmit)="save()" fpmsReview="farm settings" novalidate>
                            <fieldset [disabled]="busy()">
                                <div class="fpms-panel">
                                    <div class="fpms-panel-head"><h3 class="fpms-panel-title">Production settings</h3></div>
                                    <div class="fpms-panel-body">
                                        <div class="fpms-field">
                                            <label for="fsys">Default farming system</label>
                                            <select id="fsys" class="fpms-control" name="farmingSystem" [(ngModel)]="p.farmingSystem">
                                                @for (o of Options.farmingSystem; track o.value) {
                                                    <option [ngValue]="o.value">{{ o.label }}</option>
                                                }
                                            </select>
                                            <small class="fpms-help fpms-muted">Used by each pond unless that pond has its own farming system.</small>
                                        </div>
                                        <div class="fpms-grid-row fpms-space-top-3">
                                            <div class="fpms-field fpms-col-md-6">
                                                <label for="habw">Default target harvest ABW (g)</label>
                                                <input id="habw" type="number" min="0.1" max="60" step="0.1" class="fpms-control" name="defaultHarvestTargetAbwG" [(ngModel)]="p.defaultHarvestTargetAbwG" />
                                                <small class="fpms-help fpms-muted">Optional farm default. Farmers can adjust the target for each batch before stocking.</small>
                                            </div>
                                            <div class="fpms-field fpms-col-md-6">
                                                <label for="mcd">Maximum days of culture (DOC)</label>
                                                <div class="fpms-input-group">
                                                    <input id="mcd" type="number" min="1" max="180" step="1" class="fpms-control" name="defaultMaxCultureDays" [(ngModel)]="p.defaultMaxCultureDays" required />
                                                    <div class="fpms-input-group-append"><span class="fpms-input-group-addon">days</span></div>
                                                </div>
                                                <small class="fpms-help fpms-muted">Default is 90 days. This is a maximum time limit, not a minimum harvest age.</small>
                                            </div>
                                        </div>
                                        <div class="fpms-field">
                                            <span class="fpms-group-label" id="hwu-l">Harvest weights in</span>
                                            <div class="fpms-radio-row" role="radiogroup" aria-labelledby="hwu-l">
                                                <div class="fpms-check fpms-check-radio fpms-check-inline">
                                                    <input type="radio" class="fpms-check-input" id="hwu1" name="harvestWeightUnit" [value]="1" [(ngModel)]="p.harvestWeightUnit" />
                                                    <label class="fpms-check-label" for="hwu1">Kilograms (kg)</label>
                                                </div>
                                                <div class="fpms-check fpms-check-radio fpms-check-inline">
                                                    <input type="radio" class="fpms-check-input" id="hwu2" name="harvestWeightUnit" [value]="2" [(ngModel)]="p.harvestWeightUnit" />
                                                    <label class="fpms-check-label" for="hwu2">Tonnes (t)</label>
                                                </div>
                                            </div>
                                            <small class="fpms-help fpms-muted">How harvest totals are entered and shown. Container weights and prices stay per kg, and a harvest can still be entered in the other unit.</small>
                                        </div>
                                    </div>
                                </div>
                                <!-- DEC-198: the plan new batches start from. A batch keeps its own copy, so a change here does not rewrite its past days. -->
                                <div class="fpms-panel">
                                    <div class="fpms-panel-head"><h3 class="fpms-panel-title">Culture plan for new batches</h3></div>
                                    <div class="fpms-panel-body">
                                        <p class="fpms-muted">Each batch keeps its own copy of this plan from stocking, and it can be changed for that batch alone. Changing it here applies to batches stocked from now on.</p>
                                        <fpms-culture-plan [plan]="p" [parameters]="p.waterParameters" idPrefix="fs"></fpms-culture-plan>
                                        @if (p.runningBatchCount > 0 && planChanged()) {
                                            <div class="fpms-setting fpms-space-top-4" role="status">
                                                <div class="fpms-check fpms-check-box">
                                                    <input type="checkbox" class="fpms-check-input" id="applyRunning" name="applyToRunningBatches" [(ngModel)]="p.applyToRunningBatches" />
                                                    <label class="fpms-check-label" for="applyRunning">Also use this plan for the {{ p.runningBatchCount }} {{ p.runningBatchCount === 1 ? 'batch' : 'batches' }} in culture, from tomorrow</label>
                                                </div>
                                                <small class="fpms-help fpms-muted">Days up to today keep the plan they were recorded under. Leave it off to change only batches stocked from now on; a single batch's plan can be changed on its page.</small>
                                            </div>
                                        }
                                    </div>
                                </div>
                                <div class="fpms-panel">
                                    <div class="fpms-panel-head fpms-flex fpms-align-center-items">
                                        <h3 class="fpms-panel-title fpms-margin-auto-end">Base ABW pricing</h3>
                                        <button type="button" class="fpms-button fpms-button-compact fpms-button-outline" (click)="addAbwScheme()">Add scheme</button>
                                    </div>
                                    <div class="fpms-panel-body">
                                        <p class="fpms-small fpms-muted">Create reusable pricing presets for sales. Each sale copies the selected terms, so later changes here do not alter saved sales. The base price applies at the stated ABW; the per-gram adjustment works above and below that ABW.</p>
                                        @for (s of p.baseAbwPricingSchemes; track s.id; let i = $index) {
                                            <div class="fpms-border rounded fpms-space-2 fpms-space-bottom-2">
                                                <div class="fpms-grid-row fpms-align-end-items">
                                                    <div class="fpms-field fpms-col-md-3">
                                                        <label [for]="'abwn' + i">Scheme name</label>
                                                        <input [id]="'abwn' + i" class="fpms-control" [name]="'abwn' + i" [(ngModel)]="s.name" required maxlength="60" placeholder="e.g. Base 10g" />
                                                    </div>
                                                    <div class="fpms-field fpms-col-md-3">
                                                        <label [for]="'abwp' + i">Base price (₱/kg)</label>
                                                        <input [id]="'abwp' + i" type="number" min="0" step="0.01" class="fpms-control" [name]="'abwp' + i" [(ngModel)]="s.basePricePerKg" required />
                                                    </div>
                                                    <div class="fpms-field fpms-col-md-2">
                                                        <label [for]="'abwg' + i">Base ABW (g)</label>
                                                        <input [id]="'abwg' + i" type="number" min="0.01" max="60" step="0.01" class="fpms-control" [name]="'abwg' + i" [(ngModel)]="s.baseAbwG" required />
                                                    </div>
                                                    <div class="fpms-field fpms-col-md-2">
                                                        <label [for]="'abws' + i">Adjustment (₱/g)</label>
                                                        <input [id]="'abws' + i" type="number" min="0" step="0.01" class="fpms-control" [name]="'abws' + i" [(ngModel)]="s.stepPerG" required />
                                                    </div>
                                                    <div class="fpms-field fpms-col-md-2 fpms-align-end">
                                                        <button type="button" class="fpms-button fpms-button-outline" (click)="removeAbwScheme(i)" [attr.aria-label]="'Remove scheme ' + (s.name || (i + 1))">Remove</button>
                                                    </div>
                                                </div>
                                                <small class="fpms-muted">At {{ s.baseAbwG || '—' }}g: {{ (s.basePricePerKg || 0) | php }}/kg; {{ (s.stepPerG || 0) | php }} per gram above or below.</small>
                                            </div>
                                        } @empty {
                                            <p class="fpms-muted fpms-no-bottom">No Base ABW schemes configured yet. Add one to make it available when recording a sale.</p>
                                        }
                                        <small class="fpms-help fpms-muted">Up to 20 schemes. You can add any base ABW, not only 5g, 10g or 15g. Removing a scheme takes it off new sales; sales already saved keep the terms they copied.</small>
                                    </div>
                                </div>
                                <div class="fpms-panel">
                                    <div class="fpms-panel-head"><h3 class="fpms-panel-title">System preferences</h3></div>
                                    <div class="fpms-panel-body">
                                        <div class="fpms-grid-row">
                                            <div class="fpms-field fpms-col-md-6">
                                                <label for="alert">Document expiry reminder</label>
                                                <div class="fpms-input-group">
                                                    <input id="alert" type="number" min="1" max="365" class="fpms-control" name="documentExpiryAlertDays" [(ngModel)]="p.documentExpiryAlertDays" required />
                                                    <div class="fpms-input-group-append"><span class="fpms-input-group-addon">days before expiry</span></div>
                                                </div>
                                                <small class="fpms-help fpms-muted">Documents expiring within this period are marked as expiring soon.</small>
                                            </div>
                                            <div class="fpms-field fpms-col-md-6">
                                                <label for="ufu">Follow up unsold shrimp after (days)</label>
                                                <div class="fpms-input-group">
                                                    <input id="ufu" type="number" min="1" max="60" step="1" class="fpms-control" name="unsoldFollowUpDays" [(ngModel)]="p.unsoldFollowUpDays" required />
                                                    <div class="fpms-input-group-append"><span class="fpms-input-group-addon">days after harvest</span></div>
                                                </div>
                                                <small class="fpms-help fpms-muted">Shrimp not yet sold or accounted for are listed on the dashboard after this many days. Each harvest can use its own day.</small>
                                            </div>
                                            <div class="fpms-field fpms-col-md-6">
                                                <label for="dord">Date display</label>
                                                <select id="dord" class="fpms-control" name="dateOrder" [(ngModel)]="p.dateOrder">
                                                    <option [ngValue]="1">Month first (Oct 22, 2026)</option>
                                                    <option [ngValue]="2">Day first (22 Oct 2026)</option>
                                                </select>
                                            </div>
                                            <div class="fpms-field fpms-col-md-6 fpms-no-bottom">
                                                <label for="tfmt">Time display</label>
                                                <select id="tfmt" class="fpms-control" name="use24HourTime" [(ngModel)]="p.use24HourTime">
                                                    <option [ngValue]="false">12-hour (2:30 PM)</option>
                                                    <option [ngValue]="true">24-hour (14:30)</option>
                                                </select>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </fieldset>
                            <div class="fpms-form-foot">
                                <button type="submit" class="fpms-button fpms-button-primary" [disabled]="busy() || !f.form.valid">
                                    @if (busy()) { <i class="fas fa-spinner fa-spin fpms-icon-gap"></i> }
                                    Save settings
                                </button>
                                <button type="button" class="fpms-button fpms-button-secondary" [disabled]="busy()" (click)="f.form.markAsPristine(); load()">Cancel</button>
                                <fpms-form-hint [form]="f"></fpms-form-hint>
                            </div>
                        </form>
                    } @else {
                        <div class="fpms-panel">
                            <div class="fpms-panel-head"><h3 class="fpms-panel-title">Production settings</h3></div>
                            <div class="fpms-panel-body">
                                <dl class="fpms-grid-row fpms-no-bottom fpms-dl">
                                    <dt class="fpms-col-sm-4">Farming system</dt><dd class="fpms-col-sm-8">{{ p.farmingSystem | label: L.FarmingSystems }}</dd>
                                    <dt class="fpms-col-sm-4">Default harvest target</dt><dd class="fpms-col-sm-8">{{ p.defaultHarvestTargetAbwG != null ? p.defaultHarvestTargetAbwG + ' g ABW' : 'Not configured' }}</dd>
                                    <dt class="fpms-col-sm-4">Maximum culture duration</dt><dd class="fpms-col-sm-8">{{ p.defaultMaxCultureDays }} DOC</dd>
                                    <dt class="fpms-col-sm-4">Harvest weights</dt><dd class="fpms-col-sm-8">{{ p.harvestWeightUnit === 2 ? 'Tonnes (t)' : 'Kilograms (kg)' }}</dd>
                                </dl>
                            </div>
                        </div>
                        <div class="fpms-panel">
                            <div class="fpms-panel-head"><h3 class="fpms-panel-title">Culture plan for new batches</h3></div>
                            <div class="fpms-panel-body"><fpms-culture-plan-summary [plan]="p" [parameters]="p.waterParameters"></fpms-culture-plan-summary></div>
                        </div>
                        <div class="fpms-panel">
                            <div class="fpms-panel-head"><h3 class="fpms-panel-title">Base ABW pricing</h3></div>
                            <div class="fpms-panel-body">
                                @if (p.baseAbwPricingSchemes.length) {
                                    @for (s of p.baseAbwPricingSchemes; track s.id) {
                                        <div class="fpms-flex fpms-justify-between fpms-border-bottom fpms-space-y-2">
                                            <span>{{ s.name }} · {{ s.baseAbwG }}g</span>
                                            <span>{{ s.basePricePerKg | php }}/kg + {{ s.stepPerG | php }}/g</span>
                                        </div>
                                    }
                                } @else {
                                    <span class="fpms-muted">No Base ABW pricing schemes configured.</span>
                                }
                            </div>
                        </div>
                        <div class="fpms-panel">
                            <div class="fpms-panel-head"><h3 class="fpms-panel-title">System preferences</h3></div>
                            <div class="fpms-panel-body">
                                <dl class="fpms-grid-row fpms-no-bottom fpms-dl">
                                    <dt class="fpms-col-sm-4">Document reminder</dt><dd class="fpms-col-sm-8">{{ p.documentExpiryAlertDays }} days before expiry</dd>
                                    <dt class="fpms-col-sm-4">Unsold shrimp follow-up</dt><dd class="fpms-col-sm-8">{{ p.unsoldFollowUpDays }} days after harvest</dd>
                                    <dt class="fpms-col-sm-4">Date display</dt><dd class="fpms-col-sm-8">{{ p.dateOrder === 2 ? 'Day first' : 'Month first' }}</dd>
                                    <dt class="fpms-col-sm-4">Time display</dt><dd class="fpms-col-sm-8">{{ p.use24HourTime ? '24-hour (14:30)' : '12-hour (2:30 PM)' }}</dd>
                                </dl>
                            </div>
                        </div>
                        <p class="fpms-muted fpms-small"><i class="fas fa-lock fpms-icon-gap"></i>Only a Farm Owner can change farm settings.</p>
                    }
                }
            </div>
        </section>
    `,
})
export class FarmSettingsComponent extends FpmsPage implements OnInit {
    p: any = null;
    /** DEC-198: the plan as loaded, to tell whether it changed. */
    private loadedPlan: CulturePlanModel | null = null;

    planChanged(): boolean {
        return !!this.loadedPlan && !samePlan(this.p, this.loadedPlan);
    }

    get canEdit(): boolean {
        return this.can('Farm.Settings.Edit');
    }

    ngOnInit(): void {
        this.load();
    }

    async load(): Promise<void> {
        this.p = await this.api.get<any>('FarmSettings', 'Get');
        this.p.baseAbwPricingSchemes ??= [];
        this.p.waterSchedule ??= [];
        this.p.waterParameters ??= [];
        this.p.applyToRunningBatches = false;
        this.loadedPlan = { feedingTimes: this.p.feedingTimes, trayCheckEveryFeeding: this.p.trayCheckEveryFeeding, waterSchedule: [...this.p.waterSchedule] };
    }


    addAbwScheme(): void {
        this.p.baseAbwPricingSchemes.push({ id: newGuid(), name: '', basePricePerKg: 0, baseAbwG: 10, stepPerG: 0, isActive: true });
    }

    removeAbwScheme(index: number): void {
        this.p.baseAbwPricingSchemes.splice(index, 1);
    }

    async save(): Promise<void> {
        // DEC-178: no Active box; a scheme on the list is offered for new sales, a removed one is deleted (sales keep copies).
        for (const sc of this.p.baseAbwPricingSchemes ?? []) {
            sc.isActive = true;
        }
        if (await this.act(async () => this.api.put<void>('FarmSettings', 'Update', this.p))) {
            FarmTime.setZone(this.p.timeZone);
            FarmTime.setDisplay(this.p.dateOrder, this.p.use24HourTime);
            HarvestWeight.setUnit(this.p.harvestWeightUnit);
            this.notifySaved('Farm settings saved.');
            await this.load();
        }
    }
}
