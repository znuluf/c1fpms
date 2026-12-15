import { ChangeDetectionStrategy, Component, OnInit, computed, effect, inject, input, output, signal, untracked } from '@angular/core';
import { FpmsApiService } from '@shared/fpms/api.service';
import { FarmTime } from '@shared/fpms/farm-time';
import { logSummary } from '@shared/fpms/log-summary';
import { LogTypes, MortalityCauses } from '@shared/fpms/labels';
import { FPMS_IMPORTS } from '../shared-imports';
import { dayFeedings, shortDate, trayDue, waterDue } from '../log-calendar';
import { BatchFiguresComponent } from './batch-figures.component';
import { LogDrawerService } from '@shared/fpms/log-drawer.service';

/** Log types (labels.ts LogTypes). */
const WATER = 4;
const GROWTH = 5;
const CHEMICAL = 6;
const MORTALITY = 7;
const NOTE = 9;
const ACTIVITY = 10;
/** FeedingStatuses: 2 is Not fed. */
const NOT_FED = 2;
/** The list endpoints return at most 100 rows; a week of one batch stays well under that. */
const PAGE = 100;
const EDIT_KEY = 'fpms.dailyRecord.mode';

function readEditing(): boolean {
    try {
        return localStorage.getItem(EDIT_KEY) === 'edit';
    } catch {
        return false;
    }
}
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

type CellKind = 'value' | 'warn' | 'notfed' | 'missing' | 'open' | 'none';

interface Cell {
    text: string;
    kind: CellKind;
}

/** yyyy-MM-dd of a DateOnly or ISO value. */
function ymd(value: unknown): string {
    return value ? String(value).substring(0, 10) : '';
}

function utc(date: string): number {
    return Date.UTC(+date.substring(0, 4), +date.substring(5, 7) - 1, +date.substring(8, 10));
}

/** Whole days from a to b (both yyyy-MM-dd). */
function daysBetween(a: string, b: string): number {
    return Math.round((utc(b) - utc(a)) / 86400000);
}

/**
 * Daily record (farm partner's request): everything logged for one batch on one day, or one week of culture, read-only.
 * Week 1 starts on the stocking day (day of culture 0, as in IndicatorCalculator.Doc). The week view follows the farm's
 * paper logbook: one row per day of culture, one column per feeding. Recording still goes through the log drawer.
 */
