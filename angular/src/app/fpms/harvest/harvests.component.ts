import { Component, OnInit, computed, signal } from '@angular/core';
import { batchName, unbroken } from '@shared/fpms/labels';
import { FpmsPage } from '@shared/fpms/fpms-page';
import { FarmTime } from '@shared/fpms/farm-time';
import { PagerState } from '@shared/fpms/pager';
import { FPMS_IMPORTS } from '../shared-imports';
import { ToolbarChip } from '@shared/fpms/ui';

/**
 * Harvest list (Ref 7.1). Each row shows where its kilograms went as one balance (sold, not sold, available to sell;
 * DEC-67) and a sale status. Filters: search, sale status chips, type, customer and dates, shown as removable tags
 * (DEC-85 step 5).
 */
/** The Harvests page's readiness cards (DEC-249). */
type ReadyGroupKey = 'ready' | 'withdrawal' | 'soon';

@Component({
    standalone: true,
    imports: FPMS_IMPORTS,
    template: `
        <fpms-page-header title="Harvests" subtitle="Partial, final and emergency harvests by batch.">
            <a routerLink="/app/harvests/blank-tally" class="fpms-button fpms-button-secondary fpms-icon-gap"><i class="fas fa-clipboard-list fpms-icon-gap" aria-hidden="true"></i>Blank harvest tally sheet</a>
            @if (can('Farm.Reports')) {
                <button
                    class="fpms-button fpms-button-secondary"
                    (click)="exportCsv('ExportList', { list: 'Harvests', harvestType: f.type, search: f.search || null })"
                    [disabled]="busy()">
                    <i class="fas fa-file-csv fpms-icon-gap"></i>
                    Export CSV
                </button>
            }
            @if (can('Farm.Harvests.Create')) {
                <a routerLink="/app/harvests/new" class="fpms-button fpms-button-primary fpms-space-start-2">
                    <i class="fas fa-plus fpms-icon-gap" aria-hidden="true"></i>Record harvest
                </a>
            }
        </fpms-page-header>
        <section class="fpms-page">
            <div class="fpms-page-inner">
                <!-- DEC-249: three cards for the batches in the ponds; a card opens its batches below, one group at a time. -->
                @if (ready()?.length) {
                    <div class="fpms-stat-strip tw:grid-cols-3!" role="group" aria-label="Harvest readiness">
                        @for (g of readyGroups(); track g.key) {
                            <button type="button" class="fpms-stat-card fpms-stat-toggle" [attr.aria-expanded]="openGroup() === g.key" aria-controls="ready-panel" (click)="toggleGroup(g.key)">
                                <span class="fpms-stat-head">
                                    <span class="fpms-stat-label">{{ g.label }}</span>
                                    <span class="fpms-stat-icon" [class.is-green]="g.key === 'ready' && g.rows.length" [class.is-amber]="g.key === 'withdrawal' && g.rows.length" [class.is-blue]="g.key === 'soon' && g.rows.length">
                                        <i [class]="'fas ' + g.icon" aria-hidden="true"></i>
                                    </span>
                                </span>
                                <span class="fpms-stat-value">{{ g.rows.length }}</span>
                                <span class="fpms-stat-sub">{{ g.sub }}</span>
                                <span class="fpms-stat-sub fpms-stat-action">{{ openGroup() === g.key ? 'Hide the list' : 'Show the list' }}</span>
                            </button>
                        }
                    </div>
                }
                @if (openGroupInfo(); as g) {
                    <section id="ready-panel" class="fpms-panel fpms-table-card tw:mb-6" aria-labelledby="ready-h">
                        <div class="fpms-table-card-head">
                            <h2 id="ready-h" class="fpms-table-card-title">{{ g.label }}</h2>
                            <p class="fpms-table-card-sub">{{ g.help }}</p>
                        </div>
                        @if (!g.rows.length) {
                            <fpms-empty icon="fas fa-water" [text]="g.empty"></fpms-empty>
                        } @else {
                        <div class="fpms-table-card-body">
                            <div class="fpms-table-scroll">
                                <table id="ready-table" class="fpms-data-table fpms-table-hover fpms-no-bottom fpms-table-cards">
                                    <thead>
                                        <tr>
                                            <th scope="col">Batch (pond · cycle)</th>
                                            <th scope="col" class="fpms-align-end">DOC</th>
                                            <th scope="col" class="fpms-align-end">ABW (g) · target</th>
                                            <th scope="col" class="fpms-align-end">Estimated biomass</th>
                                            <th scope="col">Harvest</th>
                                            @if (can('Farm.Harvests.Create')) {
                                                <th scope="col" class="fpms-align-end"><span class="fpms-visually-hidden">Actions</span></th>
                                            }
                                        </tr>
                                    </thead>
                                    <tbody>
                                        @for (r of g.rows; track r.batchId) {
                                            <tr [fpmsRowNavigation]="['/app/production/batches', r.batchId]" [fpmsRowNavigationLabel]="'Open ' + batchName(r.pondCode, r.batchCode)">
                                                <td>
                                                    <a class="fpms-nowrap" [routerLink]="['/app/production/batches', r.batchId]" [title]="r.batchCode"><span class="fpms-pond-tag">{{ r.pondCode }}</span></a>
                                                    <div class="fpms-muted">Cycle <span [innerHTML]="unbroken(r.cycleCode)"></span></div>
                                                </td>
                                                <td class="fpms-align-end" data-label="DOC">{{ r.doc ?? '—' }}</td>
                                                <td class="fpms-align-end fpms-nowrap" data-label="ABW (g) · target">
                                                    <span class="fpms-nowrap">
                                                        @if (r.currentAbwG !== null && r.currentAbwG !== undefined) {
                                                            <strong>{{ r.currentAbwG | num: 1 }}</strong>
                                                        } @else {
                                                            <span class="fpms-none">No sample</span>
                                                        }
                                                        @if (r.targetAbwG) {
                                                            <span class="fpms-muted"> / {{ r.targetAbwG | num: 1 }}</span>
                                                        }
                                                    </span>
                                                    @if (r.sampleDate) {
                                                        <div class="fpms-muted fpms-small">Sampled {{ r.sampleDate | farmDate }}</div>
                                                    }
                                                </td>
                                                <td class="fpms-align-end fpms-nowrap" data-label="Estimated biomass">
                                                    @if (r.estimatedBiomassKg !== null && r.estimatedBiomassKg !== undefined) {
                                                        {{ r.estimatedBiomassKg | num: 0 }} kg
                                                    } @else {
                                                        <span class="fpms-none">—</span>
                                                    }
                                                    @if (r.harvestedKg > 0) {
                                                        <div class="fpms-muted fpms-small">{{ r.harvestedKg | num: 1 }} kg already harvested</div>
                                                    }
                                                </td>
                                                <td data-label="Harvest">
                                                    <fpms-badge [text]="readinessText(r)" [tone]="readinessTone(r)"></fpms-badge>
                                                    @if (r.readiness !== 'Ready' && r.estimatedDate) {
                                                        <div class="fpms-small fpms-space-top-1">{{ r.estimatedDate | farmDate }}<span class="fpms-muted"> · {{ basisText(r.dateBasis) }}</span></div>
                                                    }
                                                </td>
                                                @if (can('Farm.Harvests.Create')) {
                                                    <td class="fpms-align-end">
                                                        <a class="fpms-button fpms-button-compact fpms-nowrap" [class.fpms-button-primary]="r.readiness === 'Ready'" [class.fpms-button-outline]="r.readiness !== 'Ready'"
                                                            routerLink="/app/harvests/new" [queryParams]="{ batchId: r.batchId }" [attr.aria-label]="'Record harvest for ' + r.pondCode">
                                                            Record harvest
                                                        </a>
                                                    </td>
                                                }
                                            </tr>
                                        }
                                    </tbody>
                                </table>
                            </div>
                        </div>
                        }
                    </section>
                }
                @if (ready()?.length) {
                    <h2 class="fpms-section-h">Harvests recorded</h2>
                }
                <!-- Filters on the page ground, the list in one panel (DEC-107). -->
                <div class="fpms-list-filters">
                        <fpms-list-toolbar
                            placeholder="Search by lot code, Farm ID, pond, batch or cycle"
                            [search]="f.search"
                            [resultText]="resultText()"
                            [chips]="chips()"
                            [chip]="f.unaccountedOnly ? 'open' : f.saleStatus"
                            (searchChange)="onSearch($event)"
                            (chipChange)="onStatus($event)">
                            <label class="fpms-filter">
                                <span class="fpms-filter-name">Type</span>
                                <fpms-select [(ngModel)]="f.type" (ngModelChange)="apply()" ariaLabel="Type" [compact]="true" [options]="Options.harvestType | options: typeLabel : { value: 'value', lead: [{ value: null, label: 'All types' }] } : typeCounts()" />
                            </label>
                            <label class="fpms-filter">
                                <span class="fpms-filter-name">Customer</span>
                                <fpms-select [(ngModel)]="f.customerId" (ngModelChange)="apply()" ariaLabel="Customer" [compact]="true" [options]="customers() | options: 'name' : { lead: [{ value: null, label: 'All customers' }] }" />
                            </label>
                            <span class="fpms-filter fpms-filter-range" role="group" aria-label="Dates">
                                <span class="fpms-filter-name" aria-hidden="true">Dates</span>
                                <input type="date" aria-label="From" [(ngModel)]="f.from" [max]="f.to || null" (ngModelChange)="apply()" />
                                <span class="fpms-filter-sep" aria-hidden="true">–</span>
                                <input type="date" aria-label="To" [(ngModel)]="f.to" [min]="f.from || null" (ngModelChange)="apply()" />
                            </span>
                        </fpms-list-toolbar>
                        @if (filterTags().length) {
                            <div class="fpms-filter-tags" role="group" aria-label="Filters in use">
                                <span class="fpms-small fpms-muted">Filters:</span>
                                @for (t of filterTags(); track t.label) {
                                    <button type="button" class="fpms-filter-tag" (click)="t.clear()" [attr.aria-label]="'Remove filter ' + t.label">{{ t.label }} <i class="fas fa-times" aria-hidden="true"></i></button>
                                }
                                <button type="button" class="fpms-button fpms-button-link fpms-button-compact fpms-space-0 fpms-icon-gap" (click)="clearFilters()">Clear all</button>
                            </div>
                        }
                </div>
                <div class="fpms-panel">
                    <div class="fpms-panel-body fpms-space-0 fpms-table-scroll">
                        @if (!list()) {
                            <fpms-loading></fpms-loading>
                        } @else if (!list().length) {
                            <fpms-empty [text]="filterTags().length ? 'No harvests match these filters.' : 'No harvests recorded yet.'" icon="fas fa-shrimp">
                                @if (filterTags().length) {
                                    <button type="button" class="fpms-button fpms-button-compact fpms-button-outline" (click)="clearFilters()">Clear all filters</button>
                                }
                            </fpms-empty>
                        } @else {
                            <table class="fpms-data-table fpms-table-hover fpms-no-bottom fpms-harvest-table">
                                <caption class="fpms-visually-hidden">Harvests, with where each one's kilograms went and its sale status</caption>
                                <thead>
                                    <tr>
                                        <!-- The lot code sits under the date it was harvested (DEC-99). -->
                                        <th scope="col" fpmsSort="harvestedAt" [pager]="pager" (sorted)="load()">Harvested · lot</th>
                                        <th scope="col" fpmsSort="pondCode" [pager]="pager" (sorted)="load()">Batch (pond · cycle)</th>
                                        <th scope="col" class="fpms-align-end" fpmsSort="totalKg" [pager]="pager" (sorted)="load()">Total {{ weightUnit }} · type</th>
                                        <th scope="col" fpmsSort="unaccountedKg" [pager]="pager" (sorted)="load()">Sales · where it went</th>
                                        <th scope="col" class="fpms-align-end"><span class="fpms-visually-hidden">Actions</span></th>
                                    </tr>
                                </thead>
                                <tbody>
                                    @for (h of list(); track h.id) {
                                        <tr
                                            [fpmsRowNavigation]="['/app/harvests', h.id]"
                                            [fpmsRowNavigationLabel]="'Open harvest ' + (h.harvestedAtUtc | farmDate)">
                                            <td class="fpms-nowrap">
                                                <a [routerLink]="['/app/harvests', h.id]">{{ h.harvestedAtUtc | farmDate }}</a>
                                                <div class="fpms-muted">{{ time(h.harvestedAtUtc) }}</div>
                                                <div class="fpms-monospace fpms-small">
                                                    @if (h.lotCode && can('Farm.Reports')) {
                                                        <a [routerLink]="['/app/reports/trace/lot', h.lotCode]" [queryParams]="{ from: 'harvests' }" title="Trace this lot">{{ h.lotCode }}</a>
                                                    } @else {
                                                        <span class="fpms-muted">{{ h.lotCode || 'No lot code' }}</span>
                                                    }
                                                </div>
                                            </td>
                                            <td>
                                                <a class="fpms-nowrap" [routerLink]="['/app/production/batches', h.batchId]" [title]="h.batchCode"><span class="fpms-pond-tag">{{ h.pondCode }}</span></a>
                                                <div class="fpms-small fpms-muted">Cycle {{ unbroken(h.cycleCode) }}</div>
                                            </td>
                                            <td class="fpms-align-end"><strong>{{ h.totalKg | harvestWeight: true }}</strong><div class="fpms-muted">{{ h.harvestType | label: L.HarvestTypes }}</div></td>
                                            <!-- The sale status heads the bar it sums up, instead of a column of its own (DEC-99). -->
                                            <td style="min-width: 10.5rem">
                                                <fpms-badge class="fpms-inline-block fpms-space-bottom-1" [text]="statusLabel(h)"></fpms-badge>
                                                <div class="fpms-balance" aria-hidden="true">
                                                    @if (h.soldKg > 0) { <div class="sold" [style.flex-grow]="h.soldKg"></div> }
                                                    @if (h.notSoldKg > 0) { <div class="notsold" [style.flex-grow]="h.notSoldKg"></div> }
                                                    @if (h.unaccountedKg > 0) { <div class="open" [style.flex-grow]="h.unaccountedKg"></div> }
                                                </div>
                                                <div class="fpms-small fpms-muted fpms-space-top-1">
                                                    Sold {{ h.soldKg | num: 2 : true }} kg{{ h.notSoldKg > 0 ? ' · not sold ' + (h.notSoldKg | num: 2 : true) + ' kg' : '' }}
                                                    @if (h.unaccountedKg > 0) {
                                                        <div class="fpms-warning-text fpms-weight-bold"><i class="fas fa-exclamation-triangle fpms-icon-gap" aria-hidden="true"></i>{{ h.unaccountedKg | num: 2 : true }} kg available to sell@if (h.followUpDue) { · follow-up due }</div>
                                                    }
                                                </div>
                                            </td>
                                            <td class="fpms-align-end fpms-nowrap">
                                                <a class="fpms-button fpms-button-compact fpms-button-secondary" [class.fpms-icon-gap]="can('Farm.Sales') && sellable(h) > 0" [routerLink]="['/app/harvests', h.id, 'tally']" title="Tally sheet" [attr.aria-label]="'Tally sheet of the ' + (h.harvestedAtUtc | farmDate) + ' harvest'">
                                                    <i class="fas fa-clipboard-list" aria-hidden="true"></i>
                                                </a>
                                                @if (can('Farm.Sales') && sellable(h) > 0) {
                                                    <a
                                                        class="fpms-button fpms-button-compact fpms-button-outline"
                                                        routerLink="/app/sales/new"
                                                        [queryParams]="{ harvestId: h.id }">
                                                        Add sale
                                                    </a>
                                                }
                                            </td>
                                        </tr>
                                    }
                                </tbody>
                                <tfoot>
                                    <tr>
                                        <td colspan="2">{{ list()!.length === total() ? 'All matching harvests' : 'This page' }}</td>
                                        <td class="fpms-align-end">{{ pageTotals().kg | harvestWeight: true }}</td>
                                        <td class="fpms-small fpms-wrap-text">Sold {{ pageTotals().sold | num: 2 }} · not sold {{ pageTotals().notSold | num: 2 }} · available to sell {{ pageTotals().unaccounted | num: 2 }}</td>
                                        <td></td>
                                    </tr>
                                </tfoot>
                            </table>
                        }
                    </div>
                    <fpms-pager [state]="pager" (changed)="load()"></fpms-pager>
                </div>
            </div>
        </section>
    `,
})
export class HarvestsComponent extends FpmsPage implements OnInit {
    /** A code with non-breaking hyphens, so it wraps whole ("2026-09-SNA-01" never splits at a hyphen). */
    readonly unbroken = unbroken;

