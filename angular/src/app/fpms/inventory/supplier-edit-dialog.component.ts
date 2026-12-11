import { Component, EventEmitter, Input, OnChanges, Output } from '@angular/core';
import { FpmsPage } from '@shared/fpms/fpms-page';
import { EMPTY_GUID } from '@shared/fpms/farm-time';
import { PHONE_MESSAGE, tidyPhone } from '@shared/fpms/phone';
import { FPMS_IMPORTS } from '../shared-imports';

/** Adds or edits a feed or pond stock supplier (DEC-247). Used on the Suppliers tab and on a supplier's page. */
@Component({
    selector: 'fpms-supplier-edit-dialog',
    standalone: true,
    imports: FPMS_IMPORTS,
    template: `
        <div class="fpms-dialog-backdrop">
            <div class="fpms-dialog" role="dialog" aria-modal="true" aria-labelledby="supplier-dialog-title">
                <div class="fpms-dialog-body fpms-space-0">
                    <form
                        class="fpms-panel fpms-panel-outline fpms-panel-primary"
                        #f="ngForm"
                        (ngSubmit)="save()"
                        fpmsReview="supplier"
                        [fpmsReviewNew]="form.id === empty"
                        novalidate>
                        <div class="fpms-panel-head">
                            <h3 id="supplier-dialog-title" class="fpms-panel-title">
                                {{ form.id === empty ? 'Add a supplier' : 'Edit ' + supplier?.name }}
                            </h3>
                            <p class="fpms-small fpms-muted fpms-no-bottom">
                                Where the farm buys feed and pond stock. Hatcheries are kept under Resources.
                            </p>
                        </div>
                        <div class="fpms-panel-body">
                            <div class="fpms-grid-row">
                                <div class="fpms-field fpms-col-md-7">
                                    <label for="sn">
                                        Supplier name
                                        <span class="fpms-danger">*</span>
                                    </label>
                                    <input
                                        id="sn"
                                        class="fpms-control"
                                        name="name"
                                        [(ngModel)]="form.name"
                                        required
                                        maxlength="150"
                                        placeholder="as on their receipts" />
                                    @if (form.id !== empty && form.name?.trim() !== supplier?.name) {
                                        <small class="fpms-help fpms-muted">Its receipts will show the new name.</small>
                                    }
                                </div>
                                <div class="fpms-field fpms-col-md-5">
                                    <label for="scp">Contact person</label>
                                    <input
                                        id="scp"
                                        class="fpms-control"
                                        name="contactPerson"
                                        [(ngModel)]="form.contactPerson"
                                        maxlength="100" />
                                </div>
                            </div>
                            <div class="fpms-grid-row">
                                <div class="fpms-field fpms-col-md-5">
                                    <label for="sph">Phone</label>
                                    <input
                                        id="sph"
                                        fpmsPhone
                                        class="fpms-control"
                                        [class.is-invalid]="ph.invalid && ph.touched"
                                        name="phone"
                                        [(ngModel)]="form.phone"
                                        #ph="ngModel"
                                        aria-describedby="sphHelp" />
                                    <small
                                        id="sphHelp"
                                        class="fpms-help"
                                        [class.fpms-danger]="ph.invalid && ph.touched"
                                        [class.fpms-muted]="!(ph.invalid && ph.touched)">
                                        {{
                                            ph.invalid && ph.touched
                                                ? PHONE_MESSAGE
                                                : 'Optional. Mobile 0917 123 4567 or landline (083) 552 1234.'
                                        }}
                                    </small>
                                </div>
                                <div class="fpms-field fpms-col-md-7">
                                    <label for="sad">Address</label>
                                    <input
                                        id="sad"
                                        class="fpms-control"
                                        name="address"
                                        [(ngModel)]="form.address"
                                        maxlength="300" />
                                </div>
                            </div>
                            <div class="fpms-field">
                                <label for="sno">Notes</label>
                                <textarea
                                    id="sno"
                                    class="fpms-control"
                                    name="notes"
                                    rows="2"
                                    [(ngModel)]="form.notes"
                                    maxlength="1000"
                                    placeholder="optional, e.g. delivery days, payment terms, what they carry"></textarea>
                            </div>
                        </div>
                        <div class="fpms-panel-foot">
                            <button
                                type="submit"
                                class="fpms-button fpms-button-primary"
                                [disabled]="busy() || !f.form.valid">
                                Save
                            </button>
                            <button type="button" class="fpms-button fpms-button-secondary" (click)="closed.emit()">
                                Cancel
                            </button>
                            <fpms-form-hint [form]="f"></fpms-form-hint>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    `,
})
export class SupplierEditDialogComponent extends FpmsPage implements OnChanges {
    /** The supplier to edit, or null to add one. */
    @Input() supplier: any | null = null;
    @Output() closed = new EventEmitter<void>();
    /** The saved supplier's id. */
    @Output() saved = new EventEmitter<string>();

    readonly PHONE_MESSAGE = PHONE_MESSAGE;
    readonly empty = EMPTY_GUID;
    form: any = this.blank();

    ngOnChanges(): void {
        const s = this.supplier;
        this.form = s
            ? {
                  id: s.id,
                  name: s.name,
                  contactPerson: s.contactPerson ?? '',
                  phone: tidyPhone(s.phone),
                  address: s.address ?? '',
                  notes: s.notes ?? '',
                  isActive: s.isActive,
              }
            : this.blank();
    }

    async save(): Promise<void> {
        let id = '';
        if (await this.act(async () => (id = await this.api.post<string>('StockSupplier', 'Save', this.form)))) {
            this.notifySaved(this.form.id === EMPTY_GUID ? 'Supplier added.' : 'Supplier saved.');
            this.saved.emit(id);
            this.closed.emit();
        }
    }

    private blank(): any {
        return { id: EMPTY_GUID, name: '', contactPerson: '', phone: '', address: '', notes: '', isActive: true };
    }
}
