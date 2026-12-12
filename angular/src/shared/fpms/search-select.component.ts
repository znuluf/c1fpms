import {
    ChangeDetectionStrategy,
    Component,
    ElementRef,
    Injector,
    OnDestroy,
    afterNextRender,
    computed,
    effect,
    forwardRef,
    inject,
    input,
    Pipe,
    PipeTransform,
    signal,
    viewChild,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

/** One choice of an `fpms-select` (DEC-224). */
export interface FpmsOption<T = any> {
    value: T;
    label: string;
    /** Extra words the search also matches, not shown (codes, contact names). */
    hint?: string;
    /** Heading the option is listed under, like an `<optgroup>`. */
    group?: string;
    disabled?: boolean;
}

interface Row {
    option: FpmsOption;
    /** Position among the shown options (the keyboard moves over these). */
    index: number;
}

let nextId = 0;

/** Letters without accents and in lower case, so "pinas" finds "Piñas". */
export function foldText(text: string | null | undefined): string {
    return (text ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

/** The options whose label, hint or group hold every word typed, in their order. */
export function filterOptions(options: readonly FpmsOption[], query: string): FpmsOption[] {
    const words = foldText(query).split(/\s+/).filter(Boolean);
    if (!words.length) {
        return [...options];
    }
    return options.filter((o) => {
        const text = foldText(`${o.label} ${o.hint ?? ''} ${o.group ?? ''}`);
        return words.every((w) => text.includes(w));
    });
}

function same(a: unknown, b: unknown): boolean {
    return a === b || (a == null && b == null);
}

/**
 * A dropdown for lists that grow with the farm's records (DEC-224): customers, ponds and batches, lots, harvests,
 * items, hatcheries, cycles, farms and addresses. From `searchMin` options up it has a search field that filters
 * the list as the person types. It works with `[(ngModel)]`, `name`, `required` and `[disabled]` like a `<select>`.
 *
 * The list is placed with `position: fixed` from the field's place on screen, so a scrolling table, a dialog or the
 * log drawer does not cut it off; it is measured against its own containing block, so a transformed ancestor
 * (the drawer's slide-in) does not move it.
 */
@Component({
    selector: 'fpms-select',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => SearchSelectComponent), multi: true }],
    host: {
        class: 'fpms-select',
        '[class.is-compact]': 'compact()',
        '[class.is-open]': 'open()',
        '[class.is-disabled]': 'disabled()',
        '(focusout)': 'onFocusOut($event)',
        '(keydown)': 'onKey($event)',
        '(keyup)': 'onKeyUp($event)',
    },
    template: `
        <button
            #trigger
            type="button"
            class="fpms-select-trigger"
            [id]="inputId() || null"
            role="combobox"
            aria-haspopup="listbox"
            [attr.aria-expanded]="open()"
            [attr.aria-controls]="open() ? listId : null"
            [attr.aria-label]="ariaLabel() || null"
            [attr.aria-describedby]="describedBy() || null"
            [attr.aria-activedescendant]="open() && !showSearch() ? activeId() : null"
            [attr.data-review-value]="selected()?.label ?? ''"
            [disabled]="disabled()"
            (click)="toggle()">
            <span class="fpms-select-value" [class.is-placeholder]="!selected()">
                {{ selected()?.label ?? placeholder() }}
            </span>
            <i class="fas fa-chevron-down fpms-select-caret" aria-hidden="true"></i>
        </button>
        @if (open()) {
            <div
                #pop
                class="fpms-select-pop"
                [class.is-up]="up()"
                (mousedown)="keepFocus($event)"
                (click)="$event.preventDefault()">
                @if (showSearch()) {
                    <div class="fpms-select-head">
                        <span class="fpms-picker-search">
                            <i class="fas fa-search" aria-hidden="true"></i>
                            <input
                                #search
                                type="search"
                                class="fpms-select-search"
                                [value]="query()"
                                (input)="setQuery($any($event.target).value)"
                                [attr.aria-label]="'Search ' + (ariaLabel() || placeholder() || 'the list')"
                                [attr.aria-controls]="listId"
                                [attr.aria-activedescendant]="activeId()"
                                aria-autocomplete="list"
                                autocomplete="off"
                                spellcheck="false"
                                placeholder="Type to search" />
                        </span>
                    </div>
                }
                <div class="fpms-select-list" role="listbox" [id]="listId" [attr.aria-label]="ariaLabel() || null">
                    @for (g of groups(); track g.label) {
                        @if (g.label) {
                            <div class="fpms-select-group" role="presentation">{{ g.label }}</div>
                        }
                        @for (r of g.rows; track r.index) {
                            <div
                                class="fpms-select-option"
                                role="option"
                                [id]="listId + '-' + r.index"
                                [class.is-active]="r.index === active()"
                                [class.is-selected]="isSelected(r.option)"
                                [attr.aria-selected]="isSelected(r.option)"
                                [attr.aria-disabled]="r.option.disabled || null"
                                (mousemove)="hover(r)"
                                (click)="choose(r.option)">
                                <span class="fpms-select-option-label">{{ r.option.label }}</span>
                                @if (isSelected(r.option)) {
                                    <i class="fas fa-check fpms-select-check" aria-hidden="true"></i>
                                }
                            </div>
                        }
                    } @empty {
                        <div class="fpms-select-none" role="status">
                            @if (query()) {
                                No match for “{{ query() }}”.
                                <button
                                    type="button"
                                    class="fpms-button-link p-0 align-baseline"
                                    (click)="setQuery(''); focusSearch()">
                                    Clear
                                </button>
                            } @else {
                                Nothing to choose yet.
                            }
                        </div>
                    }
                </div>
            </div>
        }
    `,
})
export class SearchSelectComponent implements ControlValueAccessor, OnDestroy {
    readonly options = input<readonly FpmsOption[] | null | undefined>([]);
    readonly placeholder = input<string>('Choose');
    /** The trigger's id, so `<label for>` names it. */
    readonly inputId = input<string | null | undefined>(null);
    readonly ariaLabel = input<string | null | undefined>(null);
    /** The id of the field's hint, read out with the trigger. */
    readonly describedBy = input<string | null | undefined>(null);
    /** The smaller height for table cells and filter bars. */
    readonly compact = input<boolean>(false);
    /** The search field shows from this many options up. */
    readonly searchMin = input<number>(8);