    /** The time of day a harvest was weighed, on the line under its date. */
    time(value: string): string {
        return FarmTime.time(value);
    }

    /** "Batch B" from the batch code; the full code is in the link's tooltip. */
    readonly batchName = batchName;

    list = signal<any[] | null>(null);
    /** Batches still in their ponds (DEC-249), from Harvest/GetReadyToHarvest; null until loaded. */
    ready = signal<any[] | null>(null);
    /** The table leaves out batches still growing: only those at their target, ready now or after a withdrawal period. */
    /** The card whose batches are open below the cards (DEC-249); null when all are closed. */
    openGroup = signal<ReadyGroupKey | null>(null);
    /** The three cards: at target now, at target but in a withdrawal period, and still growing with a date in the next 30 days. */
    readyGroups = computed(() => {
        const rows = this.ready() ?? [];
        const soonBy = FarmTime.addDays(this.today, 30);
        const ready = rows.filter((r) => r.readiness === 'Ready');
        const withdrawal = rows.filter((r) => r.readiness === 'Withdrawal');
        const soon = rows.filter((r) => r.readiness === 'Growing' && r.estimatedDate && String(r.estimatedDate).substring(0, 10) <= soonBy);
        const earliest = (list: any[]): string => (list.length && list[0].estimatedDate ? FarmTime.date(list[0].estimatedDate) : '');
        const ponds = (list: any[]): string => list.slice(0, 3).map((r) => r.pondCode).join(', ') + (list.length > 3 ? ` and ${list.length - 3} more` : '');
        return [
            {
                key: 'ready' as const, label: 'Ready now', icon: 'fa-check-circle', rows: ready,
                sub: ready.length ? ponds(ready) : 'No pond at its target size',
                help: 'At their target size. The size is from the latest growth sample; confirm it before harvesting.',
                empty: 'No pond is at its target size.',
            },
            {
                key: 'withdrawal' as const, label: 'In withdrawal', icon: 'fa-prescription-bottle-alt', rows: withdrawal,
                sub: withdrawal.length ? `Earliest ${earliest(withdrawal)}` : 'None waiting',
                help: "At their target size, but a treatment's withdrawal period is still running. Harvest from the date shown.",
                empty: 'No pond at its target size is waiting for a withdrawal period.',
            },
            {
                key: 'soon' as const, label: 'Next 30 days', icon: 'fa-calendar-alt', rows: soon,
                sub: soon.length ? `Still growing · earliest ${earliest(soon)}` : 'None due in 30 days',
                help: 'Still growing. The date is the review by the maximum days of culture; sample the pond before deciding.',
                empty: 'No growing batch reaches its maximum days of culture in the next 30 days.',
            },
        ];
    });
    openGroupInfo = computed(() => this.readyGroups().find((g) => g.key === this.openGroup()) ?? null);
    typeCounts = signal<Record<number, number>>({});
    /** "Emergency (3)": the Type filter shows how many of each (DEC-241: the same dropdown as the Customer filter). */
    readonly typeLabel = (o: { value: number; label: string }): string => `${o.label} (${this.typeCounts()[o.value] ?? 0})`;
    statusCounts = signal<Record<number, number>>({});
    total = signal(0);
    customers = signal<any[]>([]);
    f: any = { search: '', type: null, saleStatus: null, unaccountedOnly: false, customerId: null, from: null, to: null };

