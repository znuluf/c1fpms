import {
    AfterViewInit,
    ChangeDetectionStrategy,
    Component,
    Directive,
    ElementRef,
    Injectable,
    Input,
    OnDestroy,
    computed,
    effect,
    inject,
    signal,
    viewChild,
} from '@angular/core';
import { NgForm } from '@angular/forms';
import { Subscription } from 'rxjs';
import { FarmTime } from './farm-time';

/**
 * Feedback when saving (DEC-116): a review before a save, change or removal, and a short "Saved" note after it.
 * One service, two hosts placed once in the app shell, and a directive for forms. Pages reach it through FpmsPage
 * (confirm, notifySaved) or by putting fpmsReview on a <form>.
 */

/** One line of a review: a field and its value, or its old and new value. */
export interface ReviewRow {
    label: string;
    before?: string;
    after: string;
    /** A warning the form showed for this field ("Out of range (4–9 mg/L)"). */
    note?: string;
    /** The part of the form it is in (its panel title), so the review reads in the same sections (DEC-194). */
    section?: string;
}

/** A key figure shown above the rows (total kg, ABW), supplied by the page (DEC-194). */
export interface ReviewFigure {
    label: string;
    value: string;
}

/** A list the page shows as a table in the review, one row per thing on the record (a receipt's items, DEC-255). */
export interface ReviewTable {
    title: string;
    /** Column titles; end aligns numbers to the right and keeps them on one line, as nowrap does for a date. */
    columns: { label: string; end?: boolean; nowrap?: boolean }[];
    /** One array of cell texts per row, in column order; the first cell names the row. */
    rows: string[][];
    /** A last row that sums the table ("Receipt total"). */
    foot?: string[];
}

export interface ReviewRequest {
    title: string;
    /** A sentence above the rows: what happens, what it affects. */
    message?: string;
    rows?: ReviewRow[];
    /** Changed fields beyond the ones listed. */
    moreCount?: number;
    /** The record's key figures, shown first (DEC-194). */
    figures?: ReviewFigure[];
    /** Lists shown as tables after the rows (DEC-255). */
    tables?: ReviewTable[];
    /** The button that goes ahead, in the same words as the action ("Save delivery", "Archive"). */
    confirmText: string;
    cancelText?: string;
    /** A removal or anything that cannot be undone from this screen: the button is red. */
    danger?: boolean;
}

export interface Toast {
    id: number;
    text: string;
    detail?: string;
    tone: 'success' | 'info';
    actionText?: string;
    action?: () => unknown;
}

/** Whether new records are reviewed too, or only changes and removals. Kept per device (My account). */
export type ReviewMode = 'all' | 'changes';
const REVIEW_KEY = 'fpms.review';

export function savedReviewMode(): ReviewMode {
    try {
        return localStorage.getItem(REVIEW_KEY) === 'changes' ? 'changes' : 'all';
    } catch {
        return 'all';
    }
}

export function saveReviewMode(mode: ReviewMode): void {
    try {
        localStorage.setItem(REVIEW_KEY, mode);
    } catch {
        // Storage can be blocked; the choice then lasts until the page is reloaded.
    }
}

@Injectable({ providedIn: 'root' })
export class FeedbackService {
    readonly review$ = signal<(ReviewRequest & { resolve: (ok: boolean) => void }) | null>(null);
    readonly toasts = signal<Toast[]>([]);
    reviewMode: ReviewMode = savedReviewMode();
    /** What the last reviewed form saved, as shown in its review; a page can show it again after saving. */
    lastRows: ReviewRow[] = [];
    private next = 1;

    /** Shows the review; true when the person goes ahead. A second request while one is open declines the first. */
    review(request: ReviewRequest): Promise<boolean> {
        this.review$()?.resolve(false);
        return new Promise((resolve) => this.review$.set({ ...request, resolve }));
    }

    close(ok: boolean): void {
        const r = this.review$();
        this.review$.set(null);
        r?.resolve(ok);
    }

    /** A short note in the corner. With an action (Undo) it stays longer. */
    toast(t: Omit<Toast, 'id' | 'tone'> & { tone?: Toast['tone'] }): void {
        const toast: Toast = { tone: 'success', ...t, id: this.next++ };
        this.toasts.set([...this.toasts(), toast].slice(-3));
        setTimeout(() => this.dismiss(toast.id), toast.action ? 10000 : 6000);
    }

