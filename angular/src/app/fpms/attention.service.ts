import { Injectable, computed, inject, signal } from '@angular/core';
import { PermissionCheckerService } from 'abp-ng2-module';
import { FpmsApiService } from '@shared/fpms/api.service';
import { FarmTime } from '@shared/fpms/farm-time';
import { buildCalendarCells, shortDate } from './log-calendar';

/** One thing to do, with where it is and the action that does it. */
export interface AttentionRow {
    title: string;
    detail?: string;
    ownerOnly?: boolean;
    where: string;
    whereSub?: string;
    whereLink?: any[];
    since: string;
    action: string;
    actionLink: any[];
    actionParams?: any;
    secondaryAction?: string;
    secondaryLink?: any[];
    secondaryParams?: any;
}

export interface NotificationItem {
    id: string;
    type: number;
    message: string;
    createdAtUtc: string;
    isRead: boolean;
}

export interface AttentionGroup {
    key: string;
    title: string;
    clear: string;
    icon: string;
    rows: AttentionRow[];
}

/** Days the catch-up check looks back over, as the Overview's pond squares. */
const GAP_DAYS = 7;
/** How often the bell refreshes its count while the app is open. */
const REFRESH_MS = 5 * 60 * 1000;

/**
 * Needs attention (DEC-96, DEC-171): the farm's to-do list, built from the Overview data. It lives here, not on the
 * Overview page, so the bell can show it in its drawer on every page; the Overview hands over the data it loads so the
 * two never disagree.
 */
@Injectable({ providedIn: 'root' })
export class AttentionService {
    private readonly api = inject(FpmsApiService);
    private readonly permissions = inject(PermissionCheckerService);

    /** The drawer, opened from the bell or from an Overview figure. */
    readonly open = signal(false);
    readonly dash = signal<any>(null);
    readonly status = signal<any>(null);
    readonly loading = signal(false);
    readonly failed = signal(false);
    private loadedAt = 0;
    private timer: any;

    readonly enabled = this.permissions.isGranted('Farm.Dashboard');
    private readonly today = signal(FarmTime.today());

    private can(permission: string): boolean {
        return this.permissions.isGranted(permission);
    }

    private shortDate = shortDate;

    /** In-app messages (document expiry, water quality, stock), read and unread. */
    readonly notes = signal<NotificationItem[]>([]);
    readonly unread = signal(0);

    /** Starts the periodic refresh (once, from the top bar). */
    start(): void {
        if (!this.enabled || this.timer) {
            return;
        }
        void this.refresh();
        void this.refreshUnread();
        this.timer = setInterval(() => {
            void this.refresh();
            void this.refreshUnread();
        }, REFRESH_MS);
    }

    show(): void {
        this.open.set(true);
        void this.loadNotes();
        if (Date.now() - this.loadedAt > 60_000) {
            void this.refresh();
        }
    }

    async refreshUnread(): Promise<void> {
        try {
            this.unread.set((await this.api.get<number>('Notification', 'GetUnreadCount')) ?? 0);
        } catch {
            /* offline or signed out */
        }
    }

    async loadNotes(): Promise<void> {
        try {
            this.notes.set((await this.api.get<NotificationItem[]>('Notification', 'GetMine', { maxResultCount: 20 })) ?? []);
        } catch {
            /* offline: the list stays as it was */
        }
    }

    async markAllRead(): Promise<void> {
        await this.api.post('Notification', 'MarkAllRead');
        this.unread.set(0);
        await this.loadNotes();
    }

    hide(): void {
        this.open.set(false);
    }

    /** The Overview loads the same data; it passes it here so the drawer and the page agree. */
    use(dash: any, status: any): void {
        this.dash.set(dash);
        this.status.set(status);
        this.loadedAt = Date.now();
        this.failed.set(false);
    }

    async refresh(): Promise<void> {
        if (!this.enabled || this.loading()) {
            return;
        }
        this.loading.set(true);
        this.today.set(FarmTime.today());
        try {
            const [dash, status] = await Promise.all([
                this.api.get<any>('Dashboard', 'Get'),
                this.can('Farm.Logs')
                    ? this.api.get<any>('Feeding', 'GetDailyStatus', { endDate: this.today(), days: GAP_DAYS })
                    : Promise.resolve(null),
            ]);
            this.use(dash, status);
        } catch {
            this.failed.set(true);
        } finally {
            this.loading.set(false);
        }
    }