    readonly listId = `fpms-select-${++nextId}`;
    readonly open = signal(false);
    readonly up = signal(false);
    readonly query = signal('');
    readonly active = signal(-1);
    readonly disabled = signal(false);
    private readonly value = signal<unknown>(undefined);

    private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
    private readonly injector = inject(Injector);
    private readonly trigger = viewChild.required<ElementRef<HTMLButtonElement>>('trigger');
    private readonly pop = viewChild<ElementRef<HTMLElement>>('pop');
    private readonly search = viewChild<ElementRef<HTMLInputElement>>('search');

    private onChange: (v: unknown) => void = () => {};
    private onTouched: () => void = () => {};

    readonly all = computed(() => this.options() ?? []);
    readonly showSearch = computed(() => this.all().length >= this.searchMin());
    readonly shown = computed(() => filterOptions(this.all(), this.query()));
    readonly selected = computed(() => this.all().find((o) => same(o.value, this.value())) ?? null);
    readonly activeId = computed(() => (this.active() >= 0 ? `${this.listId}-${this.active()}` : null));
    readonly groups = computed(() => {
        const out: { label: string; rows: Row[] }[] = [];
        this.shown().forEach((option, index) => {
            const label = option.group ?? '';
            let g = out.find((x) => x.label === label);
            if (!g) {
                g = { label, rows: [] };
                out.push(g);
            }
            g.rows.push({ option, index });
        });
        // Shown in group order, so number the rows again as they appear.
        let i = 0;
        for (const g of out) {
            for (const r of g.rows) {
                r.index = i++;
            }
        }
        return out;
    });
    /** The options as listed (group by group), for the keyboard. */
    private readonly listed = computed(() => this.groups().flatMap((g) => g.rows.map((r) => r.option)));

    private readonly onOutside = (e: Event) => {
        if (!this.host.nativeElement.contains(e.target as Node)) {
            this.close(false);
        }
    };
    private readonly onMove = () => this.place();

    constructor() {
        // The highlighted option stays in view while the keyboard moves.
        effect(() => {
            const id = this.activeId();
            if (id && this.open()) {
                afterNextRender(() => document.getElementById(id)?.scrollIntoView({ block: 'nearest' }), {
                    injector: this.injector,
                });
            }
        });
    }

    // ControlValueAccessor
    writeValue(v: unknown): void {
        this.value.set(v);
    }
    registerOnChange(fn: (v: unknown) => void): void {
        this.onChange = fn;
    }
    registerOnTouched(fn: () => void): void {
        this.onTouched = fn;
    }
    setDisabledState(isDisabled: boolean): void {
        this.disabled.set(isDisabled);
        if (isDisabled) {
            this.close(false);
        }
    }

    isSelected(o: FpmsOption): boolean {
        return same(o.value, this.value());
    }

    toggle(): void {
        if (this.open()) {
            this.close(true);
        } else {
            this.show('');
        }
    }