@Component({
    selector: 'fpms-batch-daily-record',
    standalone: true,
    imports: [FPMS_IMPORTS, BatchFiguresComponent],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        @if (!start()) {
            <fpms-empty text="This batch has no stocking date yet, so it has no daily record." icon="fas fa-calendar-day"></fpms-empty>
        } @else {
            <!-- The day or week shown, with Record for this day beside it; the controls under it (DEC-104). -->
            <div class="fpms-dr-head">
                <div class="fpms-dr-title">
                    @if (mode() === 'day') {
                        <h3>{{ longDate(day()) }}</h3>
                        <div class="fpms-muted">Day of culture {{ docOf(day()) }} · week {{ weekNo() }}{{ day() === today ? ' · today' : '' }}</div>
                    } @else {
                        <h3>Week {{ weekNo() }} of culture</h3>
                        <div class="fpms-muted">{{ weekDates()[0] | farmDate }} to {{ weekDates()[6] | farmDate }} · days of culture {{ docOf(weekDates()[0]) }} to {{ docOf(weekDates()[6]) }}</div>
                    }
                </div>
                @if (canRecord() && mode() === 'day') {
                    <button type="button" class="fpms-button fpms-button-primary no-print" (click)="record.emit(day())"><i class="fas fa-plus fpms-icon-gap" aria-hidden="true"></i>Record for this day</button>
                }
            </div>
            <div class="fpms-dr-toolbar no-print">
                <div class="fpms-button-group" role="group" aria-label="Show">
                    <button type="button" class="fpms-button" [class.fpms-button-primary]="mode() === 'day'" [class.fpms-button-outline]="mode() !== 'day'" [attr.aria-pressed]="mode() === 'day'" (click)="mode.set('day')">Day</button>
                    <button type="button" class="fpms-button" [class.fpms-button-primary]="mode() === 'week'" [class.fpms-button-outline]="mode() !== 'week'" [attr.aria-pressed]="mode() === 'week'" (click)="mode.set('week')">Week</button>
                </div>
                @if (actionsOn() && mode() === 'day') {
                    <!-- View or Edit (DEC-126): the record read-only, or with Correct, Void and Record on its rows. -->
                    <div class="fpms-button-group" role="group" aria-label="Mode">
                        <button type="button" class="fpms-button" [class.fpms-button-primary]="!editing()" [class.fpms-button-outline]="editing()" [attr.aria-pressed]="!editing()" (click)="setEditing(false)">View</button>
                        <button type="button" class="fpms-button" [class.fpms-button-primary]="editing()" [class.fpms-button-outline]="!editing()" [attr.aria-pressed]="editing()" (click)="setEditing(true)"><i class="fas fa-pen fpms-icon-gap" aria-hidden="true"></i>Edit</button>
                    </div>
                }
                <div class="fpms-dr-steps">
                    <button type="button" class="fpms-button fpms-button-secondary" [attr.aria-label]="mode() === 'day' ? 'Previous day' : 'Previous week'" [disabled]="!canStep(-1)" (click)="step(-1)"><i class="fas fa-chevron-left" aria-hidden="true"></i></button>
                    <button type="button" class="fpms-button fpms-button-secondary" [attr.aria-label]="mode() === 'day' ? 'Next day' : 'Next week'" [disabled]="!canStep(1)" (click)="step(1)"><i class="fas fa-chevron-right" aria-hidden="true"></i></button>
                </div>
                <!-- DEC-174: the date jump is a filter box, its name inside, so it never breaks onto two lines. -->
                <label class="fpms-filter fpms-dr-goto">
                    <span class="fpms-filter-name">{{ mode() === 'day' ? 'Go to' : 'Week of' }}</span>
                    <input type="date" [min]="start()" [max]="end()" [value]="day()" (change)="goTo($any($event.target).value)" />
                </label>
            </div>

            <div class="fpms-dr-strip" role="group" [attr.aria-label]="'Week ' + weekNo() + ' of culture'">
                @for (d of weekDates(); track d) {
                    @let st = statusOf(d);
                    <button
                        type="button"
                        class="fpms-dr-daybtn"
                        [class.is-full]="st.kind === 'full'"
                        [class.is-part]="st.kind === 'part'"
                        [class.is-gap]="st.kind === 'gap'"
                        [class.is-open]="st.kind === 'open'"
                        [class.is-today]="d === today"
                        [attr.aria-current]="mode() === 'day' && d === day() ? 'date' : null"
                        [disabled]="st.kind === 'later'"
                        (click)="openDay(d)">
                        <span class="fpms-dr-dayname">{{ weekdayShort(d) }} {{ dayOfMonth(d) }}</span>
                        <span class="fpms-dr-doc">{{ d === today ? 'Today · ' : '' }}Day {{ docOf(d) }}</span>
                        <span class="fpms-dr-fed">
                            {{ st.short }}
                            @if (st.water) {
                                <i class="fas" [class.fa-tint]="st.waterIn" [class.fa-tint-slash]="!st.waterIn" [title]="st.water" aria-hidden="true"></i>
                                <span class="fpms-visually-hidden">{{ st.water }}</span>
                            }
                            @if (trayText(d); as tray) {
                                <i class="fas fa-inbox" [title]="'No ' + tray" aria-hidden="true"></i>
                                <span class="fpms-visually-hidden">No {{ tray }}</span>
                            }
                        </span>
                    </button>
                }
            </div>

            @if (error()) {
                <div class="fpms-alert fpms-alert-warning fpms-flex fpms-align-center-items" role="alert">
                    <span class="fpms-margin-auto-end"><i class="fas fa-exclamation-triangle fpms-icon-gap" aria-hidden="true"></i>The records for these dates could not be loaded. {{ error() }}</span>
                    <button type="button" class="fpms-button fpms-button-compact fpms-button-secondary" (click)="reload()">Try again</button>
                </div>
            } @else if (loading()) {
                <fpms-loading></fpms-loading>
            } @else if (mode() === 'day') {
                @let fs = feedingsOn(day());
                @let ls = logsOn(day());
                <!-- The batch's figures as they stood at the end of this day, each opening its working (DEC-101). -->
                @if (asOf() && day() !== today) {
                    <section class="fpms-summary" [attr.aria-label]="day() === today ? 'Figures so far today' : 'Figures at the end of this day'">
                        <h4 class="fpms-dr-asof-h">{{ day() === today ? 'Figures so far today' : 'Figures at the end of ' + longDate(day()) }}</h4>
                        <fpms-batch-figures [indicators]="asOf()" [stockingDate]="start()" [compact]="true"></fpms-batch-figures>
                    </section>
                }

                <div class="fpms-dr-columns">
                    <div class="fpms-dr-main">
                        <div class="fpms-panel">
                            <div class="fpms-panel-head fpms-flex fpms-align-center-items">
                                <h4 class="fpms-panel-title fpms-margin-auto-end">Feeding</h4>
                                <span class="fpms-muted">{{ statusOf(day()).text }} · {{ feedKg(fs) | num: 1 }} kg</span>
                            </div>
                            <div class="fpms-panel-body fpms-space-0 fpms-table-scroll">
                                <table class="fpms-data-table fpms-table-compact fpms-no-bottom">
                                    <thead><tr><th class="fpms-nowrap">Feeding</th><th class="fpms-align-end">Kg</th><th title="Feed left in each tray when it was checked">Feed left in trays</th><th>Feed lot</th><th title="Who entered it, and when">Entered</th>@if (showActions()) {<th class="fpms-align-end"><span class="fpms-visually-hidden">Actions</span></th>}</tr></thead>
                                    <tbody>
                                        @for (n of slots(); track n) {
                                            @let s = sessionOf(day(), n);
                                            <tr>
                                                <td class="fpms-nowrap">
                                                    Feeding {{ n }}
                                                    @if (s && flagged().has(s.id)) { <fpms-badge text="Check" tone="warning" title="Something in this entry looks unusual. Open it to correct it, confirm it is right, or void it."></fpms-badge> }
                                                    @if (s?.fedAtTime) { <div class="fpms-muted">fed {{ s.fedAtTime }}</div> }
                                                    @if (trayMissingOn(day()).includes(n)) { <div class="fpms-muted"><i class="fas fa-inbox fpms-icon-gap" aria-hidden="true"></i>No tray check</div> }
                                                </td>
                                                <td class="fpms-align-end fpms-nowrap">
                                                    @let c = feedCell(day(), n);
                                                    <span [class]="cellClass(c)">{{ c.text }}</span>
                                                </td>
                                                <!-- DEC-217: each tray's feed left, as checked after this feeding. -->
                                                <td class="fpms-trays-cell">
                                                    @let t = traysOf(s);
                                                    @if (t.trays.length) {
                                                        <span class="fpms-trays" [attr.aria-label]="t.title">
                                                            @for (x of t.trays; track x.n) {
                                                                <span class="fpms-tray" [class.is-left]="x.left" [class.is-unchecked]="x.pct === null" [title]="x.title">
                                                                    <span class="fpms-tray-n">Tray {{ x.n }}</span>
                                                                    @if (x.pct === null) { — } @else if (x.pct === 0) { <i class="fas fa-check" aria-hidden="true"></i>0% } @else { {{ x.pct }}% }
                                                                </span>
                                                            }
                                                        </span>
                                                        @if (t.average && t.checked > 1) { <div class="fpms-muted">Average {{ t.average }}% left</div> }
                                                    } @else if (t.legacyLeft) {
                                                        <span class="fpms-tray is-left"><i class="fas fa-exclamation-triangle" aria-hidden="true"></i>Feed left</span>
                                                    } @else if (s && s.status !== 2) {
                                                        <span class="fpms-muted">Not checked</span>
                                                    }
                                                </td>
                                                <td>
                                                    @for (l of s?.lines ?? []; track l.lotId) {
                                                        <div>{{ l.label }}{{ s.lines.length > 1 ? ': ' + (l.kg | num: 3) + ' kg' : '' }}</div>
                                                    }
                                                    @if (s?.notes) { <div class="fpms-muted">{{ s.notes }}</div> }
                                                </td>
                                                <td>
                                                    @if (s) {
                                                        {{ s.recordedBy }}
                                                        <div class="fpms-muted fpms-nowrap">{{ entered(s.creationTime, day()) }}</div>
                                                    }
                                                </td>
                                                @if (showActions()) {
                                                    <!-- Row actions (DEC-125): each opens the feeding sheet for this pond and day in the log drawer. -->
                                                    <td class="fpms-align-end">
                                                        <div class="fpms-actions-stack">
                                                            @if (!s) {
                                                                @if (canRecordDay()) { <button type="button" class="fpms-button fpms-button-compact fpms-button-outline" (click)="openFeeding()" [attr.aria-label]="'Record feeding ' + n">Record</button> }
                                                            } @else {
                                                                @if (s.canEdit) { <button type="button" class="fpms-button fpms-button-compact fpms-button-secondary" (click)="openFeeding()" [attr.aria-label]="'Correct feeding ' + n">Correct</button> }
                                                                @if (s.canVoid) { <button type="button" class="fpms-button fpms-button-compact fpms-button-danger" (click)="openFeeding()" [attr.aria-label]="'Void feeding ' + n">Void</button> }
                                                            }
                                                        </div>
                                                    </td>
                                                }
                                            </tr>
                                        }
                                    </tbody>
                                </table>
                            </div>
                        </div>

                        <div class="fpms-panel">
                            <div class="fpms-panel-head fpms-flex fpms-align-center-items">
                                <h4 class="fpms-panel-title fpms-margin-auto-end">Water quality</h4>
                                @if (outOfRange(ls).length) {
                                    <span class="fpms-warning-text fpms-icon-gap"><i class="fas fa-exclamation-triangle fpms-icon-gap" aria-hidden="true"></i>{{ outOfRange(ls).length }} out of range</span>
                                }
                                @if (canRecordDay()) {
                                    <button type="button" class="fpms-button fpms-button-compact" [class.fpms-button-outline]="!byType(ls, WATER).length" [class.fpms-button-secondary]="byType(ls, WATER).length" (click)="openNew(WATER)">{{ byType(ls, WATER).length ? 'Add reading' : 'Record' }}</button>
                                }
                            </div>
                            <div class="fpms-panel-body fpms-space-0">
                                @for (l of byType(ls, WATER); track l.id) {
                                    <div class="fpms-dr-entry">
                                        <div class="fpms-dr-entry-head">
                                            <span class="fpms-muted">{{ time(l.observedAtUtc) }} · {{ l.recordedBy }}</span>
                                            @if (flagged().has(l.id)) { <fpms-badge text="Check" tone="warning" title="Something in this entry looks unusual. Open it to correct it, confirm it is right, or void it."></fpms-badge> }
                                            <ng-container *ngTemplateOutlet="entryActions; context: { $implicit: l }"></ng-container>
                                        </div>
                                        <!-- Each reading on its own ruled row (DEC-116). -->
                                        <dl class="fpms-facts fpms-space-top-1">
                                            @for (m of l.measurements; track m.parameterCode) {
                                                <div>
                                                    <dt>{{ m.parameterName ?? m.parameterCode }}</dt>
                                                    <dd>
                                                        {{ m.value }} {{ m.unitCode }}
                                                        @if (m.isOutOfRange) { <span class="fpms-dr-warn fpms-icon-gap"><i class="fas fa-exclamation-triangle fpms-icon-gap" aria-hidden="true"></i>{{ sideText(m) }}</span> }
                                                    </dd>
                                                </div>
                                            }
                                        </dl>
                                    </div>
                                } @empty {
                                    <p class="fpms-muted fpms-padding-inline-3 fpms-space-y-2 fpms-no-bottom">{{ isPast(day()) ? 'No water quality entered for this day.' : 'None entered yet.' }}</p>
                                }
                                @if (waterDueOn(day()); as due) {
                                    <p class="fpms-padding-inline-3 fpms-space-y-2 fpms-no-bottom"><i class="fas fa-tint-slash fpms-icon-gap" aria-hidden="true"></i>Scheduled tests still due: {{ due }}</p>
                                }
                            </div>
                        </div>
                    </div>

                    <div class="fpms-dr-side">
                        <div class="fpms-panel">
                            <div class="fpms-panel-head fpms-flex fpms-align-center-items">
                                <h4 class="fpms-panel-title fpms-margin-auto-end">Other entries</h4>
                                @if (deadOn(ls)) { <span class="fpms-muted">{{ deadOn(ls) | num: 0 }} dead</span> }
                            </div>
                            <div class="fpms-panel-body fpms-space-0">
                                @for (l of otherLogs(ls); track l.id) {
                                    <div class="fpms-dr-entry">
                                        <div class="fpms-dr-entry-head">
                                            <span class="fpms-muted">{{ l.logType | label: LogTypes }} · {{ time(l.observedAtUtc) }}</span>
                                            @if (flagged().has(l.id)) { <fpms-badge text="Check" tone="warning" title="Something in this entry looks unusual. Open it to correct it, confirm it is right, or void it."></fpms-badge> }
                                            <ng-container *ngTemplateOutlet="entryActions; context: { $implicit: l }"></ng-container>
                                        </div>
                                        <div>{{ summary(l) || '—' }}</div>
                                        <div class="fpms-muted">{{ l.recordedBy }}</div>
                                    </div>
                                } @empty {
                                    <p class="fpms-muted fpms-padding-inline-3 fpms-space-y-2 fpms-no-bottom">No growth sample, mortality, stock application, pond activity or note this day.</p>
                                }
                            </div>
                            @if (canRecordDay()) {
                                <!-- Record any other kind for this day (DEC-125): each opens its form in the log drawer. -->
                                <div class="fpms-panel-foot fpms-dr-record">
                                    <span class="fpms-muted">Record</span>
                                    @for (t of otherTypes; track t.value) {
                                        <button type="button" class="fpms-button fpms-button-compact fpms-button-outline" (click)="openNew(t.value)">{{ t.label }}</button>
                                    }
                                </div>
                            }
                        </div>
                    </div>
                </div>
            } @else {
                <div class="fpms-panel">
                    <div class="fpms-panel-body fpms-space-0 fpms-table-scroll">
                        <table class="fpms-data-table fpms-table-compact fpms-no-bottom fpms-dr-week">
                            <thead>
                                <tr>
                                    <th scope="col">Day of culture</th>
                                    @for (n of slots(); track n) { <th scope="col" class="fpms-align-end">Feeding {{ n }}</th> }
                                    <th scope="col" class="fpms-align-end">Total kg</th>
                                    <th scope="col">Water quality</th>
                                    <th scope="col" class="fpms-align-end">Dead</th>
                                    <th scope="col">Remarks</th>
                                </tr>
                            </thead>
                            <tbody>
                                @for (d of weekDates(); track d) {
                                    @let ls = logsOn(d);
                                    @let fs = feedingsOn(d);
                                    <tr [class.fpms-dr-today]="d === today" [class.fpms-muted]="!inRange(d)">
                                        <th scope="row">
                                            @if (inRange(d)) {
                                                <a href="javascript:;" (click)="openDay(d)">Day {{ docOf(d) }}</a>
                                            } @else {
                                                Day {{ docOf(d) }}
                                            }
                                            <div class="fpms-weight-normal fpms-muted">{{ weekdayShort(d) }} {{ d | farmDate }}</div>
                                        </th>
                                        @for (n of slots(); track n) {
                                            @let c = feedCell(d, n);
                                            @let t = traysOf(sessionOf(d, n));
                                            <td class="fpms-align-end">
                                                <span [class]="cellClass(c)">{{ c.text }}</span>
                                                <!-- DEC-217: each tray's % left, in tray order; feed left stands out with its number. -->
                                                @if (t.trays.length) {
                                                    <div class="fpms-tray-line" [title]="t.title">
                                                        <span class="fpms-visually-hidden">{{ t.title }}</span>
                                                        <span aria-hidden="true"><i class="fas fa-inbox"></i>@for (x of t.trays; track x.n) {@if (x.n > 1) {<span class="fpms-tray-sep">·</span>}<span [class.is-left]="x.left">{{ x.pct === null ? '–' : x.pct }}</span>}%</span>
                                                    </div>
                                                } @else if (t.legacyLeft) {
                                                    <div class="fpms-tray-line"><span class="is-left">Feed left</span></div>
                                                }
                                            </td>
                                        }
                                        <td class="fpms-align-end fpms-weight-bold">{{ fs.length ? (feedKg(fs) | num: 1) : '—' }}</td>
                                        <td>
                                            @let w = waterCell(d, ls);
                                            <span [class]="cellClass(w)">{{ w.text }}</span>
                                        </td>
                                        <td class="fpms-align-end">{{ deadOn(ls) ? (deadOn(ls) | num: 0) : '—' }}</td>
                                        <td class="fpms-dr-remarks">{{ remarks(fs, ls) || '—' }}</td>
                                    </tr>
                                }
                            </tbody>
                            <tfoot>
                                <tr>
                                    <th scope="row">Week so far</th>
                                    @for (n of slots(); track n) { <td></td> }
                                    <td class="fpms-align-end fpms-weight-bold">{{ feedKg(feedings()) | num: 1 }}</td>
                                    <td>{{ outOfRange(logs()).length }} out of range</td>
                                    <td class="fpms-align-end fpms-weight-bold">{{ deadOn(logs()) | num: 0 }}</td>
                                    <td></td>
                                </tr>
                            </tfoot>
                        </table>
                    </div>
                </div>
                <p class="fpms-muted">Under each feeding's kg, <i class="fas fa-inbox" aria-hidden="true"></i> is the feed left in each tray, in tray order, as a percent; – is a tray not checked. Week 1 starts on the stocking day (day of culture 0). Select a day to see its full record.</p>
            }
        }
        <ng-template #entryActions let-l>
            @if (showActions()) {
                <span class="fpms-dr-actions">
                    @if (l.canEdit) {
                        <button type="button" class="fpms-button fpms-button-compact fpms-button-secondary" (click)="openEntry(l)" [attr.aria-label]="'Correct ' + (l.logType | label: LogTypes) + ' at ' + time(l.observedAtUtc)">Correct</button>
                    } @else {
                        <button type="button" class="fpms-button fpms-button-compact fpms-button-secondary" (click)="openEntry(l)" [attr.aria-label]="'View ' + (l.logType | label: LogTypes) + ' at ' + time(l.observedAtUtc)">View</button>
                    }
                    @if (l.canVoid) {
                        <button type="button" class="fpms-button fpms-button-compact fpms-button-danger" (click)="openEntry(l, 'void')" [attr.aria-label]="'Void ' + (l.logType | label: LogTypes) + ' at ' + time(l.observedAtUtc)">Void</button>
                    }
                </span>
            }
        </ng-template>
    `,
})
export class BatchDailyRecordComponent implements OnInit {
    private readonly api = inject(FpmsApiService);

    /** The batch from Batch/Get. A new object (after a save) reloads the records shown. */
    readonly batch = input.required<any>();
    /** Batch/GetLogCalendar, for each day's record status. */
    readonly calendar = input<any>(null);
    readonly canRecord = input(false);
    /** The day to open (yyyy-MM-dd), e.g. from a square on Daily log status; empty opens the last day of culture. */
    readonly date = input('');
    /** Asks the page to open the log drawer for a day (yyyy-MM-dd). */
    readonly record = output<string>();
    /** Opens in Edit whatever was last chosen on this device: My pond is for recording (DEC-127). */
    readonly startInEdit = input(false);

    readonly WATER = WATER;
    private readonly drawer = inject(LogDrawerService);
    /** The kinds recorded from the Other entries card (DEC-125). */
    readonly otherTypes = [GROWTH, MORTALITY, CHEMICAL, ACTIVITY, NOTE].map((value) => ({ value, label: (LogTypes as Record<number, string>)[value] }));

    /** Row actions show on an open batch for a person who may record (DEC-125). */
    actionsOn(): boolean {
        return this.canRecord() && !this.batch()?.isReadOnly;
    }

    /** View or Edit (DEC-126): Edit shows the row actions. Starts in View; the choice is kept on this device. */
    readonly editing = signal(readEditing());

    setEditing(on: boolean): void {
        this.editing.set(on);
        try {
            localStorage.setItem(EDIT_KEY, on ? 'edit' : 'view');
        } catch {
            // Storage can be blocked; the choice then lasts until the page is reloaded.
        }
    }

    showActions(): boolean {
        return this.actionsOn() && this.editing();
    }

    /** New records only on a day of culture that has come. */
    canRecordDay(): boolean {
        return this.showActions() && this.inRange(this.day()) && this.day() <= this.today;
    }

    /** Opens a new entry of this kind for the pond and the day shown, in the log drawer. */
    openNew(logType: number): void {
        this.drawer.open({ kind: 'log', batchId: this.batch().id, logType, date: this.day() });
    }

    /** Opens a recorded entry in the log drawer: to correct it, at its Void section, or to read it. */
    openEntry(l: any, focus: 'void' | null = null): void {
        this.drawer.open({ kind: 'log', batchId: this.batch().id, logType: l.logType, date: this.day(), logId: l.id, focus });
    }

    /** Feeding is recorded, corrected and voided on the feeding sheet for the pond and day. */
    openFeeding(): void {
        this.drawer.open({ kind: 'feeding', batchId: this.batch().id, date: this.day() });
    }
    readonly LogTypes = LogTypes as Record<number, string>;
    readonly today = FarmTime.today();

    readonly mode = signal<'day' | 'week'>('day');
    private readonly anchor = signal('');
    readonly loading = signal(false);
    readonly error = signal<string | null>(null);
    readonly feedings = signal<any[]>([]);
    readonly logs = signal<any[]>([]);
    /** Batch/GetIndicatorsOn for the day shown (Day view); null while loading or when it could not be worked out. */
    readonly asOf = signal<any>(null);
    private request = 0;

    readonly start = computed(() => ymd(this.batch()?.stockingDate));
    /** The last day of culture: the calendar's end (Total harvest, failure or today). */
    readonly end = computed(() => ymd(this.calendar()?.to) || this.today);
    readonly day = computed(() => {
        const start = this.start();
        const end = this.end();
        const wanted = this.anchor() || this.date() || end;
        return wanted < start ? start : wanted > end ? end : wanted;
    });
    readonly weekNo = computed(() => Math.floor(Math.max(0, this.docOf(this.day())) / 7) + 1);
    readonly weekDates = computed(() => {
        const first = FarmTime.addDays(this.start(), (this.weekNo() - 1) * 7);
        return Array.from({ length: 7 }, (_, i) => FarmTime.addDays(first, i));
    });
    private readonly calendarDays = computed(() => {
        const map = new Map<string, any>();
        for (const d of this.calendar()?.days ?? []) {
            map.set(ymd(d.date), d);
        }
        return map;
    });
    /** Feedings in the farm's schedule (DEC-61), or more if more were recorded. */
    readonly slots = computed(() => {
        let count = 0;
        for (const d of this.calendarDays().values()) {
            count = Math.max(count, d.feedings?.length ?? 0);
        }
        for (const s of this.feedings()) {
            count = Math.max(count, s.session ?? 0);
        }
        return Array.from({ length: Math.max(count, 1) }, (_, i) => i + 1);
    });

    ngOnInit(): void {
        if (this.startInEdit() && this.actionsOn()) {
            this.editing.set(true);
        }
    }

    constructor() {
        effect(() => {
            const batch = this.batch();
            const from = this.mode() === 'day' ? this.day() : this.weekDates()[0];
            const to = this.mode() === 'day' ? this.day() : this.weekDates()[6] > this.end() ? this.end() : this.weekDates()[6];
            if (batch?.id && this.start()) {
                untracked(() => void this.load(batch.id, from, to));
            }
        });
    }

    reload(): void {
        const b = this.batch();
        const from = this.mode() === 'day' ? this.day() : this.weekDates()[0];
        const to = this.mode() === 'day' ? this.day() : this.weekDates()[6] > this.end() ? this.end() : this.weekDates()[6];
        void this.load(b.id, from, to);
    }

    readonly flagged = signal<Set<string>>(new Set());

    private async load(batchId: string, from: string, to: string): Promise<void> {
        const id = ++this.request;
        this.loading.set(true);
        this.error.set(null);
        try {
            const [feedings, logs, asOf, flags] = await Promise.all([
                this.api.get<any>('Feeding', 'GetList', { batchId, from, to, maxResultCount: PAGE, sorting: 'feedDate asc' }),
                this.api.get<any>('Log', 'GetList', { batchId, from, to, maxResultCount: PAGE, sorting: 'observedAt asc' }),
                // Figures as of the day (Day view only). Missing figures do not hide the day's records.
                from === to ? this.api.get<any>('Batch', 'GetIndicatorsOn', { id: batchId, date: from }).catch(() => null) : Promise.resolve(null),
                this.api.get<any[]>('EntryFlag', 'GetOpen').catch(() => [] as any[]),
            ]);
            if (id !== this.request) {
                return;
            }
            this.asOf.set(asOf ?? null);
            this.feedings.set(feedings?.items ?? []);
            this.logs.set(logs?.items ?? []);
            // DEC-188: entries with an unanswered check carry a Check badge.
            this.flagged.set(new Set((flags ?? []).filter((x: any) => x.batchId === batchId && (x.record === 1 || x.record === 2)).map((x: any) => x.recordId)));
        } catch (e: any) {
            if (id === this.request) {
                this.error.set(e?.error?.error?.message ?? e?.message ?? 'Check the connection to the farm server.');
            }
        } finally {
            if (id === this.request) {
                this.loading.set(false);
            }
        }
    }

    // ---- navigation

    openDay(date: string): void {
        this.anchor.set(date);
        this.mode.set('day');
    }

    goTo(date: string): void {
        if (date) {
            this.anchor.set(date);
        }
    }

    canStep(direction: 1 | -1): boolean {
        const first = this.mode() === 'day' ? this.day() : this.weekDates()[0];
        const last = this.mode() === 'day' ? this.day() : this.weekDates()[6];
        return direction < 0 ? first > this.start() : last < this.end();
    }

    step(direction: 1 | -1): void {
        const next = this.stepped(direction);
        // A step past the last day lands on it, so the last (partial) week can still be reached.
        this.anchor.set(next > this.end() ? this.end() : next < this.start() ? this.start() : next);
    }

    private stepped(direction: 1 | -1): string {
        return FarmTime.addDays(this.day(), direction * (this.mode() === 'day' ? 1 : 7));
    }

    // ---- dates

    docOf(date: string): number {
        return daysBetween(this.start(), date);
    }

    inRange(date: string): boolean {
        return date >= this.start() && date <= this.end();
    }

    isPast(date: string): boolean {
        return date < this.today;
    }

    longDate(date: string): string {
        return `${WEEKDAYS[new Date(utc(date)).getUTCDay()]}, ${FarmTime.date(date)}`;
    }

    weekdayShort(date: string): string {
        return WEEKDAYS[new Date(utc(date)).getUTCDay()].substring(0, 3);
    }

    dayOfMonth(date: string): number {
        return +date.substring(8, 10);
    }

    time(value: string): string {
        return FarmTime.time(value);
    }

    /** When a record was entered: the time alone on the day it is for, else the day and time ("Nov 13, 10:20 PM"). */
    entered(value: string, onDate: string): string {
        const day = FarmTime.isoDateOf(value);
        return day === onDate ? FarmTime.time(value) : `${shortDate(day)}, ${FarmTime.time(value)}`;
    }

    // ---- day status (from the log calendar, so it matches Daily log status and Close batch)

    /**
     * DEC-217: a feeding's tray readings for the tables: each tray's % left in tray order (null when that tray was not
     * checked), their average, and a sentence for screen readers and hover. An entry from before per-tray readings has only
     * "feed left" (legacyLeft).
     */
    traysOf(s: any): { trays: { n: number; pct: number | null; left: boolean; title: string }[]; average: number | null; checked: number; title: string; legacyLeft: boolean } {
        const raw: (number | null)[] = s && s.status !== 2 ? (s.trayLeftovers ?? []) : [];
        const trays = raw.map((p, i) => {
            const pct = p === null || p === undefined ? null : Number(p);
            return { n: i + 1, pct, left: pct !== null && pct > 0, title: `Tray ${i + 1}: ${pct === null ? 'not checked' : pct === 0 ? 'empty' : pct + '% left'}` };
        });
        const values = trays.filter((t) => t.pct !== null).map((t) => t.pct as number);
        const average = values.length ? Math.round(values.reduce((a, b) => a + b, 0) / values.length) : null;
        return {
            trays,
            average,
            checked: values.length,
            title: trays.map((t) => t.title).join(', '),
            legacyLeft: !trays.length && s?.trayStatus === 3,
        };
    }

    /** DEC-197: feedings of a day fed without the tray check the farm expects. */
    trayMissingOn(date: string): number[] {
        return (this.calendarDays().get(date)?.trayMissing as number[]) ?? [];
    }

    trayText(date: string): string {
        return trayDue(this.calendarDays().get(date));
    }

    /** DEC-195: the scheduled water tests a day still needs, as names; "" when none. */
    waterDueOn(date: string): string {
        return waterDue(this.calendarDays().get(date));
    }

    statusOf(date: string): { kind: 'full' | 'part' | 'gap' | 'open' | 'later'; text: string; short: string; water: string; waterIn: boolean } {
        if (!this.inRange(date)) {
            const text = date > this.end() ? 'Not yet' : 'Before stocking';
            return { kind: 'later', text, short: text, water: '', waterIn: false };
        }
        const c = this.calendarDays().get(date);
        if (!c) {
            return { kind: 'open', text: '—', short: '—', water: '', waterIn: false };
        }
        // Feedings decide the day's state; water quality is shown beside it, not counted (DEC-89).
        const { count, total } = dayFeedings(c);
        // A day with no water test scheduled (DEC-94, DEC-195) shows no water mark.
        // DEC-195: a scheduled test still due is named.
        const water = c.water === 1 ? 'Water entered' : c.water === 3 ? '' : waterDue(c) ? `Water tests due: ${waterDue(c)}` : 'No water reading';
        const waterIn = c.water === 1;
        if (date === this.today && count < total) {
            return { kind: 'open', text: `${count} of ${total} fed so far`, short: `${count}/${total} so far`, water, waterIn };
        }
        return { kind: count >= total ? 'full' : count === 0 ? 'gap' : 'part', text: `${count} of ${total} fed`, short: `${count}/${total} fed`, water, waterIn };
    }

    // ---- records

    feedingsOn(date: string): any[] {
        return this.feedings().filter((s) => ymd(s.feedDate) === date);
    }

    sessionOf(date: string, n: number): any {
        return this.feedings().find((s) => ymd(s.feedDate) === date && s.session === n) ?? null;
    }

    logsOn(date: string): any[] {
        return this.logs().filter((l) => FarmTime.isoDateOf(l.observedAtUtc) === date);
    }

    byType(logs: any[], type: number): any[] {
        return logs.filter((l) => l.logType === type);
    }

    otherLogs(logs: any[]): any[] {
        return logs.filter((l) => [GROWTH, CHEMICAL, MORTALITY, ACTIVITY, NOTE].includes(l.logType));
    }

    feedKg(sessions: any[]): number {
        return sessions.filter((s) => s.status !== NOT_FED).reduce((sum, s) => sum + (Number(s.kg) || 0), 0);
    }

    deadOn(logs: any[]): number {
        return logs.filter((l) => l.logType === MORTALITY).reduce((sum, l) => sum + (Number(l.mortality?.count) || 0), 0);
    }

    outOfRange(logs: any[]): any[] {
        return logs.filter((l) => l.logType === WATER).flatMap((l) => (l.measurements ?? []).filter((m: any) => m.isOutOfRange));
    }

    sideText(m: any): string {
        return m.side === 1 ? 'low' : m.side === 2 ? 'high' : 'out of range';
    }

    summary(l: any): string {
        return logSummary(l);
    }

    feedCell(date: string, n: number): Cell {
        const s = this.sessionOf(date, n);
        if (s) {
            return s.status === NOT_FED ? { text: 'Not fed', kind: 'notfed' } : { text: Number(s.kg).toFixed(1), kind: 'value' };
        }
        // DEC-206: a number between extra feedings, beyond the plan, was never due.
        if (!this.inRange(date) || date > this.today || this.calendarDays().get(date)?.feedings?.[n - 1] === 3) {
            return { text: '—', kind: 'none' };
        }
        return date === this.today ? { text: 'not yet', kind: 'open' } : { text: 'missing', kind: 'missing' };
    }

    waterCell(date: string, logs: any[]): Cell {
        const water = this.byType(logs, WATER);
        if (water.length) {
            const bad = this.outOfRange(logs).map((m) => `${m.parameterCode} ${m.value} ${this.sideText(m)}`);
            return bad.length
                ? { text: bad.join(', '), kind: 'warn' }
                : { text: `In range · ${water.length} reading${water.length === 1 ? '' : 's'}`, kind: 'value' };
        }
        if (!this.inRange(date) || date > this.today) {
            return { text: '—', kind: 'none' };
        }
        return { text: 'Not entered', kind: 'open' };
    }

    /** The logbook's remarks column: growth samples, chemicals, mortality causes and notes for the day. */
    remarks(sessions: any[], logs: any[]): string {
        const parts: string[] = [];
        for (const l of logs) {
            if (l.logType === GROWTH && l.abwG != null) {
                parts.push(`ABW ${l.abwG} g`);
            } else if (l.logType === CHEMICAL) {
                const used = (l.usages ?? []).map((u: any) => `${u.label} ${u.quantity} ${u.unit ?? ''}`.trim()).join(', ');
                parts.push(used || 'Stock application');
            } else if (l.logType === MORTALITY && l.mortality) {
                parts.push(`${l.mortality.count} dead (${(MortalityCauses as Record<number, string>)[l.mortality.cause] ?? 'cause not given'})`);
            } else if (l.logType === ACTIVITY) {
                parts.push(logSummary(l));
            } else if (l.logType === NOTE && l.notes) {
                parts.push(l.notes);
            }
        }
        for (const s of sessions) {
            if (s.notes) {
                parts.push(`Feeding ${s.session}: ${s.notes}`);
            }
        }
        return parts.join(' · ');
    }

    cellClass(c: Cell): string {
        switch (c.kind) {
            case 'missing':
                return 'fpms-dr-miss';
            case 'warn':
                return 'fpms-dr-warn';
            case 'value':
                return '';
            default:
                return 'fpms-muted';
        }
    }
}
