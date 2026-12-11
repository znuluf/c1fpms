import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { ControlContainer, NgForm } from '@angular/forms';
import { FPMS_IMPORTS } from '../shared-imports';
import { TimeListComponent } from '@shared/fpms/time-list.component';

/** A culture plan as edited (DEC-198): the same fields as Farm settings and a batch's plan. */
export interface CulturePlanModel {
    feedingTimes: string;
    trayCheckEveryFeeding: boolean;
    waterSchedule: { code: string; times: number; periodDays: number }[];
}

interface Row {
    times: number | null;
    period: number;
}

/** "Twice a day", "3 times a week", "Once every 2 weeks" (DEC-196). */
export function describeWaterTest(i: { times: number; periodDays: number }): string {
    const times = i.times === 1 ? 'Once' : i.times === 2 ? 'Twice' : `${i.times} times`;
    const period = i.periodDays === 1 ? 'a day' : i.periodDays === 7 ? 'a week' : i.periodDays === 14 ? 'every 2 weeks' : `every ${i.periodDays} days`;
    return `${times} ${period}`;
}

/** Whether two plans expect the same daily records. */
export function samePlan(a: CulturePlanModel, b: CulturePlanModel): boolean {
    const water = (p: CulturePlanModel) =>
        JSON.stringify([...(p?.waterSchedule ?? [])].sort((x, y) => x.code.localeCompare(y.code)).map((i) => [i.code, i.times, i.periodDays]));
    const times = (p: CulturePlanModel) => String(p?.feedingTimes ?? '').replace(/\s/g, '');
    return times(a) === times(b) && !!a?.trayCheckEveryFeeding === !!b?.trayCheckEveryFeeding && water(a) === water(b);
}

/**
 * The culture plan editor (DEC-195 to DEC-198): feeding times, the tray-check switch and the water test schedule.
 * Used by Farm settings (the plan new batches start from), Stock a batch and a batch's Change plan. It edits the plan
 * object it is given and joins the surrounding form, so the form's review and validation see its fields.
 */
@Component({
    selector: 'fpms-culture-plan',
    standalone: true,
    imports: [...FPMS_IMPORTS, TimeListComponent],
    changeDetection: ChangeDetectionStrategy.OnPush,
    viewProviders: [{ provide: ControlContainer, useExisting: NgForm }],
    template: `
        @let pl = plan();
        @let id = idPrefix();
        <div class="fpms-field">
            <span class="fpms-group-label" [id]="id + '-ft-l'">Feeding times</span>
            <fpms-time-list [name]="id + '-feedingTimes'" [idPrefix]="id + '-ft-'" [(ngModel)]="pl.feedingTimes"></fpms-time-list>
            <small class="fpms-help fpms-muted">One feeding a day for each time, from 1 to 8. The feeding sheet and the daily records follow these.</small>
        </div>
        <!-- DEC-197: a farm that feeds by tray checks the trays after every feeding. -->
        <div class="fpms-setting">
            <div class="fpms-check fpms-check-box">
                <input type="checkbox" class="fpms-check-input" [id]="id + '-trays'" [name]="id + '-trays'" [(ngModel)]="pl.trayCheckEveryFeeding" />
                <label class="fpms-check-label" [for]="id + '-trays'">Feeding trays are checked after every feeding</label>
            </div>
            <small class="fpms-help fpms-muted">Turn this on when feeding by tray. A feeding saved without a tray check then shows as missing in the daily records, like a missed feeding. Leave it off when broadcasting feed.</small>
        </div>

        <!-- DEC-195, DEC-196: optional. Nothing is due until a test is scheduled; readings taken at any time are kept. -->
        <div class="fpms-space-top-4 fpms-flex fpms-align-center-items">
            <h4 class="fpms-group-label fpms-margin-auto-end fpms-no-bottom" [id]="id + '-wq-h'">Water test reminders <span class="fpms-weight-normal fpms-muted">(optional)</span></h4>
            @if (hasGuide()) {
                <button type="button" class="fpms-button fpms-button-compact fpms-button-outline" (click)="useGuide()">Use the PNS guide</button>
            }
        </div>
        <p class="fpms-muted fpms-space-top-1">
            Schedule only the tests done on a routine: how many times a day, or a week. Weeks are weeks of culture: week 1 is the stocking day (DOC 0) to DOC 6,
            week 2 is DOC 7 to 13, and so on. Readings taken at any other time are recorded as usual.
        </p>
        @for (w of parameters(); track w.code) {
            @let r = row(w.code);
            <div class="tw:grid tw:items-center tw:gap-x-4 tw:gap-y-1 tw:md:grid-cols-2" [class.fpms-space-top-3]="!$first" role="group" [attr.aria-labelledby]="id + '-wq-l-' + w.code"
                [attr.data-review-row]="w.name" [attr.data-review-text]="scheduleText(r)">
                <div>
                    <span class="fpms-group-label fpms-no-bottom" [id]="id + '-wq-l-' + w.code">{{ w.name }}</span>
                    @if (w.guidanceFrequency) { <small class="fpms-help fpms-muted fpms-no-bottom">Guide: {{ w.guidanceFrequency }}</small> }
                </div>
                <div class="tw:flex tw:gap-2">
                    @if (r.period) {
                        <div class="fpms-input-group tw:basis-2/5 tw:shrink-0">
                            <input type="number" inputmode="numeric" min="1" step="1" [max]="maxTimes(r.period)" class="fpms-control" [id]="id + '-wq-' + w.code" [name]="id + '-wq-' + w.code"
                                [(ngModel)]="r.times" (ngModelChange)="sync()" [attr.aria-label]="w.name + ': times'" required />
                            <div class="fpms-input-group-append"><span class="fpms-input-group-addon">{{ r.times === 1 ? 'time' : 'times' }}</span></div>
                        </div>
                    }
                    <select class="fpms-control tw:flex-1 tw:min-w-0" [id]="id + '-wq-p-' + w.code" [name]="id + '-wq-p-' + w.code" [(ngModel)]="r.period" (ngModelChange)="onPeriod(r)" [attr.aria-label]="w.name + ': how often'">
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
    `,
})
export class CulturePlanEditorComponent {
    /** The plan being edited; changed in place. */
    readonly plan = input.required<CulturePlanModel>();
    /** The water parameters the schedule can name: { code, name, guidanceFrequency }. */
    readonly parameters = input<any[]>([]);
    /** Keeps field ids and names apart when a page shows several plans. */
    readonly idPrefix = input('cp');

