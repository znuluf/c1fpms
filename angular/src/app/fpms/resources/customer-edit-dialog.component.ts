import { Component, EventEmitter, Input, OnChanges, Output, signal } from '@angular/core';
import { FpmsPage } from '@shared/fpms/fpms-page';
import { EMPTY_GUID } from '@shared/fpms/farm-time';
import { priceTermsLabel } from '@shared/fpms/labels';
import { PHONE_MESSAGE, tidyPhone } from '@shared/fpms/phone';
import { FPMS_IMPORTS } from '../shared-imports';

/** Adds or edits a customer (Ref 7.2, DEC-153). Used on the Customers list and on the customer's own page, in place. */
@Component({
    selector: 'fpms-customer-edit-dialog',
    standalone: true,
    imports: FPMS_IMPORTS,
    template: `
        <div class="fpms-dialog-backdrop">
            <div class="fpms-dialog" role="dialog" aria-modal="true" aria-labelledby="customer-dialog-title">
                <div class="fpms-dialog-body fpms-space-0">
                    <div class="fpms-panel fpms-panel-outline fpms-panel-primary">
                        <div class="fpms-panel-head">
                            <h3 id="customer-dialog-title" class="fpms-panel-title">
                                {{ form.id === empty ? 'New customer' : 'Edit ' + customer?.name }}
                            </h3>
                        </div>
                        <form
                            #f="ngForm"
                            (ngSubmit)="save()"
                            fpmsReview="customer"
                            [fpmsReviewNew]="form.id === empty"
                            novalidate>
                            <div class="fpms-panel-body">
                                <div class="fpms-field">
                                    <span class="fpms-group-label" id="bt-l">
                                        Customer type
                                        <span class="fpms-danger">*</span>
                                    </span>
                                    <div class="fpms-radio-row" role="radiogroup" aria-labelledby="bt-l">
                                        @for (o of Options.customerType; track o.value) {
                                            <div class="fpms-check fpms-check-radio fpms-check-inline">
                                                <input
                                                    type="radio"
                                                    class="fpms-check-input"
                                                    [id]="'bt' + o.value"
                                                    name="customerType"
                                                    [value]="o.value"
                                                    [(ngModel)]="form.customerType" />
                                                <label class="fpms-check-label" [for]="'bt' + o.value">
                                                    {{ o.label }}
                                                </label>
                                            </div>
                                        }
                                    </div>
                                </div>
                                <div class="fpms-grid-row">
                                    <div class="fpms-field fpms-col-md-5">
                                        <label for="cn">
                                            Customer name
                                            <span class="fpms-danger">*</span>
                                        </label>
                                        <input
                                            id="cn"
                                            class="fpms-control"
                                            name="name"
                                            [(ngModel)]="form.name"
                                            required
                                            maxlength="150" />
                                    </div>
                                    @if (form.customerType === 2) {
                                        <div class="fpms-field fpms-col-md-4">
                                            <label for="cp">Contact person</label>
                                            <input
                                                id="cp"
                                                class="fpms-control"
                                                name="contactPerson"
                                                [(ngModel)]="form.contactPerson"
                                                maxlength="100" />
                                        </div>
                                    }
                                    <div class="fpms-field fpms-col-md-3">
                                        <label for="ph">Phone</label>
                                        <input
                                            id="ph"
                                            fpmsPhone
                                            class="fpms-control"
                                            [class.is-invalid]="ph.invalid && ph.touched"
                                            name="phone"
                                            [(ngModel)]="form.phone"
                                            #ph="ngModel"
                                            aria-describedby="phHelp" />
                                        <small
                                            id="phHelp"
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
                                </div>
                                <div class="fpms-grid-row">
                                    <div class="fpms-field fpms-col-md-5">
                                        <label for="em">Email</label>
                                        <input
                                            id="em"
                                            type="email"
                                            email
                                            class="fpms-control"
                                            [class.is-invalid]="em.invalid && em.touched"
                                            name="email"
                                            [(ngModel)]="form.email"
                                            #em="ngModel"
                                            maxlength="256"
                                            autocomplete="off"
                                            aria-describedby="emHelp" />
                                        <small
                                            id="emHelp"
                                            class="fpms-help"
                                            [class.fpms-danger]="em.invalid && em.touched"
                                            [class.fpms-muted]="!(em.invalid && em.touched)">
                                            {{
                                                em.invalid && em.touched
                                                    ? 'Enter an email like name@example.com, or leave it blank.'
                                                    : 'Optional.'
                                            }}
                                        </small>
                                    </div>
                                    <div class="fpms-field fpms-col-md-7">
                                        <label for="ad">Address</label>
                                        <input
                                            id="ad"
                                            class="fpms-control"
                                            name="address"
                                            [(ngModel)]="form.address"
                                            maxlength="300" />
                                    </div>
                                </div>
                                <!-- DEC-267: the price a new sale for this customer starts with; each sale can still change it. -->
                                <div class="fpms-field">
                                    <label for="dpt">Price terms for new sales</label>
                                    <select id="dpt" class="fpms-control" name="defaultPriceTermsId" [(ngModel)]="form.defaultPriceTermsId" aria-describedby="dpt-h">
                                        <option [ngValue]="null">None: start with the terms last used with this customer</option>
                                        @for (p of prices(); track p.id) {
                                            <option [ngValue]="p.id">{{ priceLabel(p) }}</option>
                                        }
                                        @if (form.defaultPriceTermsId && !hasPrice(form.defaultPriceTermsId)) {
                                            <option [ngValue]="form.defaultPriceTermsId">No longer in Farm settings: choose another</option>
                                        }
                                    </select>
                                    <small id="dpt-h" class="fpms-help fpms-muted">
                                        @if (prices().length) {
                                            A new sale for this customer starts with this price. Each sale can still change it.
                                        } @else {
                                            The farm has no Base-[grams] prices yet. Add them in Farm settings.
                                        }
                                    </small>
                                </div>
                                @if (form.customerType === 1) {
                                    <div class="fpms-check fpms-check-box">
                                        <input
                                            type="checkbox"
                                            class="fpms-check-input"
                                            id="pn"
                                            name="privacyNoticeAcknowledged"
                                            [(ngModel)]="form.privacyNoticeAcknowledged"
                                            [disabled]="!!form.privacyNoticeAcknowledgedAtUtc"
                                            required />
                                        <label class="fpms-check-label" for="pn">
                                            I told this customer that their name and contact details are kept for the
                                            farm's sales records (Data Privacy Act of 2012).
                                            <span class="fpms-danger">*</span>
                                        </label>
                                        @if (form.privacyNoticeAcknowledgedAtUtc) {
                                            <small class="fpms-help fpms-muted">
                                                Confirmed {{ form.privacyNoticeAcknowledgedAtUtc | farmDateTime }}.
                                            </small>
                                        }
                                    </div>
                                }
                            </div>
                            <div class="fpms-panel-foot">
                                <button
                                    type="submit"
                                    class="fpms-button fpms-button-primary fpms-icon-gap"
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
        </div>
    `,
})
export class CustomerEditDialogComponent extends FpmsPage implements OnChanges {
    /** The customer to edit, or null to add one. */
    @Input() customer: any | null = null;
    @Output() closed = new EventEmitter<void>();
    /** The saved customer's id. */
    @Output() saved = new EventEmitter<string>();

