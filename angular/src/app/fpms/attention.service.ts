import { Injectable, computed, inject, signal } from '@angular/core';
import { batchCycle, fryDeliveryText, kgText } from '@shared/fpms/labels';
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

/** DEC-188: where a flagged entry is checked: its own page, or the feeding sheet on its day. */
export function entryLink(f: any): { action: string; actionLink: any[]; actionParams?: any } {
    switch (f.record) {
        case 2:
            return { action: 'Check entry', actionLink: ['/app/logbook/feeding'], actionParams: { batchId: f.batchId, date: f.entryDate } };
        case 3:
            return { action: 'Check entry', actionLink: ['/app/harvests', f.recordId] };
        case 4:
            return { action: 'Check entry', actionLink: ['/app/sales', f.recordId] };
        default:
            return { action: 'Check entry', actionLink: ['/app/logbook', f.recordId] };
    }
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

    /** DEC-188: entries whose save found a possible mistake, until someone answers them. */
    readonly flags = signal<any[]>([]);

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
        void this.loadFlags();
    }

    async loadFlags(): Promise<void> {
        try {
            this.flags.set((await this.api.get<any[]>('EntryFlag', 'GetOpen')) ?? []);
        } catch {
            /* offline: keep the last list */
        }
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
            // DEC-183: two steps. Record what was done (the alert stays, as "Action taken"); a later reading of the same
            // parameter back in range closes it. So an alert with its action recorded leads with the follow-up reading.
            const actionDone = a.alertStatus !== 'Open';
            act.push({
                title: (a.readings as string[]).join('; '),
                detail: actionDone
                    ? `Action taken${a.actionNote ? `: ${a.actionNote}` : ''}. A new reading back in range closes this alert.`
                    : 'Open water-quality alert. Record what was done (see the recommendation in Farm Standards), then test again.',
                where: a.pondCode,
                whereSub: batchCycle(a.batchCode),
                whereLink: ['/app/production/batches', a.batchId],
                since: `Tested ${this.shortDate(String(a.farmDate).substring(0, 10))}`,
                action: !canRecord ? 'Open log' : actionDone ? 'Record new reading' : 'Record action',
                actionLink: canRecord && actionDone ? ['/app/logbook/new'] : ['/app/logbook', a.logId],
                actionParams: !canRecord ? undefined : actionDone ? { batchId: a.batchId, logType: 4 } : { focus: 'action' },
                secondaryAction: !canRecord ? undefined : actionDone ? 'Open log' : 'Record new reading',
                secondaryLink: !canRecord ? undefined : actionDone ? ['/app/logbook', a.logId] : ['/app/logbook/new'],
                secondaryParams: canRecord && !actionDone ? { batchId: a.batchId, logType: 4 } : undefined,
            });
        }
        for (const h of (dash.harvestReadinessAlerts as any[]) ?? []) {
            act.push({
                title: `Ready for harvest: ${h.pondCode}`,
                detail: `DOC ${h.doc} and ABW ${Number(h.abwG).toFixed(2)} g meet this farm's targets.${h.earliestSafeHarvestDate && String(h.earliestSafeHarvestDate).substring(0, 10) > this.today() ? ` Withdrawal period ends ${this.shortDate(String(h.earliestSafeHarvestDate).substring(0, 10))}.` : ''}`,
                where: h.pondCode,
                whereSub: batchCycle(h.batchCode),
                whereLink: ['/app/production/batches', h.batchId],
                since: `ABW sampled ${this.shortDate(String(h.sampleDate).substring(0, 10))}`,
                // DEC-183: a Final harvest closes it; a partial harvest does not, and it also leaves 7 days after the sample.
                action: 'Open batch',
                actionLink: ['/app/production/batches', h.batchId],
                secondaryAction: this.can('Farm.Harvests.Create') ? 'Record harvest' : undefined,
                secondaryLink: this.can('Farm.Harvests.Create') ? ['/app/harvests/new'] : undefined,
                secondaryParams: this.can('Farm.Harvests.Create') ? { batchId: h.batchId } : undefined,
            });
        }
        for (const h of dash.highMortality as any[]) {
            // DEC-185: the next step follows the recorded cause: a disease leads to recording its treatment; water quality,
            // or a cause not known, leads to testing the water, the most common reason shrimp die in numbers.
            const disease = h.cause === 1;
            const canLog = this.can('Farm.Logs.Create');
            act.push({
                title: `High mortality: ${h.count} dead`,
                detail: disease
                    ? 'More than 1% of the estimated population in one entry, recorded as disease. Record the treatment when one is given; shown for 7 days.'
                    : 'More than 1% of the estimated population in one entry. Test the water first: low oxygen or high ammonia is the usual cause. Shown for 7 days.',
                where: h.pondCode,
                whereSub: batchCycle(h.batchCode),
                whereLink: ['/app/production/batches', h.batchId],
                since: `Observed ${this.shortDate(String(h.farmDate).substring(0, 10))}`,
                action: 'Open log',
                actionLink: ['/app/logbook', h.logId],
                secondaryAction: !canLog ? undefined : disease ? 'Record treatment' : 'Record water quality',
                secondaryLink: canLog ? ['/app/logbook/new'] : undefined,
                secondaryParams: canLog ? { batchId: h.batchId, logType: disease ? 6 : 4 } : undefined,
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
                whereSub: batchCycle(r.batchCode),
                whereLink: ['/app/production/batches', r.batchId],
                since: `Since ${this.shortDate(first)}`,
                // DEC-183: a missing day can be a feeding or the water-quality reading, so the action opens that day's
                // Daily record, which records both; the feeding sheet is the second choice for feedings only.
                action: this.can('Farm.Logs.Create') ? 'Open daily record' : 'See daily status',
                actionLink: this.can('Farm.Logs.Create') ? ['/app/production/batches', r.batchId] : ['/app/overview/log-status'],
                actionParams: this.can('Farm.Logs.Create') ? { tab: 'daily', date: first } : undefined,
                secondaryAction: this.can('Farm.Logs.Create') ? 'Feeding sheet' : undefined,
                secondaryLink: this.can('Farm.Logs.Create') ? ['/app/logbook/feeding'] : undefined,
                secondaryParams: this.can('Farm.Logs.Create') ? { batchId: r.batchId, date: first } : undefined,
            });
        }

        // DEC-188: one row per flagged entry; Check entry opens it, where Correct, It's right and Void are.
        const check: AttentionRow[] = this.flags().map((f) => ({
            title: f.message,
            detail: f.flaggedBy ? `Saved by ${f.flaggedBy}.` : undefined,
            where: f.pondCode ?? (f.record === 4 ? 'Sales' : 'Entry'),
            whereSub: f.entryLabel,
            whereLink: f.batchId ? ['/app/production/batches', f.batchId] : undefined,
            since: this.shortDate(f.entryDate),
            ...entryLink(f),
        }));

        const admin: AttentionRow[] = [];
        // Stock alerts are one line: the farm buys feed per cycle, so several low lots are one task, not one each.
        const stock = dash.stockAlerts as any[];
        if (stock.length) {
            const names = stock.map((st) => `${st.itemName}${st.lotNumber ? ' lot ' + st.lotNumber : ''}`);
            const negative = stock.some((st) => st.kind === 'Negative');
            // DEC-183: three kinds, each said as itself: Low (at or below the reorder level), Negative (more used than
            // received) and Reconcile (a lot flagged to count again).
            const kindText: Record<string, string> = { Low: 'Low stock', Negative: 'Below zero', Reconcile: 'Count again' };
            const fixText: Record<string, string> = {
                Low: 'Record a stock receipt when it comes in.',
                Negative: 'More was used than received: record the missing receipt, correct the usage, or count it and record an adjustment.',
                Reconcile: 'Count it and record an adjustment, or clear the flag if the record is right.',
            };
            admin.push({
                title: stock.length === 1
                    ? `${kindText[stock[0].kind] ?? 'Stock'}: ${names[0]}`
                    : `${stock.length} stock items need a look${negative ? ', some below zero' : ''}`,
                detail: stock.length === 1
                    ? `${stock[0].quantity} ${stock[0].unit} on record. ${fixText[stock[0].kind] ?? ''}`
                    : `${stock.map((st, i) => `${names[i]} (${(kindText[st.kind] ?? st.kind).toLowerCase()})`).slice(0, 3).join(', ')}${stock.length > 3 ? ` and ${stock.length - 3} more` : ''}.`,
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
                title: `Unsold shrimp: ${kgText(u.unaccountedKg)} kg from ${u.pondCode}`,
                detail: 'Record what happened to it: a later sale, staff use, given away, spoiled or another reason.',
                where: u.lotCode ?? u.batchCode,
                whereSub: u.pondCode,
                whereLink: ['/app/harvests', u.harvestId],
                since: `Follow up ${this.shortDate(String(u.followUpOn).substring(0, 10))}`,
                action: 'Open harvest',
                actionLink: ['/app/harvests', u.harvestId],
            });
        }
        // DEC-185: an order past its expected day. The fry came and were not received in the app, they are late, or the
        // order fell through: receive them, change the expected day, or cancel the order.
        for (const f of ((dash.expectedDeliveries as any[]) ?? []).filter((x) => x.isOverdue)) {
            admin.push({
                title: `Fry order overdue: expected ${this.shortDate(String(f.deliveryDate).substring(0, 10))}`,
                detail: 'If the fry came, receive them. If they are late, change the expected date. If they will not come, cancel the order.',
                where: f.hatcheryName ?? 'Fry delivery',
                whereSub: f.plOrdered ? `${Number(f.plOrdered).toLocaleString('en-US')} PL` : undefined,
                whereLink: ['/app/resources/fry-deliveries', f.id],
                since: f.pondCodes?.length ? `For ${f.pondCodes.join(', ')}` : '',
                action: 'Open order',
                actionLink: ['/app/resources/fry-deliveries', f.id],
            });
        }
        for (const f of (dash.finishStocking as any[]) ?? []) {
            admin.push({
                title: 'Fry delivery with PL not stocked yet',
                detail: 'Stock the rest, or record the PL not stocked (dead on arrival, count difference), then Finish stocking.',
                ownerOnly: true,
                where: f.farmReference || f.fryReceiptNo,
                // DEC-271: the delivery's one line; the reference above already starts with the hatchery's code.
                whereSub: fryDeliveryText({ reference: f.farmReference, hatcheryShortCode: f.hatcheryShortCode, receivedAtUtc: f.receivedAtUtc, deliveryDate: f.deliveryDate, fryReceiptNo: f.fryReceiptNo }),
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
                    detail: 'Required document. Record it so compliance checks can pass.',
                    ownerOnly: true,
                    where: 'Documents',
                    whereSub: 'Farm',
                    whereLink: ['/app/farm/documents'],
                    since: 'Not recorded',
                    action: 'Add document',
                    actionLink: ['/app/farm/documents'],
                    actionParams: { add: name },
                });
            }
            // DEC-244: staff licenses and certificates, the same as the bell lists them.
            for (const c of (dash.credentialAlerts as any[]) ?? []) {
                const day = this.shortDate(String(c.expiryDate).substring(0, 10));
                admin.push({
                    title: `${c.personName}: ${c.name} ${c.isExpired ? 'expired' : 'expires soon'}`,
                    detail: c.isExpired ? 'Record the renewed license or certificate on their profile.' : 'Plan the renewal; record the new one on their profile when it comes.',
                    ownerOnly: true,
                    where: 'Personnel',
                    whereSub: c.personName,
                    whereLink: ['/app/farm/people', c.personId],
                    since: c.isExpired ? `Expired ${day}` : `Expires ${day}`,
                    action: 'Open profile',
                    actionLink: ['/app/farm/people', c.personId],
                    actionParams: { tab: 'credentials' },
                });
            }
            for (const doc of dash.documentAlerts as any[]) {
                admin.push({
                    title: `${doc.categoryName}: ${doc.title}`,
                    detail: 'Document is expiring or expired. Renewing archives the old record.',
                    ownerOnly: true,
                    where: 'Documents',
                    whereSub: 'Farm',
                    whereLink: ['/app/farm/documents'],
                    since: doc.expiryDate ? `Expires ${this.shortDate(String(doc.expiryDate).substring(0, 10))}` : '',
                    action: 'Renew document',
                    actionLink: ['/app/farm/documents'],
                    actionParams: { renew: doc.documentId },
                });
            }
        }

        return [
            { key: 'act', title: 'Act today', clear: 'No unresolved water-quality alerts or high mortality in the last 7 days.', icon: 'fa-exclamation-triangle', rows: act },
            { key: 'catchup', title: 'Catch up on entry', clear: 'Nothing missed before today.', icon: 'fa-pen', rows: catchUp },
            { key: 'check', title: 'Check entries', clear: 'No saved entry has a number to check.', icon: 'fa-search', rows: check },
            { key: 'admin', title: 'Admin and supply', clear: 'Stock, documents, staff licenses and unsold shrimp are in order.', icon: 'fa-clock', rows: admin },
        ];
    });

    readonly total = computed(() => this.groups().reduce((n, g) => n + g.rows.length, 0));
    /** Act today: alerts, readiness and high mortality, the count the bell shows in red. */
    readonly urgent = computed(() => this.groups().find((g) => g.key === 'act')?.rows.length ?? 0);
}
