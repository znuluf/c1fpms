import { Component, OnInit, computed, signal } from '@angular/core';
import { FpmsPage } from '@shared/fpms/fpms-page';
import { FarmTime } from '@shared/fpms/farm-time';
import { PagerState } from '@shared/fpms/pager';
import { ToolbarChip } from '@shared/fpms/ui';
import { logSummary } from '@shared/fpms/log-summary';
import { FPMS_IMPORTS } from '../shared-imports';
import { batchCycle } from '@shared/fpms/labels';

/**
 * Logbook history across batches (Refs 6.2-6.5, AC-11). Saved entries are corrected here and voided here: Correct opens the
 * entry, Void asks for a reason in the row. A voided entry stays in the history (Show voided) and drops out of totals.
 * Feeding has its own page.
 */
@Component({
    standalone: true,
    imports: FPMS_IMPORTS,
    template: `
        <fpms-page-header
            title="Logbooks"
            subtitle="Daily production records by pond. Feeding has its own page.">
            @if (can('Farm.Reports')) {
                <button
                    class="fpms-button fpms-button-secondary fpms-icon-gap"
                    (click)="exportCsv('ExportList', exportBody())"
                    [disabled]="busy()">
                    Export CSV
                </button>
            }
            @if (can('Farm.Logs.Create')) {
                <a routerLink="/app/logbook/new" class="fpms-button fpms-button-primary">Record operations</a>
            }
        </fpms-page-header>
        <section class="fpms-page">
            <div class="fpms-page-inner">
                <!-- Filters on the page ground, the list in one panel; five columns so Details has room (DEC-114). -->
                <div class="fpms-list-filters">
                        <fpms-list-toolbar
                            placeholder="Search details, pond or person"
                            [search]="f.search"
                            [resultText]="resultText()"
                            [chips]="chips()"
                            [chip]="f.logType"
                            (searchChange)="onSearch($event)"
                            (chipChange)="onType($event)">
                            <label class="fpms-filter">
                                <span class="fpms-filter-name">Pond</span>
                                <fpms-select [(ngModel)]="f.batchId" (ngModelChange)="apply()" ariaLabel="Pond" [compact]="true" [options]="batches() | options: pondFilterLabel : { lead: [{ value: null, label: 'All ponds' }] }" />
                            </label>
                            <span class="fpms-filter fpms-filter-range" role="group" aria-label="Dates">
                                <span class="fpms-filter-name" aria-hidden="true">Dates</span>
                                <input type="date" aria-label="From" [(ngModel)]="f.from" [max]="f.to || null" (ngModelChange)="apply()" />
                                <span class="fpms-filter-sep" aria-hidden="true">–</span>
                                <input type="date" aria-label="To" [(ngModel)]="f.to" [min]="f.from || null" (ngModelChange)="apply()" />
                            </span>
                            <label class="fpms-filter-check">
                                <input type="checkbox" [(ngModel)]="f.outOfRangeOnly" (ngModelChange)="apply()" />
                                Out of range only
                            </label>
                            <label class="fpms-filter-check">
                                <input type="checkbox" [(ngModel)]="f.includeVoided" (ngModelChange)="apply()" />
                                Show voided
                            </label>
                        </fpms-list-toolbar>
                </div>
                <section class="fpms-panel" aria-label="Logbook">
                    <div class="fpms-panel-body fpms-space-0 fpms-table-scroll">
                        @if (!logs()) {
                            <fpms-loading></fpms-loading>
                        } @else if (!logs().length) {
                            <fpms-empty
                                text="No log entries match. Clear the search or the filters."
                                icon="fas fa-book"></fpms-empty>
                        } @else {
                            <table class="fpms-data-table fpms-table-compact fpms-no-bottom lb-table">
                                <thead>
                                    <tr>
                                        <th fpmsSort="observedAt" [pager]="pager" (sorted)="load()" title="When it was tested, sampled, applied, done or observed">When</th>
                                        <th fpmsSort="logType" [pager]="pager" (sorted)="load()" title="Pond, batch and record type">Record</th>
                                        <th>Details</th>
                                        <th fpmsSort="recordedAt" [pager]="pager" (sorted)="load()">Recorded by</th>
                                        <th class="fpms-align-end"><span class="fpms-visually-hidden">Actions</span></th>
                                    </tr>
                                </thead>
                                @for (l of logs(); track l.id) {
                                    <tbody [class.lb-voided]="l.isVoided">
                                        <tr
                                            [class.fpms-row-warn]="l.hasOutOfRange && !l.isVoided"
                                            [fpmsRowNavigation]="['/app/logbook', l.id]"
                                            [fpmsRowNavigationLabel]="'Open log entry ' + (l.observedAtUtc | farmDate)">
                                            <td class="fpms-nowrap">
                                                <a [routerLink]="['/app/logbook', l.id]">
                                                    {{ l.observedAtUtc | farmDate }}
                                                </a>
                                                <div class="fpms-muted">{{ timeOf(l.observedAtUtc) }}</div>
                                            </td>
                                            <td>
                                                <a class="fpms-nowrap" [routerLink]="['/app/production/batches', l.batchId]" [title]="l.batchCode"><span class="fpms-pond-tag">{{ l.pondCode }}</span> <span class="fpms-muted">{{ batchCycle(l.batchCode) }}</span></a>
                                                <div>{{ l.logType | label: L.LogTypes }}</div>
                                                @if (l.hasOutOfRange || l.isHighMortality || flagged().has(l.id)) {
                                                    <div class="fpms-badge-stack fpms-space-top-1">
                                                        @if (l.hasOutOfRange) {
                                                            <fpms-badge text="Out of range" tone="warning"></fpms-badge>
                                                            <!-- Where the alert stands, so it is seen without opening the entry. -->
                                                            @if (alertState(l); as a) { <fpms-badge [text]="a" [tone]="a === 'Open' ? 'danger' : a === 'Action taken' ? 'warning' : 'secondary'"></fpms-badge> }
                                                        }
                                                        @if (l.isHighMortality) { <fpms-badge text="High mortality" tone="danger"></fpms-badge> }
                                                        @if (flagged().has(l.id)) { <fpms-badge text="Check" tone="warning" title="Something in this entry looks unusual. Open it to correct it, confirm it is right, or void it."></fpms-badge> }
                                                    </div>
                                                }
                                            </td>
                                            <td>
                                                @if (l.measurements?.length) {
                                                    <div class="fpms-readings">
                                                    @for (m of l.measurements; track m.parameterCode) {
                                                        <span
                                                            [class.fpms-danger]="m.isOutOfRange"
                                                            [class.fpms-weight-bold]="m.isOutOfRange">
                                                            {{ m.parameterName }} {{ m.value }} {{ m.unitCode
                                                            }}{{
                                                                m.isOutOfRange
                                                                    ? m.side === 1
                                                                        ? ', low'
                                                                        : m.side === 2
                                                                          ? ', high'
                                                                          : ''
                                                                    : ''
                                                            }}
                                                        </span>
                                                    }
                                                    </div>
                                                } @else {
                                                    {{ summary(l) }}
                                                }
                                                @if (l.notes && l.logType !== 9 && summary(l) !== l.notes) {
                                                    <div class="fpms-muted">{{ l.notes }}</div>
                                                }
                                            </td>
                                            <td>
                                                {{ l.recordedBy }}
                                                <div class="fpms-muted">
                                                    {{ l.creationTime | farmDateTime }}
                                                </div>
                                                @if (lateText(l); as late) {
                                                    <div class="fpms-warning-text">{{ late }}</div>
                                                }
                                            </td>
                                            <td class="fpms-align-end">
                                                @if (l.isVoided) {
                                                    <fpms-badge text="Voided" tone="secondary"></fpms-badge>
                                                } @else {
                                                    <div class="fpms-actions-stack">
                                                    @if (l.canEdit) {
                                                        <a
                                                            class="fpms-button fpms-button-compact fpms-button-secondary"
                                                            [routerLink]="['/app/logbook', l.id]">
                                                            Correct
                                                        </a>
                                                    }
                                                    @if (l.canVoid) {
                                                        <button
                                                            type="button"
                                                            class="fpms-button fpms-button-compact fpms-button-secondary"
                                                            (click)="startVoid(l)">
                                                            Void
                                                        </button>
                                                    }
                                                    </div>
                                                    @if (!l.canEdit && !l.canVoid) {
                                                        @if (l.isBatchClosed) {
                                                            <span class="fpms-small fpms-muted">
                                                                Locked: batch is closed.
                                                                <br />
                                                                The Owner can reopen it.
                                                            </span>
                                                        } @else {
                                                            <a
                                                                class="fpms-button fpms-button-compact fpms-button-secondary"
                                                                [routerLink]="['/app/logbook', l.id]">
                                                                View
                                                            </a>
                                                            <div class="fpms-small fpms-muted">Recorded by someone else</div>
                                                        }
                                                    }
                                                }
                                            </td>
                                        </tr>
                                        @if (l.isVoided) {
                                            <tr class="lb-note">
                                                <td colspan="6" class="fpms-small fpms-muted">
                                                    Voided: {{ l.voidReason }}
                                                    @if (l.voidedBy) {
                                                        · by {{ l.voidedBy }}
                                                    }
                                                    @if (l.voidedAtUtc) {
                                                        · {{ l.voidedAtUtc | farmDateTime }}
                                                    }
                                                </td>
                                            </tr>
                                        }
                                        @if (voiding()?.id === l.id) {
                                            <tr class="lb-note">
                                                <td colspan="6">
                                                    <label [attr.for]="'vr-' + l.id" class="fpms-space-bottom-1">
                                                        Reason for voiding
                                                        <span class="fpms-danger">*</span>
                                                    </label>
                                                    <input
                                                        [id]="'vr-' + l.id"
                                                        class="fpms-control fpms-control-compact fpms-space-bottom-1"
                                                        maxlength="500"
                                                        placeholder="e.g. entered on the wrong pond"
                                                        [(ngModel)]="voidReason" />
                                                    @if (voidError()) {
                                                        <div class="fpms-small fpms-danger fpms-space-bottom-1">Enter a reason first.</div>
                                                    }
                                                    <div class="fpms-small fpms-muted fpms-space-bottom-2">
                                                        The record stays in the history and drops out of totals. A
                                                        voided water reading no longer counts as an alert.
                                                    </div>
                                                    <button
                                                        type="button"
                                                        class="fpms-button fpms-button-compact fpms-button-danger-solid fpms-icon-gap"
                                                        (click)="confirmVoid(l)"
                                                        [disabled]="busy()">
                                                        Void log
                                                    </button>
                                                    <button
                                                        type="button"
                                                        class="fpms-button fpms-button-compact fpms-button-secondary"
                                                        (click)="cancelVoid()">
                                                        Cancel
                                                    </button>
                                                </td>
                                            </tr>
                                        }
                                    </tbody>
                                }
                            </table>
                        }
                    </div>
                    <fpms-pager [state]="pager" (changed)="load()"></fpms-pager>
                    <div class="fpms-padding-inline-3 fpms-space-y-2 fpms-small fpms-muted fpms-border-top">
                        @if (isOwner) {
                            As Owner you can correct and void any entry until its batch is closed.
                        } @else {
                            You can correct entries you recorded until their batch is closed. A Farm Owner can void
                            entries.
                        }
                    </div>
                </section>
            </div>
        </section>
    `,
    styles: [
        `
            .lb-table tbody + tbody {
                border-top: 1px solid var(--fpms-line);
            }
            .lb-table td {
                vertical-align: top;
            }
            .lb-voided tr:first-child td {
                color: var(--fpms-muted);
                text-decoration: line-through;
                text-decoration-color: var(--fpms-line-strong);
            }
            .lb-voided tr:first-child td:last-child {
                text-decoration: none;
            }
            .lb-note td {
                background: var(--fpms-bg);
                border-top: 0;
            }
        `,
    ],
})
export class LogbookComponent extends FpmsPage implements OnInit {
    /** DEC-224: the pond filter's labels. */
    readonly pondFilterLabel = (x: any): string => `${x.pondCode} · ${x.cycleCode ?? batchCycle(x.batchCode)}${x.isMine ? ' (yours)' : ''}`;
    logs = signal<any[] | null>(null);
    batches = signal<any[]>([]);
    counts = signal<Record<number, number>>({});
    total = signal(0);
    voiding = signal<any | null>(null);
    voidError = signal(false);
    voidReason = '';
    pager = new PagerState('observedAt desc');
    readonly batchCycle = batchCycle;
    f: any = {
        search: '',
        batchId: null,
        logType: null,
        from: FarmTime.addDays(FarmTime.today(), -14),
        to: FarmTime.today(),
        outOfRangeOnly: false,
        includeVoided: false,
    };

