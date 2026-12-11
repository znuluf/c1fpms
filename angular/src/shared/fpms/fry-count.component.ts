import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { ControlContainer, FormsModule, NgForm } from '@angular/forms';
import { ReviewTable } from './feedback';
import { FPMS_PIPES } from './pipes';

/** 0 Total count, 1 Count each bag (DEC-256); the server's FryCountMethod (Total, PerBag). */
export type FryCountMethod = 0 | 1;

/** The part of a delivery form this edits in place. `bags[i]` is the PL counted in bag i + 1. */
export interface FryCountModel {
    countMethod: FryCountMethod;
    bagCount: number | null;
    plPerBag: number | null;
    bags: (number | null)[];
    plReceived: number | null;
}

const MAX_BAGS = 1000;
const MAX_PL = 10_000_000;

const filled = (v: unknown) => v != null && v !== '' && Number(v) > 0;
const fmt = (v: number) => v.toLocaleString('en-US');

/** Starts the count part of a form from a saved delivery, or empty. */
export function fryCountFrom(d: any): Pick<FryCountModel, 'countMethod' | 'bagCount' | 'plPerBag' | 'bags'> {
    return {
        countMethod: (d?.countMethod ?? 0) as FryCountMethod,
        bagCount: d?.bagCount ?? null,
        plPerBag: d?.plPerBag ?? null,
        bags: (d?.bags ?? []).map((b: any) => b.plCount),
    };
}

/** The count part of a request: typed numbers as numbers, and each bag when counted bag by bag. */
export function fryCountBody(m: FryCountModel): object {
    const num = (v: unknown) => (v == null || v === '' ? null : Number(v));
    return {
        countMethod: m.countMethod,
        bagCount: num(m.bagCount),
        plPerBag: num(m.plPerBag),
        plReceived: num(m.plReceived),
        bags: m.countMethod === 1 ? m.bags.map((v, i) => ({ bagNo: i + 1, plCount: Number(v) })) : [],
    };
}

/** "+120", "−20" or "Same": a bag against the PL packed per bag, or '' when either is missing. */
function againstPacked(v: unknown, packed: unknown): string {
    if (!filled(v) || !filled(packed)) {
        return '';
    }
    const d = Number(v) - Number(packed);
    return d === 0 ? 'Same' : `${d > 0 ? '+' : '−'}${fmt(Math.abs(d))}`;
}

/**
 * The count in the review before saving (DEC-256): a summary table, and with Count each bag, one row per bag with how
 * it compares with the PL packed per bag.
 */
export function fryCountReviewTables(m: FryCountModel, plOrdered: number | null | undefined): ReviewTable[] {
    const n = (v: unknown) => (filled(v) ? fmt(Number(v)) : '—');
    const counted = Number(m.plReceived) || 0;
    const ordered = Number(plOrdered) || 0;
    const columns: ReviewTable['columns'] = [{ label: 'Counted as' }, { label: 'Bags received', end: true }, { label: 'PL per bag (packed)', end: true }, { label: 'PL counted', end: true }];
    const row = [m.countMethod === 1 ? 'Each bag' : 'Total count', n(m.bagCount), n(m.plPerBag), n(m.plReceived)];
    if (ordered) {
        const diff = counted - ordered;
        columns.push({ label: 'Against ordered', end: true });
        row.push(!counted ? '—' : diff === 0 ? 'Same' : `${diff > 0 ? '+' : '−'}${fmt(Math.abs(diff))} (${diff > 0 ? '+' : '−'}${Math.abs((diff / ordered) * 100).toFixed(1)}%)`);
    }
    const tables: ReviewTable[] = [{ title: 'Fry count', columns, rows: [row] }];
    if (m.countMethod === 1 && m.bags.length) {
        const packed = filled(m.plPerBag);
        const bagColumns: ReviewTable['columns'] = [{ label: 'Bag no.' }, { label: 'PL counted', end: true }];
        if (packed) {
            bagColumns.push({ label: 'Against packed', end: true });
        }
        const total = m.bags.reduce((s: number, v) => s + (Number(v) || 0), 0);
        const avg = Math.round(total / m.bags.length);
        tables.push({
            title: `Each bag (${m.bags.length})`,
            columns: bagColumns,
            rows: m.bags.map((v, i) => [`Bag ${i + 1}`, n(v), ...(packed ? [againstPacked(v, m.plPerBag) || '—'] : [])]),
            foot: [`${m.bags.length} ${m.bags.length === 1 ? 'bag' : 'bags'}`, fmt(total), ...(packed ? [`Average ${fmt(avg)}`] : [])],
        });
    }
    return tables;
}

