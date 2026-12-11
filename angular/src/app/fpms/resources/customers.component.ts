import { Component, OnInit, computed, signal } from '@angular/core';
import { FpmsPage } from '@shared/fpms/fpms-page';
import { FPMS_IMPORTS } from '../shared-imports';
import { CustomerEditDialogComponent } from './customer-edit-dialog.component';
import { PagerState } from '@shared/fpms/pager';
import { ClientListFilter } from '@shared/fpms/client-list';

/** Customers (Ref 7.2, DEC-153, DEC-155): the list; each customer's sales are on their own page. Owner only. */
@Component({
    standalone: true,
    imports: [...FPMS_IMPORTS, CustomerEditDialogComponent],
    template: `
        <fpms-page-header title="Customers" subtitle="Harvest customers and their sales history.">
            <button class="fpms-button fpms-button-primary" (click)="startEdit()" [disabled]="!!editing()"><i class="fas fa-plus fpms-icon-gap"></i>Add customer</button>
        </fpms-page-header>
        <section class="fpms-page">
            <div class="fpms-page-inner">
                @if (editing()) {
                    <fpms-customer-edit-dialog [customer]="editing()!.customer" (closed)="editing.set(null)" (saved)="load()"></fpms-customer-edit-dialog>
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
    list = signal<any[] | null>(null);
    f = new ClientListFilter<any>(
        () => this.list(),
        (b) => [b.name, b.contactPerson, b.phone, b.email, b.address],
        (b) => (b.isActive ? 'current' : 'removed'),
        [{ value: 'current', label: 'Current' }, { value: 'removed', label: 'Removed' }],
        'All customers',
        ['customer', 'customers']
    );
    /** The customer form, open in place: `{ customer: null }` adds one. */
    editing = signal<{ customer: any | null } | null>(null);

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
        // An older link that opened a customer's form here (?edit=id) now opens it on the customer's own page.
        const editId = this.query('edit');
        if (editId) {
            void this.router.navigate(['/app/resources/customers', editId], { queryParams: { edit: 1 }, replaceUrl: true });
            return;
        }
        void this.load();
    }

    async load(): Promise<void> {
        this.list.set(await this.api.get<any[]>('Customer', 'GetAll'));
    }

    startEdit(b?: any): void {
        this.editing.set({ customer: b ?? null });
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