    show(query: string): void {
        if (this.disabled() || this.open()) {
            return;
        }
        this.query.set(this.showSearch() ? query : '');
        this.open.set(true);
        this.activateSelected();
        document.addEventListener('pointerdown', this.onOutside, true);
        window.addEventListener('scroll', this.onMove, true);
        window.addEventListener('resize', this.onMove);
        afterNextRender(
            () => {
                this.place();
                this.focusSearch();
            },
            { injector: this.injector }
        );
    }

    close(refocus: boolean): void {
        if (!this.open()) {
            return;
        }
        this.open.set(false);
        this.query.set('');
        this.active.set(-1);
        this.removeListeners();
        if (refocus) {
            this.trigger().nativeElement.focus({ preventScroll: true });
        }
    }

    choose(o: FpmsOption): void {
        if (o.disabled) {
            return;
        }
        const changed = !same(o.value, this.value());
        this.value.set(o.value);
        if (changed) {
            this.onChange(o.value);
        }
        this.onTouched();
        this.close(true);
    }

    setQuery(q: string): void {
        this.query.set(q);
        this.active.set(this.firstEnabled(0, 1));
    }

    focusSearch(): void {
        this.search()?.nativeElement.focus({ preventScroll: true });
    }

    hover(r: Row): void {
        if (!r.option.disabled) {
            this.active.set(r.index);
        }
    }

    /** A press in the list must not take the focus from the search field or the trigger. */
    keepFocus(e: MouseEvent): void {
        if (e.target !== this.search()?.nativeElement) {
            e.preventDefault();
        }
    }

    onFocusOut(e: FocusEvent): void {
        const next = e.relatedTarget as Node | null;
        if (next && this.host.nativeElement.contains(next)) {
            return;
        }
        this.onTouched();
        this.close(false);
    }

    onKey(e: KeyboardEvent): void {
        if (this.disabled()) {
            return;
        }
        const inSearch = e.target === this.search()?.nativeElement;
        if (!this.open()) {
            // Enter opens through the button's own click.
            if (['ArrowDown', 'ArrowUp', ' '].includes(e.key)) {
                e.preventDefault();
                this.show('');
            } else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey && e.key !== ' ') {
                e.preventDefault();
                if (this.showSearch()) {
                    this.show(e.key);
                    this.active.set(this.firstEnabled(0, 1));
                } else {
                    this.jumpTo(e.key);
                }
            }
            return;
        }
        const list = this.listed();
        switch (e.key) {
            case 'ArrowDown':
                e.preventDefault();
                this.active.set(this.firstEnabled(this.active() + 1, 1, this.active()));
                break;
            case 'ArrowUp':
                e.preventDefault();
                this.active.set(
                    this.firstEnabled(this.active() < 0 ? list.length - 1 : this.active() - 1, -1, this.active())
                );
                break;
            case 'Home':
            case 'End':
                if (!inSearch) {
                    e.preventDefault();
                    this.active.set(
                        e.key === 'Home' ? this.firstEnabled(0, 1) : this.firstEnabled(list.length - 1, -1)
                    );
                }
                break;
            case 'PageDown':
            case 'PageUp':
                e.preventDefault();
                this.active.set(
                    this.firstEnabled(
                        Math.max(0, Math.min(list.length - 1, this.active() + (e.key === 'PageDown' ? 8 : -8))),
                        e.key === 'PageDown' ? 1 : -1,
                        this.active()
                    )
                );
                break;
            case ' ':
                if (inSearch) {
                    break;
                }
                e.preventDefault();
                if (this.active() >= 0 && list[this.active()]) {
                    this.choose(list[this.active()]);
                }
                break;
            case 'Enter':
                e.preventDefault();
                if (this.active() >= 0 && list[this.active()]) {
                    this.choose(list[this.active()]);
                }
                break;
            case 'Escape':
                e.preventDefault();
                e.stopPropagation();
                this.close(true);
                break;
            case 'Tab':
                this.close(false);
                break;
            default:
                if (!inSearch && !this.showSearch() && e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
                    this.jumpTo(e.key);
                }
        }
    }

    /** Space is handled on keydown; its keyup must not click the trigger again. */
    onKeyUp(e: KeyboardEvent): void {
        if (e.key === ' ' && e.target === this.trigger().nativeElement) {
            e.preventDefault();
        }
    }

    ngOnDestroy(): void {
        this.removeListeners();
    }

    /** Without a search field, a letter moves to the next option starting with it, as a `<select>` does. */
    private jumpTo(letter: string): void {
        const list = this.listed();
        const l = foldText(letter);
        const from = this.open() ? this.active() : list.findIndex((o) => this.isSelected(o));
        for (let k = 1; k <= list.length; k++) {
            const i = (from + k + list.length) % list.length;
            if (!list[i].disabled && foldText(list[i].label).startsWith(l)) {
                if (this.open()) {
                    this.active.set(i);
                } else {
                    this.choose(list[i]);
                }
                return;
            }
        }
    }

    private activateSelected(): void {
        const list = this.listed();
        const i = list.findIndex((o) => this.isSelected(o));
        this.active.set(i >= 0 ? i : this.firstEnabled(0, 1));
    }

    /** The first option that can be chosen from `start` in `step` direction, or `fallback`. */
    private firstEnabled(start: number, step: 1 | -1, fallback = -1): number {
        const list = this.listed();
        for (let i = start; i >= 0 && i < list.length; i += step) {
            if (!list[i].disabled) {
                return i;
            }
        }
        return fallback;
    }

    private removeListeners(): void {
        document.removeEventListener('pointerdown', this.onOutside, true);
        window.removeEventListener('scroll', this.onMove, true);
        window.removeEventListener('resize', this.onMove);
    }

    /** Puts the list under the field, or above it when there is more room there. */
    private place(): void {
        const pop = this.pop()?.nativeElement;
        if (!pop) {
            return;
        }
        const t = this.trigger().nativeElement.getBoundingClientRect();
        const vw = document.documentElement.clientWidth;
        const vh = window.innerHeight;
        // Where (0, 0) of a fixed box is: not the viewport's corner under a transformed ancestor.
        pop.style.left = '0px';
        pop.style.top = '0px';
        const origin = pop.getBoundingClientRect();
        const width = Math.min(Math.max(t.width, 240), vw - 16);
        const below = vh - t.bottom - 8;
        const above = t.top - 8;
        const up = below < 240 && above > below;
        pop.style.width = `${width}px`;
        pop.style.maxHeight = `${Math.max(140, Math.min(360, (up ? above : below) - 4))}px`;
        const h = pop.offsetHeight;
        const left = Math.min(Math.max(8, t.left), vw - width - 8);
        const top = up ? t.top - h - 4 : t.bottom + 4;
        pop.style.left = `${left - origin.left}px`;
        pop.style.top = `${top - origin.top}px`;
        pop.style.visibility = 'visible';
        this.up.set(up);
    }
}

