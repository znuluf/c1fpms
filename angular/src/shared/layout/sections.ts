/**
 * The pages inside each sidebar section. The sidebar shows one item per section; the pages of the section
 * show as a tab bar across the top of the content (SectionTabsComponent). Routes and permission names are
 * the ones in app-routing.module.ts; this file only groups them.
 */
export interface SectionTab {
    label: string;
    route: string;
    /** The tab shows only when this permission is granted. No permission means everyone sees it. */
    permission?: string;
    /**
     * Pages grouped under this tab (DEC-85), shown as a second row while the tab is open. A tab with children shows when
     * the user may open at least one of them and links to the first of those; its own `route` is only its key.
     */
    children?: SectionTab[];
    /** The tab hides when this permission is granted: the Owner opens fry deliveries under Hatcheries, a technician here. */
    unless?: string;
    /** The list call whose length shows as a count beside a grouped page's label (DEC-85 step 7). */
    count?: { service: string; method: string };
}

export interface Section {
    key: string;
    /** Name of the section in the sidebar and in the header breadcrumb. */
    label: string;
    tabs: SectionTab[];
    /** The section only claims its URLs for a user with this permission; otherwise they fall to the next section. */
    permission?: string;
    /** Every URL that starts with one of these belongs to the section, so detail pages keep its tab bar. */
    prefixes: string[];
    /**
     * The primary actions shown at the right of the tab bar, so a tab is always a place and never an action, and the
     * list pages need no create button of their own (DEC-85 step 7).
     */
    actions?: SectionAction[];
}

export interface SectionAction {
    label: string;
    route: string;
    icon: string;
    permission: string;
    /** The tab routes where the action shows. */
    onTabs: string[];
    /** True to show the action on the pages under those tabs too (a batch's page); otherwise only on the tab's own page. */
    onDetail?: boolean;
}

export const SECTIONS: Section[] = [
    // ---- Farm administration (DEC-157): the Farm Owner's pages
    {
        key: 'farm',
        label: 'Farm',
        prefixes: ['/app/farm/profile', '/app/farm/settings', '/app/farm/standards'],
        tabs: [
            { label: 'Profile', route: '/app/farm/profile', permission: 'Farm.Profile' },
            { label: 'Standards', route: '/app/farm/standards', permission: 'Farm.Profile' },
            {
                label: 'Settings',
                route: '/app/farm/settings',
                children: [
                    { label: 'General', route: '/app/farm/settings', permission: 'Farm.Settings' },
                    {
                        label: 'Document types',
                        route: '/app/farm/settings/document-types',
                        permission: 'Farm.Compliance',
                    },
                    {
                        label: 'Item types',
                        route: '/app/farm/settings/item-types',
                        permission: 'Farm.Inventory',
                    },
                    {
                        label: 'Harvest containers',
                        route: '/app/farm/settings/harvest-containers',
                        permission: 'Farm.Harvests',
                        count: { service: 'ContainerType', method: 'GetAll' },
                    },
                ],
            },
        ],
    },
    {
        key: 'ponds',
        label: 'Ponds',
        prefixes: ['/app/ponds'],
        tabs: [
            { label: 'Ponds', route: '/app/ponds', permission: 'Farm.Ponds' },
            { label: 'Prefixes', route: '/app/ponds/prefixes', permission: 'Farm.Ponds' },
        ],
    },
    {
        key: 'personnel',
        label: 'Personnel',
        prefixes: ['/app/farm/users', '/app/farm/activity'],
        tabs: [
            { label: 'Users', route: '/app/farm/users', permission: 'Farm.Users' },
            { label: 'Activity log', route: '/app/farm/activity', permission: 'Farm.ActivityLog' },
        ],
    },
    // ---- Resource management
    {
        key: 'inventory',
        label: 'Inventory',
        prefixes: ['/app/inventory'],
        tabs: [
            { label: 'Items', route: '/app/inventory', permission: 'Farm.Inventory' },
            { label: 'Receipts', route: '/app/inventory/receipts', permission: 'Farm.Inventory' },
            { label: 'Usage', route: '/app/inventory/use', permission: 'Farm.Reports' },
        ],
    },
    {
        key: 'hatcheries',
        label: 'Hatcheries',
        // A technician has no Hatcheries item; their fry deliveries open under Cycles and batches instead.
        permission: 'Farm.Hatcheries.Manage',
        prefixes: ['/app/resources/hatcheries', '/app/resources/fry-deliveries'],
        tabs: [
            { label: 'Hatcheries', route: '/app/resources/hatcheries', permission: 'Farm.Hatcheries' },
            { label: 'Fry deliveries', route: '/app/resources/fry-deliveries', permission: 'Farm.FryDeliveries' },
        ],
    },
    // ---- Production management: the cycle in order, stocking to sale
    {
        key: 'production',
        label: 'Cycles & batches',
        prefixes: ['/app/production', '/app/resources/fry-deliveries'],
        tabs: [
            { label: 'Cycles', route: '/app/production/cycles', permission: 'Farm.Production' },
            { label: 'Batches', route: '/app/production/batches', permission: 'Farm.Production' },
            { label: 'Fry deliveries', route: '/app/resources/fry-deliveries', permission: 'Farm.FryDeliveries', unless: 'Farm.Hatcheries.Manage' },
        ],
        actions: [
            {
                label: 'Stock a batch',
                route: '/app/production/create-batch',
                icon: 'fas fa-shrimp',
                permission: 'Farm.Production.Stock',
                onTabs: ['/app/production/cycles', '/app/production/batches'],
                onDetail: true,
            },
        ],
    },
    {
        key: 'records',
        label: 'Daily records',
        prefixes: ['/app/logbook'],
        tabs: [
            {
                label: 'Record',
                route: '/app/logbook/feeding',
                children: [
                    { label: 'Feeding sheet', route: '/app/logbook/feeding', permission: 'Farm.Logs' },
                    { label: 'Other operations', route: '/app/logbook/new', permission: 'Farm.Logs.Create' },
                ],
            },
            { label: 'Logbooks', route: '/app/logbook', permission: 'Farm.Logs' },
            { label: 'Printable log sheets', route: '/app/logbook/sheets', permission: 'Farm.Logs' },
        ],
    },
    {
        key: 'harvest',
        label: 'Harvests & sales',
        prefixes: ['/app/harvests', '/app/sales'],
        tabs: [
            { label: 'Harvests', route: '/app/harvests', permission: 'Farm.Harvests' },
            { label: 'Sales', route: '/app/sales', permission: 'Farm.Sales' },
        ],
    },
];

