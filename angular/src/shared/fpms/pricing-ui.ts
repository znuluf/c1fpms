import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { ControlContainer, FormsModule, NgForm } from '@angular/forms';
import { FPMS_PIPES } from './pipes';
import { StrictNumberInputDirective } from './strict-number-input.directive';


/**
 * Payment terms, due date and, for a new sale, the amount paid now: one block for every form that records a sale
 * (DEC-85). It edits `m` in place (`paymentTerms`, `dueDate`, `paidNow`, `paidMethod`).
 */
@Component({
    selector: 'fpms-sale-payment',
    standalone: true,
    imports: [CommonModule, FormsModule, ...FPMS_PIPES, StrictNumberInputDirective],
    viewProviders: [{ provide: ControlContainer, useExisting: NgForm }],
    template: `
        @if (m) {
            @if (showPaidNow) {
                <div class="custom-control custom-checkbox mb-2">
                    <input type="checkbox" class="custom-control-input" [id]="key + 'full'" [name]="key + 'full'" [(ngModel)]="m.paidInFull" (ngModelChange)="changed.emit()" />
                    <label class="custom-control-label" [for]="key + 'full'">Paid in full on the day ({{ total | php }})</label>
                </div>
            }
            @if (showPaidNow && m.paidInFull) {
                <div class="form-row">
                    <div class="form-group col-md-4">
                        <label [for]="key + 'pmf'">Paid by</label>
                        <input [id]="key + 'pmf'" class="form-control" [name]="key + 'pmf'" [(ngModel)]="m.paidMethod" (ngModelChange)="changed.emit()" maxlength="50" placeholder="Cash" />
                    </div>
                </div>
            } @else {
            <div class="form-row">
                <div class="form-group col-md-4">
                    <label [for]="key + 'pt'">Payment terms</label>
                    <input [id]="key + 'pt'" class="form-control" [name]="key + 'pt'" [(ngModel)]="m.paymentTerms" (ngModelChange)="changed.emit()" maxlength="200" placeholder="e.g. cash, 50% on delivery, balance in 15 days" />
                </div>
                <div class="form-group col-md-4">
                    <label [for]="key + 'dd'">Due date</label>
                    <input [id]="key + 'dd'" type="date" class="form-control" [name]="key + 'dd'" [(ngModel)]="m.dueDate" (ngModelChange)="changed.emit()" [min]="minDue || null" />
                    <small class="form-text text-muted">For credit; shows Overdue when unpaid after it.</small>
                </div>
                @if (showPaidNow) {
                    <div class="form-group col-md-4">
                        <label [for]="key + 'pn'">Paid now (₱)</label>
                        <div class="input-group">
                            <input [id]="key + 'pn'" type="number" min="0" step="0.01" class="form-control" [name]="key + 'pn'" [(ngModel)]="m.paidNow" (ngModelChange)="changed.emit()" />
                            <div class="input-group-append">
                                <button type="button" class="btn btn-outline-secondary" (click)="payInFull()">Paid in full</button>
                            </div>
                        </div>
                        <input class="form-control form-control-sm mt-1" [name]="key + 'pm'" [(ngModel)]="m.paidMethod" (ngModelChange)="changed.emit()" maxlength="50" placeholder="cash, bank transfer, GCash" aria-label="Payment method" />
                    </div>
                }
            </div>
            @if (showPaidNow) {
                <small class="form-text text-muted">Later payments are recorded from the sales list or the dispatch receipt.</small>
            }
            }
        }
    `,
})
export class SalePaymentComponent {
    @Input() m: any;
    @Input() key = 'pay';
    /** The sale total, for "Paid in full". */
    @Input() total = 0;
    /** The sale date: the due date cannot be before it. */
    @Input() minDue: string | null = null;
    /** Only a new sale takes a payment on the form; later payments are recorded from the sales list. */
    @Input() showPaidNow = true;
    @Output() changed = new EventEmitter<void>();

    payInFull(): void {
        this.m.paidNow = this.total;
        this.changed.emit();
    }
}