/**
 * How the fry were counted on arrival (DEC-256): one total, or each bag. Counting each bag lists the bags received,
 * numbered 1, 2, 3…, each to be filled with the PL counted in it; PL counted is their sum. The rows start empty, with
 * the PL packed per bag as a hint, so the count is the farm's and not the label's. Edits `m` in place and holds the PL
 * counted field, so the page's help for that field goes inside the element.
 */
@Component({
    selector: 'fpms-fry-count',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.Default,
    imports: [FormsModule, ...FPMS_PIPES],
    viewProviders: [{ provide: ControlContainer, useExisting: NgForm }],
    // The review shows the count as tables (fryCountReviewTables), so these fields are left out of its rows.
    host: { 'data-review-skip': '' },
    template: `
        <div class="fpms-field">
            <span class="fpms-group-label" [id]="p + 'cm-l'">How the fry were counted</span>
            <div class="fpms-radio-row" role="radiogroup" [attr.aria-labelledby]="p + 'cm-l'">
                @for (o of methods; track o.value) {
                    <div class="fpms-check fpms-check-radio fpms-check-inline">
                        <input type="radio" class="fpms-check-input" [id]="p + 'cm' + o.value" [name]="p + 'countMethod'" [value]="o.value" [(ngModel)]="m.countMethod" (ngModelChange)="sync()" [disabled]="locked" />
                        <label class="fpms-check-label" [for]="p + 'cm' + o.value">{{ o.label }}</label>
                    </div>
                }
            </div>
            <small class="fpms-help fpms-muted">{{ m.countMethod === 1 ? 'Type the PL counted in each bag. PL counted is their sum.' : 'Type the farm\\'s count. Bags and PL per bag are optional, for the record.' }}</small>
        </div>
        <div class="fpms-grid-row">
            <div class="fpms-field fpms-col-md-4">
                <label [for]="p + 'bags'">Bags received @if (m.countMethod === 1) { <span class="fpms-danger">*</span> }</label>
                <input [id]="p + 'bags'" type="number" inputmode="numeric" min="1" [max]="maxBags" step="1" class="fpms-control" [name]="p + 'bagCount'" [(ngModel)]="m.bagCount" (ngModelChange)="sync()" [required]="m.countMethod === 1" [disabled]="locked" [placeholder]="m.countMethod === 1 ? '' : 'optional'" />
            </div>
            <div class="fpms-field fpms-col-md-4">
                <label [for]="p + 'ppb'">PL per bag (packed)</label>
                <input [id]="p + 'ppb'" type="number" inputmode="numeric" min="1" [max]="maxPl" step="1" class="fpms-control" [name]="p + 'plPerBag'" [(ngModel)]="m.plPerBag" [disabled]="locked" placeholder="optional" />
                <small class="fpms-help fpms-muted">From the bag label or the hatchery's receipt.</small>
            </div>
            <div class="fpms-field fpms-col-md-4">
                <label [for]="p + 'pl'">PL counted (pcs) <span class="fpms-danger">*</span></label>
                @if (m.countMethod === 0) {
                    <input [id]="p + 'pl'" type="number" inputmode="numeric" min="1" [max]="maxPl" step="1" class="fpms-control" name="plReceived" [(ngModel)]="m.plReceived" required [disabled]="locked" />
                } @else {
                    <input [id]="p + 'pl'" type="number" class="fpms-control" name="plReceived" [ngModel]="m.plReceived" required readonly tabindex="-1" [max]="maxPl" [attr.aria-describedby]="p + 'pl-h'" />
                    <small [id]="p + 'pl-h'" class="fpms-help fpms-muted">The sum of the bags.</small>
                }
                <ng-content></ng-content>
            </div>
        </div>
        @if (m.countMethod === 1 && m.bags.length) {
            <div class="fpms-table-scroll fpms-tally-scroll" [class.is-long]="m.bags.length > 10">
                <table class="fpms-data-table fpms-table-compact fpms-no-bottom">
                    <caption class="fpms-visually-hidden">PL counted in each bag</caption>
                    <thead>
                        <tr>
                            <th scope="col" class="fpms-nowrap">Bag no.</th>
                            <th scope="col" class="fpms-align-end fpms-nowrap">PL counted</th>
                            <th scope="col" class="fpms-align-end fpms-nowrap">Against packed</th>
                        </tr>
                    </thead>
                    <tbody>
                        @for (v of m.bags; track $index; let i = $index) {
                            <tr>
                                <td class="align-middle fpms-muted">{{ i + 1 }}</td>
                                <td class="fpms-align-end align-middle">
                                    <input [id]="p + 'bp' + i" type="number" inputmode="numeric" min="1" [max]="maxPl" step="1" class="fpms-control fpms-control-compact fpms-align-end fpms-tally-input" [name]="p + 'bp' + i" [(ngModel)]="m.bags[i]" (ngModelChange)="sync()" (keydown.enter)="next($event, i)" required [disabled]="locked" [placeholder]="m.plPerBag ? (m.plPerBag | num: 0) : ''" [attr.aria-label]="'PL counted in bag ' + (i + 1)" />
                                </td>
                                <td class="fpms-align-end align-middle fpms-muted fpms-nowrap">{{ against(v) }}</td>
                            </tr>
                        }
                    </tbody>
                    <tfoot>
                        <tr class="fpms-weight-bold">
                            <td class="fpms-nowrap">{{ done() }} of {{ m.bags.length }} counted</td>
                            <td class="fpms-align-end fpms-nowrap">{{ sum() | num: 0 }}</td>
                            <td class="fpms-align-end fpms-nowrap fpms-weight-normal">{{ done() ? 'Average ' + (average() | num: 0) : '' }}</td>
                        </tr>
                    </tfoot>
                </table>
            </div>
            <p class="fpms-small fpms-muted tw:mt-2 tw:mb-4">Enter goes to the next bag.</p>
        }
        @if (tooMany()) {
            <p class="fpms-small fpms-danger" role="alert"><i class="fas fa-exclamation-circle fpms-icon-gap" aria-hidden="true"></i>Up to {{ maxBags | num: 0 }} bags can be counted one by one. Use Total count.</p>
        }
    `,
    styles: [
        `
            :host {
                display: block;
                margin-top: 0.5rem;
            }
        `,
    ],
})
export class FryCountComponent {
    @Input({ required: true }) m!: FryCountModel;
    /** Keeps ids apart when two forms on a page each have one. */
    @Input() idPrefix = 'fc';
    /** The count cannot change (after Finish stocking). */
    @Input() locked = false;