    pager = new PagerState('harvestedAt desc');

    private readonly statuses = [
        { value: 1, label: 'No sales yet' },
        { value: 2, label: 'Partly sold' },
        { value: 3, label: 'Sold' },
    ];

    /** Sale status chips; "Unsold, awaiting outcome" (count 9 from the server) cuts across them: kilos neither sold nor recorded as not sold. */
    chips = computed<ToolbarChip[]>(() => {
        const c = this.statusCounts();
        return [
            { value: null, label: 'All', count: this.statuses.reduce((n, s) => n + (c[s.value] ?? 0), 0) },
            ...this.statuses.map((s) => ({ value: s.value, label: s.label, count: c[s.value] ?? 0 })),
            { value: 'open', label: 'Available to sell', count: c[9] ?? 0 },
        ];
    });

    /** Sums of the rows on this page, shown in the table footer. */
    pageTotals = computed(() => {
        const rows = this.list() ?? [];
        const sum = (f: (h: any) => number | null | undefined) => rows.reduce((n, h) => n + (Number(f(h)) || 0), 0);
        return {
            kg: sum((h) => h.totalKg),
            sold: sum((h) => h.soldKg),
            notSold: sum((h) => h.notSoldKg),
            unaccounted: sum((h) => h.unaccountedKg),
        };
    });

