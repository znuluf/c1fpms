import { Component, OnInit, signal } from '@angular/core';
import { FpmsPage } from '@shared/fpms/fpms-page';
import { FPMS_IMPORTS } from '../shared-imports';

/** All lots for one inventory item, as a full page rather than an inline panel or drawer. */
@Component({
    standalone: true,
    imports: FPMS_IMPORTS,
    template: `
        <fpms-page-header
            [narrow]="true"
            [title]="item()?.displayName ?? 'Stock receipts'"
            [subtitle]="item() ? (item().category | label: L.InventoryCategories) + ' · ' + item().quantityOnHand + ' ' + item().unit + ' on hand' : 'Loading stock receipts.'"
            [backLink]="backLink"
            backLabel="Inventory">
        </fpms-page-header>
        <section class="fpms-page">
            <div class="fpms-page-inner fpms-narrow">
                @if (!item()) {
                    <fpms-loading></fpms-loading>
                } @else {
                    <div class="fpms-panel">
                        <div class="fpms-panel-head fpms-flex">
                            <h2 class="fpms-panel-title fpms-margin-auto-end">Receipts</h2>
                            <span class="fpms-muted">{{ lots().length }} {{ lots().length === 1 ? 'receipt' : 'receipts' }}</span>
                        </div>
                        <div class="fpms-panel-body fpms-space-0 fpms-table-scroll">
                            <table class="fpms-data-table fpms-table-compact fpms-no-bottom">
                                <thead>
                                    <tr>
                                        <th scope="col">Receipt · received</th>
                                        <th scope="col">Expiry date</th>
                                        <th scope="col">Supplier</th>
                                        <th scope="col" class="fpms-align-end">Unit cost</th>
                                        <th scope="col" class="fpms-align-end">On hand</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    @for (l of lots(); track l.id) {
                                        <tr
                                            [fpmsRowNavigation]="['/app/inventory/lots', l.id]"
                                            [fpmsRowNavigationQueryParams]="lotDetailParams(l)"
                                            [fpmsRowNavigationLabel]="'Open receipt ' + l.lotNumber">
                                            <td>
                                                <a class="fpms-nowrap"
                                                    [routerLink]="['/app/inventory/lots', l.id]"
                                                    [queryParams]="lotDetailParams(l)"
                                                    title="Open this receipt's detail and movements">{{ l.lotNumber }}</a>
                                                <div class="fpms-muted">received {{ l.receivedDate | farmDate }}</div>
                                            </td>
                                            <td class="fpms-nowrap" [class.fpms-danger]="l.isExpired">
                                                {{ l.expiryDate ? (l.expiryDate | farmDate) : '—' }}
                                                @if (l.isExpired) { <div>expired</div> }
                                            </td>
                                            <td>{{ l.supplier || '—' }}</td>
                                            <td class="fpms-align-end">{{ l.unitCost | php }}</td>
                                            <td class="fpms-align-end fpms-nowrap" [class.fpms-danger]="l.isNegative">
                                                {{ l.quantityOnHand | num: 3 : true }} {{ l.unit }}
                                                @if (l.isNegative || l.needsReconciliation) {
                                                    <div class="fpms-badge-stack fpms-space-top-1">
                                                        @if (l.isNegative) { <fpms-badge text="Negative"></fpms-badge> }
                                                        @if (l.needsReconciliation) { <fpms-badge text="Reconcile"></fpms-badge> }
                                                    </div>
                                                }
                                            </td>
                                        </tr>
                                    } @empty {
                                        <tr>
                                            <td colspan="5" class="fpms-muted fpms-align-center fpms-space-y-3">
                                                No stock receipts yet. Record a stock receipt to add stock.
                                            </td>
                                        </tr>
                                    }
                                </tbody>
                            </table>
                        </div>
                    </div>
                }
            </div>
        </section>
    `,
})
export class InventoryItemLotsComponent extends FpmsPage implements OnInit {
    item = signal<any | null>(null);
    lots = signal<any[]>([]);

    get backLink(): string {
        const params = new URLSearchParams();
        const itemId = this.param('id');
        const search = this.query('search');
        const chip = this.query('chip');
        if (itemId) params.set('itemId', itemId);
        if (search) params.set('search', search);
        if (chip) params.set('chip', chip);
        const query = params.toString();
        return `/app/inventory${query ? '?' + query : ''}`;
    }

    async ngOnInit(): Promise<void> {
        await this.load();
    }

    async load(): Promise<void> {
        const id = this.param('id');
        if (!id) {
            this.item.set(null);
            this.lots.set([]);
            return;
        }
        const [items, lots] = await Promise.all([
            this.api.get<any[]>('Inventory', 'GetItems'),
            this.api.get<any[]>('Inventory', 'GetLots', { itemId: id }),
        ]);
        const item = items.find((x) => x.id === id) ?? null;
        this.item.set(item);
        this.lots.set(lots);
        if (item) this.setPageTitle(item.displayName);
    }

    lotDetailParams(lot: any): Record<string, string> {
        const params: Record<string, string> = {
            itemId: this.param('id') ?? '',
        };
        const search = this.query('search');
        const chip = this.query('chip');
        if (search) params.search = search;
        if (chip) params.chip = chip;
        return params;
    }
}
