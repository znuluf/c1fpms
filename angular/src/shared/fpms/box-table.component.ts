import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { NumPipe } from './pipes';

/** A sale's boxes as handed over (DEC-228): one row per group, a part-full box its own row, with the totals. */
export interface BoxRow {
    rowNo: number;
    containerName: string;
    count: number;
    kg: number;
}

/** The "Boxes handed over" table on the dispatch receipt and the tally sheets. */
@Component({
    selector: 'fpms-box-table',
    standalone: true,
    imports: [NumPipe],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <table class="fpms-doc-table">
            <caption class="fpms-text-start fpms-small fpms-weight-bold" style="caption-side: top; color: var(--fpms-text)">{{ caption }}</caption>
            <thead><tr><th scope="col">Box</th><th scope="col" class="num">Boxes</th><th scope="col" class="num">Kg</th></tr></thead>
            <tbody>
                @for (b of boxes; track b.rowNo) {
                    <tr><td>{{ b.containerName }}</td><td class="num">{{ b.count | num: 0 }}</td><td class="num">{{ b.kg | num: 2 }}</td></tr>
                }
            </tbody>
            <tfoot><tr><td>Total</td><td class="num">{{ count() | num: 0 }}</td><td class="num">{{ kg() | num: 2 }}</td></tr></tfoot>
        </table>
    `,
})
export class BoxTableComponent {
    @Input() boxes: BoxRow[] = [];
    @Input() caption = 'Boxes handed over';

    count(): number {
        return (this.boxes ?? []).reduce((n, b) => n + b.count, 0);
    }

    kg(): number {
        return Math.round((this.boxes ?? []).reduce((n, b) => n + Number(b.kg), 0) * 1000) / 1000;
    }
}
