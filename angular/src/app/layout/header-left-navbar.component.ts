import { Component, ChangeDetectionStrategy, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRouteSnapshot, NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs/operators';
import { PermissionCheckerService } from 'abp-ng2-module';
import { LayoutStoreService } from '@shared/layout/layout-store.service';
import { AppSessionService } from '@shared/session/app-session.service';
import { effectiveUrl, sectionOfUrl } from '@shared/layout/sections';
import { FpmsLogoComponent } from '@shared/fpms/fpms-logo.component';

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
    imports: [FpmsLogoComponent],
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

    private url = signal(effectiveUrl(this.router.url));
    private title = signal(pageTitleOf(this.router.routerState.snapshot.root));

    /** Farm name, then the sidebar section, then the page: "Sample Farm / Daily records / Feeding". */
    readonly crumbs = computed(() => {
        const first = this.isHost ? 'System Administration' : this.farmName;
        const section = sectionOfUrl(this.url(), (p) => this.permission.isGranted(p));
        const title = this.title();
        const out = [first];
        if (section) {
            out.push(section.label);
        }
        if (title && title !== section?.label && title !== first) {
            out.push(title);
        }
        return out.filter(Boolean);
    });

    constructor(private _layoutStore: LayoutStoreService) {
        this.router.events
            .pipe(
                filter((e): e is NavigationEnd => e instanceof NavigationEnd),
                takeUntilDestroyed()
            )
            .subscribe((e) => {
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