    resultText = computed(() => (this.total() === 1 ? '1 harvest' : `${this.total()} harvests`));

    ngOnInit(): void {
        this.restoreList(this.pager, this.f, {
            search: 'string',
            type: 'number',
            saleStatus: 'number',
            unaccountedOnly: 'boolean',
            customerId: 'string',
            from: 'string',
            to: 'string',
        });
        this.api.get<any[]>('TallySheet', 'GetCustomerOptions').then((b) => this.customers.set(b ?? []), () => this.customers.set([]));
        this.api.get<any[]>('Harvest', 'GetReadyToHarvest').then((r) => this.ready.set(r ?? []), () => this.ready.set([]));
        // The Overview's link opens a card: ?ready=ready, withdrawal or soon.
        const open = this.query('ready');
        if (open === 'ready' || open === 'withdrawal' || open === 'soon') {
            this.openGroup.set(open);
        }
        this.load();
    }

    /** Ready, withdrawal period or growing: a badge whose text says it, never colour alone. */
    toggleGroup(key: ReadyGroupKey): void {
        this.openGroup.set(this.openGroup() === key ? null : key);
    }

    readinessText(r: any): string {
        return r.readiness === 'Ready' ? 'Ready: target reached' : r.readiness === 'Withdrawal' ? 'Target reached, withdrawal period' : 'Growing';
    }