    readonly maxBags = MAX_BAGS;
    readonly maxPl = MAX_PL;
    readonly methods: { value: FryCountMethod; label: string }[] = [
        { value: 0, label: 'Total count' },
        { value: 1, label: 'Count each bag' },
    ];

    get p(): string {
        return this.idPrefix + '-';
    }

    tooMany(): boolean {
        return this.m.countMethod === 1 && Number(this.m.bagCount) > MAX_BAGS;
    }

    /** One row per bag received, keeping the counts already typed; PL counted is their sum. */
    sync(): void {
        if (this.m.countMethod !== 1) {
            return;
        }
        const n = Math.max(0, Math.min(Math.floor(Number(this.m.bagCount) || 0), MAX_BAGS));
        if (this.m.bags.length > n) {
            this.m.bags.length = n;
        }
        while (this.m.bags.length < n) {
            this.m.bags.push(null);
        }
        this.m.plReceived = n && this.done() === n ? this.sum() : null;
    }

    done(): number {
        return this.m.bags.filter(filled).length;
    }

    sum(): number {
        return this.m.bags.reduce((s: number, v) => s + (filled(v) ? Number(v) : 0), 0);
    }

    average(): number {
        const n = this.done();
        return n ? Math.round(this.sum() / n) : 0;
    }

    against(v: unknown): string {
        return againstPacked(v, this.m.plPerBag);
    }

    next(event: Event, i: number): void {
        event.preventDefault();
        (document.getElementById(this.p + 'bp' + (i + 1)) as HTMLInputElement | null)?.focus();
    }
}
