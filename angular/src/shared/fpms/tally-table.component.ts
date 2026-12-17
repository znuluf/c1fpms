import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { FPMS_PIPES } from './pipes';
import { summarizeContainers } from './crates';

/** One container on a tally: its number and the farm's net kg; on a sale, the kg the customer received; on a harvest, its sale. */
export interface TallyRow {
    harvestId?: string;
    crateNo: number;
    containerName?: string | null;
    /** Net kg on the harvest tally (the farm's weighing). */
    kg: number;
    /** DEC-235: the kg the customer received in it; null or absent means the same as kg. */
    customerKg?: number | null;
    saleId?: string | null;
    /** "DR-2026-0012 · Calumpang", for the Sale column. */
    saleLabel?: string | null;
}

/**
 * The tally on screen (DEC-235): one table for the harvest and for each sale, so both show the same containers the same way.
 * Container no., container, kg on the harvest tally; on a sale, the customer's kg (editable where the sale can be changed);
 * on a harvest, the sale each container went to. The printed sheets lay the same containers out as the paper grid
 * (`fpms-crate-grid`).
 */
@Component({
    selector: 'fpms-tally-table',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [FormsModule, RouterLink, ...FPMS_PIPES],
    template: `
        <!-- A long tally scrolls in its card: a container is found by its number instead of by scrolling (MSU demo run). -->
        @if (rows.length > 12) {
            <div class="fpms-tally-find" data-review-skip>
                <label class="fpms-small fpms-no-bottom" [for]="uid + '-find'">Go to container no.</label>
                <input type="number" inputmode="numeric" min="1" step="1" class="fpms-control fpms-control-compact fpms-tally-find-input" [id]="uid + '-find'"
                    [ngModel]="findNo" (ngModelChange)="findNo = $event; findMiss.set(false)" [ngModelOptions]="{ standalone: true }" (keydown.enter)="$event.preventDefault(); goTo()" />
                <button type="button" class="fpms-button fpms-button-compact fpms-button-secondary" (click)="goTo()">Go</button>
                @if (findMiss()) { <span class="fpms-small fpms-danger" role="alert">No container {{ findNo }} on this tally.</span> }
            </div>
        }
        <div class="fpms-table-scroll fpms-tally-scroll" [class.is-long]="rows.length > 12">
            <table class="fpms-data-table fpms-table-compact fpms-no-bottom">
                @if (caption) { <caption class="fpms-visually-hidden">{{ caption }}</caption> }
                <thead>
                    <tr>
                        <th scope="col" class="fpms-align-end">{{ numberHeading() }}</th>
                        @if (named()) { <th scope="col" class="fpms-tally-name">Container</th> }
                        <th scope="col" class="fpms-align-end">{{ customer ? 'Harvest kg' : 'Kg' }}</th>
                        @if (customer) { <th scope="col" class="fpms-align-end">Customer's kg</th> }
                        @if (showSale) { <th scope="col">Sale</th> }
                    </tr>
                </thead>
                <tbody>
                    @for (r of rows; track (r.harvestId ?? '') + r.crateNo) {
                        @let diff = differs(r);
                        <tr [id]="uid + '-c' + r.crateNo + (r.harvestId ?? '')" [class.is-found]="found() === r.crateNo">
                            <td class="fpms-align-end align-middle">
                                {{ r.crateNo }}
                                <!-- DEC-278: on a phone the Container column gives way, so a mixed tally names the kind here. -->
                                @if (named() && r.containerName) { <div class="fpms-small fpms-muted fpms-tally-name-phone">{{ r.containerName }}</div> }
                            </td>
                            @if (named()) { <td class="align-middle fpms-tally-name">{{ r.containerName || '—' }}</td> }
                            <td class="fpms-align-end align-middle">{{ r.kg | num: 3 }}</td>
                            @if (customer) {
                                <td class="fpms-align-end align-middle">
                                    @if (editable) {
                                        <input type="number" inputmode="decimal" min="0.001" max="1000" step="0.001" class="fpms-control fpms-control-compact fpms-align-end fpms-tally-input" [name]="'ck' + r.crateNo" [ngModel]="r.customerKg ?? r.kg" (ngModelChange)="kgChange.emit({ row: r, kg: $event })" [disabled]="disabled" [attr.aria-label]="'Customer\\'s kg in container ' + r.crateNo" />
                                    } @else {
                                        {{ (r.customerKg ?? r.kg) | num: 3 : true }}
                                    }
                                    @if (diff) { <div class="fpms-small fpms-muted">{{ diff > 0 ? '+' : '−' }}{{ (diff > 0 ? diff : -diff) | num: 3 : true }} kg</div> }
                                </td>
                            }
                            @if (showSale) {
                                <td class="align-middle">
                                    @if (r.saleId) {
                                        <a [routerLink]="['/app/sales', r.saleId]">{{ r.saleLabel || 'Sale' }}</a>
                                        @if (diff) { <div class="fpms-small fpms-muted">Customer's kg {{ r.customerKg | num: 3 : true }}</div> }
                                    } @else {
                                        <span class="fpms-muted">Not on a sale</span>
                                    }
                                </td>
                            }
                        </tr>
                    }
                </tbody>
                <tfoot>
                    <tr class="fpms-weight-bold">
                        <td class="fpms-align-end">{{ rows.length }} {{ rows.length === 1 ? 'container' : 'containers' }}</td>
                        @if (named()) { <td class="fpms-tally-name"></td> }
                        <td class="fpms-align-end">{{ total(false) | num: 3 }} kg</td>
                        @if (customer) { <td class="fpms-align-end">{{ total(true) | num: 3 }} kg</td> }
                        @if (showSale) { <td class="fpms-weight-normal">{{ onSale() }} on a sale</td> }
                    </tr>
                </tfoot>
            </table>
        </div>
    `,
})
export class TallyTableComponent {
    private static next = 0;
    @Input() rows: TallyRow[] = [];
    /** Show the customer's kg column (a sale). */
    @Input() customer = false;
    /** The customer's kg can be typed. */
    @Input() editable = false;
    @Input() disabled = false;
    /** Show the sale each container went to (a harvest). */
    @Input() showSale = false;
    @Input() caption = '';
    @Output() kgChange = new EventEmitter<{ row: TallyRow; kg: number | null }>();

