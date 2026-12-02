import { ChangeDetectionStrategy, Component, Input, OnChanges, SimpleChanges, signal } from '@angular/core';
import { ControlContainer, FormsModule, NgForm } from '@angular/forms';

type Mode = 'perPl' | 'perThousand' | 'total';

/**
 * PL cost with the arithmetic done for the farmer (DEC-164): hatcheries quote a price per PL (₱0.25) or per thousand
 * (₱250 per 1,000), and the delivery keeps the total. Pick how the price is given, type it, and the total is worked
 * out from the PL billed: the PL ordered, else the PL counted. Edits `m.costPhp` (the total) in place.
 */
@Component({
    selector: 'fpms-pl-cost',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [FormsModule],
    viewProviders: [{ provide: ControlContainer, useExisting: NgForm }],
    template: `
        <label [for]="inputId">PL cost (₱)</label>
        <div class="fpms-input-group">
            <input [id]="inputId" type="number" min="0" [step]="mode() === 'perPl' ? 0.0001 : 0.01" class="fpms-control" [name]="inputId" [ngModel]="price()" (ngModelChange)="setPrice($event)" [attr.aria-describedby]="inputId + '-h'" />
            <select class="fpms-control fpms-receipt-unit" [name]="inputId + '-m'" [ngModel]="mode()" (ngModelChange)="setMode($event)" aria-label="How the price is given">
                <option value="perPl">per PL</option>
                <option value="perThousand">per 1,000 PL</option>
                <option value="total">total</option>
            </select>
        </div>
        <small [id]="inputId + '-h'" class="fpms-help fpms-muted">{{ help() }}</small>
    `,
})
export class PlCostComponent implements OnChanges {
    /** The form model; `costPhp` holds the delivery's total PL cost. */
    @Input({ required: true }) m!: { costPhp?: number | null };
    @Input() plOrdered: number | null | undefined;
    @Input() plCounted: number | null | undefined;
    @Input() inputId = 'cost';

    readonly mode = signal<Mode>('perPl');
    readonly price = signal<number | null>(null);
    private started = false;

    /** The PL the hatchery bills: what was ordered (extras it adds are usually free), else what was counted. */
    private billed(): number {
        return Number(this.plOrdered) > 0 ? Number(this.plOrdered) : Number(this.plCounted) > 0 ? Number(this.plCounted) : 0;
    }

    ngOnChanges(changes: SimpleChanges): void {
        if (changes['m']) {
            this.started = false;
        }
        if (!this.started && this.m) {
            // A saved cost opens as the total, so nothing is re-worked; a new one starts per PL, as hatcheries quote.
            this.started = true;
            const total = this.m.costPhp;
            if (total != null && (total as unknown) !== '') {
                this.mode.set('total');
                this.price.set(Number(total));
            }
            return;
        }
        if ((changes['plOrdered'] || changes['plCounted']) && this.mode() !== 'total') {
            this.apply();
        }
    }

    setPrice(v: unknown): void {
        this.price.set(v === '' || v == null ? null : Number(v));
        this.apply();
    }

    /** Switching keeps the same total and shows the price in the new way. */
    setMode(mode: Mode): void {
        const total = this.m.costPhp;
        const n = this.billed();
        this.mode.set(mode);
        if (total == null || (total as unknown) === '') {
            this.price.set(null);
        } else if (mode === 'total') {
            this.price.set(Number(total));
        } else if (n > 0) {
            this.price.set(round(mode === 'perPl' ? Number(total) / n : (Number(total) / n) * 1000, mode === 'perPl' ? 4 : 2));
        }
    }

    private apply(): void {
        const p = this.price();
        const n = this.billed();
        if (p == null) {
            this.m.costPhp = null;
        } else if (this.mode() === 'total') {
            this.m.costPhp = p;
        } else if (n > 0) {
            this.m.costPhp = round(this.mode() === 'perPl' ? p * n : (p * n) / 1000, 2);
        } else {
            this.m.costPhp = null;
        }
    }

    help(): string {
        const p = this.price();
        const n = this.billed();
        const peso = (v: number, d = 2) => '₱' + v.toLocaleString('en-PH', { minimumFractionDigits: d, maximumFractionDigits: d });
        const count = n.toLocaleString('en-PH');
        const basis = Number(this.plOrdered) > 0 ? 'PL ordered' : 'PL counted';
        if (p == null) {
            return 'The price the hatchery quoted, per PL or per 1,000 PL, or the total on its invoice.';
        }
        if (this.mode() === 'total') {
            return n > 0 ? `${peso(p / n, 4)} per PL · ${peso((p / n) * 1000)} per 1,000 PL, for ${count} ${basis}.` : 'Total for the delivery.';
        }
        if (n === 0) {
            return 'Enter the PL ordered to work out the total.';
        }
        return `= ${peso(Number(this.m.costPhp) || 0)} for ${count} ${basis}.`;
    }
}

function round(v: number, digits: number): number {
    const f = 10 ** digits;
    return Math.round(v * f) / f;
}