    readinessTone(r: any): string {
        return r.readiness === 'Ready' ? 'success' : r.readiness === 'Withdrawal' ? 'warning' : 'info';
    }

    /** The server's basis in the page's words: "Review by maximum DOC" reads "review by the maximum days of culture". */
    basisText(basis: string | null): string {
        return (basis ?? '').replace('Review by maximum DOC', 'review by the maximum days of culture').replace('Target ABW reached · ', '').replace(/^withdrawal period$/, 'after the withdrawal period');
    }

    apply(): void {
        this.pager.reset();
        this.load();
    }

    onSearch(value: string): void {
        this.f.search = value;
        this.apply();
    }

    onStatus(value: unknown): void {
        this.f.unaccountedOnly = value === 'open';
        this.f.saleStatus = value === 'open' ? null : (value as number | null);
        this.apply();
    }

    statusLabel(h: any): string {
        return this.statuses.find((s) => s.value === h.saleStatus)?.label ?? '';
    }

    /** Every filter in use as a removable tag, so a filtered list never looks like an empty one. */
    filterTags(): { label: string; clear: () => void }[] {
        const f = this.f;
        const tags: { label: string; clear: () => void }[] = [];
        const add = (label: string, clear: () => void) => tags.push({ label, clear: () => { clear(); this.apply(); } });
        if (f.search) { add(`"${f.search}"`, () => (f.search = '')); }
        if (f.unaccountedOnly) { add('Available to sell', () => (f.unaccountedOnly = false)); }
        if (f.saleStatus != null) { add(this.statuses.find((s) => s.value === f.saleStatus)?.label ?? 'Status', () => (f.saleStatus = null)); }
        if (f.type != null) { add(this.Options.harvestType.find((o: any) => o.value === f.type)?.label ?? 'Type', () => (f.type = null)); }
        if (f.customerId) { add(this.customers().find((b) => b.id === f.customerId)?.name ?? 'Customer', () => (f.customerId = null)); }
        if (f.from) { add('From ' + FarmTime.date(f.from), () => (f.from = null)); }
        if (f.to) { add('To ' + FarmTime.date(f.to), () => (f.to = null)); }
        return tags;
    }

