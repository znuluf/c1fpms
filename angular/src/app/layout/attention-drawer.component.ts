import { ChangeDetectionStrategy, Component, HostListener, computed, effect, inject, signal } from '@angular/core';
import { NgClass } from '@angular/common';
import { NavigationStart, Router, RouterLink } from '@angular/router';
import { FarmDateTimePipe } from '@shared/fpms/pipes';
import { AttentionGroup, AttentionService } from '../fpms/attention.service';

/**
 * The bell's drawer (DEC-171): Needs attention, then the notification messages, in a panel on the right that opens over
 * any page. A group is a heading with its count that opens its to-do list; the most urgent opens by itself (DEC-96).
 */
@Component({
    selector: 'fpms-attention-drawer',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [NgClass, RouterLink, FarmDateTimePipe],
    template: `
        @if (att.open()) {
            <div class="fpms-drawer-scrim no-print" (click)="att.hide()" aria-hidden="true"></div>
            <aside class="fpms-drawer no-print" role="dialog" aria-modal="true" aria-labelledby="att-drawer-h">
                <header class="fpms-drawer-head">
                    <div>
                        <h2 id="att-drawer-h" class="fpms-drawer-title">Notifications</h2>
                        <p class="fpms-drawer-sub">
                            @if (att.total()) {
                                {{ att.total() }} {{ att.total() === 1 ? 'thing needs' : 'things need' }} attention
                            } @else {
                                Nothing needs attention
                            }
                        </p>
                    </div>
                    <button type="button" class="fpms-dialog-close" (click)="att.hide()" aria-label="Close">
                        <span aria-hidden="true">&times;</span>
                    </button>
                </header>
                <div class="fpms-drawer-body">
                    <section aria-labelledby="att-h">
                        <h3 id="att-h" class="fpms-drawer-h">Needs attention</h3>
                        @if (!att.dash() && att.loading()) {
                            <p class="fpms-muted">Loading…</p>
                        } @else if (!att.dash() && att.failed()) {
                            <p class="fpms-muted">
                                Could not load what needs attention. Check the connection, then
                                <button type="button" class="fpms-button-link" (click)="att.refresh()">try again</button>.
                            </p>
                        } @else {
                            <div class="fpms-att-box">
                                @if (!att.total()) {
                                    <p class="fpms-att-none fpms-no-bottom">
                                        <i class="fas fa-check fpms-icon-gap" aria-hidden="true"></i>Nothing needs attention: no unresolved water-quality alerts, no
                                        high mortality in the last 7 days, nothing missed before today, and stock and documents are in order.
                                    </p>
                                } @else {
                                    @for (g of att.groups(); track g.key) {
                                        @if (g.rows.length) {
                                            <div class="fpms-att-group" [ngClass]="'grp-' + g.key">
                                                <button
                                                    type="button"
                                                    class="fpms-att-gh"
                                                    [attr.aria-expanded]="openGroup() === g.key"
                                                    [attr.aria-controls]="'att-' + g.key"
                                                    (click)="toggleGroup(g.key)">
                                                    <i class="fas fa-fw" [ngClass]="g.icon" aria-hidden="true"></i>
                                                    <span class="t">{{ g.title }}</span>
                                                    <span class="c">{{ g.rows.length }}<span class="sr-only"> {{ g.rows.length === 1 ? 'item' : 'items' }}</span></span>
                                                    <i class="fas fa-chevron-down fpms-att-chev" aria-hidden="true"></i>
                                                </button>
                                                @if (openGroup() === g.key) {
                                                    <ul class="fpms-att-list" [id]="'att-' + g.key" [attr.aria-label]="g.title">
                                                        @for (r of g.rows; track $index) {
                                                            <li>
                                                                <div class="what">
                                                                    <strong>{{ r.title }}</strong>
                                                                    @if (r.ownerOnly) { <span class="fpms-label fpms-label-secondary fpms-icon-gap">Owner</span> }
                                                                    <div class="where">
                                                                        @if (r.whereLink) { <a [routerLink]="r.whereLink">{{ r.where }}</a> } @else { {{ r.where }} }
                                                                        @if (r.since) { · {{ r.since }} }
                                                                    </div>
                                                                    @if (r.detail) { <div class="detail">{{ r.detail }}</div> }
                                                                </div>
                                                                <a class="fpms-button fpms-button-compact fpms-button-outline" [routerLink]="r.actionLink" [queryParams]="r.actionParams">{{ r.action }}</a>
                                                                @if (r.secondaryAction && r.secondaryLink) {
                                                                    <a class="fpms-button fpms-button-compact fpms-button-secondary" [routerLink]="r.secondaryLink" [queryParams]="r.secondaryParams">{{ r.secondaryAction }}</a>
                                                                }
                                                            </li>
                                                        }
                                                    </ul>
                                                } @else {
                                                    <p class="fpms-att-peek">{{ summary(g) }}</p>
                                                }
                                            </div>
                                        }
                                    }
                                }
                            </div>
                        }
                    </section>

                    <section aria-labelledby="notes-h">
                        <div class="fpms-drawer-h-row">
                            <h3 id="notes-h" class="fpms-drawer-h">Messages</h3>
                            @if (att.unread() > 0) {
                                <button type="button" class="fpms-button fpms-button-link fpms-button-compact" (click)="att.markAllRead()">Mark all as read</button>
                            }
                        </div>
                        <ul class="fpms-drawer-notes">
                            @for (n of att.notes(); track n.id) {
                                <li [class.is-unread]="!n.isRead">
                                    @if (!n.isRead) { <span class="sr-only">Unread: </span> }
                                    <div>{{ n.message }}</div>
                                    <div class="fpms-muted">{{ n.createdAtUtc | farmDateTime }}</div>
                                </li>
                            } @empty {
                                <li class="fpms-muted">No messages.</li>
                            }
                        </ul>
                    </section>
                </div>
            </aside>
        }
    `,
})
export class AttentionDrawerComponent {
    readonly att = inject(AttentionService);
    private readonly router = inject(Router);

    /** The group whose list is open: the one picked, else Act today when it has something. */
    private picked = signal<string | null | undefined>(undefined);
    readonly openGroup = computed(() => {
        const p = this.picked();
        const groups = this.att.groups();
        return p !== undefined ? p : groups[0]?.rows.length ? 'act' : (groups.find((g) => g.rows.length)?.key ?? null);
    });

    constructor() {
        // Following a link in the drawer closes it, so the page it opens is not hidden behind it.
        this.router.events.subscribe((e) => {
            if (e instanceof NavigationStart) {
                this.att.hide();
            }
        });
        // Focus moves into the drawer when it opens, for keyboard and screen-reader users.
        effect(() => {
            if (this.att.open()) {
                setTimeout(() => (document.querySelector('.fpms-drawer .fpms-dialog-close') as HTMLElement | null)?.focus());
            }
        });
    }

    @HostListener('document:keydown.escape')
    onEscape(): void {
        if (this.att.open()) {
            this.att.hide();
        }
    }

    toggleGroup(key: string): void {
        this.picked.set(this.openGroup() === key ? null : key);
    }

    /** One line under a group's count: its first item, and how many more. */
    summary(g: AttentionGroup): string {
        const first = g.rows[0];
        const what = first.where && !first.title.includes(first.where) ? `${first.where}: ${first.title}` : first.title;
        return g.rows.length > 1 ? `${what}, and ${g.rows.length - 1} more` : what;
    }
}
