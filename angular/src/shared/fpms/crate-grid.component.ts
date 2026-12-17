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
    /** Containers in the column; 0 for the empty columns that fill out the page. */
    count: number;
}

/**
 * The container tally laid out like the farm's paper tally sheet (DEC-228): pairs of columns, the container number and its
 * weight, numbered down each pair, up to 7 pairs to a page, with a total under each weight column. The blank sheet has the
 * paper's 30 rows by 7 pairs (210); a recorded tally shows only the filled cells, spread across the pairs.
 *
 * Used by the harvest tally sheet, the customer tally sheet, the dispatch receipt and the blank tally sheet.
 */
@Component({
    selector: 'fpms-crate-grid',
    standalone: true,
    imports: [CommonModule, ...FPMS_PIPES],
    host: { class: 'fpms-crate-grid-host' },
    template: `
        @let info = containerInfo();
        @let bandList = bands();
        @for (band of bandList; track $index; let lastBand = $last) {
            <table class="fpms-crate-grid is-paper" [class.is-blank]="blank > 0" [style.width.%]="(band.length / colsPerBand) * 100" [style.--fpms-pairs]="band.length">
                @let caption = effectiveHeading(info);
                @if (caption || bandList.length > 1) {
                    <caption class="fpms-crate-caption">
                        {{ caption || (kind === 'box' ? 'Boxes' : 'Containers') }}
                        @if (bandList.length > 1) {
                            <span class="fpms-crate-band-range"> {{ caption ? '· ' : '' }}{{ band[0].startNo }}–{{ band[band.length - 1].endNo }}</span>
                        }
                    </caption>
                }
                <thead>
                    <tr>
                        @for (col of band; track col.startNo; let first = $first) {
                            @if (!first) { <th class="gap" aria-hidden="true"></th> }
                            <th scope="col" class="no">{{ kind === 'box' ? 'Box no.' : 'Container no.' }}</th>
                            <th scope="col" class="kg">Weight (kg)</th>
                        }
                    </tr>
                </thead>
                <tbody>
                    @for (r of rowIndices(); track r) {
                        <tr>
                            @for (col of band; track col.startNo; let first = $first) {
                                @if (!first) { <td class="gap" aria-hidden="true"></td> }
                                @let c = col.items[r];
                                <td class="no">{{ c ? c.crateNo : blank > 0 ? col.startNo + r : '' }}</td>
                                <td class="kg">
                                    @if (c && blank === 0) {
                                        {{ c.kg | num: 2 }}
                                        @if (c.mark) { <b class="mark">{{ c.mark }}</b> }
                                        @if (info.mixed && c.containerName) { <span class="ctype">{{ c.containerName }}</span> }
                                    }
                                </td>
                            }
                        </tr>
                    }
                    <tr class="col-totals">
                        @for (col of band; track col.startNo; let first = $first) {
                            @if (!first) { <td class="gap" aria-hidden="true"></td> }
                            <td class="no">Total</td>
                            <td class="kg">{{ blank > 0 || !col.count ? '' : (col.kg | num: 2) }}</td>
                        }
                    </tr>
                </tbody>
                @if (lastBand) {
                    <tfoot>
                        <tr>
                            <td [attr.colspan]="band.length * 3 - 1">
                                <div class="fpms-crate-foot-row">
                                    @if (blank > 0) {
                                        <span>
                                            <!-- The caption names the container, so the line stays short (DEC-231). -->
                                            Count <span class="fill"></span>
                                            Empty weight each
                                            @if (emptyWeightKg != null && emptyWeightKg > 0) {
                                                <strong>{{ emptyWeightKg | num: 2 }} kg</strong>
                                            } @else {
                                                <span class="fill short"></span> kg
                                            }
                                        </span>
                                        <span class="num">Total <span class="fill short"></span> kg</span>
                                    } @else {
                                        <span>
                                            {{ countText(info) }}
                                            @if (tareKg() > 0) { · {{ tareKg() | num: 2 }} kg of container weight taken off }
                                        </span>
                                        <span class="num">{{ totalKg() | num: 2 }} kg</span>
                                    }
                                </div>
                            </td>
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
    /** Rows down each pair of columns, as on the paper sheet. */
    @Input() perCol = 30;
    /** Pairs of columns (number and weight) side by side on a page: 7 × 30 = 210 containers. */
    @Input() colsPerBand = 7;
    /** Print this many empty numbered boxes instead of `crates`. */
    @Input() blank = 0;
    /** Optional explicit heading override; when omitted, derives from the container name(s). */
    @Input() heading = '';
    /** Optional explicit container name (used on the blank tally sheet when a container type is selected). */
    @Input() containerLabel = '';
    /** Optional known empty weight per container (shown on the blank tally sheet footer). */
    @Input() emptyWeightKg: number | null = null;
    /** What is tallied: the harvest's containers, or the boxes a sale was handed over in (DEC-228). */
    @Input() kind: 'container' | 'box' = 'container';
    /** Keys used in the boxes (for example the dispatch receipts on a split harvest) and what each means. */
    @Input() legend: { key: string; label: string }[] = [];

    containerInfo(): ContainerSummary {
        return summarizeContainers(this.crates);
    }

    effectiveSingular(info: ContainerSummary): string {
        const custom = (this.containerLabel ?? '').trim();
        return custom || info.singular;
    }

    /**
     * The caption over the grid. A recorded tally of one kind of container has none: the column says "Box no." or
     * "Container no." and the line under it gives the count and any container weight taken off. Mixed containers say so,
     * and the blank sheet names the container to weigh.
     */
    effectiveHeading(info: ContainerSummary): string {
        if (this.heading) {
            return this.heading;
        }
        const label = this.effectiveSingular(info);
        if (this.blank > 0) {
            return `${label} tally: write each one's kg beside its number`;
        }
        return info.mixed ? `${label} tally, net kg` : '';
    }

    /** A short count under the tally: "50 boxes", "25 containers", "12 containers (8 Crate 20 kg · 4 Tub)": the app's word, whatever the type. */
    countText(info: ContainerSummary): string {
        const n = (this.crates ?? []).length;
        const plural = (word: string) => `${n} ${word}${n === 1 ? '' : word.endsWith('x') ? 'es' : 's'}`;
        if (this.kind === 'box') {
            return plural('box');
        }
        if (info.mixed) {
            return `${plural('container')} (${info.breakdownText})`;
        }
        // DEC-278: a tally of one kind of container names it.
        return info.breakdown.length === 1 ? `${plural('container')} (${info.singular})` : plural('container');
    }

    /**
     * Rows down each pair. The blank sheet has the paper's 30. A recorded tally shows only filled cells, spread across the
     * pairs so the sheet stays wide and short: 17 crates are 3 rows over 6 pairs, still numbered down each pair.
     */
    rowsPerCol(): number {
        if (this.blank > 0) {
            return this.perCol;
        }
        const n = (this.crates ?? []).length;
        return Math.min(this.perCol, Math.max(1, Math.ceil(n / this.colsPerBand)));
    }

    /**
     * Splits the containers into pages of up to `colsPerBand` pairs of `rowsPerCol()` rows, in order, down each pair. The blank
     * sheet shows every pair; a recorded tally only the pairs that hold containers.
     */
    bands(): GridColumn[][] {
        const list: GridCrate[] =
            this.blank > 0
                ? Array.from({ length: this.blank }, (_, i) => ({ crateNo: i + 1, kg: 0 }))
                : (this.crates ?? []);
        if (!list.length) {
            return [];
        }
        const rows = this.rowsPerCol();
        const perPage = rows * this.colsPerBand;
        const pages = Math.ceil(list.length / perPage);
        const result: GridColumn[][] = [];
        for (let p = 0; p < pages; p++) {
            const band: GridColumn[] = [];
            for (let c = 0; c < this.colsPerBand; c++) {
                const from = p * perPage + c * rows;
                const slice = list.slice(from, from + rows);
                if (!slice.length) {
                    break;
                }
                band.push({
                    startNo: slice[0].crateNo,
                    endNo: slice[slice.length - 1].crateNo,
                    items: Array.from({ length: rows }, (_, r) => slice[r] ?? null),
                    kg: crateKg(slice),
                    count: slice.length,
                });
            }
            result.push(band);
        }
        return result;
    }

    rowIndices(): number[] {
        return Array.from({ length: this.rowsPerCol() }, (_, i) => i);
    }

    totalKg(): number {
        return crateKg(this.crates);
    }

    tareKg(): number {
        return Math.round((this.crates ?? []).reduce((s, c) => s + (Number(c.tareKg) || 0), 0) * 1000) / 1000;
    }
}