    clearFilters(): void {
        Object.assign(this.f, { search: '', type: null, saleStatus: null, unaccountedOnly: false, customerId: null, from: null, to: null });
        this.apply();
    }

    async load(): Promise<void> {
        await this.run(async () => {
            const f = this.f;
            const q = {
                search: f.search || undefined, harvestType: f.type, saleStatus: f.saleStatus, unaccountedOnly: f.unaccountedOnly || undefined,
                customerId: f.customerId || undefined, from: f.from || undefined, to: f.to || undefined,
            };
            const [r, types, statuses] = await Promise.all([
                this.api.get<any>('Harvest', 'GetList', { ...q, ...this.pager.params }),
                this.api.get<any[]>('Harvest', 'GetTypeCounts', q),
                this.api.get<any[]>('Harvest', 'GetSaleStatusCounts', q),
            ]);
            this.list.set(r.items);
            this.total.set(r.totalCount);
            this.typeCounts.set(Object.fromEntries((types ?? []).map((x) => [x.status, x.count])));
            this.statusCounts.set(Object.fromEntries((statuses ?? []).map((x) => [x.status, x.count])));
            const reload = this.pager.update(r.totalCount);
            this.syncPager(this.pager);
            if (reload) {
                await this.load();
            }
        });
    }

    sellable(h: any): number {
        return h.unaccountedKg || 0;
    }
}