    dismiss(id: number): void {
        this.toasts.set(this.toasts().filter((t) => t.id !== id));
    }
}

/** The review dialog. Placed once in the app shell. */
@Component({
    selector: 'fpms-review-host',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        @if (fb.review$(); as r) {
            <div class="fpms-dialog-backdrop fpms-review-backdrop" (click)="fb.close(false)">
                <div
                    class="fpms-dialog fpms-dialog-sm fpms-review"
                    [class.fpms-review-danger]="r.danger"
                    [class.fpms-review-wide]="r.tables?.length"
                    role="alertdialog"
                    aria-modal="true"
                    aria-labelledby="fpms-review-h"
                    [attr.aria-describedby]="r.message ? 'fpms-review-m' : null"
                    (click)="$event.stopPropagation()"
                    (keydown.escape)="fb.close(false)">
                    <div class="fpms-dialog-head">
                        <div class="fpms-review-head">
                            <h2 id="fpms-review-h">
                                @if (r.danger) { <i class="fas fa-exclamation-triangle fpms-icon-gap" aria-hidden="true"></i> }
                                {{ r.title }}
                            </h2>
                            @if (r.message) { <p id="fpms-review-m" class="fpms-review-message">{{ r.message }}</p> }
                        </div>
                    </div>
                    <div class="fpms-dialog-body">
                        @if (r.figures?.length) {
                            <dl class="fpms-review-figures">
                                @for (f of r.figures; track f.label) {
                                    <div><dt>{{ f.label }}</dt><dd>{{ f.value }}</dd></div>
                                }
                            </dl>
                        }
                        @let warned = warnings();
                        @if (warned.length) {
                            <div class="fpms-review-warn" role="note">
                                <i class="fas fa-exclamation-triangle" aria-hidden="true"></i>
                                <div>
                                    <strong>{{ warned.length === 1 ? 'Check this before saving' : 'Check these ' + warned.length + ' before saving' }}</strong>
                                    <ul>
                                        @for (w of warned; track $index) { <li>{{ w.label }}: {{ w.note }}</li> }
                                    </ul>
                                </div>
                            </div>
                        }
                        @for (g of groups(); track $index) {
                            <section class="fpms-review-group">
                                @if (g.title) { <h3 class="fpms-review-group-title">{{ g.title }}</h3> }
                                <dl class="fpms-review-rows">
                                    @for (row of g.rows; track $index) {
                                        <div [class.is-warned]="row.note">
                                            <dt>{{ row.label }}</dt>
                                            <dd>
                                                @if (row.before !== undefined) {
                                                    <s class="fpms-review-before"><span class="sr-only">was </span>{{ row.before }}</s>
                                                    <i class="fas fa-arrow-right fpms-review-arrow" aria-hidden="true"></i><span class="sr-only">, now </span>
                                                }
                                                <span class="fpms-review-after">{{ row.after }}</span>
                                                @if (row.note) { <i class="fas fa-exclamation-triangle fpms-review-flag" [attr.aria-label]="'Warning: ' + row.note" role="img"></i> }
                                            </dd>
                                        </div>
                                    }
                                </dl>
                            </section>
                        }
                        @for (t of r.tables ?? []; track t.title) {
                            <section class="fpms-review-group">
                                <h3 class="fpms-review-group-title">{{ t.title }}</h3>
                                @if (!t.rows.length) {
                                    <p class="fpms-muted fpms-no-bottom">None: every row was removed.</p>
                                } @else {
                                <div class="fpms-table-scroll fpms-review-table-wrap">
                                    <table class="fpms-data-table fpms-table-cards fpms-review-table fpms-no-bottom">
                                        <thead>
                                            <tr>
                                                @for (c of t.columns; track $index) { <th scope="col" [class.fpms-align-end]="c.end">{{ c.label }}</th> }
                                            </tr>
                                        </thead>
                                        <tbody>
                                            @for (row of t.rows; track $index) {
                                                <tr>
                                                    @for (cell of row; track $index; let ci = $index) {
                                                        <td [class.fpms-align-end]="t.columns[ci]?.end" [class.fpms-nowrap]="t.columns[ci]?.end || t.columns[ci]?.nowrap" [attr.data-label]="ci ? t.columns[ci]?.label : null">{{ cell }}</td>
                                                    }
                                                </tr>
                                            }
                                        </tbody>
                                        @if (t.foot) {
                                            <tfoot>
                                                <tr>
                                                    @for (cell of t.foot; track $index; let ci = $index) {
                                                        <td [class.fpms-align-end]="t.columns[ci]?.end" [class.fpms-nowrap]="t.columns[ci]?.end" [attr.data-label]="ci && cell ? t.columns[ci]?.label : null">{{ cell }}</td>
                                                    }
                                                </tr>
                                            </tfoot>
                                        }
                                    </table>
                                </div>
                                }
                            </section>
                        }
                        @if (r.moreCount) { <p class="fpms-muted fpms-no-bottom fpms-space-top-2">And {{ r.moreCount }} more {{ r.moreCount === 1 ? 'field' : 'fields' }}.</p> }
                    </div>
                    <div class="fpms-dialog-foot">
                        <button #go type="button" class="fpms-button" [class.fpms-button-primary]="!r.danger" [class.fpms-button-danger]="r.danger" (click)="fb.close(true)">{{ r.confirmText }}</button>
                        <button type="button" class="fpms-button fpms-button-secondary" (click)="fb.close(false)">{{ r.cancelText || 'Back' }}</button>
                    </div>
                </div>
            </div>
        }
    `,
})
export class ReviewHostComponent {
    readonly fb = inject(FeedbackService);
    /** DEC-194: the rows in the form's own sections, in order; rows with no section stay together at the top. */
    readonly groups = computed(() => {
        const out: { title: string; rows: ReviewRow[] }[] = [];
        for (const row of this.fb.review$()?.rows ?? []) {
            const title = row.section ?? '';
            const last = out[out.length - 1];
            if (last && last.title === title) {
                last.rows.push(row);
            } else {
                out.push({ title, rows: [row] });
            }
        }
        return out;
    });
    /** Warnings the form showed, gathered at the top so none is missed. */
    readonly warnings = computed(() => (this.fb.review$()?.rows ?? []).filter((r) => !!r.note));
    private readonly go = viewChild<ElementRef<HTMLButtonElement>>('go');
    private returnTo: HTMLElement | null = null;

    constructor() {
        // Focus the button that goes ahead (Enter confirms); give focus back to where it was when the review closes.
        effect(() => {
            const open = !!this.fb.review$();
            const button = this.go();
            if (open && button) {
                this.returnTo ??= document.activeElement as HTMLElement | null;
                button.nativeElement.focus();
            } else if (!open && this.returnTo) {
                const back = this.returnTo;
                this.returnTo = null;
                setTimeout(() => back.isConnected && back.focus());
            }
        });
    }
}

/** "Saved" notes in the bottom corner, read out politely by screen readers. Placed once in the app shell. */
@Component({
    selector: 'fpms-toast-host',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <div class="fpms-toasts" role="status" aria-live="polite">
            @for (t of fb.toasts(); track t.id) {
                <div class="fpms-toast" [class.fpms-toast-info]="t.tone === 'info'">
                    <i class="fas" [class.fa-check-circle]="t.tone === 'success'" [class.fa-info-circle]="t.tone === 'info'" aria-hidden="true"></i>
                    <div class="fpms-toast-text">
                        <strong>{{ t.text }}</strong>
                        @if (t.detail) { <div>{{ t.detail }}</div> }
                    </div>
                    @if (t.action) {
                        <button type="button" class="fpms-button fpms-button-secondary fpms-button-compact" (click)="run(t)">{{ t.actionText || 'Undo' }}</button>
                    }
                    <button type="button" class="fpms-toast-close" aria-label="Dismiss" (click)="fb.dismiss(t.id)">&times;</button>
                </div>
            }
        </div>
    `,
})
export class ToastHostComponent {
    readonly fb = inject(FeedbackService);

