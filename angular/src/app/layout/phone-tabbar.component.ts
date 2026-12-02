import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { filter } from 'rxjs/operators';
import { PermissionCheckerService } from 'abp-ng2-module';
import { AppSessionService } from '@shared/session/app-session.service';
import { AppAuthService } from '@shared/auth/app-auth.service';
import { DialogAccessibilityDirective } from '@shared/fpms/dialog-accessibility.directive';
import { SECTIONS, effectiveUrl, leafTabs, sectionOfUrl, tabAllowed } from '@shared/layout/sections';
import { SidebarMenuComponent } from './sidebar-menu.component';
import { SidebarUserPanelComponent } from './sidebar-user-panel.component';

interface PhoneTab {
    label: string;
    route: string;
    icon: string;
    /** URLs that light this tab. */
    prefixes: string[];
}

/**
 * Phone navigation (DEC-152, DEC-157): below 768 px the sidebar is gone and these four tabs sit at the foot of the
 * screen. Overview, Batches and Records go straight to the most used places; More opens the whole menu, My account,
 * Help and Sign out as a sheet. Only the tabs the person may open are shown.
 */
@Component({
    selector: 'fpms-phone-tabbar',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [
        RouterLink,
        RouterLinkActive,
        DialogAccessibilityDirective,
        SidebarMenuComponent,
        SidebarUserPanelComponent,
    ],
    template: `
        <nav class="fpms-tabbar no-print" aria-label="Main">
            @for (t of tabs(); track t.route) {
                <a
                    [routerLink]="t.route"
                    [class.active]="activeRoute() === t.route"
                    [attr.aria-current]="activeRoute() === t.route ? 'page' : null">
                    <span class="fpms-tab-icon"><i [class]="t.icon" aria-hidden="true"></i></span>
                    <span class="fpms-tab-label">{{ t.label }}</span>
                </a>
            }
            <button
                type="button"
                [class.active]="open() || !activeRoute()"
                [attr.aria-expanded]="open()"
                aria-haspopup="dialog"
                (click)="open.set(true)">
                <span class="fpms-tab-icon"><i class="fas fa-bars" aria-hidden="true"></i></span>
                <span class="fpms-tab-label">More</span>
            </button>
        </nav>

        @if (open()) {
            <div class="fpms-sheet-root open" fpmsDialog (fpmsDialogEscape)="close()">
                <div class="fpms-sheet-scrim" (click)="close()"></div>
                <div class="fpms-sheet" role="dialog" aria-modal="true" aria-labelledby="fpms-more-title">
                    <div class="fpms-sheet-handle" aria-hidden="true"></div>
                    <div class="fpms-sheet-head">
                        <h2 class="fpms-sheet-title" id="fpms-more-title">Menu</h2>
                        <button type="button" class="fpms-icon-btn" (click)="close()" aria-label="Close menu">
                            <i class="fas fa-times" aria-hidden="true"></i>
                        </button>
                    </div>
                    <div class="fpms-sheet-body">
                        <sidebar-menu></sidebar-menu>
                        <div class="fpms-nav-label">Account</div>
                        <a class="nav-link" [routerLink]="['/app/account']" routerLinkActive="active">
                            <i class="nav-icon fas fa-user-cog" aria-hidden="true"></i>
                            <span>My account</span>
                        </a>
                        <a class="nav-link" [routerLink]="['/app/help']" routerLinkActive="active">
                            <i class="nav-icon far fa-question-circle" aria-hidden="true"></i>
                            <span>Help</span>
                        </a>
                        <div class="fpms-user-row">
                            <sidebar-user-panel></sidebar-user-panel>
                            <button
                                type="button"
                                class="fpms-icon-btn fpms-signout"
                                (click)="logout()"
                                aria-label="Sign out"
                                title="Sign out">
                                <i class="fas fa-sign-out-alt" aria-hidden="true"></i>
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        }
    `,
})
export class PhoneTabbarComponent {
    private readonly router = inject(Router);
    private readonly permission = inject(PermissionCheckerService);
    private readonly session = inject(AppSessionService);
    private readonly auth = inject(AppAuthService);

    readonly open = signal(false);
    private readonly url = signal(effectiveUrl(this.router.url));

    readonly tabs = computed<PhoneTab[]>(() => {
        const can = (p: string) => this.permission.isGranted(p);
        if (!this.session.tenant) {
            return [
                {
                    label: 'Farms',
                    route: '/app/system/farms',
                    icon: 'fas fa-building',
                    prefixes: ['/app/system/farms'],
                    need: 'System.Farms',
                },
                {
                    label: 'Reference',
                    route: '/app/system/reference',
                    icon: 'fas fa-sliders-h',
                    prefixes: ['/app/system/reference'],
                    need: 'System.ReferenceData',
                },
                {
                    label: 'Health',
                    route: '/app/system/health',
                    icon: 'fas fa-heartbeat',
                    prefixes: ['/app/system/health'],
                    need: 'System.Health',
                },
            ]
                .filter((t) => can(t.need))
                .map(({ need, ...t }) => t);
        }
        const tabs: PhoneTab[] = [];
        if (can('Farm.Dashboard')) {
            tabs.push({
                label: 'Overview',
                route: '/app/overview',
                icon: 'fas fa-th-large',
                prefixes: ['/app/overview'],
            });
        }
        // DEC-157: the two Production places used every day; the rest of the menu is under More.
        const sectionTab = (key: string, label: string, icon: string, landing?: string) => {
            const section = SECTIONS.find((s) => s.key === key);
            const pages = section ? leafTabs(section).filter((t) => tabAllowed(t, can)) : [];
            const first = pages.find((t) => t.route === landing) ?? pages[0];
            if (section && first) {
                const prefixes = section.prefixes.filter((p) => sectionOfUrl(p, can) === section);
                tabs.push({ label, route: first.route, icon, prefixes });
            }
        };
        sectionTab('production', 'Batches', 'fas fa-seedling', '/app/production/batches');
        sectionTab('records', 'Records', 'fas fa-clipboard-check');
        return tabs.slice(0, 3);
    });

    /** The tab whose pages are open, or undefined when the page belongs under More. */
    readonly activeRoute = computed(() => {
        const path = this.url().split(/[?#]/)[0];
        return this.tabs().find((t) => t.prefixes.some((p) => path === p || path.startsWith(p + '/')))?.route;
    });

    constructor() {
        this.router.events
            .pipe(
                filter((e): e is NavigationEnd => e instanceof NavigationEnd),
                takeUntilDestroyed()
            )
            .subscribe((e) => {
                this.url.set(effectiveUrl(e.urlAfterRedirects));
                this.close();
            });
    }

    close(): void {
        this.open.set(false);
    }

    logout(): void {
        this.auth.logout();
    }
}
