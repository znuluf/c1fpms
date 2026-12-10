import { PHONE_MESSAGE, tidyPhone } from '@shared/fpms/phone';
import { Component, OnInit, computed, signal } from '@angular/core';
import { FpmsPage } from '@shared/fpms/fpms-page';
import { EMPTY_GUID } from '@shared/fpms/farm-time';
import { FPMS_IMPORTS } from '../shared-imports';
import { PagerState } from '@shared/fpms/pager';
import { ClientListFilter } from '@shared/fpms/client-list';

/** Customers (Ref 7.2, DEC-153, DEC-155): the list; each customer's sales are on their own page. Owner only. */
@Component({
    standalone: true,
    imports: FPMS_IMPORTS,
    template: `
        <fpms-page-header title="Customers" subtitle="Harvest customers and their sales history.">
            <button class="fpms-button fpms-button-primary" (click)="startEdit()" [disabled]="!!form"><i class="fas fa-plus fpms-icon-gap"></i>Add customer</button>
        </fpms-page-header>
        <section class="fpms-page">
            <div class="fpms-page-inner">
                @if (form) {
                    <div class="fpms-dialog-backdrop"><div class="fpms-dialog" role="dialog" aria-modal="true" aria-labelledby="customer-dialog-title"><div class="fpms-dialog-body fpms-space-0">
                        <div class="fpms-panel fpms-panel-outline fpms-panel-primary">
                            <div class="fpms-panel-head"><h3 id="customer-dialog-title" class="fpms-panel-title">{{ form.id === empty ? 'New customer' : 'Edit ' + form.name }}</h3></div>
                            <form #f="ngForm" (ngSubmit)="save()" fpmsReview="customer" [fpmsReviewNew]="form.id === empty" novalidate>
                                <div class="fpms-panel-body">
                                    <div class="fpms-field">
                                        <span class="fpms-group-label" id="bt-l">Customer type <span class="fpms-danger">*</span></span>
                                        <div class="fpms-radio-row" role="radiogroup" aria-labelledby="bt-l">
                                            @for (o of Options.customerType; track o.value) {
                                                <div class="fpms-check fpms-check-radio fpms-check-inline">
                                                    <input type="radio" class="fpms-check-input" [id]="'bt' + o.value" name="customerType" [value]="o.value" [(ngModel)]="form.customerType" />
                                                    <label class="fpms-check-label" [for]="'bt' + o.value">{{ o.label }}</label>
                                                </div>
                                            }
                                        </div>
                                    </div>
                                    <div class="fpms-grid-row">
                                        <div class="fpms-field fpms-col-md-5">
                                            <label for="cn">Customer name <span class="fpms-danger">*</span></label>
                                            <input id="cn" class="fpms-control" name="name" [(ngModel)]="form.name" required maxlength="150" />
                                        </div>
                                        @if (form.customerType === 2) {
                                            <div class="fpms-field fpms-col-md-4">
                                                <label for="cp">Contact person</label>
                                                <input id="cp" class="fpms-control" name="contactPerson" [(ngModel)]="form.contactPerson" maxlength="100" />
                                            </div>
                                        }
                                        <div class="fpms-field fpms-col-md-3">
                                            <label for="ph">Phone</label>
                                            <input id="ph" fpmsPhone class="fpms-control" [class.is-invalid]="ph.invalid && ph.touched" name="phone" [(ngModel)]="form.phone" #ph="ngModel" aria-describedby="phHelp" />
                                            <small id="phHelp" class="fpms-help" [class.fpms-danger]="ph.invalid && ph.touched" [class.fpms-muted]="!(ph.invalid && ph.touched)">{{ ph.invalid && ph.touched ? PHONE_MESSAGE : 'Optional. Mobile 0917 123 4567 or landline (083) 552 1234.' }}</small>
                                        </div>
                                    </div>
                                    <div class="fpms-grid-row">
                                        <div class="fpms-field fpms-col-md-5">
                                            <label for="em">Email</label>
                                            <input id="em" type="email" email class="fpms-control" [class.is-invalid]="em.invalid && em.touched" name="email" [(ngModel)]="form.email" #em="ngModel" maxlength="256" autocomplete="off" aria-describedby="emHelp" />
                                            <small id="emHelp" class="fpms-help" [class.fpms-danger]="em.invalid && em.touched" [class.fpms-muted]="!(em.invalid && em.touched)">{{ em.invalid && em.touched ? 'Enter an email like name@example.com, or leave it blank.' : 'Optional.' }}</small>
                                        </div>
                                        <div class="fpms-field fpms-col-md-7">
                                            <label for="ad">Address</label>
                                            <input id="ad" class="fpms-control" name="address" [(ngModel)]="form.address" maxlength="300" />
                                        </div>
                                    </div>
                                    @if (form.customerType === 1) {
                                        <div class="fpms-check fpms-check-box">
                                            <input type="checkbox" class="fpms-check-input" id="pn" name="privacyNoticeAcknowledged" [(ngModel)]="form.privacyNoticeAcknowledged" [disabled]="!!form.privacyNoticeAcknowledgedAtUtc" required />
                                            <label class="fpms-check-label" for="pn">
                                                I told this customer that their name and contact details are kept for the farm's sales records (Data Privacy Act of 2012). <span class="fpms-danger">*</span>
                                            </label>
                                            @if (form.privacyNoticeAcknowledgedAtUtc) {
                                                <small class="fpms-help fpms-muted">Confirmed {{ form.privacyNoticeAcknowledgedAtUtc | farmDateTime }}.</small>
                                            }
                                        </div>
                                    }
                                </div>
                                <div class="fpms-panel-foot">
                                    <button type="submit" class="fpms-button fpms-button-primary fpms-icon-gap" [disabled]="busy() || !f.form.valid">Save</button>
                                    <button type="button" class="fpms-button fpms-button-secondary" (click)="form = null">Cancel</button>
                                    <fpms-form-hint [form]="f"></fpms-form-hint>
                                </div>
                            </form>
                        </div>
                    </div></div></div>
                }
                @if (list(); as rows) {
                    <div class="fpms-stat-strip" aria-label="Customer summary">
                        <div class="fpms-stat-card">
                            <div class="fpms-stat-head"><span class="fpms-stat-label">Customers</span><span class="fpms-stat-icon is-blue"><i class="fas fa-handshake" aria-hidden="true"></i></span></div>
                            <div class="fpms-stat-value">{{ summary().active | num: 0 }}</div>
                            <div class="fpms-stat-sub">{{ summary().individuals | num: 0 }} {{ summary().individuals === 1 ? 'individual' : 'individuals' }} · {{ summary().companies | num: 0 }} {{ summary().companies === 1 ? 'company' : 'companies' }}</div>
                        </div>
                        <div class="fpms-stat-card">
                            <div class="fpms-stat-head"><span class="fpms-stat-label">Total sales</span><span class="fpms-stat-icon is-green"><i class="fas fa-peso-sign" aria-hidden="true"></i></span></div>
                            <div class="fpms-stat-value">{{ summary().total | php }}</div>
                            <div class="fpms-stat-sub">All customers, all time</div>
                        </div>
                        <div class="fpms-stat-card">
                            <div class="fpms-stat-head"><span class="fpms-stat-label">Sales</span><span class="fpms-stat-icon"><i class="fas fa-receipt" aria-hidden="true"></i></span></div>
                            <div class="fpms-stat-value">{{ summary().sales | num: 0 }}</div>
                            <div class="fpms-stat-sub">Dispatch receipts</div>
                        </div>
                        <div class="fpms-stat-card">
                            <div class="fpms-stat-head"><span class="fpms-stat-label">Removed</span><span class="fpms-stat-icon"><i class="fas fa-user-slash" aria-hidden="true"></i></span></div>
                            <div class="fpms-stat-value">{{ rows.length - summary().active | num: 0 }}</div>
                            <div class="fpms-stat-sub">Kept for their past sales</div>
                        </div>
                    </div>
                }
                <section class="fpms-panel fpms-table-card" aria-labelledby="customers-h">
                    <div class="fpms-table-card-head">
                        <h2 id="customers-h" class="fpms-table-card-title">All customers</h2>
                        <p class="fpms-table-card-sub">Select a customer to see their sales.</p>
                        <div class="fpms-table-card-tools">
                            <fpms-list-toolbar
                                placeholder="Search by customer, contact, phone or email"
                                [search]="f.search()"
                                [resultText]="f.resultText()"
                                [chips]="f.chips()"
                                [chip]="f.chip()"
                                (searchChange)="f.search.set($event)"
                                (chipChange)="f.chip.set($event)"></fpms-list-toolbar>
                        </div>
                    </div>
                    <div class="fpms-table-card-body">
                        @if (!list()) {
                            <fpms-loading></fpms-loading>
                        } @else if (f.noMatch()) {
                            <fpms-empty text="No customers match. Clear the search or the filter." icon="fas fa-handshake"></fpms-empty>
                        } @else if (!list()!.length) {
                            <fpms-empty text="No customers yet. Add customers before recording sales." icon="fas fa-handshake"></fpms-empty>
                        } @else {
                            <div class="fpms-table-scroll">
                                <table class="fpms-data-table fpms-table-hover fpms-no-bottom fpms-table-cards">
                                    <thead>
                                        <!-- DEC-216: sort by name, contact or how much the customer has bought. -->
                                        <tr>
                                            <th scope="col" fpmsSort="name" [pager]="sort" (sorted)="resort()">Customer</th>
                                            <th scope="col" fpmsSort="contact" [pager]="sort" (sorted)="resort()">Contact</th>
                                            <th scope="col" class="fpms-align-end" fpmsSort="totalSales" [pager]="sort" (sorted)="resort()">Sales</th>
                                            <th scope="col" class="fpms-align-end"><span class="fpms-visually-hidden">Actions</span></th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        @for (b of rows(); track b.id) {
                                            <tr [class.fpms-muted]="!b.isActive" [fpmsRowNavigation]="['/app/resources/customers', b.id]" [fpmsRowNavigationLabel]="'Open ' + b.name">
                                                <td>
                                                    <a [routerLink]="['/app/resources/customers', b.id]"><strong>{{ b.name }}</strong></a>
                                                    @if (!b.isActive) { <fpms-badge class="fpms-icon-gap" text="Removed" tone="secondary"></fpms-badge> }
                                                    <div class="fpms-muted">{{ b.customerType | label: L.CustomerTypes }}{{ b.address ? ' · ' + b.address : '' }}</div>
                                                </td>
                                                <td data-label="Contact">
                                                    <span>{{ b.contactPerson || (b.customerType === 1 ? 'The customer' : '—') }}</span>
                                                    <span class="fpms-muted fpms-nowrap fpms-block">{{ b.phone || 'No phone' }}</span>
                                                </td>
                                                <td class="fpms-align-end fpms-nowrap" data-label="Sales">
                                                    <span>{{ b.totalSales | php }}</span>
                                                    <span class="fpms-muted fpms-block">{{ b.saleCount === 1 ? '1 sale' : (b.saleCount | num: 0) + ' sales' }}</span>
                                                </td>
                                                <td class="fpms-align-end">
                                                    <div class="fpms-actions-stack">
                                                        <button class="fpms-button fpms-button-compact fpms-button-outline" (click)="startEdit(b)" [attr.aria-label]="'Edit ' + b.name">Edit</button>
                                                        <button class="fpms-button fpms-button-compact fpms-button-secondary" [disabled]="busy()" (click)="toggle(b)">{{ b.isActive ? 'Remove' : 'Restore' }}</button>
                                                    </div>
                                                </td>
                                            </tr>
                                        }
                                    </tbody>
                                </table>
                            </div>
                        }
                    </div>
                </section>
            </div>
        </section>
    `,
})
export class CustomersComponent extends FpmsPage implements OnInit {
    readonly PHONE_MESSAGE = PHONE_MESSAGE;
    readonly empty = EMPTY_GUID;
    list = signal<any[] | null>(null);
    f = new ClientListFilter<any>(
        () => this.list(),
        (b) => [b.name, b.contactPerson, b.phone, b.email, b.address],
        (b) => (b.isActive ? 'current' : 'removed'),
        [{ value: 'current', label: 'Current' }, { value: 'removed', label: 'Removed' }],
        'All customers',
        ['customer', 'customers']
    );
    form: any = null;