    /** "All types" plus one chip for each log type that has entries under the current filters. */
    chips = computed<ToolbarChip[]>(() => {
        const c = this.counts();
        const all = (Object.values(c) as number[]).reduce((n, v) => n + v, 0);
        return [
            { value: null, label: 'All types', count: all },
            ...this.Options.logType
                .filter((o: any) => (c[o.value] ?? 0) > 0)
                .map((o: any) => ({ value: o.value, label: o.label, count: c[o.value] })),
        ];
    });

    resultText = computed(() => (this.total() === 1 ? '1 entry' : `${this.total()} entries`));

    ngOnInit(): void {
        this.f.batchId = this.query('batchId') || null;
        this.restoreList(this.pager, this.f, {
            search: 'string',
            batchId: 'string',
            logType: 'number',
            from: 'string',
            to: 'string',
            outOfRangeOnly: 'boolean',
            includeVoided: 'boolean',
        });
        this.api
            .get<any[]>('Batch', 'GetAll', {})
            .then((b) =>
                this.batches.set(
                    (b ?? [])
                        .slice()
                        .sort(
                            (x, y) =>
                                Number(!!y.isMine) - Number(!!x.isMine) ||
                                String(x.pondCode).localeCompare(String(y.pondCode)) ||
                                String(x.batchCode).localeCompare(String(y.batchCode))
                        )
                )
            );
        this.load();
    }

