import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';
import { FPMS_PIPES } from './pipes';
import { ContainerSummary, crateKg, summarizeContainers } from './crates';

/** One container box: its number, net kilos, optional container name and optional short mark (e.g. a receipt letter). */
export interface GridCrate {
    crateNo: number;
    kg: number;
    tareKg?: number | null;
    containerName?: string | null;
    /** A one- or two-character key explained in the legend, e.g. "A" for the first dispatch receipt. */
    mark?: string | null;
}

interface GridColumn {
    startNo: number;
    endNo: number;
    items: (GridCrate | null)[];
    kg: number;
}

/**
 * The container tally as vertical columns of numbered boxes, like the farm's paper tally card:
 * containers number top-to-bottom down each column (1–10, 11–20, …) with a column subtotal at the bottom
 * of every column so each column can be checked vertically by hand. Up to `colsPerBand` columns (100 boxes)
 * sit side by side per band so sheets fit A4 portrait cleanly.
 *
 * Used by the harvest tally sheet, the customer tally sheet, the dispatch receipt and the blank tally sheet.
 */
@Component({
    selector: 'fpms-crate-grid',
    standalone: true,
    imports: [CommonModule, ...FPMS_PIPES],
    template: `
        @let info = containerInfo();
        @let bandList = bands();
        @for (band of bandList; track $index; let lastBand = $last) {
            <table class="fpms-crate-grid is-vertical" [class.is-blank]="blank > 0">
                <caption class="fpms-visually-hidden">
                    {{ blank > 0 ? 'Blank ' + effectiveSingular(info) + ' tally' : effectiveSingular(info) + ' tally: container number and net kilograms in vertical columns' }}
                </caption>
                <thead>
                    <tr>
                        <th [attr.colspan]="band.length" scope="col" class="fpms-text-start">
                            {{ effectiveHeading(info) }}
                            @if (bandList.length > 1) {
                                <span class="fpms-crate-band-range"> · #{{ band[0].startNo }}–{{ band[band.length - 1].endNo }}</span>
                            }
                        </th>
                    </tr>
                    <tr class="col-heads">
                        @for (col of band; track col.startNo) {
                            <th scope="col" class="col-head">#{{ col.startNo }}–{{ col.endNo }}</th>
                        }
                    </tr>
                </thead>
                <tbody>
                    @for (r of rowIndices(band); track r) {
                        <tr>
                            @for (col of band; track col.startNo) {
                                @if (col.items[r]; as c) {
                                    <td class="box">
                                        <span class="no">{{ c.crateNo }}</span>
                                        <span class="kg">{{ blank > 0 ? '' : (c.kg | num: 2) }}</span>
                                        @if (c.mark || (info.mixed && c.containerName)) {
                                            <span class="sub">
                                                @if (info.mixed && c.containerName) { <span class="ctype">{{ c.containerName }}</span> }
                                                @if (c.mark) { <b>{{ c.mark }}</b> }
                                            </span>
                                        }
                                    </td>
                                } @else {
                                    <td class="box empty"></td>
                                }
                            }
                        </tr>
                    }
                    <tr class="col-totals">
                        @for (col of band; track col.startNo) {
                            <td class="num col-total">
                                <span class="col-total-label">Sub</span>
                                <span>{{ blank > 0 ? '' : (col.kg | num: 2) }}</span>
                            </td>
                        }
                    </tr>
                </tbody>
                @if (lastBand) {
                    <tfoot>
                        <tr>
                            @if (blank > 0) {
                                <td [attr.colspan]="band.length" class="fpms-text-start">
                                    <div class="fpms-crate-foot-row">
                                        <span>
                                            Total {{ effectivePlural(info) }} <span class="fill"></span>
                                            Empty {{ effectiveSingular(info) }} weight each
                                            @if (emptyWeightKg != null && emptyWeightKg > 0) {
                                                <strong>{{ emptyWeightKg | num: 2 }} kg</strong>
                                            } @else {
                                                <span class="fill short"></span> kg
                                            }
                                        </span>
                                        <span class="num">Total <span class="fill short"></span> kg</span>
                                    </div>
                                </td>
                            } @else {
                                <td [attr.colspan]="band.length" class="fpms-text-start">
                                    <div class="fpms-crate-foot-row">
                                        <span>
                                            {{ countText(info) }}, net of empty {{ effectiveSingular(info) }}
                                            @if (tareKg() > 0) { · {{ tareKg() | num: 2 }} kg of {{ effectiveSingular(info) }} weight subtracted }
                                        </span>
                                        <span class="num">{{ totalKg() | num: 2 }} kg</span>
                                    </div>
                                </td>
                            }
                        </tr>
                    </tfoot>
                }
            </table>
        }
        @if (legend.length) {
            <p class="fpms-crate-legend">
                @for (l of legend; track l.key) {
                    <span><b>{{ l.key }}</b> {{ l.label }}</span>
                }
            </p>
        }
    `,
})
export class CrateGridComponent {
    @Input() crates: GridCrate[] = [];
    /** Number of vertical cells stacked in one column (10 makes 100 containers fit 10×10 on one A4 page). */
    @Input() perCol = 10;
    /** Maximum vertical columns side-by-side in one band before wrapping to the next band. */
    @Input() colsPerBand = 10;
    /** Print this many empty numbered boxes instead of `crates`. */
    @Input() blank = 0;
    /** Optional explicit heading override; when omitted, derives from the container name(s). */
    @Input() heading = '';
    /** Optional explicit container name (used on the blank tally sheet when a container type is selected). */
    @Input() containerLabel = '';
    /** Optional known empty weight per container (shown on the blank tally sheet footer). */
    @Input() emptyWeightKg: number | null = null;
    /** Keys used in the boxes (for example the dispatch receipts on a split harvest) and what each means. */
    @Input() legend: { key: string; label: string }[] = [];