type Pick<T> = string | ((row: T) => any);

/** A list of plain names or numbers is its own values and labels. */
function read<T>(row: T, pick: Pick<T>): any {
    if (row === null || typeof row !== 'object') {
        return typeof pick === 'function' ? pick(row) : row;
    }
    return typeof pick === 'function' ? pick(row) : (row as any)?.[pick];
}

/** How `options` turns records into choices. Every field is optional. */
export interface OptionsSpec<T = any> {
    /** The value of a choice: a field name or a function (default `id`). */
    value?: Pick<T>;
    hint?: (row: T) => string | null | undefined;
    group?: (row: T) => string | null | undefined;
    disabled?: (row: T) => boolean;
    /** Choices listed first, such as "All customers" or "Not decided". */
    lead?: FpmsOption[];
    /** Choices listed last, such as "Custom for this sale" or "No one named". */
    tail?: FpmsOption[];
    /** Only the records for which it returns true become choices (pass what it reads as a `deps` argument). */
    when?: (row: T) => boolean;
}

/**
 * Records to `fpms-select` choices, worked out again only when the list itself changes:
 * `[options]="customers | options: 'name'"` or `[options]="batches | options: batchLabel : { lead: [{ value: null, label: 'All ponds' }] }"`.
 */
@Pipe({ name: 'options', standalone: true })
export class OptionsPipe implements PipeTransform {
    /** `deps`: other values the choices depend on (such as the record being edited); a change works them out again. */
    transform<T>(
        list: readonly T[] | null | undefined,
        label: Pick<T>,
        spec?: OptionsSpec<T>,
        ...deps: unknown[]
    ): FpmsOption[] {
        void deps;
        const rows = (list ?? []).filter((r) => !spec?.when || spec.when(r)).map((r) => ({
            value: read(r, spec?.value ?? 'id'),
            label: String(read(r, label) ?? ''),
            hint: spec?.hint?.(r) ?? undefined,
            group: spec?.group?.(r) ?? undefined,
            disabled: spec?.disabled?.(r) || undefined,
        }));
        return [...(spec?.lead ?? []), ...rows, ...(spec?.tail ?? [])];
    }
}

/** Lot groups (`{ label, lots: [{ lotId, label }] }`, as `<optgroup>`s listed them) to `fpms-select` choices. */
@Pipe({ name: 'groupOptions', standalone: true })
export class GroupOptionsPipe implements PipeTransform {
    transform(groups: readonly { label: string; lots: readonly any[] }[] | null | undefined): FpmsOption[] {
        return (groups ?? []).flatMap((g) =>
            g.lots.map((o) => ({
                value: o.lotId,
                label: String(o.label ?? ''),
                group: g.label,
                hint: o.lotCode ?? o.itemName ?? undefined,
            }))
        );
    }
}
