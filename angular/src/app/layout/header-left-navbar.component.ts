import { Component, ChangeDetectionStrategy, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRouteSnapshot, NavigationEnd, Router, RouterLink } from '@angular/router';
import { filter } from 'rxjs/operators';
import { PermissionCheckerService } from 'abp-ng2-module';
import { LayoutStoreService } from '@shared/layout/layout-store.service';
import { AppSessionService } from '@shared/session/app-session.service';
import { activeTab, effectiveUrl, pathOf, sectionOfUrl, tabAllowed } from '@shared/layout/sections';
import { FpmsLogoComponent } from '@shared/fpms/fpms-logo.component';

export interface BreadcrumbItem {
    label: string;
    route?: string;
    queryParams?: Record<string, string>;
}

const REPORT_TAB_NAMES: Record<string, string> = {
    summary: 'Cycle report',
    compare: 'Compare cycles',
    finance: 'Finance',
    trace: 'Traceability',
};

/** The deepest open route's page title, as set by `title` in the routing module. */
function pageTitleOf(snapshot: ActivatedRouteSnapshot): string {
    let route = snapshot;
    while (route.firstChild) {
        route = route.firstChild;
    }
    return (route.title as string) || '';
}


@Component({
    selector: 'header-left-navbar',
    templateUrl: './header-left-navbar.component.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
    standalone: true,
    imports: [RouterLink, FpmsLogoComponent],
})
export class HeaderLeftNavbarComponent implements OnInit {
    sidebarExpanded: boolean;
    private session = inject(AppSessionService);
    private router = inject(Router);
    private permission = inject(PermissionCheckerService);
    readonly isHost = !this.session.tenant;
    readonly farmName = this.session.tenant?.farmName || this.session.tenant?.name;
    /** Read each time, not once: the Farm ID is given while the Owner is signed in (Farm profile), after this bar was made. */
    get farmId(): string | null | undefined {
        return this.session.tenant?.farmId;
    }

    private rawUrl = signal(this.router.url);
    private url = signal(effectiveUrl(this.router.url));
    private title = signal(pageTitleOf(this.router.routerState.snapshot.root));

    /** Clickable structural breadcrumb path: "Farm / Reports / Finance / Cycle finance". */
    readonly crumbs = computed<BreadcrumbItem[]>(() => {
        const can = (p: string) => this.permission.isGranted(p);
        const first = this.isHost ? 'System Administration' : this.farmName || 'Farm';
        const rootRoute = this.isHost ? '/app/system/farms' : '/app/overview';
        const out: BreadcrumbItem[] = [{ label: first, route: rootRoute }];

        const push = (item: BreadcrumbItem) => {
            if (!item.label) return;
            const prev = out[out.length - 1];
            if (prev && prev.label === item.label) return;
            out.push(item);
        };

        const raw = this.rawUrl();
        const rawPath = pathOf(raw);
        const query = raw.split('?')[1] ?? '';

        // Reports & its sub-pages (Finance detail, Traceability) have explicit tab hierarchy.
        if (rawPath === '/app/reports') {
            push({ label: 'Reports', route: '/app/reports' });
            const tab = /(?:^|&)report=([a-z]+)/.exec(query)?.[1];
            if (tab && REPORT_TAB_NAMES[tab]) {
                push({ label: REPORT_TAB_NAMES[tab], route: '/app/reports', queryParams: { report: tab } });
            }
            return out;
        }
        if (/^\/app\/reports\/finance\//.test(rawPath)) {
            push({ label: 'Reports', route: '/app/reports' });
            push({ label: 'Finance', route: '/app/reports', queryParams: { report: 'finance' } });
            push({ label: this.title() || 'Cycle finance' });
            return out;
        }
        if (/^\/app\/reports\/trace\/lot\//.test(rawPath)) {
            push({ label: 'Reports', route: '/app/reports' });
            push({ label: 'Traceability', route: '/app/reports', queryParams: { report: 'trace' } });
            push({ label: this.title() || 'Lot trace report' });
            return out;
        }

        const eff = this.url();
        const section = sectionOfUrl(eff, can);
        if (section) {
            const firstTab = section.tabs.find((t) =>
                t.children?.length ? t.children.some((c) => tabAllowed(c, can)) : tabAllowed(t, can)
            );
            const firstRoute = firstTab?.children?.length
                ? firstTab.children.find((c) => tabAllowed(c, can))?.route
                : firstTab?.route;
            push({ label: section.label, route: firstRoute });

            const active = activeTab(section, eff);
            const tabPage = active?.child ?? active?.tab;
            if (tabPage && tabPage.label !== section.label) {
                push({ label: tabPage.label, route: tabPage.route });
            }
        }

        // DEC-231: a sub-page names the record it belongs to, so the top bar always offers the way back to it.
        const parent = /^\/app\/harvests\/([^/]+)\/tally$/.exec(rawPath)
            ? { label: 'Harvest', route: rawPath.replace(/\/tally$/, '') }
            : /^\/app\/sales\/([^/]+)\/(tally|edit|receipt)$/.exec(rawPath)
              ? { label: 'Sale', route: rawPath.replace(/\/(tally|edit|receipt)$/, '') }
              : null;
        if (parent) {
            push(parent);
        }

        const title = this.title();
        if (title && title !== first) {
            push({ label: title });
        }
        return out;
    });

    constructor(private _layoutStore: LayoutStoreService) {
        this.router.events
            .pipe(
                filter((e): e is NavigationEnd => e instanceof NavigationEnd),
                takeUntilDestroyed()
            )
            .subscribe((e) => {
                this.rawUrl.set(e.urlAfterRedirects);
                this.url.set(effectiveUrl(e.urlAfterRedirects));
                this.title.set(pageTitleOf(this.router.routerState.snapshot.root));
            });
    }

    ngOnInit(): void {
        this._layoutStore.sidebarExpanded.subscribe((value) => {
            this.sidebarExpanded = value;
        });
    }
}
