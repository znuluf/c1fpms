import { Component, OnInit } from '@angular/core';
import { FpmsPage } from '@shared/fpms/fpms-page';
import { FarmTime, newGuid } from '@shared/fpms/farm-time';
import { FPMS_IMPORTS } from '../shared-imports';
import { HarvestWeight } from '@shared/fpms/harvest-weight';
import { TimeListComponent } from '@shared/fpms/time-list.component';

/**
 * Farm Settings: operational defaults and display preferences.
 * Uses the dedicated FarmSettings endpoint so operational preferences stay separate from farm identity.
 */
@Component({
    standalone: true,
    imports: [...FPMS_IMPORTS, TimeListComponent],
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
                                        <div class="fpms-field fpms-no-bottom">
                                            <span class="fpms-group-label" id="ftimes-l">Default feeding schedule</span>
                                            <fpms-time-list name="feedingTimes" [(ngModel)]="p.feedingTimes"></fpms-time-list>
                                            <small class="fpms-help fpms-muted">One feeding per day for each time, from 1 to 8. The feeding sheet uses this schedule.</small>
                                        </div>
                                    </div>
                                </div>
                                <!-- DEC-195: an optional schedule. Nothing is due until a test is scheduled; readings taken at any time are kept. -->
                                <div class="fpms-panel">
                                    <div class="fpms-panel-head fpms-flex fpms-align-center-items">
                                        <h3 class="fpms-panel-title fpms-margin-auto-end">Water test reminders (optional)</h3>
                                        @if (hasGuide()) {
                                            <button type="button" class="fpms-button fpms-button-compact fpms-button-outline" (click)="useGuide()">Use the PNS guide</button>
                                        }
                                    </div>
                                    <div class="fpms-panel-body">
                                        <p class="fpms-muted">Schedule only the tests the farm does on a routine. The daily records then show which scheduled tests are still due, as they do for feedings. Readings taken at any other time are recorded as usual.</p>
                                        @for (w of p.waterParameters; track w.code) {
                                            <div class="fpms-grid-row fpms-align-center-items" [class.fpms-space-top-3]="!$first">
                                                <div class="fpms-col-12 fpms-col-sm-8">
                                                    <label class="fpms-no-bottom" [for]="'wq-' + w.code">{{ w.name }}</label>
                                                    @if (w.guidanceFrequency) { <small class="fpms-help fpms-muted fpms-no-bottom">Guide: {{ w.guidanceFrequency }}</small> }
                                                </div>
                                                <div class="fpms-col-12 fpms-col-sm-4 fpms-space-top-1">
                                                    <select class="fpms-control" [id]="'wq-' + w.code" [name]="'wq-' + w.code" [(ngModel)]="freq[w.code]">
                                                        @for (o of frequencyOptions(w.code); track o.value) { <option [value]="o.value">{{ o.label }}</option> }
                                                    </select>
                                                </div>
                                            </div>
                                        } @empty {
                                            <fpms-empty text="No water parameters are in use. They are set up in Reference data." icon="fas fa-tint"></fpms-empty>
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
                                    <dt class="fpms-col-sm-4">Feeding schedule</dt><dd class="fpms-col-sm-8">{{ feedingCount() }} a day: {{ p.feedingTimes }}</dd>
                                </dl>
                            </div>
                        </div>
                        <div class="fpms-panel">
                            <div class="fpms-panel-head"><h3 class="fpms-panel-title">Water test reminders</h3></div>
                            <div class="fpms-panel-body">
                                @if (p.waterSchedule.length) {
                                    <dl class="fpms-grid-row fpms-no-bottom fpms-dl">
                                        @for (i of p.waterSchedule; track i.code) {
                                            <dt class="fpms-col-sm-6">{{ parameterName(i.code) }}</dt><dd class="fpms-col-sm-6">{{ describe(i) }}</dd>
                                        }
                                    </dl>
                                } @else {
                                    <p class="fpms-no-bottom">None scheduled. Water readings are recorded whenever they are taken.</p>
                                }
                            </div>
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
    /** DEC-195: the frequency chosen for each water parameter, as "perDay:everyDays"; "" is not scheduled. */
    freq: Record<string, string> = {};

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
        this.freq = {};
        for (const w of this.p.waterParameters) {
            this.freq[w.code] = '';
        }
        for (const i of this.p.waterSchedule) {
            this.freq[i.code] = `${i.perDay}:${i.everyDays}`;
        }
    }

    private static readonly FREQUENCIES = ['', '2:1', '1:1', '1:2', '1:3', '1:7', '1:14'];

    frequencyOptions(code: string): { value: string; label: string }[] {
        const values = [...FarmSettingsComponent.FREQUENCIES];
        if (this.freq[code] && !values.includes(this.freq[code])) {
            values.push(this.freq[code]);
        }
        return values.map((value) => ({ value, label: value ? this.describe(this.parse(value)) : 'Not scheduled' }));
    }

    private parse(value: string): { perDay: number; everyDays: number } {
        const [perDay, everyDays] = value.split(':').map(Number);
        return { perDay, everyDays };
    }

    describe(i: { perDay: number; everyDays: number }): string {
        if (i.perDay >= 2) {
            return 'Twice a day';
        }
        if (i.everyDays <= 1) {
            return 'Every day';
        }
        if (i.everyDays === 7) {
            return 'Once a week';
        }
        if (i.everyDays === 14) {
            return 'Every 2 weeks';
        }
        return `Every ${i.everyDays} days`;
    }

    parameterName(code: string): string {
        return this.p.waterParameters.find((w: any) => w.code === code)?.name ?? code;
    }

    /** The reference's suggested frequency, read as a schedule; "As needed" stays unscheduled. */
    private guideValue(text: string): string | null {
        const t = String(text ?? '').toLowerCase();
        if (/2\s*[×x]\s*daily|twice/.test(t)) {
            return '2:1';
        }
        if (/1\s*[×x]\s*daily|^daily|once a day/.test(t)) {
            return '1:1';
        }
        if (/week/.test(t)) {
            return '1:7';
        }
        return null;
    }

    hasGuide(): boolean {
        return this.p.waterParameters.some((w: any) => this.guideValue(w.guidanceFrequency) !== null);
    }

    useGuide(): void {
        for (const w of this.p.waterParameters) {
            this.freq[w.code] = this.guideValue(w.guidanceFrequency) ?? '';
        }
    }

    addAbwScheme(): void {
        this.p.baseAbwPricingSchemes.push({ id: newGuid(), name: '', basePricePerKg: 0, baseAbwG: 10, stepPerG: 0, isActive: true });
    }

    removeAbwScheme(index: number): void {
        this.p.baseAbwPricingSchemes.splice(index, 1);
    }

    feedingCount(): number {
        return String(this.p?.feedingTimes ?? '').split(',').filter((t) => t.trim()).length;
    }

    async save(): Promise<void> {
        // DEC-178: no Active box; a scheme on the list is offered for new sales, a removed one is deleted (sales keep copies).
        for (const sc of this.p.baseAbwPricingSchemes ?? []) {
            sc.isActive = true;
        }
        this.p.waterSchedule = Object.entries(this.freq)
            .filter(([, v]) => v)
            .map(([code, v]) => ({ code, ...this.parse(v) }));
        if (await this.act(async () => this.api.put<void>('FarmSettings', 'Update', this.p))) {
            FarmTime.setZone(this.p.timeZone);
            FarmTime.setDisplay(this.p.dateOrder, this.p.use24HourTime);
            HarvestWeight.setUnit(this.p.harvestWeightUnit);
            this.notifySaved('Farm settings saved.');
            await this.load();
        }
    }
}
