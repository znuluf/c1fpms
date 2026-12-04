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
                                        <!-- DEC-197: optional. A feeding chosen here that is fed without a tray check shows as a gap, like a missed feeding. -->
                                        <div class="fpms-field fpms-no-bottom fpms-space-top-3">
                                            <span class="fpms-group-label" id="tray-l">Tray checks <span class="fpms-weight-normal fpms-muted">(optional)</span></span>
                                            <div class="fpms-radio-row" role="group" aria-labelledby="tray-l">
                                                @for (t of feedingTimesList(); track $index; let n = $index) {
                                                    <div class="fpms-check fpms-check-box fpms-check-inline">
                                                        <input type="checkbox" class="fpms-check-input" [id]="'tray-' + (n + 1)" [name]="'tray-' + (n + 1)" [ngModel]="trayChecked(n + 1)" (ngModelChange)="setTray(n + 1, $event)" />
                                                        <label class="fpms-check-label" [for]="'tray-' + (n + 1)">Feeding {{ n + 1 }} <span class="fpms-muted">{{ clock(t) }}</span></label>
                                                    </div>
                                                }
                                            </div>
                                            <small class="fpms-help fpms-muted">Choose the feedings the farm checks trays after. A chosen feeding saved without a tray check shows as missing in the daily records. Leave all unticked if the farm broadcasts feed or checks trays only now and then.</small>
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
                                        <p class="fpms-muted">Schedule only the tests the farm does on a routine: how many times a day, or a week. Weeks are the batch's weeks of culture: week 1 is the stocking day (DOC 0) to DOC 6, week 2 is DOC 7 to 13, and so on. The daily records then show which scheduled tests are still due, as they do for feedings. Readings taken at any other time are recorded as usual.</p>
                                        @for (w of p.waterParameters; track w.code) {
                                            @let r = rows[w.code];
                                            <div class="tw:grid tw:items-center tw:gap-x-4 tw:gap-y-1 tw:md:grid-cols-2" [class.fpms-space-top-3]="!$first" role="group" [attr.aria-labelledby]="'wq-l-' + w.code">
                                                <div>
                                                    <span class="fpms-group-label fpms-no-bottom" [id]="'wq-l-' + w.code">{{ w.name }}</span>
                                                    @if (w.guidanceFrequency) { <small class="fpms-help fpms-muted fpms-no-bottom">Guide: {{ w.guidanceFrequency }}</small> }
                                                </div>
                                                <div class="tw:flex tw:gap-2">
                                                    @if (r.period) {
                                                        <div class="fpms-input-group tw:basis-2/5 tw:shrink-0">
                                                            <input type="number" inputmode="numeric" min="1" step="1" [max]="maxTimes(r.period)" class="fpms-control" [id]="'wq-' + w.code" [name]="'wq-' + w.code"
                                                                [(ngModel)]="r.times" [attr.aria-label]="w.name + ': times'" required />
                                                            <div class="fpms-input-group-append"><span class="fpms-input-group-addon">{{ r.times === 1 ? 'time' : 'times' }}</span></div>
                                                        </div>
                                                    }
                                                    <select class="fpms-control tw:flex-1 tw:min-w-0" [id]="'wq-p-' + w.code" [name]="'wq-p-' + w.code" [(ngModel)]="r.period" (ngModelChange)="onPeriod(r)" [attr.aria-label]="w.name + ': how often'">
                                                        @for (o of periodOptions(r.period); track o.value) { <option [ngValue]="o.value">{{ o.label }}</option> }
                                                    </select>
                                                </div>
                                                @if (r.period && !validRow(r)) {
                                                    <small class="fpms-help fpms-danger tw:md:col-span-2" role="alert"><i class="fas fa-exclamation-circle fpms-icon-gap" aria-hidden="true"></i>{{ r.period === 1 ? 'Enter 1 to 8 times a day.' : 'Enter 1 to ' + r.period + ' times. At most one test a day counts toward it.' }}</small>
                                                }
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
                                    <dt class="fpms-col-sm-4">Tray checks</dt><dd class="fpms-col-sm-8">{{ p.trayCheckFeedings?.length ? 'After ' + trayText() : 'Optional, not reminded' }}</dd>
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
    /** DEC-195, DEC-196: each water parameter's schedule being edited: so many times per period of days; period 0 is not scheduled. */
    rows: Record<string, { times: number | null; period: number }> = {};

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
        this.p.trayCheckFeedings ??= [];
        this.p.waterParameters ??= [];
        this.rows = {};
        for (const w of this.p.waterParameters) {
            this.rows[w.code] = { times: 1, period: 0 };
        }
        for (const i of this.p.waterSchedule) {
            this.rows[i.code] = { times: i.times, period: i.periodDays };
        }
    }

    periodOptions(current: number): { value: number; label: string }[] {
        const values = [0, 1, 7, 14];
        if (current && !values.includes(current)) {
            values.push(current);
        }
        return values.map((value) => ({ value, label: value === 0 ? 'Not scheduled' : this.periodLabel(value) }));
    }

    private periodLabel(days: number): string {
        return days === 1 ? 'a day' : days === 7 ? 'a week (DOC)' : days === 14 ? 'every 2 weeks (DOC)' : `every ${days} days (DOC)`;
    }

    /** 1 to 8 tests a day; over a longer period, at most one a day. */
    maxTimes(period: number): number {
        return period === 1 ? 8 : period;
    }

    validRow(r: { times: number | null; period: number }): boolean {
        const t = Number(r.times);
        return Number.isInteger(t) && t >= 1 && t <= this.maxTimes(r.period);
    }

    onPeriod(r: { times: number | null; period: number }): void {
        if (r.period && !this.validRow(r)) {
            r.times = 1;
        }
    }

    describe(i: { times: number; periodDays: number }): string {
        const times = i.times === 1 ? 'Once' : i.times === 2 ? 'Twice' : `${i.times} times`;
        const period = i.periodDays === 1 ? 'a day' : i.periodDays === 7 ? 'a week' : i.periodDays === 14 ? 'every 2 weeks' : `every ${i.periodDays} days`;
        return `${times} ${period}`;
    }

    parameterName(code: string): string {
        return this.p.waterParameters.find((w: any) => w.code === code)?.name ?? code;
    }

    /** The reference's suggested frequency, read as a schedule ("2× daily" is twice a day); "As needed" stays unscheduled. */
    private guideValue(text: string): { times: number; period: number } | null {
        const t = String(text ?? '').toLowerCase();
        const daily = /(\d+)\s*[×x]\s*daily/.exec(t);
        if (daily) {
            return { times: Number(daily[1]), period: 1 };
        }
        if (/twice a day/.test(t)) {
            return { times: 2, period: 1 };
        }
        if (/^daily|once a day/.test(t)) {
            return { times: 1, period: 1 };
        }
        const weekly = /(\d+)\s*[×x]\s*weekly/.exec(t);
        if (weekly) {
            return { times: Number(weekly[1]), period: 7 };
        }
        if (/week/.test(t)) {
            return { times: 1, period: 7 };
        }
        return null;
    }

    hasGuide(): boolean {
        return this.p.waterParameters.some((w: any) => this.guideValue(w.guidanceFrequency) !== null);
    }

    useGuide(): void {
        for (const w of this.p.waterParameters) {
            this.rows[w.code] = this.guideValue(w.guidanceFrequency) ?? { times: 1, period: 0 };
        }
    }

    addAbwScheme(): void {
        this.p.baseAbwPricingSchemes.push({ id: newGuid(), name: '', basePricePerKg: 0, baseAbwG: 10, stepPerG: 0, isActive: true });
    }

    removeAbwScheme(index: number): void {
        this.p.baseAbwPricingSchemes.splice(index, 1);
    }

    /** The feeding times from the schedule being edited, "06:00" each. */
    feedingTimesList(): string[] {
        return String(this.p?.feedingTimes ?? '').split(',').map((t) => t.trim()).filter((t) => t);
    }

    clock(t: string): string {
        return FarmTime.clock(t);
    }

    trayChecked(feedingNo: number): boolean {
        return (this.p.trayCheckFeedings ?? []).includes(feedingNo);
    }

    setTray(feedingNo: number, on: boolean): void {
        const list = (this.p.trayCheckFeedings ?? []).filter((n: number) => n !== feedingNo);
        this.p.trayCheckFeedings = on ? [...list, feedingNo].sort((a, b) => a - b) : list;
    }

    trayText(): string {
        const nos: number[] = this.p.trayCheckFeedings ?? [];
        return (nos.length === 1 ? 'feeding ' : 'feedings ') + nos.join(', ');
    }

    feedingCount(): number {
        return String(this.p?.feedingTimes ?? '').split(',').filter((t) => t.trim()).length;
    }

    async save(): Promise<void> {
        // DEC-178: no Active box; a scheme on the list is offered for new sales, a removed one is deleted (sales keep copies).
        for (const sc of this.p.baseAbwPricingSchemes ?? []) {
            sc.isActive = true;
        }
        // A tray check on a feeding time that was removed goes with it.
        this.p.trayCheckFeedings = (this.p.trayCheckFeedings ?? []).filter((n: number) => n <= this.feedingTimesList().length);
        this.p.waterSchedule = Object.entries(this.rows)
            .filter(([, r]) => r.period > 0)
            .map(([code, r]) => ({ code, times: Number(r.times), periodDays: r.period }));
        if (await this.act(async () => this.api.put<void>('FarmSettings', 'Update', this.p))) {
            FarmTime.setZone(this.p.timeZone);
            FarmTime.setDisplay(this.p.dateOrder, this.p.use24HourTime);
            HarvestWeight.setUnit(this.p.harvestWeightUnit);
            this.notifySaved('Farm settings saved.');
            await this.load();
        }
    }
}