    run(t: Toast): void {
        this.fb.dismiss(t.id);
        t.action?.();
    }
}

interface FieldValue {
    label: string;
    value: string;
    /** Typed in (text, number, date) rather than chosen (list, tick, option), which may start with a default. */
    typed: boolean;
    note?: string;
    section?: string;
}

/**
 * Review before saving on a form (DEC-116). Put fpmsReview on a <form> that saves. When the form is submitted and valid,
 * it lists what was entered (a new record) or what changed (old → new), and goes on to (ngSubmit) only when the person
 * confirms with the form's own submit-button words. Fields come from the form's controls and their labels, so a page
 * needs nothing else. Nothing changed on an existing record: it saves without asking. Mark a field data-review-skip
 * to leave it out.
 */
@Directive({ selector: 'form[fpmsReview]', standalone: true })
export class ReviewFormDirective implements AfterViewInit, OnDestroy {
    /** What the form is about, for the title ("delivery" gives "Check the delivery before saving"). */
    @Input('fpmsReview') subject = '';
    /** Whether the form adds a record; left unset, a form whose typed fields all started empty counts as new. */
    @Input() fpmsReviewNew: boolean | undefined;
    /** DEC-194: the record's key figures for the top of the review, read when the form is submitted. */
    @Input() fpmsReviewFigures: (() => ReviewFigure[]) | undefined;
    /**
     * DEC-255: lists the page shows as tables, read when the form is submitted. Mark their fields data-review-skip. On an
     * existing record, return a table only when its list changed (an empty one says the list was cleared).
     */
    @Input() fpmsReviewTables: (() => ReviewTable[]) | undefined;

