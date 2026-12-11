import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { ControlContainer, FormsModule, NgForm } from '@angular/forms';
import { FPMS_PIPES } from './pipes';

/** 0 Total count, 1 Bags × PL per bag, 2 Bag by bag (DEC-256); the server's FryCountMethod. */
export type FryCountMethod = 0 | 1 | 2;

export interface FryBagRow {
    bagNo: number | null;
    plCount: number | null;
}

/** The part of a delivery form this edits in place. */
export interface FryCountModel {
    countMethod: FryCountMethod;
    bagCount: number | null;
    plPerBag: number | null;
    bags: FryBagRow[];
    plReceived: number | null;
}

const MAX_BAGS = 1000;
const MAX_PL = 10_000_000;

/** Starts the count part of a form from a saved delivery, or empty. */
export function fryCountFrom(d: any): Pick<FryCountModel, 'countMethod' | 'bagCount' | 'plPerBag' | 'bags'> {
    return {
        countMethod: (d?.countMethod ?? 0) as FryCountMethod,
        bagCount: d?.bagCount ?? null,
        plPerBag: d?.plPerBag ?? null,
        bags: (d?.bags ?? []).map((b: any) => ({ bagNo: b.bagNo, plCount: b.plCount })),
    };
}

/** The count part of a request: the bags only on a tally, typed numbers as numbers. */
export function fryCountBody(m: FryCountModel): object {
    const num = (v: unknown) => (v == null || v === '' ? null : Number(v));
    return {
        countMethod: m.countMethod,
        bagCount: num(m.bagCount),
        plPerBag: num(m.plPerBag),
        bags: m.countMethod === 2 ? m.bags.filter((b) => Number(b.plCount) > 0).map((b) => ({ bagNo: Number(b.bagNo), plCount: Number(b.plCount) })) : [],
        plReceived: num(m.plReceived),
    };
}

/**
 * How the fry were counted on arrival (DEC-256): one total, bags × PL per bag, or bag by bag. Bag by bag takes every bag,
 * or a sample of them: with fewer bags on the tally than were received, PL counted is their average × bags received. PL
 * counted is worked out here as it is typed, and again by the server, which keeps its own figure. Edits `m` in place and
 * holds the PL counted field, so the page's help for that field goes inside the element.
 */
