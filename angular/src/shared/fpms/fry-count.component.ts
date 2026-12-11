import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { ControlContainer, FormsModule, NgForm } from '@angular/forms';
import { ReviewTable } from './feedback';

/** 0 Total count, 1 Bags × PL per bag (DEC-256); the server's FryCountMethod. */
export type FryCountMethod = 0 | 1;

/** The part of a delivery form this edits in place. */
export interface FryCountModel {
    countMethod: FryCountMethod;
    bagCount: number | null;
    plPerBag: number | null;
    plReceived: number | null;
}

const MAX_BAGS = 1000;
const MAX_PL = 10_000_000;

/** Starts the count part of a form from a saved delivery, or empty. */
export function fryCountFrom(d: any): Pick<FryCountModel, 'countMethod' | 'bagCount' | 'plPerBag'> {
    return {
        countMethod: (d?.countMethod ?? 0) as FryCountMethod,
        bagCount: d?.bagCount ?? null,
        plPerBag: d?.plPerBag ?? null,
    };
}

/** The count part of a request, typed numbers as numbers. */
export function fryCountBody(m: FryCountModel): object {
    const num = (v: unknown) => (v == null || v === '' ? null : Number(v));
    return { countMethod: m.countMethod, bagCount: num(m.bagCount), plPerBag: num(m.plPerBag), plReceived: num(m.plReceived) };
}

/**
 * The count as a table in the review before saving (DEC-256): how it was counted, the bags, PL per bag and PL counted,
 * with formatted numbers, and against the PL ordered when there is one.
 */
export function fryCountReviewTable(m: FryCountModel, plOrdered: number | null | undefined): ReviewTable {
    const n = (v: unknown) => (v == null || v === '' || !(Number(v) > 0) ? '—' : Number(v).toLocaleString('en-US'));
    const counted = Number(m.plReceived) || 0;
    const ordered = Number(plOrdered) || 0;
    const columns: ReviewTable['columns'] = [{ label: 'Counted as' }, { label: 'Bags received', end: true }, { label: 'PL per bag (packed)', end: true }, { label: 'PL counted', end: true }];
    const row = [m.countMethod === 1 ? 'Bags × PL per bag' : 'Total count', n(m.bagCount), n(m.plPerBag), n(m.plReceived)];
    if (ordered) {
        const diff = counted - ordered;
        columns.push({ label: 'Against ordered', end: true });
        row.push(!counted ? '—' : diff === 0 ? 'Same' : `${diff > 0 ? '+' : '−'}${Math.abs(diff).toLocaleString('en-US')} (${diff > 0 ? '+' : '−'}${Math.abs((diff / ordered) * 100).toFixed(1)}%)`);
    }
    return { title: 'Fry count', columns, rows: [row] };
}

/**
 * How the fry were counted on arrival (DEC-256): one total, or bags × PL per bag. PL counted is worked out here as it is
 * typed, and again by the server, which keeps its own figure. Edits `m` in place and holds the PL counted field, so the
 * page's help for that field goes inside the element.
 */
@Component({
    selector: 'fpms-fry-count',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.Default,
    imports: [FormsModule],
    viewProviders: [{ provide: ControlContainer, useExisting: NgForm }],
    // The review shows these fields as one table (fryCountReviewTable), so they are left out of its rows.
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
            <small class="fpms-help fpms-muted">{{ m.countMethod === 1 ? 'PL counted is the bags received × the PL packed in each.' : 'Type the farm\\'s count. Bags and PL per bag are optional, for the record.' }}</small>
        </div>
        <div class="fpms-grid-row">
            <div class="fpms-field fpms-col-md-4">
                <label [for]="p + 'bags'">Bags received @if (m.countMethod === 1) { <span class="fpms-danger">*</span> }</label>
                <input [id]="p + 'bags'" type="number" inputmode="numeric" min="1" [max]="maxBags" step="1" class="fpms-control" [name]="p + 'bagCount'" [(ngModel)]="m.bagCount" (ngModelChange)="sync()" [required]="m.countMethod === 1" [disabled]="locked" placeholder="optional" />
            </div>
            <div class="fpms-field fpms-col-md-4">
                <label [for]="p + 'ppb'">PL per bag (packed) @if (m.countMethod === 1) { <span class="fpms-danger">*</span> }</label>
                <input [id]="p + 'ppb'" type="number" inputmode="numeric" min="1" [max]="maxPl" step="1" class="fpms-control" [name]="p + 'plPerBag'" [(ngModel)]="m.plPerBag" (ngModelChange)="sync()" [required]="m.countMethod === 1" [disabled]="locked" placeholder="optional" />
                <small class="fpms-help fpms-muted">From the bag label or the hatchery's receipt.</small>
            </div>
            <div class="fpms-field fpms-col-md-4">
                <label [for]="p + 'pl'">PL counted (pcs) <span class="fpms-danger">*</span></label>
                @if (m.countMethod === 0) {
                    <input [id]="p + 'pl'" type="number" inputmode="numeric" min="1" [max]="maxPl" step="1" class="fpms-control" name="plReceived" [(ngModel)]="m.plReceived" required [disabled]="locked" />
                } @else {
                    <input [id]="p + 'pl'" type="number" class="fpms-control" name="plReceived" [ngModel]="m.plReceived" required readonly tabindex="-1" [max]="maxPl" [attr.aria-describedby]="p + 'pl-h'" />
                    <small [id]="p + 'pl-h'" class="fpms-help fpms-muted">Bags × PL per bag.</small>
                }
                <ng-content></ng-content>
            </div>
        </div>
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
        { value: 1, label: 'Bags × PL per bag' },
    ];

    get p(): string {
        return this.idPrefix + '-';
    }

    /** With Bags × PL per bag, PL counted follows the two numbers, as the server works it out. */
    sync(): void {
        if (this.m.countMethod === 1) {
            const n = Number(this.m.bagCount) * Number(this.m.plPerBag);
            this.m.plReceived = n > 0 ? n : null;
        }
    }
}
