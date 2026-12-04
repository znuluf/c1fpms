import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { ControlContainer, FormsModule, NgForm } from '@angular/forms';

/**
 * The fry cost as written on the hatchery's receipt (DEC-202): one total, typed as it reads. It is never worked out from
 * a price per PL; what it comes to per PL counted is shown only as a guide. Edits `m.costPhp` in place.
 */
@Component({
    selector: 'fpms-pl-cost',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.Default,
    imports: [FormsModule],
    viewProviders: [{ provide: ControlContainer, useExisting: NgForm }],
    template: `
        <label [for]="inputId">Amount on the receipt (₱)</label>
        <input [id]="inputId" type="number" min="0" step="0.01" inputmode="decimal" class="fpms-control" [name]="inputId" [(ngModel)]="m.costPhp" [attr.aria-describedby]="inputId + '-h'" />
        <small [id]="inputId + '-h'" class="fpms-help fpms-muted">{{ help() }}</small>
    `,
})
export class PlCostComponent {
    /** The form model; `costPhp` holds the total on the hatchery's receipt. */
    @Input({ required: true }) m!: { costPhp?: number | null };
    /** The farm's count, for the per-PL guide only. */
    @Input() plCounted: number | null | undefined;
    @Input() inputId = 'cost';

    help(): string {
        const total = Number(this.m?.costPhp);
        const n = Number(this.plCounted) || 0;
        if (!(this.m?.costPhp != null && (this.m.costPhp as unknown) !== '' && total >= 0)) {
            return "The total on the hatchery's receipt. Leave it empty until the receipt is in hand.";
        }
        if (!n) {
            return 'Shared between the ponds by PL stocked.';
        }
        const peso = (v: number, d: number) => '₱' + v.toLocaleString('en-PH', { minimumFractionDigits: d, maximumFractionDigits: d });
        return `Comes to ${peso(total / n, 4)} per PL counted. Shared between the ponds by PL stocked.`;
    }
}