@Component({
    selector: 'fpms-fry-count',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.Default,
    imports: [FormsModule, ...FPMS_PIPES],
    viewProviders: [{ provide: ControlContainer, useExisting: NgForm }],
    template: `
        <div class="fpms-field">
            <span class="fpms-group-label" [id]="p + 'cm-l'">How the fry were counted</span>
            <div class="fpms-radio-row" role="radiogroup" [attr.aria-labelledby]="p + 'cm-l'">
                @for (o of methods; track o.value) {
                    <div class="fpms-check fpms-check-radio fpms-check-inline">
                        <input type="radio" class="fpms-check-input" [id]="p + 'cm' + o.value" [name]="p + 'countMethod'" [value]="o.value" [(ngModel)]="m.countMethod" (ngModelChange)="setMethod()" [disabled]="locked" />
                        <label class="fpms-check-label" [for]="p + 'cm' + o.value">{{ o.label }}</label>
                    </div>
                }
            </div>
            <small class="fpms-help fpms-muted">{{ methodHelp() }}</small>
        </div>
        <div class="fpms-grid-row">
            <div class="fpms-field fpms-col-md-4">
                <label [for]="p + 'bags'">Bags received @if (m.countMethod === 1) { <span class="fpms-danger">*</span> }</label>
                <input [id]="p + 'bags'" type="number" inputmode="numeric" min="1" [max]="maxBags" step="1" class="fpms-control" [name]="p + 'bagCount'" [(ngModel)]="m.bagCount" (ngModelChange)="sync()" [required]="m.countMethod === 1" [disabled]="locked" [placeholder]="m.countMethod === 2 && m.bags.length ? 'Same as the tally' : 'optional'" />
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
                    <input [id]="p + 'pl'" type="number" class="fpms-control" name="plReceived" [ngModel]="m.plReceived" required readonly tabindex="-1" [attr.aria-describedby]="p + 'pl-h'" />
                    <small [id]="p + 'pl-h'" class="fpms-help fpms-muted">{{ m.countMethod === 1 ? 'Bags × PL per bag.' : 'From the tally.' }}</small>
                }
                <ng-content></ng-content>
            </div>
        </div>
        @if (m.countMethod === 2) {
            <div class="tw:mb-4" data-review-row="Bags" [attr.data-review-text]="summary() || 'None counted'">
                @if (canFill()) {
                    <div class="tw:flex tw:flex-wrap tw:items-center tw:gap-2 tw:mb-2" data-review-skip>
                        <button type="button" class="fpms-button fpms-button-compact fpms-button-secondary" (click)="fill()" [disabled]="m.bagCount > maxBags"><i class="fas fa-th-list fpms-icon-gap" aria-hidden="true"></i>Fill in each bag</button>
                        <small class="fpms-muted">Makes {{ m.bagCount | num: 0 }} rows of {{ m.plPerBag | num: 0 }} PL, to change the bags that differ.</small>
                    </div>
                }
                <div class="fpms-table-scroll fpms-tally-scroll" [class.is-long]="m.bags.length > 10" data-review-skip>
                    <table class="fpms-data-table fpms-table-compact fpms-no-bottom">
                        <caption class="fpms-visually-hidden">PL counted in each bag</caption>
                        <thead>
                            <tr>
                                <th scope="col" class="fpms-nowrap">Bag no.</th>
                                <th scope="col" class="fpms-align-end fpms-nowrap">PL counted</th>
                                <th scope="col" class="fpms-align-end fpms-nowrap">Against packed</th>
                                <th scope="col" class="fpms-align-end"><span class="fpms-visually-hidden">Remove</span></th>
                            </tr>
                        </thead>
                        <tbody>
                            @for (b of m.bags; track $index; let i = $index) {
                                <tr [class.fpms-row-danger]="rowProblem(b)">
                                    <td class="align-middle">
                                        <input type="number" inputmode="numeric" min="1" [max]="maxBags" step="1" class="fpms-control fpms-control-compact bag-no" [name]="p + 'bn' + i" [(ngModel)]="b.bagNo" (ngModelChange)="sync()" [disabled]="locked" [attr.aria-label]="'Bag number, row ' + (i + 1)" />
                                    </td>
                                    <td class="fpms-align-end align-middle">
                                        <input [id]="p + 'bp' + i" type="number" inputmode="numeric" min="1" [max]="maxPl" step="1" class="fpms-control fpms-control-compact fpms-align-end fpms-tally-input" [name]="p + 'bp' + i" [(ngModel)]="b.plCount" (ngModelChange)="sync()" (keydown.enter)="next($event, i)" [disabled]="locked" placeholder="0" [attr.aria-label]="'PL counted in bag ' + (b.bagNo ?? i + 1)" />
                                    </td>
                                    <td class="fpms-align-end align-middle fpms-muted fpms-nowrap">{{ againstPacked(b) }}</td>
                                    <td class="fpms-align-end align-middle">
                                        <button type="button" class="fpms-button fpms-button-compact fpms-button-link fpms-muted" (click)="remove(i)" [disabled]="locked" [attr.aria-label]="'Remove bag ' + (b.bagNo ?? i + 1)" title="Remove"><i class="fas fa-trash-alt" aria-hidden="true"></i></button>
                                    </td>
                                </tr>
                            }
                        </tbody>
                        @if (counted().length) {
                            <tfoot>
                                <tr class="fpms-weight-bold">
                                    <td class="fpms-nowrap">{{ counted().length }} {{ counted().length === 1 ? 'bag' : 'bags' }}</td>
                                    <td class="fpms-align-end fpms-nowrap">{{ sum() | num: 0 }}</td>
                                    <td class="fpms-align-end fpms-nowrap fpms-weight-normal">Average {{ average() | num: 0 }}</td>
                                    <td></td>
                                </tr>
                            </tfoot>
                        }
                    </table>
                </div>
                <div class="tw:flex tw:flex-wrap tw:items-center tw:gap-2 tw:mt-2" data-review-skip>
                    <button type="button" class="fpms-button fpms-button-compact fpms-button-primary" (click)="addBag()" [disabled]="locked || m.bags.length >= maxBags"><i class="fas fa-plus fpms-icon-gap" aria-hidden="true"></i>Add bag</button>
                    <small class="fpms-muted">Enter goes to the next bag, and on the last one adds another.</small>
                </div>
                @if (summary(); as s) {
                    <p class="fpms-small fpms-space-top-2 fpms-no-bottom" data-review-skip>{{ s }}</p>
                }
                @if (problem(); as pr) {
                    <p class="fpms-small fpms-danger fpms-space-top-2 fpms-no-bottom" role="alert" data-review-skip><i class="fas fa-exclamation-circle fpms-icon-gap" aria-hidden="true"></i>{{ pr }}</p>
                }
                <!-- Keeps the form invalid while the tally has a problem. -->
                <input type="hidden" [name]="p + 'tallyCheck'" [ngModel]="problem() ? '' : 'ok'" required data-review-skip />
            </div>
        }
    `,
    styles: [
        `
            :host {
                display: block;
                margin-top: 0.5rem;
            }
            .bag-no {
                width: 5rem;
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
        { value: 2, label: 'Bag by bag' },
    ];

    get p(): string {
        return this.idPrefix + '-';
    }

    methodHelp(): string {
        switch (this.m.countMethod) {
            case 1:
                return 'PL counted is the bags received × the PL packed in each.';
            case 2:
                return 'Type the PL in each bag counted. With every bag counted, PL counted is their sum; with only some, their average × the bags received.';
            default:
                return 'Type the farm\'s count. Bags and PL per bag are optional, for the record.';
        }
    }

    canFill(): boolean {
        return !this.locked && Number(this.m.bagCount) > 0 && Number(this.m.plPerBag) > 0;
    }

    setMethod(): void {
        if (this.m.countMethod === 2 && !this.m.bags.length) {
            this.m.bags.push({ bagNo: 1, plCount: null });
        }
        this.sync();
    }

    /** Bags on the tally with a count. */
    counted(): FryBagRow[] {
        return this.m.bags.filter((b) => Number(b.plCount) > 0);
    }

    sum(): number {
        return this.counted().reduce((s, b) => s + Number(b.plCount), 0);
    }

    average(): number {
        const n = this.counted().length;
        return n ? Math.round(this.sum() / n) : 0;
    }

    /** Bags received, or the tally's rows when it was left empty. */
    bagsReceived(): number {
        return Number(this.m.bagCount) > 0 ? Number(this.m.bagCount) : this.counted().length;
    }

    /** PL counted as the server works it out. */
    workedOut(): number | null {
        if (this.m.countMethod === 1) {
            const n = Number(this.m.bagCount) * Number(this.m.plPerBag);
            return n > 0 ? n : null;
        }
        const rows = this.counted();
        if (!rows.length) {
            return null;
        }
        const bags = this.bagsReceived();
        return rows.length === bags ? this.sum() : Math.round((this.sum() / rows.length) * bags);
    }

    sync(): void {
        if (this.m.countMethod !== 0) {
            this.m.plReceived = this.workedOut();
        }
    }

    summary(): string {
        const rows = this.counted();
        if (!rows.length) {
            return '';
        }
        const n = (v: number) => v.toLocaleString('en-US');
        const bags = this.bagsReceived();
        const total = this.workedOut() ?? 0;
        const what = rows.length === bags
            ? `Every bag counted: ${n(bags)} ${bags === 1 ? 'bag' : 'bags'} = ${n(total)} PL`
            : `${n(rows.length)} of ${n(bags)} bags counted, average ${n(this.average())} × ${n(bags)} bags = ${n(total)} PL`;
        const packed = Number(this.m.plPerBag);
        if (!(packed > 0)) {
            return what + '.';
        }
        const diff = ((this.average() - packed) / packed) * 100;
        const pct = Math.abs(diff) < 0.05 ? 'the same as' : `${diff > 0 ? '+' : '−'}${Math.abs(diff).toFixed(1)}% against`;
        return `${what}. Average per bag is ${pct} the ${n(packed)} packed.`;
    }

    againstPacked(b: FryBagRow): string {
        const packed = Number(this.m.plPerBag);
        const v = Number(b.plCount);
        if (!(packed > 0) || !(v > 0)) {
            return '';
        }
        const d = v - packed;
        return d === 0 ? 'Same' : `${d > 0 ? '+' : '−'}${Math.abs(d).toLocaleString('en-US')}`;
    }

    rowProblem(b: FryBagRow): boolean {
        if (!(Number(b.plCount) > 0)) {
            return false;
        }
        const no = Number(b.bagNo);
        if (!(no >= 1) || !Number.isInteger(no)) {
            return true;
        }
        if (Number(this.m.bagCount) > 0 && no > Number(this.m.bagCount)) {
            return true;
        }
        return this.counted().filter((x) => Number(x.bagNo) === no).length > 1;
    }

    /** What stops the tally from saving, in words, or ''. */
    problem(): string {
        if (this.m.countMethod !== 2) {
            return '';
        }
        if (!this.counted().length) {
            return 'Type the PL in at least one bag.';
        }
        // Rows left empty are not saved, so only the counted bags are checked.
        const rows = this.counted();
        const nos = rows.map((b) => Number(b.bagNo));
        if (nos.some((no) => !(no >= 1) || !Number.isInteger(no))) {
            return 'Each row needs a bag number.';
        }
        const twice = nos.find((no, i) => nos.indexOf(no) !== i);
        if (twice) {
            return `Bag ${twice} is on the tally twice. Give each bag its own number.`;
        }
        const received = Number(this.m.bagCount);
        if (received > 0 && rows.length > received) {
            return `The tally has ${rows.length} bags but ${received} were received. Correct the bags received.`;
        }
        const over = received > 0 ? nos.find((no) => no > received) : undefined;
        if (over) {
            return `Bag ${over} is above the ${received} bags received.`;
        }
        if ((this.workedOut() ?? 0) > MAX_PL) {
            return 'PL counted comes to more than 10,000,000. Check the bags.';
        }
        return '';
    }

    fill(): void {
        const n = Math.min(Number(this.m.bagCount) || 0, MAX_BAGS);
        const each = Number(this.m.plPerBag) || null;
        this.m.bags = Array.from({ length: n }, (_, i) => ({ bagNo: i + 1, plCount: each }));
        this.sync();
    }

    addBag(): void {
        if (this.m.bags.length >= MAX_BAGS) {
            return;
        }
        const next = this.m.bags.reduce((max, b) => Math.max(max, Number(b.bagNo) || 0), 0) + 1;
        this.m.bags.push({ bagNo: next, plCount: null });
        this.sync();
        this.focus(this.m.bags.length - 1);
    }

    remove(i: number): void {
        this.m.bags.splice(i, 1);
        this.sync();
    }

    next(event: Event, i: number): void {
        event.preventDefault();
        if (i === this.m.bags.length - 1) {
            if (!(Number(this.m.bags[i].plCount) > 0)) {
                return;
            }
            this.addBag();
            return;
        }
        this.focus(i + 1);
    }

    private focus(i: number): void {
        setTimeout(() => (document.getElementById(this.p + 'bp' + i) as HTMLInputElement | null)?.focus());
    }
}