    /** The least settled state of the entry's out-of-range readings: Open, then Action taken, then Resolved or Ended. */
    alertState(l: any): string | null {
        const states: string[] = (l.measurements ?? []).filter((m: any) => m.isOutOfRange && m.alertStatus).map((m: any) => m.alertStatus);
        return ['Open', 'Action taken', 'Resolved', 'Ended'].find((st) => states.includes(st)) ?? null;
    }

    summary(l: any): string {
        return logSummary(l);
    }

    timeOf(utc: string): string {
        return FarmTime.time(utc);
    }

    /** "entered 1 day later" when the paper sheet was keyed in on a later farm day than it was observed. */
    lateText(l: any): string | null {
        const obs = FarmTime.isoDateOf(l.observedAtUtc);
        const rec = FarmTime.isoDateOf(l.creationTime);
        if (!obs || !rec) {
            return null;
        }
        const days = Math.round((Date.parse(rec) - Date.parse(obs)) / 86400000);
        return days >= 1 ? `entered ${days} ${days === 1 ? 'day' : 'days'} later` : null;
    }

    private params(): Record<string, unknown> {
        return { ...this.f, search: this.f.search || undefined, includeVoided: this.f.includeVoided || undefined };
    }

    readonly flagged = signal<Set<string>>(new Set());