    readonly uid = `fpms-tally-${++TallyTableComponent.next}`;
    findNo: number | null = null;
    readonly findMiss = signal(false);
    readonly found = signal<number | null>(null);

    /** Scrolls the tally to the container typed, marks its row and puts the cursor in its customer's kg. */
    goTo(): void {
        const no = Number(this.findNo);
        const row = this.rows.find((r) => r.crateNo === no);
        this.findMiss.set(!row);
        this.found.set(row ? no : null);
        if (!row) {
            return;
        }
        const tr = document.getElementById(this.uid + '-c' + row.crateNo + (row.harvestId ?? ''));
        tr?.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
        tr?.querySelector<HTMLInputElement>('input')?.focus({ preventScroll: true });
    }

    /** DEC-278: a Container column only when the tally mixes kinds; one kind names the number column instead. */
    named(): boolean {
        return summarizeContainers(this.rows).mixed;
    }

    /** "Tub no." for a tally of tubs, else "Container no.". */
    numberHeading(): string {
        const info = summarizeContainers(this.rows);
        return info.breakdown.length === 1 ? `${info.singular} no.` : 'Container no.';
    }

    /** Customer's kg less the harvest kg, or 0 when the same or not given. */
    differs(r: TallyRow): number {
        const c = r.customerKg;
        if (c == null || (c as any) === '') {
            return 0;
        }
        const d = Math.round((Number(c) - r.kg) * 1000) / 1000;
        return Math.abs(d) >= 0.001 ? d : 0;
    }

    total(customer: boolean): number {
        const sum = this.rows.reduce((s, r) => s + (customer && r.customerKg != null && (r.customerKg as any) !== '' ? Number(r.customerKg) || 0 : r.kg), 0);
        return Math.round(sum * 1000) / 1000;
    }

    onSale(): number {
        return this.rows.filter((r) => !!r.saleId).length;
    }
}