    /** Ponds with days missing entries, the catch-up list. */
    private readonly gapRows = computed(() => {
        const status = this.status();
        if (!status?.rows) {
            return [] as { batchId: string; pondCode: string; batchCode: string; gapDates: string[] }[];
        }
        const dates: string[] = [];
        for (let i = GAP_DAYS - 1; i >= 0; i--) {
            dates.push(FarmTime.addDays(this.today(), -i));
        }
        return (status.rows as any[]).map((r) => ({
            batchId: r.batchId,
            pondCode: r.pondCode,
            batchCode: r.batchCode,
            gapDates: buildCalendarCells(r, dates, this.today()).gapDates,
        }));
    });

    readonly groups = computed<AttentionGroup[]>(() => {
        const dash = this.dash();
        if (!dash) {
            return [];
        }
        const act: AttentionRow[] = [];
        for (const a of dash.waterQualityAlerts as any[]) {
            const canRecord = this.can('Farm.Logs.Create');
            act.push({
                title: (a.readings as string[]).join('; '),
                detail: `${a.alertStatus ?? 'Open'} water-quality alert.${a.actionNote ? ` Action taken: ${a.actionNote}` : ' See the recommendation in Farm Standards.'}`,
                where: a.pondCode,
                whereSub: a.batchCode,
                whereLink: ['/app/production/batches', a.batchId],
                since: `Tested ${this.shortDate(String(a.farmDate).substring(0, 10))}`,
                action: canRecord ? (a.alertStatus === 'Open' ? 'Record action' : 'Review alert') : 'Open log',
                actionLink: ['/app/logbook', a.logId],
                actionParams: canRecord && a.alertStatus === 'Open' ? { focus: 'action' } : undefined,
                secondaryAction: canRecord ? 'Record follow-up' : undefined,
                secondaryLink: canRecord ? ['/app/logbook/new'] : undefined,
                secondaryParams: canRecord ? { batchId: a.batchId, logType: 4 } : undefined,
            });
        }
        for (const h of (dash.harvestReadinessAlerts as any[]) ?? []) {
            act.push({
                title: `Ready for harvest: ${h.pondCode}`,
                detail: `DOC ${h.doc} and ABW ${Number(h.abwG).toFixed(2)} g meet this farm's targets.${h.earliestSafeHarvestDate && String(h.earliestSafeHarvestDate).substring(0, 10) > this.today() ? ` Withdrawal period ends ${this.shortDate(String(h.earliestSafeHarvestDate).substring(0, 10))}.` : ''}`,
                where: h.pondCode,
                whereSub: h.batchCode,
                whereLink: ['/app/production/batches', h.batchId],
                since: `ABW sampled ${this.shortDate(String(h.sampleDate).substring(0, 10))}`,
                action: 'Open batch',
                actionLink: ['/app/production/batches', h.batchId],
            });
        }
        for (const h of dash.highMortality as any[]) {
            act.push({
                title: `High mortality: ${h.count} dead`,
                detail: 'More than 1% of the estimated population in one entry.',
                where: h.pondCode,
                whereSub: h.batchCode,
                whereLink: ['/app/production/batches', h.batchId],
                since: `Observed ${this.shortDate(String(h.farmDate).substring(0, 10))}`,
                action: 'Open log',
                actionLink: ['/app/logbook', h.logId],
            });
        }

        const catchUp: AttentionRow[] = [];
        for (const r of this.gapRows()) {
            if (!r.gapDates.length) {
                continue;
            }
            const first = r.gapDates[0];
            const listed = r.gapDates
                .slice(0, 3)
                .map((d) => this.shortDate(d))
                .join(', ');
            catchUp.push({
                title:
                    r.gapDates.length === 1
                        ? `No complete entry for ${listed}`
                        : `Missing entries on ${r.gapDates.length} days`,
                detail:
                    r.gapDates.length > 3
                        ? `${listed} and ${r.gapDates.length - 3} more.`
                        : r.gapDates.length > 1
                          ? `${listed}.`
                          : undefined,
                where: r.pondCode,
                whereSub: r.batchCode,
                whereLink: ['/app/production/batches', r.batchId],
                since: `Since ${this.shortDate(first)}`,
                action: this.can('Farm.Logs.Create') ? 'Open feeding sheet' : 'See daily status',
                actionLink: this.can('Farm.Logs.Create') ? ['/app/logbook/feeding'] : ['/app/overview/log-status'],
                actionParams: this.can('Farm.Logs.Create') ? { batchId: r.batchId, date: first } : undefined,
            });
        }

        const admin: AttentionRow[] = [];
        // Stock alerts are one line: the farm buys feed per cycle, so several low lots are one task, not one each.
        const stock = dash.stockAlerts as any[];
        if (stock.length) {
            const names = stock.map((st) => `${st.itemName}${st.lotNumber ? ' lot ' + st.lotNumber : ''}`);
            const negative = stock.some((st) => st.kind === 'Negative');
            admin.push({
                title: stock.length === 1
                    ? `${negative ? 'Negative stock' : 'Low stock'}: ${names[0]}`
                    : `${stock.length} lots are low${negative ? ' or below zero' : ''}`,
                detail: stock.length === 1
                    ? `${stock[0].quantity} ${stock[0].unit} on record. Check stock before the next feeding day.`
                    : `${names.slice(0, 3).join(', ')}${stock.length > 3 ? ` and ${stock.length - 3} more` : ''}.`,
                where: 'Inventory',
                whereLink: ['/app/inventory'],
                since: '',
                action: 'Open inventory',
                actionLink: ['/app/inventory'],
            });
        }
        // Shrimp still unsold past the follow-up day (DEC-140): a reminder only; nothing is marked sold or used by the system.
        for (const u of (dash.unsoldFollowUps as any[]) ?? []) {
            admin.push({
                title: `Unsold shrimp: ${Number(u.unaccountedKg).toFixed(2)} kg from ${u.pondCode}`,
                detail: 'Record what happened to it: a later sale, staff use, given away, spoiled or another reason.',
                where: u.lotCode ?? u.batchCode,
                whereSub: u.pondCode,
                whereLink: ['/app/harvests', u.harvestId],
                since: `Follow up ${this.shortDate(String(u.followUpOn).substring(0, 10))}`,
                action: 'Open harvest',
                actionLink: ['/app/harvests', u.harvestId],
            });
        }
        for (const f of (dash.finishStocking as any[]) ?? []) {
            admin.push({
                title: 'Fry delivery with PL not stocked yet',
                detail: 'Record any PL not stocked, then finish stocking.',
                ownerOnly: true,
                where: f.hatcheryBatchNumber,
                whereSub: f.hatcheryName,
                whereLink: ['/app/resources/fry-deliveries', f.id],
                since: `Received ${this.shortDate(String(f.deliveryDate).substring(0, 10))}`,
                action: 'Finish stocking',
                actionLink: ['/app/resources/fry-deliveries', f.id],
            });
        }
        if (dash.isOwner) {
            for (const name of dash.missingRequiredDocuments as string[]) {
                admin.push({
                    title: `No active record for ${name}`,
                    detail: 'Required permit. Record it so compliance checks can pass.',
                    ownerOnly: true,
                    where: 'Permits and licenses',
                    whereSub: 'Farm',
                    whereLink: ['/app/farm/documents'],
                    since: 'Not recorded',
                    action: 'Record permit',
                    actionLink: ['/app/farm/documents'],
                });
            }
            for (const doc of dash.documentAlerts as any[]) {
                admin.push({
                    title: `${doc.categoryName}: ${doc.title}`,
                    detail: 'Permit is expiring or expired. Renewing archives the old record.',
                    ownerOnly: true,
                    where: 'Permits and licenses',
                    whereSub: 'Farm',
                    whereLink: ['/app/farm/documents'],
                    since: doc.expiryDate ? `Expires ${this.shortDate(String(doc.expiryDate).substring(0, 10))}` : '',
                    action: 'Renew permit',
                    actionLink: ['/app/farm/documents'],
                });
            }
        }

        return [
            { key: 'act', title: 'Act today', clear: 'No unresolved water-quality alerts or high mortality in the last 7 days.', icon: 'fa-exclamation-triangle', rows: act },
            { key: 'catchup', title: 'Catch up on entry', clear: 'Nothing missed before today.', icon: 'fa-pen', rows: catchUp },
            { key: 'admin', title: 'Admin and supply', clear: 'Stock, permits and unsold shrimp are in order.', icon: 'fa-clock', rows: admin },
        ];
    });

    readonly total = computed(() => this.groups().reduce((n, g) => n + g.rows.length, 0));
    /** Act today: alerts, readiness and high mortality, the count the bell shows in red. */
    readonly urgent = computed(() => this.groups().find((g) => g.key === 'act')?.rows.length ?? 0);
}