    readonly PHONE_MESSAGE = PHONE_MESSAGE;
    readonly empty = EMPTY_GUID;
    form: any = this.blank();

    /** The farm's active Base-[grams] prices (Farm settings), to choose this customer's from. */
    readonly prices = signal<any[]>([]);

    readonly priceLabel = priceTermsLabel;

    hasPrice(id: string): boolean {
        return this.prices().some((p) => p.id === id);
    }

    ngOnChanges(): void {
        void this.api
            .get<any[]>('Sale', 'GetBaseGramsPrices')
            .then((r) => this.prices.set(r ?? []))
            .catch(() => this.prices.set([]));
        const b = this.customer;
        this.form = b
            ? {
                  id: b.id,
                  customerType: b.customerType,
                  name: b.name,
                  contactPerson: b.contactPerson ?? '',
                  phone: tidyPhone(b.phone),
                  email: b.email ?? '',
                  address: b.address ?? '',
                  isActive: b.isActive,
                  defaultPriceTermsId: b.defaultPriceTermsId ?? null,
                  privacyNoticeAcknowledged: b.privacyNoticeAcknowledged,
                  privacyNoticeAcknowledgedAtUtc: b.privacyNoticeAcknowledgedAtUtc,
              }
            : this.blank();
    }

    async save(): Promise<void> {
        let id = '';
        if (await this.act(async () => (id = await this.api.post<string>('Customer', 'Save', this.form)))) {
            this.notifySaved(this.form.id === EMPTY_GUID ? 'Customer added.' : 'Customer saved.');
            this.saved.emit(id);
            this.closed.emit();
        }
    }

    private blank(): any {
        return {
            id: EMPTY_GUID,
            customerType: 2,
            name: '',
            contactPerson: '',
            phone: '',
            email: '',
            address: '',
            isActive: true,
            defaultPriceTermsId: null,
            privacyNoticeAcknowledged: false,
        };
    }
}
