import { Injectable, inject } from '@angular/core';
import { NavigationEnd, NavigationStart, Router } from '@angular/router';

/**
 * Remembers the in-app page the user came from, so a page's "Back" link can return there
 * (with its list page, sort and filters) instead of always going to a fixed parent.
 *
 * It keeps the trail of pages: returning to an earlier page cuts the trail there, so Back never bounces
 * between two pages. Forms ("new", "edit") are skipped, and a browser Back/Forward to a page not on the
 * trail leaves the previous page unknown (the fixed parent is used then).
 */
@Injectable({ providedIn: 'root' })
export class NavHistory {
    private router = inject(Router);
    /** The trail of pages that led here, oldest first; the last entry is the current page. */
    private trail: string[] = [this.router.url];
    private replacing = false;
    private popped = false;

    constructor() {
        this.router.events.subscribe((e) => {
            if (e instanceof NavigationStart) {
                this.replacing = !!this.router.getCurrentNavigation()?.extras.replaceUrl;
                this.popped = e.navigationTrigger === 'popstate';
            } else if (e instanceof NavigationEnd) {
                this.visit(e.urlAfterRedirects);
            }
        });
    }

    private visit(url: string): void {
        const path = NavHistory.path(url);
        const last = this.trail.length - 1;
        if (path === NavHistory.path(this.trail[last])) {
            // A replaced or query-only navigation (for example list paging) keeps the same page and trail.
            this.trail[last] = url;
            return;
        }
        if (this.replacing) {
            this.trail[last] = url;
            return;
        }
        // Going to the page before this one (its Back link, or the browser's Back) steps back along the trail,
        // so two pages never send the user back and forth between each other.
        const at = this.trail.map(NavHistory.path).lastIndexOf(path);
        if (at >= 0) {
            this.trail = this.trail.slice(0, at);
        } else if (this.popped) {
            // Browser Back/Forward to a page not on the trail: the previous page is unknown.
            this.trail = [];
        }
        this.trail.push(url);
        if (this.trail.length > 20) {
            this.trail = this.trail.slice(-20);
        }
    }

    /** The page the user came from, or null when unknown or not worth returning to. */
    previous(): string | null {
        for (let i = this.trail.length - 2; i >= 0; i--) {
            const p = this.trail[i];
            const path = NavHistory.path(p);
            // Forms ("new", "edit") are passed over: after saving, Back skips the form.
            if (/\/(new|edit|create-batch)$/.test(path)) {
                continue;
            }
            return p.startsWith('/app/') ? p : null;
        }
        return null;
    }

    private static path(url: string): string {
        return url.split(/[?#]/)[0];
    }
}

const REPORT_TAB_LABELS: Record<string, string> = {
    summary: 'Cycle report',
    compare: 'Compare cycles',
    finance: 'Finance',
    trace: 'Traceability',
};

const EXACT_ROUTE_LABELS: Record<string, string> = {
    '/app/overview': 'Overview',
    '/app/overview/log-status': 'Daily log status',
    '/app/help': 'Help',
    '/app/account': 'My account',
    '/app/farm/profile': 'Farm profile',
    '/app/farm/settings': 'Farm settings',
    '/app/farm/settings/document-types': 'Document types',
    '/app/farm/settings/item-types': 'Item types',
    '/app/farm/settings/harvest-containers': 'Harvest containers',
    '/app/farm/standards': 'Farm standards',
    '/app/farm/users': 'Users',
    '/app/farm/documents': 'Documents',
    '/app/farm/activity': 'Activity log',
    '/app/ponds': 'Ponds',
    '/app/ponds/prefixes': 'Pond name prefixes',
    '/app/resources/fry-deliveries': 'Fry deliveries',
    '/app/resources/hatcheries': 'Hatcheries',
    '/app/resources/customers': 'Customers',
    '/app/inventory': 'Inventory',
    '/app/inventory/receipts': 'Stock receipts',
    '/app/inventory/use': 'Inventory usage',
    '/app/production/cycles': 'Cycles',
    '/app/production/batches': 'Batches',
    '/app/logbook': 'Logbooks',
    '/app/logbook/feeding': 'Feeding sheet',
    '/app/logbook/sheets': 'Printable log sheets',
    '/app/harvests': 'Harvests',
    '/app/harvests/blank-tally': 'Blank tally sheet',
    '/app/sales': 'Sales',
    '/app/reports': 'Reports',
    '/app/system/farms': 'Farms',
    '/app/system/recovery': 'Account recovery',
    '/app/system/reference': 'Reference data',
    '/app/system/health': 'System health',
    '/app/system/logs': 'Security and error logs',
};

const PREFIX_ROUTE_LABELS: [RegExp, string][] = [
    [/^\/app\/ponds\/.+/, 'Pond'],
    [/^\/app\/resources\/fry-deliveries\/.+/, 'Fry delivery'],
    [/^\/app\/resources\/hatcheries\/.+/, 'Hatchery'],
    [/^\/app\/resources\/customers\/.+/, 'Customer'],
    [/^\/app\/inventory\/items\/.+\/lots$/, 'Inventory lots'],
    [/^\/app\/inventory\/lots\/.+/, 'Inventory lot'],
    [/^\/app\/production\/cycles\/.+/, 'Cycle'],
    [/^\/app\/production\/batches\/.+/, 'Batch'],
    [/^\/app\/logbook\/.+/, 'Log entry'],
    [/^\/app\/harvests\/.+\/tally$/, 'Harvest tally sheet'],
    [/^\/app\/harvests\/.+/, 'Harvest'],
    [/^\/app\/sales\/.+\/tally$/, "Customer's tally sheet"],
    [/^\/app\/sales\/.+/, 'Dispatch receipt'],
    [/^\/app\/reports\/finance\/.+/, 'Cycle finance'],
    [/^\/app\/reports\/trace\/lot\/.+/, 'Lot trace report'],
    [/^\/app\/reports\/trace\/.+/, 'Trace report'],
];

/** Human-readable destination name for an in-app URL, including Reports tab query parameters. */
export function labelForUrl(url: string): string {
    const [rawPath, query = ''] = (url || '').split('?');
    const path = rawPath.split('#')[0];
    if (path === '/app/reports') {
        const tab = /(?:^|&)report=([a-z]+)/.exec(query)?.[1];
        if (tab && REPORT_TAB_LABELS[tab]) {
            return REPORT_TAB_LABELS[tab];
        }
        return 'Reports';
    }
    if (EXACT_ROUTE_LABELS[path]) {
        return EXACT_ROUTE_LABELS[path];
    }
    for (const [pattern, label] of PREFIX_ROUTE_LABELS) {
        if (pattern.test(path)) {
            return label;
        }
    }
    return '';
}

/** Formats a back-link destination cleanly ("Back to Compare cycles") without duplicating "Back". */
export function formatBackLabel(destination: string): string {
    const text = (destination || '').trim();
    if (!text) return 'Back';
    return /^back\b/i.test(text) ? text : `Back to ${text}`;
}