    async load(): Promise<void> {
        await this.run(async () => {
            const [r, counts, flags] = await Promise.all([
                this.api.get<any>('Log', 'GetList', { ...this.params(), ...this.pager.params }),
                this.api.get<any[]>('Log', 'GetTypeCounts', this.params()),
                this.api.get<any[]>('EntryFlag', 'GetOpen').catch(() => [] as any[]),
            ]);
            // DEC-188: entries with an unanswered check carry a Check badge.
            this.flagged.set(new Set((flags ?? []).filter((x) => x.record === 1).map((x) => x.recordId)));
            this.logs.set(r.items);
            this.total.set(r.totalCount);
            this.counts.set(Object.fromEntries((counts ?? []).map((x) => [x.status, x.count])));
            const reload = this.pager.update(r.totalCount);
            this.syncPager(this.pager);
            if (reload) {
                await this.load();
            }
        });
    }

    apply(): void {
        this.pager.reset();
        this.cancelVoid();
        this.load();
    }

    onSearch(value: string): void {
        this.f.search = value;
        this.apply();
    }

    onType(value: unknown): void {
        this.f.logType = value as number | null;
        this.apply();
    }

    startVoid(l: any): void {
        this.voiding.set(l);
        this.voidReason = '';
        this.voidError.set(false);
    }

    cancelVoid(): void {
        this.voiding.set(null);
        this.voidReason = '';
        this.voidError.set(false);
    }

    async confirmVoid(l: any): Promise<void> {
        const reason = this.voidReason.trim();
        if (!reason) {
            this.voidError.set(true);
            return;
        }
        if (await this.act(() => this.api.post('Log', 'Void', { id: l.id, reason }))) {
            this.notifySaved('Entry voided.');
            this.cancelVoid();
            await this.load();
        }
    }

    exportBody(): Record<string, unknown> {
        return {
            list: 'Logs',
            batchId: this.f.batchId,
            logType: this.f.logType,
            from: this.f.from,
            to: this.f.to,
            outOfRangeOnly: this.f.outOfRangeOnly,
            search: this.f.search || null,
        };
    }
}