    /** DEC-216: the list sorts here; by name until a column title is chosen. */
    readonly sort = new PagerState('name asc');
    private sortKey = signal(this.sort.sort);

    resort(): void {
        this.sortKey.set(this.sort.sort);
    }

    rows = computed(() => {
        const list = [...this.f.visible()];
        const [key, dir] = this.sortKey().split(' ');
        const sign = dir === 'desc' ? -1 : 1;
        list.sort((a, b) =>
            sign * (key === 'totalSales' ? (Number(a.totalSales) || 0) - (Number(b.totalSales) || 0)
                : key === 'contact' ? (a.contactPerson || '').localeCompare(b.contactPerson || '')
                : (a.name || '').localeCompare(b.name || ''))
        );
        return list;
    });

    summary = computed(() => {
        const rows = this.list() ?? [];
        const active = rows.filter((b) => b.isActive);
        return {
            active: active.length,
            individuals: active.filter((b) => b.customerType === 1).length,
            companies: active.filter((b) => b.customerType === 2).length,
            total: rows.reduce((n, b) => n + (Number(b.totalSales) || 0), 0),
            sales: rows.reduce((n, b) => n + (Number(b.saleCount) || 0), 0),
        };
    });

    ngOnInit(): void {
        void this.load(this.query('edit'));
    }