/** True when the user may open a tab: its permission is granted and the permission that hides it is not. */
export function tabAllowed(tab: SectionTab, can: (permission: string) => boolean): boolean {
    return (!tab.permission || can(tab.permission)) && (!tab.unless || !can(tab.unless));
}

function startsWithPath(url: string, prefix: string): boolean {
    return url === prefix || url.startsWith(prefix + '/');
}

/**
 * The URL whose sidebar item, tab bar and breadcrumb a page should show. The trace report belongs to the page it was
 * opened from: the batch (Production), or with ?from=sales a dispatch receipt, ?from=harvests a harvest or tally sheet,
 * ?from=reports the Reports page. A lot trace (DEC-84) with no ?from belongs to Reports.
 */
export function effectiveUrl(url: string): string {
    const [path, query = ''] = (url || '').split('?');
    if (/^\/app\/reports\/trace(\/|$)/.test(path.split('#')[0])) {
        const from = /(?:^|&)from=([a-z]+)/.exec(query)?.[1];
        if (from === 'sales') return '/app/sales';
        if (from === 'harvests') return '/app/harvests';
        if (from === 'reports' || /^\/app\/reports\/trace\/lot\//.test(path)) return '/app/reports';
        return '/app/production/batches';
    }
    // DEC-158: a sale added from a harvest belongs to Harvests, the tab it was opened from.
    if (path.split('#')[0] === '/app/sales/new' && /(?:^|&)harvestId=/.test(query)) {
        return '/app/harvests';
    }
    return url;
}

/** The URL without its query string or fragment. */
export function pathOf(url: string): string {
    return (url || '').split(/[?#]/)[0];
}

/**
 * The section a URL belongs to, or undefined for single pages such as the overview, customers and reports. The longest
 * matching prefix wins, and a section the user may not have (`permission`) is passed over when `can` is given.
 */
export function sectionOfUrl(url: string, can?: (permission: string) => boolean): Section | undefined {
    const path = pathOf(url);
    let best: Section | undefined;
    let bestLength = -1;
    for (const s of SECTIONS) {
        if (s.permission && can && !can(s.permission)) {
            continue;
        }
        for (const p of s.prefixes) {
            if (startsWithPath(path, p) && p.length > bestLength) {
                best = s;
                bestLength = p.length;
            }
        }
    }
    return best;
}

/** Every page of a section: its tabs, with a grouping tab replaced by the pages under it. */
export function leafTabs(section: Section): SectionTab[] {
    return section.tabs.flatMap((t) => (t.children?.length ? t.children : [t]));
}

/**
 * The tab that is open for a URL, and the page under it when the tab groups pages: the page with the longest route
 * that the URL starts with.
 */
export function activeTab(section: Section, url: string): { tab: SectionTab; child?: SectionTab } | undefined {
    const path = pathOf(url);
    let best: { tab: SectionTab; child?: SectionTab } | undefined;
    let bestLength = -1;
    for (const tab of section.tabs) {
        const pages = tab.children?.length ? tab.children.map((child) => ({ tab, child })) : [{ tab, child: undefined }];
        for (const page of pages) {
            const route = (page.child ?? page.tab).route;
            if (startsWithPath(path, route) && route.length > bestLength) {
                best = page;
                bestLength = route.length;
            }
        }
    }
    return best;
}

/** The route (key) of the tab that is open for a URL. */
export function activeTabRoute(section: Section, url: string): string | undefined {
    return activeTab(section, url)?.tab.route;
}