    private readonly el = inject<ElementRef<HTMLFormElement>>(ElementRef);
    private readonly ngForm = inject(NgForm);
    private readonly fb = inject(FeedbackService);
    private before = new Map<string, FieldValue>();
    private sub?: Subscription;
    private passing = false;

    private readonly snapshotIfPristine = (): void => {
        if (this.ngForm.form.pristine) {
            this.before = this.read();
        }
    };

    private readonly onSubmit = async (e: Event): Promise<void> => {
        if (this.passing || this.ngForm.form.invalid) {
            return; // Invalid: the form's own hint shows what is missing.
        }
        e.preventDefault();
        e.stopImmediatePropagation();
        const after = this.read();
        const isNew = this.fpmsReviewNew ?? [...this.before.values()].every((f) => !f.typed || !f.value);
        const rows: ReviewRow[] = [];
        for (const [key, field] of after) {
            const was = this.before.get(key)?.value ?? '';
            if (isNew) {
                if (field.value && field.value !== 'No') {
                    rows.push({ label: field.label, after: field.value, note: field.note, section: field.section });
                }
            } else if (field.value !== was) {
                rows.push({ label: field.label, before: was || '—', after: field.value || '—', note: field.note, section: field.section });
            }
        }
        // DEC-255: on an existing record the page returns a table only when its list changed.
        const tables = (this.fpmsReviewTables?.() ?? []).filter((t) => t.rows.length || !isNew);
        const skip = (!isNew && !rows.length && !tables.length) || (isNew && this.fb.reviewMode === 'changes');
        const ok =
            skip ||
            (await this.fb.review({
                title: isNew ? `Check ${this.subject ? 'the ' + this.subject : 'this'} before saving` : `Check your changes${this.subject ? ' to the ' + this.subject : ''}`,
                message: isNew ? undefined : 'Only what changed is listed.',
                // DEC-194: every row, in the form's sections; the dialog scrolls, the buttons stay in view.
                rows,
                figures: (this.fpmsReviewFigures?.() ?? []).filter((f) => f.value),
                tables,
                confirmText: this.submitText(),
                cancelText: 'Back to editing',
            }));
        if (ok) {
            this.fb.lastRows = isNew ? rows : rows.map((r) => ({ label: r.label, after: r.after, section: r.section }));
            this.passing = true;
            try {
                this.ngForm.onSubmit(e);
            } finally {
                this.passing = false;
            }
        }
    };

    ngAfterViewInit(): void {
        const form = this.el.nativeElement;
        // Capture runs before NgForm's own submit listener on the same element.
        form.addEventListener('submit', this.onSubmit, true);
        // The values before an edit: taken while the form is still untouched, just before the first change.
        for (const type of ['pointerdown', 'focusin', 'keydown']) {
            form.addEventListener(type, this.snapshotIfPristine, true);
        }
        this.sub = this.ngForm.form.valueChanges.subscribe(() => setTimeout(this.snapshotIfPristine));
        setTimeout(this.snapshotIfPristine);
    }