    /** Loads the list; with an id (from a customer's page, Edit), opens that customer's form. */
    async load(editId?: string | null): Promise<void> {
        this.list.set(await this.api.get<any[]>('Customer', 'GetAll'));
        const b = editId ? this.list()?.find((x) => x.id === editId) : null;
        if (b) {
            this.startEdit(b);
        }
    }

    startEdit(b?: any): void {
        this.form = b ? { ...b, phone: tidyPhone(b.phone) } : { id: EMPTY_GUID, customerType: 2, name: '', contactPerson: '', phone: '', email: '', address: '', isActive: true, privacyNoticeAcknowledged: false };
    }

    async save(): Promise<void> {
        if (await this.act(() => this.api.post('Customer', 'Save', this.form))) {
            this.notifySaved('Customer saved.');
            this.form = null;
            this.load();
        }
    }

    /**
     * Remove or restore (DEC-178): a removed customer leaves the sale and harvest pickers and keeps their past sales.
     * Easy to reverse, so it acts at once and offers Undo (DEC-116).
     */
    async toggle(b: any, undoing = false): Promise<void> {
        if (await this.act(() => this.api.post('Customer', 'SetActive', { id: b.id, isActive: !b.isActive }))) {
            if (!undoing) {
                this.notifySaved(`${b.name} ${b.isActive ? 'removed. Their past sales are kept' : 'restored'}.`, () => this.toggle({ ...b, isActive: !b.isActive }, true));
            }
            this.load();
        }
    }
}
