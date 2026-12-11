import { Component, OnInit, computed, signal } from '@angular/core';
import { FpmsPage } from '@shared/fpms/fpms-page';
import { ClientListFilter } from '@shared/fpms/client-list';
import { PagerState } from '@shared/fpms/pager';
import { FPMS_IMPORTS } from '../shared-imports';
import { SupplierEditDialogComponent } from './supplier-edit-dialog.component';

/**
 * Inventory's Suppliers tab (DEC-247): who the farm buys feed and pond stock from, with what it bought from each. A name
 * typed on a receipt that the farm has not used before is added here by itself.
 */
@Component({
    standalone: true,
    imports: [...FPMS_IMPORTS, SupplierEditDialogComponent],
    template: `
        <fpms-page-header
            title="Inventory"
            subtitle="Feed and pond stock suppliers, with what the farm bought from each.">
            @if (canManage) {
                <button class="fpms-button fpms-button-primary" (click)="editing.set({})">
                    <i class="fas fa-plus fpms-icon-gap" aria-hidden="true"></i>
                    Add supplier
                </button>
            }
        </fpms-page-header>
        <section class="fpms-page">
            <div class="fpms-page-inner">
                @if (editing(); as e) {
                    <fpms-supplier-edit-dialog
                        [supplier]="e.id ? e : null"
                        (closed)="editing.set(null)"
                        (saved)="load()"></fpms-supplier-edit-dialog>
                }
                @if (list(); as rows) {
                    <div class="fpms-stat-strip" aria-label="Supplier summary">
                        <div class="fpms-stat-card">
                            <div class="fpms-stat-head">
                                <span class="fpms-stat-label">Suppliers</span>
                                <span class="fpms-stat-icon is-blue">
                                    <i class="fas fa-truck" aria-hidden="true"></i>
                                </span>
                            </div>
                            <div class="fpms-stat-value">{{ summary().active | num: 0 }}</div>
                            <div class="fpms-stat-sub">
                                {{ summary().feed | num: 0 }} for feed · {{ summary().pond | num: 0 }} for pond stock
                            </div>
                        </div>
                        <div class="fpms-stat-card">
                            <div class="fpms-stat-head">
                                <span class="fpms-stat-label">Bought this year</span>
                                <span class="fpms-stat-icon is-green">
                                    <i class="fas fa-peso-sign" aria-hidden="true"></i>
                                </span>
                            </div>
                            <div class="fpms-stat-value">{{ summary().thisYear | php }}</div>
                            <div class="fpms-stat-sub">Amounts on the receipts</div>
                        </div>
                        <div class="fpms-stat-card">
                            <div class="fpms-stat-head">
                                <span class="fpms-stat-label">Receipts</span>
                                <span class="fpms-stat-icon"><i class="fas fa-receipt" aria-hidden="true"></i></span>
                            </div>
                            <div class="fpms-stat-value">{{ summary().receipts | num: 0 }}</div>
                            <div class="fpms-stat-sub">All suppliers, all time</div>
                        </div>
                        <div class="fpms-stat-card">
                            <div class="fpms-stat-head">
                                <span class="fpms-stat-label">Inactive</span>
                                <span class="fpms-stat-icon"><i class="fas fa-ban" aria-hidden="true"></i></span>
                            </div>
                            <div class="fpms-stat-value">{{ rows.length - summary().active | num: 0 }}</div>
                            <div class="fpms-stat-sub">Kept for their past receipts</div>
                        </div>
                    </div>
                }
                <section class="fpms-panel fpms-table-card" aria-labelledby="suppliers-h">
                    <div class="fpms-table-card-head">
                        <h2 id="suppliers-h" class="fpms-table-card-title">Suppliers</h2>
                        <p class="fpms-table-card-sub">Select a supplier to see its receipts.</p>
                        <div class="fpms-table-card-tools">
                            <fpms-list-toolbar
                                placeholder="Search by supplier, contact or phone"
                                [search]="f.search()"
                                [resultText]="f.resultText()"
                                [chips]="f.chips()"
                                [chip]="f.chip()"
                                (searchChange)="f.search.set($event)"
                                (chipChange)="f.chip.set($event)"></fpms-list-toolbar>
                        </div>
                    </div>
                    <div class="fpms-table-card-body">
                        @if (loadError && !list()) {
                            <div class="fpms-alert fpms-alert-danger" role="alert">
                                <p>Suppliers could not be loaded. Check your connection and try again.</p>
                                <button
                                    type="button"
                                    class="fpms-button fpms-button-compact fpms-button-danger"
                                    [disabled]="busy()"
                                    (click)="load()">
                                    Try again
                                </button>
                            </div>
                        } @else if (!list()) {
                            <fpms-loading></fpms-loading>
                        } @else if (f.noMatch()) {
                            <fpms-empty
                                text="No suppliers match. Clear the search or the filter."
                                icon="fas fa-truck"></fpms-empty>
                        } @else if (!list()!.length) {
                            <fpms-empty
                                text="No suppliers yet. Add one, or type its name on the next feed or pond stock receipt."
                                icon="fas fa-truck"></fpms-empty>
                        } @else {
                            <div class="fpms-table-scroll">
                                <table class="fpms-data-table fpms-table-hover fpms-no-bottom fpms-table-cards">
                                    <thead>
                                        <tr>
                                            <th scope="col" fpmsSort="name" [pager]="sort" (sorted)="resort()">
                                                Supplier
                                            </th>
                                            <th scope="col" fpmsSort="contact" [pager]="sort" (sorted)="resort()">
                                                Contact
                                            </th>
                                            <th scope="col">Supplies</th>
                                            <th
                                                scope="col"
                                                fpmsSort="lastReceivedDate"
                                                [pager]="sort"
                                                (sorted)="resort()">
                                                Last receipt
                                            </th>
                                            <th
                                                scope="col"
                                                class="fpms-align-end"
                                                fpmsSort="total"
                                                [pager]="sort"
                                                (sorted)="resort()">
                                                Bought
                                            </th>
                                            @if (canManage) {
                                                <th scope="col" class="fpms-align-end">
                                                    <span class="fpms-visually-hidden">Actions</span>
                                                </th>
                                            }
                                        </tr>
                                    </thead>
                                    <tbody>
                                        @for (s of rows(); track s.id) {
                                            <tr
                                                [class.fpms-muted]="!s.isActive"
                                                [fpmsRowNavigation]="['/app/inventory/suppliers', s.id]"
                                                [fpmsRowNavigationLabel]="'Open ' + s.name">
                                                <td>
                                                    <a [routerLink]="['/app/inventory/suppliers', s.id]">
                                                        <strong>{{ s.name }}</strong>
                                                    </a>
                                                    @if (!s.isActive) {
                                                        <fpms-badge
                                                            class="fpms-icon-gap"
                                                            text="Inactive"
                                                            tone="secondary"></fpms-badge>
                                                    }
                                                    @if (s.address) {
                                                        <div class="fpms-muted">{{ s.address }}</div>
                                                    }
                                                </td>
                                                <td data-label="Contact">
                                                    <span>{{ s.contactPerson || '—' }}</span>
                                                    <span class="fpms-muted fpms-nowrap fpms-block">
                                                        {{ s.phone || 'No phone' }}
                                                    </span>
                                                </td>
                                                <td data-label="Supplies">
                                                    <span class="fpms-badge-stack">
                                                        @if (s.feedReceiptCount) {
                                                            <fpms-badge text="Feed" tone="secondary"></fpms-badge>
                                                        }
                                                        @if (s.pondStockReceiptCount) {
                                                            <fpms-badge text="Pond stock" tone="secondary"></fpms-badge>
                                                        }
                                                        @if (!s.receiptCount) {
                                                            <span class="fpms-none">No receipts yet</span>
                                                        }
                                                    </span>
                                                </td>
                                                <td class="fpms-nowrap" data-label="Last receipt">
                                                    @if (s.lastReceivedDate) {
                                                        {{ s.lastReceivedDate | farmDate }}
                                                    } @else {
                                                        <span class="fpms-none">—</span>
                                                    }
                                                </td>
                                                <td class="fpms-align-end fpms-nowrap" data-label="Bought">
                                                    <span>{{ s.total | php }}</span>
                                                    <span class="fpms-muted fpms-block">
                                                        {{
                                                            s.receiptCount === 1
                                                                ? '1 receipt'
                                                                : (s.receiptCount | num: 0) + ' receipts'
                                                        }}
                                                    </span>
                                                </td>
                                                @if (canManage) {
                                                    <td class="fpms-align-end">
                                                        <div class="fpms-actions-stack">
                                                            <button
                                                                class="fpms-button fpms-button-compact fpms-button-outline"
                                                                (click)="editing.set(s)"
                                                                [attr.aria-label]="'Edit ' + s.name">
                                                                Edit
                                                            </button>
                                                            <button
                                                                class="fpms-button fpms-button-compact fpms-button-secondary"
                                                                [disabled]="busy()"
                                                                (click)="toggle(s)">
                                                                {{ s.isActive ? 'Make inactive' : 'Make active' }}
                                                            </button>
                                                        </div>
                                                    </td>
                                                }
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
export class SuppliersComponent extends FpmsPage implements OnInit {
    list = signal<any[] | null>(null);
    loadError = false;
    /** The supplier being edited; an empty object adds one. */
    editing = signal<any | null>(null);
    f = new ClientListFilter<any>(
        () => this.list(),
        (s) => [s.name, s.contactPerson, s.phone, s.address, s.notes],
        (s) => (s.isActive ? 'current' : 'inactive'),
        [
            { value: 'current', label: 'Current' },
            { value: 'inactive', label: 'Inactive' },
        ],
        'All suppliers',
        ['supplier', 'suppliers']
    );

    readonly sort = new PagerState('name asc');

    rows = computed(() => {
        const list = [...this.f.visible()];
        const [key, dir] = this.sortKey().split(' ');
        const sign = dir === 'desc' ? -1 : 1;
        list.sort(
            (a, b) =>
                sign *
                (key === 'total'
                    ? (Number(a.total) || 0) - (Number(b.total) || 0)
                    : key === 'contact'
                      ? (a.contactPerson || '').localeCompare(b.contactPerson || '')
                      : key === 'lastReceivedDate'
                        ? String(a.lastReceivedDate ?? '').localeCompare(String(b.lastReceivedDate ?? ''))
                        : (a.name || '').localeCompare(b.name || ''))
        );
        return list;
    });

    summary = computed(() => {
        const rows = this.list() ?? [];
        const active = rows.filter((s) => s.isActive);
        return {
            active: active.length,
            feed: active.filter((s) => s.feedReceiptCount > 0).length,
            pond: active.filter((s) => s.pondStockReceiptCount > 0).length,
            thisYear: rows.reduce((n, s) => n + (Number(s.totalThisYear) || 0), 0),
            receipts: rows.reduce((n, s) => n + (Number(s.receiptCount) || 0), 0),
        };
    });

    private sortKey = signal(this.sort.sort);

    get canManage(): boolean {
        return this.can('Farm.Inventory.Manage');
    }

    resort(): void {
        this.sortKey.set(this.sort.sort);
    }

    ngOnInit(): void {
        void this.load();
    }

    async load(): Promise<void> {
        try {
            this.list.set(await this.api.get<any[]>('StockSupplier', 'GetAll'));
            this.loadError = false;
        } catch (error) {
            console.warn(error);
            this.loadError = true;
            this.list.set(this.list() ?? null);
        }
    }

    /** An inactive supplier keeps its receipts but is not offered on a new one. Easy to reverse, so it acts at once with Undo. */
    async toggle(s: any, undoing = false): Promise<void> {
        if (await this.act(() => this.api.post('StockSupplier', 'SetActive', { id: s.id, isActive: !s.isActive }))) {
            if (!undoing) {
                this.notifySaved(
                    `${s.name} ${s.isActive ? 'made inactive. Its receipts are kept' : 'made active'}.`,
                    () => this.toggle({ ...s, isActive: !s.isActive }, true)
                );
            }
            await this.load();
        }
    }
}
