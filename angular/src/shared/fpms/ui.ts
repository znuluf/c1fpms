import { SectionNav } from '@shared/layout/section-nav.service';
import { CardSortDirective, PagerComponent, SortHeaderComponent } from './pager';
export { CardSortDirective, PagerComponent, SortHeaderComponent, PagerState } from './pager';
import { ChangeDetectionStrategy, Component, ElementRef, EventEmitter, HostListener, Input, OnDestroy, Output, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { FormsModule, NgForm } from '@angular/forms';
import { OptionsPipe, SearchSelectComponent } from './search-select.component';
import { NavHistory, formatBackLabel, labelForUrl } from './nav-history';
import { toneFor } from './labels';

/** Status shown as text plus color (UI brief: never color alone). */
@Component({
    selector: 'fpms-badge',
    standalone: true,
    template: `
        <span class="badge fpms-badge badge-{{ tone || toneOf(text) }}">{{ text }}</span>
    `,
})
export class StatusBadgeComponent {
    @Input() text = '';
    @Input() tone?: string;

    toneOf(label: string): string {
        return toneFor(label);
    }
}

@Component({
    selector: 'fpms-page-header',
    standalone: true,
    imports: [RouterLink],
    template: `
        <section class="content-header fpms-page-header no-print">
            <div class="container-fluid" [class.fpms-narrow]="narrow">
                <div class="d-flex flex-wrap align-items-center justify-content-between">
                    <div class="mb-2">
                        @if (backLink) {
                            @if (previous(); as prev) {
                                <a
                                    [href]="prev"
                                    (click)="goBack($event, prev)"
                                    class="fpms-back-link">
                                    <i class="fas fa-arrow-left" aria-hidden="true"></i>
                                    <span>{{ backText(prev) }}</span>
                                </a>
                            } @else {
                                <a [routerLink]="backLink" [queryParams]="backQueryParams" class="fpms-back-link">
                                    <i class="fas fa-arrow-left" aria-hidden="true"></i>
                                    <span>{{ backText() }}</span>
                                </a>
                            }
                        }
                        <h1 class="m-0" [class.sr-only]="repeatsTab()">{{ title }}</h1>
                        @if (subtitle) {
                            <div class="text-muted">{{ subtitle }}</div>
                        }
                    </div>
                    <div class="mb-2 fpms-actions"><ng-content></ng-content></div>
                </div>
            </div>
        </section>
    `,
})
export class PageHeaderComponent {
    @Input() title = '';
    @Input() subtitle?: string;
    @Input() backLink?: string | any[];
    @Input() backQueryParams?: Record<string, any>;
    @Input() backLabel = 'Back';
    /** Match the page's narrow content width (see .fpms-narrow). */
    @Input() narrow = false;

    private history = inject(NavHistory);
    private router = inject(Router);
    private sectionNav = inject(SectionNav);

    /**
     * True when the tab bar is showing and the open tab already names this page (DEC-85 step 7): the heading is then kept
     * for screen readers and the browser outline but not drawn a second time.
     */
    repeatsTab(): boolean {
        return !this.backLink && this.sectionNav.barVisible() && !!this.title && this.title.trim() === this.sectionNav.activeLabel();
    }

    /** The fixed parent as a URL (without a query string), for comparing with the page the user came from. */
    parentUrl(): string {
        return this.router.serializeUrl(
            this.router.createUrlTree(Array.isArray(this.backLink) ? this.backLink : [this.backLink ?? ''])
        );
    }

    isParent(url: string): boolean {
        return url.split(/[?#]/)[0] === this.parentUrl();
    }

    /**
     * Where the user came from, when that is a page worth returning to. The dashboard is not: a record opened from a
     * dashboard tile goes Back to its own list (the fixed parent), not to the dashboard.
     */
    previous(): string | null {
        const prev = this.history.previous();
        return prev && prev.split(/[?#]/)[0] === '/app/overview' ? null : prev;
    }

    backText(prevUrl?: string): string {
        if (prevUrl) {
            const target = this.isParent(prevUrl) ? this.backLabel : labelForUrl(prevUrl) || this.backLabel;
            return formatBackLabel(target);
        }
        return formatBackLabel(this.backLabel);
    }

    goBack(event: Event, url: string): void {
        event.preventDefault();
        // DEC-232: Back to the page this one was opened from steps back in the browser too.
        void this.history.returnTo(url, false);
    }
}

@Component({
    selector: 'fpms-empty',
    standalone: true,
    template: `
        <div class="fpms-empty text-center text-muted py-4">
            <i class="{{ icon }} fa-2x mb-2 d-block" aria-hidden="true"></i>
            <div class="mb-2">{{ text }}</div>
            <ng-content></ng-content>
        </div>
    `,
})
export class EmptyStateComponent {
    @Input() text = 'Nothing here yet.';
    @Input() icon = 'far fa-folder-open';
}

/** Non-blocking warnings returned by the API (out-of-range readings, stock shortfalls, compliance gaps). */
@Component({
    selector: 'fpms-warnings',
    standalone: true,
    template: `
        @if (warnings?.length) {
            <div class="alert alert-warning fpms-warning" role="status">
                <i class="fas fa-exclamation-triangle mr-1" aria-hidden="true"></i>
                <strong>
                    {{ warnings.length === 1 ? 'Saved with a warning' : 'Saved with ' + warnings.length + ' warnings' }}
                </strong>
                <ul class="mb-0 mt-1 pl-3">
                    @for (w of warnings; track $index) {
                        <li>{{ w.message }}</li>
                    }
                </ul>
                @if (kept()) {
                    <p class="mb-0 mt-1">It stays on the entry as <strong>Check this entry</strong>, and in Needs attention, until it is corrected, confirmed right or voided.</p>
                }
            </div>
        }
    `,
})
export class WarningsComponent {
    @Input() warnings: { kind: string; message: string }[] = [];

    /** DEC-188: these kinds are kept as a flag on the entry (EntryFlags.CheckedKinds on the server). */
    static readonly KEPT = new Set(['Growth', 'MortalityCount', 'Feeding', 'DeadAtHarvest', 'CustomerWeight', 'Price', 'CrateTally', 'BoxTally']);

    kept(): boolean {
        return (this.warnings ?? []).some((w) => WarningsComponent.KEPT.has(w.kind));
    }
}

@Component({
    selector: 'fpms-loading',
    standalone: true,
    template: `
        <div class="text-center text-muted py-4 fpms-loading" role="status" aria-live="polite">
            <i class="fas fa-spinner fa-spin mr-2" aria-hidden="true"></i>
            Loading…
        </div>
    `,
})
export class LoadingComponent {}

/**
 * Explains a disabled save button: shown next to it while the form is invalid, with a link that
 * highlights the fields that need attention and moves focus to the first one.
 */
@Component({
    selector: 'fpms-form-hint',
    standalone: true,
    template: `
        @if (form?.invalid) {
            <span class="fpms-form-hint" role="status">
                <i class="fas fa-info-circle mr-1" aria-hidden="true"></i>
                Some required fields are empty or not valid.
                <button type="button" class="fpms-button-link fpms-form-hint-link p-0 align-baseline" (click)="show()">
                    Show them
                </button>
            </span>
        }
    `,
})
export class FormHintComponent {
    @Input({ required: true }) form!: NgForm | null;

    show(): void {
        this.form?.form.markAllAsTouched();
        setTimeout(() =>
            (
                document.querySelector(
                    'form .form-control.ng-invalid, form .custom-select.ng-invalid, form .fpms-select.ng-invalid .fpms-select-trigger'
                ) as HTMLElement | null
            )?.focus()
        );
    }
}

/**
 * "More" menu for page-header actions that are rare or drastic (close, reopen, declare failure, export).
 * Built on <details>, so it works with keyboard and screen readers without extra libraries.
 * Put <button class="dropdown-item"> or <a class="dropdown-item"> children inside.
 */
@Component({
    selector: 'fpms-more',
    standalone: true,
    template: `
        <details class="fpms-more" #d>
            <summary class="fpms-button fpms-button-secondary">
                {{ label }}
                <i class="fas fa-chevron-down ml-2" aria-hidden="true"></i>
            </summary>
            <div class="fpms-more-menu" role="menu"><ng-content></ng-content></div>
        </details>
    `,
})
export class MoreMenuComponent {
    @Input() label = 'More';
    private host = inject(ElementRef<HTMLElement>);

    private close(): void {
        const d = this.host.nativeElement.querySelector('details');
        if (d?.open) {
            d.open = false;
        }
    }

    @HostListener('document:click', ['$event'])
    onDocumentClick(e: Event): void {
        const target = e.target as HTMLElement;
        if (!this.host.nativeElement.contains(target) || target.closest('.fpms-more-menu .dropdown-item, .fpms-more-menu .fpms-dropdown-item')) {
            this.close();
        }
    }

    @HostListener('keydown.escape')
    onEscape(): void {
        this.close();
        (this.host.nativeElement.querySelector('summary') as HTMLElement | null)?.focus();
    }
}

/**
 * The "⋯" button for the less-used fields of a table cell (DEC-96): Not fed reasons, time, a second lot, notes,
 * Correct and Void. The fields are projected into a small panel next to the button. Built on <details>, like fpms-more;
 * a click inside the panel keeps it open, a click elsewhere, Escape, scrolling or resizing closes it. The panel is
 * placed against the window when it opens, so a table's scroll box cannot clip it; it opens upward when there is no
 * room below and toward the left near the right edge.
 * <fpms-cell-more label="More for CP-01 feeding 1"> ...fields... </fpms-cell-more>
 */
@Component({
    selector: 'fpms-cell-more',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <details class="fpms-cell-more" [class.is-set]="hasValues" (toggle)="placed($event)">
            <summary [attr.aria-label]="label + (hasValues ? ', has entries' : '')" [title]="label">
                <i class="fas fa-ellipsis-h" aria-hidden="true"></i>
            </summary>
            <div class="fpms-pop" role="group" [attr.aria-label]="label"><ng-content></ng-content></div>
        </details>
    `,
})
export class CellMoreComponent implements OnDestroy {
    /** Names the button for screen readers, e.g. "More for CP-01 feeding 1". */
    @Input({ required: true }) label = '';
    /** Shows a small mark on the button when the folded fields hold something, so nothing is hidden silently. */
    @Input() hasValues = false;
    private host = inject(ElementRef<HTMLElement>);

    private details(): HTMLDetailsElement | null {
        return this.host.nativeElement.querySelector('details');
    }

    close(): void {
        const d = this.details();
        if (d?.open) {
            d.open = false;
        }
    }

    /** Places the open panel beside its button, inside the window. */
    placed(e: Event): void {
        const d = e.target as HTMLDetailsElement;
        if (!d.open) {
            return;
        }
        const button = d.querySelector('summary')!.getBoundingClientRect();
        const pop = d.querySelector('.fpms-pop') as HTMLElement;
        const width = Math.min(288, window.innerWidth - 16);
        const height = pop.offsetHeight;
        const left = Math.max(8, Math.min(button.left, window.innerWidth - width - 8));
        const below = button.bottom + 4;
        const top = below + height > window.innerHeight - 8 && button.top - height - 4 > 8 ? button.top - height - 4 : below;
        pop.style.left = left + 'px';
        pop.style.top = top + 'px';
        pop.style.width = width + 'px';
        (pop.querySelector('input, select, button') as HTMLElement | null)?.focus({ preventScroll: true });
    }

    @HostListener('document:click', ['$event'])
    onDocumentClick(e: Event): void {
        if (!this.host.nativeElement.contains(e.target as Node)) {
            this.close();
        }
    }

    @HostListener('window:resize')
    onResize(): void {
        this.close();
    }

    /** Scrolling the page, the table or a dialog moves the button away, so the panel closes; scrolling inside it is fine. */
    private readonly onScroll = (e: Event): void => {
        const d = this.details();
        if (d?.open && !(e.target instanceof Node && d.querySelector('.fpms-pop')?.contains(e.target))) {
            this.close();
        }
    };

    constructor() {
        document.addEventListener('scroll', this.onScroll, true);
    }

    ngOnDestroy(): void {
        document.removeEventListener('scroll', this.onScroll, true);
    }

    @HostListener('keydown.escape')
    onEscape(): void {
        this.close();
        (this.host.nativeElement.querySelector('summary') as HTMLElement | null)?.focus();
    }
}

export interface ToolbarChip {
    value: unknown;
    label: string;
    count: number | null;
}

/**
 * The standard list toolbar: a search box, optional extra controls (projected), the result count, and a row of status
 * chips with counts. The search waits for a short pause in typing before it asks the list to reload.
 * <fpms-list-toolbar placeholder="Search..." [search]="q" (searchChange)="..." [chips]="chips" [chip]="status" (chipChange)="...">
 */
@Component({
    selector: 'fpms-list-toolbar',
    standalone: true,
    imports: [FormsModule, SearchSelectComponent, OptionsPipe],
    template: `
        <!-- One row: search, then the filter when it is a dropdown, then the count at the right (DEC-155). -->
        <div class="fpms-lt">
            <label class="fpms-lt-search">
                <i class="fas fa-search" aria-hidden="true"></i>
                <input
                    type="text"
                    [attr.aria-label]="placeholder"
                    [placeholder]="placeholder"
                    [ngModel]="search"
                    (ngModelChange)="typed($event)" />
            </label>
            @if (chips.length > maxChips) {
                <label class="fpms-filter fpms-lt-select">
                    <span class="sr-only">Filter</span>
                    <fpms-select ariaLabel="Filter" [compact]="true" [ngModel]="chip" (ngModelChange)="chipChange.emit($event)" [options]="chips | options: chipLabel : { value: 'value' } : chipCounts" />
                </label>
                @if (chip !== chips[0].value) {
                    <button type="button" class="fpms-button fpms-button-link fpms-button-compact" (click)="chipChange.emit(chips[0].value)">Clear filter</button>
                }
            }
            <ng-content></ng-content>
            <span class="fpms-lt-count" role="status">{{ resultText }}</span>
        </div>
        @if (chips.length && chips.length <= maxChips) {
            <div class="fpms-lt-chips">
                @for (c of chips; track c.label) {
                    <button type="button" class="fpms-lt-chip" [attr.aria-pressed]="c.value === chip" (click)="chipChange.emit(c.value)">
                        {{ c.label }}
                        @if (c.count !== null) {
                            <span class="fpms-lt-chip-count">{{ fmt(c.count) }}</span>
                        }
                    </button>
                }
            </div>
        }
    `,
    // Styles: .fpms-lt in pages/_shared.less (DEC-155).
})
export class ListToolbarComponent implements OnDestroy {
    @Input() placeholder = 'Search';
    @Input() search = '';
    @Input() resultText = '';
    @Input() chips: ToolbarChip[] = [];
    @Input() chip: unknown = null;

    /** Up to this many options (including "All") show as chips; more become a dropdown. */
    @Input() maxChips = 5;
    @Output() searchChange = new EventEmitter<string>();
    @Output() chipChange = new EventEmitter<unknown>();

    private timer: ReturnType<typeof setTimeout> | null = null;

    /** The filter as a dropdown (DEC-241): "Unpaid (12)". */
    readonly chipLabel = (c: ToolbarChip): string => c.label + (c.count !== null && c.count !== undefined ? ` (${this.fmt(c.count)})` : '');
    /** The counts, so the dropdown's labels follow them when the chips change in place. */
    get chipCounts(): string {
        return this.chips.map((c) => c.count).join();
    }

    fmt(n: number): string {
        return n.toLocaleString('en-PH');
    }

    typed(value: string): void {
        if (this.timer) {
            clearTimeout(this.timer);
        }
        this.timer = setTimeout(() => this.searchChange.emit((value ?? '').trim()), 300);
    }

    ngOnDestroy(): void {
        if (this.timer) {
            clearTimeout(this.timer);
        }
    }
}

export const FPMS_UI = [
    StatusBadgeComponent,
    PageHeaderComponent,
    EmptyStateComponent,
    WarningsComponent,
    LoadingComponent,
    PagerComponent,
    SortHeaderComponent,
    CardSortDirective,
    FormHintComponent,
    MoreMenuComponent,
    CellMoreComponent,
    ListToolbarComponent,
];