    containerInfo(): ContainerSummary {
        return summarizeContainers(this.crates);
    }

    effectiveSingular(info: ContainerSummary): string {
        const custom = (this.containerLabel ?? '').trim();
        return custom || info.singular;
    }

    effectivePlural(info: ContainerSummary): string {
        const custom = (this.containerLabel ?? '').trim();
        if (custom) {
            return custom;
        }
        return info.heading;
    }

    effectiveHeading(info: ContainerSummary): string {
        if (this.heading) {
            return this.heading;
        }
        const label = this.effectiveSingular(info);
        return this.blank > 0 ? `${label} no. — write the kg in each box` : `${label} no. and net kg`;
    }

    countText(info: ContainerSummary): string {
        const n = (this.crates ?? []).length;
        if (info.mixed) {
            return `${n} containers (${info.breakdownText})`;
        }
        const label = this.effectiveSingular(info);
        if (label === 'Crate') {
            return `${n} crate${n === 1 ? '' : 's'}`;
        }
        return `${n} × ${label}`;
    }

    /** Splits containers into vertical columns of `perCol`, grouped into horizontal bands of up to `colsPerBand` columns. */
    bands(): GridColumn[][] {
        const list: GridCrate[] =
            this.blank > 0
                ? Array.from({ length: this.blank }, (_, i) => ({ crateNo: i + 1, kg: 0 }))
                : (this.crates ?? []);
        if (!list.length) {
            return [];
        }
        const cols: GridColumn[] = [];
        for (let i = 0; i < list.length; i += this.perCol) {
            const slice = list.slice(i, i + this.perCol);
            const items: (GridCrate | null)[] = Array.from({ length: this.perCol }, (_, r) => slice[r] ?? null);
            cols.push({
                startNo: slice[0].crateNo,
                endNo: slice[slice.length - 1].crateNo,
                items,
                kg: crateKg(slice),
            });
        }
        const result: GridColumn[][] = [];
        for (let i = 0; i < cols.length; i += this.colsPerBand) {
            result.push(cols.slice(i, i + this.colsPerBand));
        }
        return result;
    }

    /** Only renders as many rows as the tallest column in this band (e.g. 6 rows if a single column has 6 containers). */
    rowIndices(band: GridColumn[]): number[] {
        const maxRows = band.reduce((m, col) => {
            const filled = col.items.filter((x) => x !== null).length;
            return Math.max(m, filled);
        }, 0);
        return Array.from({ length: maxRows }, (_, i) => i);
    }

    totalKg(): number {
        return crateKg(this.crates);
    }

    tareKg(): number {
        return Math.round((this.crates ?? []).reduce((s, c) => s + (Number(c.tareKg) || 0), 0) * 1000) / 1000;
    }
}