    ngOnDestroy(): void {
        const form = this.el.nativeElement;
        form.removeEventListener('submit', this.onSubmit, true);
        for (const type of ['pointerdown', 'focusin', 'keydown']) {
            form.removeEventListener(type, this.snapshotIfPristine, true);
        }
        this.sub?.unsubscribe();
    }

    private submitText(): string {
        const button = this.el.nativeElement.querySelector<HTMLButtonElement>('button[type=submit]');
        return clean(button?.textContent) || 'Save';
    }

    /** Every named field of the form, as the person sees it: its label and its shown value. */
    private read(): Map<string, FieldValue> {
        const out = new Map<string, FieldValue>();
        const at = new Map<string, Element>();
        const form = this.el.nativeElement;
        let n = 0;
        for (const node of Array.from(form.elements)) {
            const el = node as HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;
            n++;
            // [name]="…" bound in a template goes to NgModel, not the element, so fall back on the id or position.
            // DEC-224: a searchable dropdown is a button showing the chosen option's label.
            if (el.matches('.fpms-select-trigger')) {
                const key = el.closest('fpms-select')?.getAttribute('name') || el.id || `${el.getAttribute('aria-label') || 'choice'}#${n}`;
                if (!el.closest('[data-review-skip], [data-review-list], [data-review-row]')) {
                    out.set(key, { label: labelOf(el) || key, value: clean(el.getAttribute('data-review-value')), typed: false });
                    at.set(key, el);
                }
                continue;
            }
            const name = el.getAttribute('name') || el.id || (el.matches('input, select, textarea') && el.getAttribute('aria-label') ? `${el.getAttribute('aria-label')}#${n}` : '');
            if (!name || el.closest('[data-review-skip], [data-review-list], [data-review-row]') || ['submit', 'button', 'hidden', 'search'].includes((el as HTMLInputElement).type)) {
                continue;
            }
            if ((el as HTMLInputElement).type === 'radio') {
                if (!out.has(name)) {
                    const checked = el.getAttribute('name')
                        ? form.querySelector<HTMLInputElement>(`input[type=radio][name="${CSS.escape(name)}"]:checked`)
                        : (el as HTMLInputElement).checked
                          ? (el as HTMLInputElement)
                          : null;
                    out.set(name, { label: groupLabel(el) || name, value: checked ? labelOf(checked) : '', typed: false });
                    at.set(name, el);
                }
                continue;
            }
            const typed = !(el instanceof HTMLSelectElement) && (el as HTMLInputElement).type !== 'checkbox';
            const warn = el.closest('.form-group')?.querySelector('.text-warning-dark, .text-danger:not(label .text-danger)');
            out.set(name, { label: labelOf(el) || name, value: shown(el), typed, note: clean(warn?.textContent) || undefined });
            at.set(name, el);
        }
        // Choices made with buttons (record type, pond, cause): a radiogroup and the option marked as chosen.
        for (const group of Array.from(form.querySelectorAll<HTMLElement>('[role=radiogroup]'))) {
            const labelledBy = group.getAttribute('aria-labelledby');
            const label = clean(group.getAttribute('aria-label')) || clean(labelledBy ? form.querySelector(`#${CSS.escape(labelledBy)}`)?.textContent : '');
            if (!label || group.closest('[data-review-skip]') || group.querySelector('input[type=radio]')) {
                continue;
            }
            const chosen = group.querySelector<HTMLElement>('[role=radio][aria-checked=true]');
            out.set('rg:' + label, { label, value: clean(chosen?.getAttribute('data-review-text') || chosen?.getAttribute('aria-label') || chosen?.textContent), typed: false });
            at.set('rg:' + label, group);
        }
        // A checklist (who looks after a batch, DEC-127): one row with the ticked choices, not a Yes/No row per box.
        for (const group of Array.from(form.querySelectorAll<HTMLElement>('[data-review-list]'))) {
            const label = clean(group.getAttribute('data-review-list'));
            if (!label || group.closest('[data-review-skip]')) {
                continue;
            }
            const ticked = Array.from(group.querySelectorAll<HTMLInputElement>('input[type=checkbox]:checked')).map((c) => labelOf(c));
            out.set('list:' + label, { label, value: ticked.join(', ') || 'None', typed: false });
            at.set('list:' + label, group);
        }
        // DEC-194: a part of the form the page sums up in one line (a container tally): its label and its text.
        for (const group of Array.from(form.querySelectorAll<HTMLElement>('[data-review-row]'))) {
            const label = clean(group.getAttribute('data-review-row'));
            if (!label || group.closest('[data-review-skip]')) {
                continue;
            }
            out.set('row:' + label, { label, value: clean(group.getAttribute('data-review-text')), typed: false });
            at.set('row:' + label, group);
        }
        // DEC-194: each field's section is the title of the panel it is in.
        for (const [key, field] of out) {
            field.section = sectionOf(at.get(key)!);
        }
        // In the order the fields appear on screen.
        const keys = [...out.keys()].sort((a, b) => (at.get(a)!.compareDocumentPosition(at.get(b)!) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
        return new Map(keys.map((k) => [k, out.get(k)!]));
    }
}

function clean(text: string | null | undefined): string {
    return (text ?? '').replace(/\*/g, '').replace(/\(optional\)/gi, '').replace(/\s+/g, ' ').trim();
}

function labelOf(el: HTMLElement): string {
    const form = el.closest('form');
    if (el.id && form) {
        const label = form.querySelector(`label[for="${CSS.escape(el.id)}"]`);
        if (label) {
            return clean(label.textContent);
        }
    }
    return clean(el.closest('label')?.textContent) || clean(el.getAttribute('aria-label')) || clean(el.getAttribute('placeholder'));
}

/** The title of the panel a field is in, or of the nearest [data-review-section]. */
function sectionOf(el: Element): string | undefined {
    const marked = el.closest('[data-review-section]');
    if (marked) {
        return clean(marked.getAttribute('data-review-section')) || undefined;
    }
    const panel = el.closest('.fpms-panel');
    return clean(panel?.querySelector(':scope > .fpms-panel-head .fpms-panel-title')?.textContent) || undefined;
}

function groupLabel(el: HTMLElement): string {
    // A radio row (DEC-192) names its group with aria-labelledby or aria-label.
    const radios = el.closest('[role=radiogroup]');
    const named = radios?.getAttribute('aria-labelledby');
    if (named) {
        const label = clean(el.ownerDocument.getElementById(named)?.textContent);
        if (label) {
            return label;
        }
    }
    if (radios?.getAttribute('aria-label')) {
        return clean(radios.getAttribute('aria-label'));
    }
    const group = el.closest('.fpms-field, fieldset, .form-group');
    const label = group?.querySelector('legend, .fpms-group-label, label:not(.custom-control-label):not(.fpms-check-label), .d-block');
    return clean(label?.textContent);
}

function shown(el: HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement): string {
    if (el instanceof HTMLSelectElement) {
        return el.selectedIndex >= 0 && el.value !== '' ? clean(el.selectedOptions[0]?.textContent) : '';
    }
    if (el instanceof HTMLInputElement && el.type === 'checkbox') {
        return el.checked ? 'Yes' : 'No';
    }
    const value = (el.value ?? '').trim();
    if (!value) {
        return '';
    }
    if (el instanceof HTMLInputElement && el.type === 'date') {
        return FarmTime.date(value);
    }
    if (el instanceof HTMLInputElement && el.type === 'datetime-local') {
        return FarmTime.dateTime(FarmTime.fromLocalInput(value));
    }
    if (el instanceof HTMLInputElement && el.type === 'password') {
        return '••••••••';
    }
    const unit = clean(el.closest('.input-group')?.querySelector('.input-group-text')?.textContent);
    const text = el instanceof HTMLInputElement && el.type === 'number' ? grouped(value, labelOf(el)) : value;
    return unit && !unit.startsWith('₱') ? `${text} ${unit}` : unit ? `${unit} ${text}` : text;
}

/** A typed number as people read it, 300,000 not 300000, keeping the decimals as typed. Years stay as they are. */
function grouped(value: string, label: string): string {
    if (!/^-?\d+(\.\d+)?$/.test(value) || /\byear\b/i.test(label)) {
        return value;
    }
    const [whole, decimals] = value.split('.');
    const sign = whole.startsWith('-') ? '-' : '';
    const digits = whole.replace('-', '').replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return sign + digits + (decimals != null ? '.' + decimals : '');
}