    private rows = new Map<string, Row>();
    private rowsOf: CulturePlanModel | null = null;

    row(code: string): Row {
        const plan = this.plan();
        if (plan !== this.rowsOf) {
            this.rowsOf = plan;
            this.rows = new Map();
            for (const i of plan.waterSchedule ?? []) {
                this.rows.set(i.code, { times: i.times, period: i.periodDays });
            }
        }
        let r = this.rows.get(code);
        if (!r) {
            r = { times: 1, period: 0 };
            this.rows.set(code, r);
        }
        return r;
    }

    /** Writes the rows back to the plan; a row that is not scheduled is left out. */
    sync(): void {
        const plan = this.plan();
        plan.waterSchedule = (this.parameters() ?? [])
            .map((w) => ({ code: w.code, r: this.row(w.code) }))
            .filter((x) => x.r.period > 0)
            .map((x) => ({ code: x.code, times: Number(x.r.times), periodDays: x.r.period }));
    }

    periodOptions(current: number): { value: number; label: string }[] {
        const values = [0, 1, 7, 14];
        if (current && !values.includes(current)) {
            values.push(current);
        }
        return values.map((value) => ({ value, label: value === 0 ? 'Not scheduled' : this.periodLabel(value) }));
    }

    /** The test's schedule in one phrase, for the review step: "3 times a day", "Not scheduled". */
    scheduleText(r: Row): string {
        if (!r.period) {
            return 'Not scheduled';
        }
        const t = Number(r.times);
        return `${t} ${t === 1 ? 'time' : 'times'} ${this.periodLabel(r.period)}`;
    }

    private periodLabel(days: number): string {
        return days === 1 ? 'a day' : days === 7 ? 'a week (DOC)' : days === 14 ? 'every 2 weeks (DOC)' : `every ${days} days (DOC)`;
    }

    /** 1 to 8 tests a day; over a longer period, at most one a day. */
    maxTimes(period: number): number {
        return period === 1 ? 8 : period;
    }

    validRow(r: Row): boolean {
        const t = Number(r.times);
        return Number.isInteger(t) && t >= 1 && t <= this.maxTimes(r.period);
    }

    onPeriod(r: Row): void {
        if (r.period && !this.validRow(r)) {
            r.times = 1;
        }
        this.sync();
    }

    /** The reference's suggested frequency, read as a schedule ("2× daily" is twice a day); "As needed" stays unscheduled. */
    private guideValue(text: string): Row | null {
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
        return (this.parameters() ?? []).some((w) => this.guideValue(w.guidanceFrequency) !== null);
    }

    useGuide(): void {
        for (const w of this.parameters() ?? []) {
            const g = this.guideValue(w.guidanceFrequency) ?? { times: 1, period: 0 };
            const r = this.row(w.code);
            r.times = g.times;
            r.period = g.period;
        }
        this.sync();
    }
}

/** A culture plan read back (DEC-198): feeding times, tray checks and the water tests scheduled. */
@Component({
    selector: 'fpms-culture-plan-summary',
    standalone: true,
    imports: FPMS_IMPORTS,
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        @let pl = plan();
        <dl class="fpms-grid-row fpms-no-bottom fpms-dl">
            <dt class="fpms-col-sm-4">Feeding times</dt>
            <dd class="fpms-col-sm-8">{{ times(pl).length }} a day: {{ times(pl).join(', ') }}</dd>
            <dt class="fpms-col-sm-4">Tray checks</dt>
            <dd class="fpms-col-sm-8">{{ pl.trayCheckEveryFeeding ? 'After every feeding' : 'Optional' }}</dd>
            <dt class="fpms-col-sm-4">Water tests</dt>
            <dd class="fpms-col-sm-8">
                @for (i of pl.waterSchedule; track i.code) {
                    <div>{{ name(i.code) }}: {{ describe(i).toLowerCase() }}</div>
                } @empty {
                    None scheduled; readings are recorded whenever they are taken.
                }
            </dd>
        </dl>
    `,
})
export class CulturePlanSummaryComponent {
    readonly plan = input.required<CulturePlanModel>();
    readonly parameters = input<any[]>([]);

    times(p: CulturePlanModel): string[] {
        return String(p?.feedingTimes ?? '').split(',').map((t) => t.trim()).filter((t) => t);
    }

    name(code: string): string {
        return (this.parameters() ?? []).find((w) => w.code === code)?.name ?? code;
    }

    describe(i: { times: number; periodDays: number }): string {
        return describeWaterTest(i);
    }
}
