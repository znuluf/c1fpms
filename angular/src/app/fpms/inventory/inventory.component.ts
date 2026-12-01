import { Component, OnInit, signal } from '@angular/core';
import { FpmsPage } from '@shared/fpms/fpms-page';
import { EMPTY_GUID } from '@shared/fpms/farm-time';
import { InventoryUnits } from '@shared/fpms/labels';
import { FPMS_IMPORTS } from '../shared-imports';
import { ClientListFilter } from '@shared/fpms/client-list';

/** Feed and additive/supplement inventory ledger (Refs 3.2, 3.3; D-14, D-19). */
@Component({
    standalone: true,
    imports: FPMS_IMPORTS,
    template: `
        <fpms-page-header title="Inventory" subtitle="Feed, supplements and chemicals: stock on hand per receipt.">
            @if (canManage) {
                <button class="fpms-button fpms-button-primary fpms-icon-gap" (click)="startReceipt()"><i class="fas fa-truck-loading fpms-icon-gap"></i>Record stock receipt</button>
                <button class="fpms-button fpms-button-outline" (click)="startItem()"><i class="fas fa-plus fpms-icon-gap"></i>Add item</button>
            }
        </fpms-page-header>
        <section class="fpms-page">
            <div class="fpms-page-inner">
                @if (itemForm) {
                    <div class="fpms-dialog-backdrop" fpmsDialog (fpmsDialogEscape)="itemForm = null"><div class="fpms-dialog" role="dialog" aria-modal="true" aria-labelledby="inventory-item-dialog-title"><div class="fpms-dialog-body fpms-space-0">
                        <div class="fpms-panel fpms-panel-outline fpms-panel-primary">
                            <div class="fpms-panel-head"><h3 id="inventory-item-dialog-title" class="fpms-panel-title">{{ itemForm.id === empty ? 'Add inventory item' : 'Edit ' + itemForm.displayName }}</h3></div>
                            <form #itf="ngForm" (ngSubmit)="saveItem()" fpmsReview="item" [fpmsReviewNew]="itemForm.id === empty" novalidate>
                                <div class="fpms-panel-body">
                                    <div class="fpms-grid-row">
                                        <div class="fpms-field fpms-col-md-4">
                                            <label for="cat">Category <span class="fpms-danger">*</span></label>
                                            <select id="cat" class="fpms-control" name="category" [(ngModel)]="itemForm.category" (ngModelChange)="onCategoryChange($event)">
                                                @for (o of Options.inventoryCategory; track o.value) {
                                                    <option [ngValue]="o.value">{{ o.label }}</option>
                                                }
                                            </select>
                                        </div>
                                        <div class="fpms-field fpms-col-md-4">
                                            <label for="un">Unit <span class="fpms-danger">*</span></label>
                                            <select id="un" class="fpms-control" name="unit" [(ngModel)]="itemForm.unit">
                                                @for (u of units; track u) {
                                                    <option [value]="u">{{ u }}</option>
                                                }
                                            </select>
                                        </div>
                                        <div class="fpms-field fpms-col-md-4">
                                            <label for="cd">Code</label>
                                            <input id="cd" class="fpms-control fpms-uppercase" name="code" [(ngModel)]="itemForm.code" maxlength="20" placeholder="e.g. N314" aria-describedby="cd-h" />
                                            <small id="cd-h" class="fpms-help fpms-muted">What the farm calls it; shown first.</small>
                                        </div>
                                    </div>
                                    <div class="fpms-grid-row">
                                        <div class="fpms-field fpms-col-md-12">
                                            <label for="pn">Product name <span class="fpms-danger">*</span></label>
                                            <input id="pn" class="fpms-control" name="productName" [(ngModel)]="itemForm.productName" required maxlength="150" />
                                        </div>
                                    </div>
                                    <div class="fpms-grid-row">
                                        <div class="fpms-field fpms-col-md-4">
                                            <label for="plb">Package unit</label>
                                            <select id="plb" class="fpms-control" name="packLabel" [(ngModel)]="itemForm.packLabel">
                                                @for (p of packLabels; track p) {
                                                    <option [value]="p">{{ p }}</option>
                                                }
                                            </select>
                                            <small class="fpms-help fpms-muted">How it is bought (e.g. sack for feed, pack for supplement, container for chemical).</small>
                                        </div>
                                        <div class="fpms-field fpms-col-md-4">
                                            <label for="ps">Size ({{ itemForm.unit }} per {{ itemPackLabel }})</label>
                                            <input id="ps" type="number" min="0.001" step="0.001" class="fpms-control" name="packSize" [(ngModel)]="itemForm.packSize" placeholder="e.g. 20" />
                                            <small class="fpms-help fpms-muted">Lets receipts be entered in {{ itemPackLabel }}s.</small>
                                        </div>
                                        @if (itemForm.category !== 1) {
                                            <div class="fpms-field fpms-col-md-4">
                                                <label for="wdd">Withdrawal period (days)</label>
                                                <input id="wdd" type="number" min="0" max="365" step="1" class="fpms-control" name="defaultWithdrawalDays" [(ngModel)]="itemForm.defaultWithdrawalDays" />
                                                <small class="fpms-help fpms-muted">Pre-filled when the product is applied.</small>
                                            </div>
                                        }
                                        <div class="fpms-field fpms-col-md-4 fpms-check-cell">
                                            <div class="fpms-check fpms-check-box">
                                                <input type="checkbox" class="fpms-check-input" id="iact" name="isActive" [(ngModel)]="itemForm.isActive" />
                                                <label class="fpms-check-label" for="iact">Active</label>
                                            </div>
                                        </div>
                                    </div>
                                    <details #moreItem class="fpms-fold" [open]="moreItem.open || hasItemExtras()">
                                        <summary>More details <span class="fpms-fold-hint">brand, feed type or active ingredient, BAI no., reorder level</span></summary>
                                        <div class="fpms-grid-row">
                                        @if (itemForm.category === 1) {
                                            <div class="fpms-field fpms-col-md-4">
                                                <label for="ft">Feed type</label>
                                                <input id="ft" class="fpms-control" name="feedType" [(ngModel)]="itemForm.feedType" maxlength="50" list="feedTypes" placeholder="starter, grower, finisher" />
                                                <datalist id="feedTypes"><option value="Starter"></option><option value="Grower"></option><option value="Finisher"></option></datalist>
                                            </div>
                                        }
                                            <div class="fpms-field fpms-col-md-4">
                                                <label for="br">Brand</label>
                                                <input id="br" class="fpms-control" name="brand" [(ngModel)]="itemForm.brand" maxlength="100" />
                                            </div>
                                            <div class="fpms-field fpms-col-md-4">
                                                <label for="bai">BAI registration no.</label>
                                                <input id="bai" class="fpms-control" name="baiRegistrationNo" [(ngModel)]="itemForm.baiRegistrationNo" maxlength="100" />
                                            </div>
                                            <div class="fpms-field fpms-col-md-4">
                                                <label for="rl">Reorder level ({{ itemForm.unit }})</label>
                                                <input id="rl" type="number" min="0" step="0.001" class="fpms-control" name="reorderLevel" [(ngModel)]="itemForm.reorderLevel" />
                                                <small class="fpms-help fpms-muted">Stock at or below this shows as Low.</small>
                                            </div>
                                        @if (itemForm.category !== 1) {
                                            <div class="fpms-field fpms-col-md-6">
                                                <label for="ai">Active ingredient</label>
                                                <input id="ai" class="fpms-control" name="activeIngredient" [(ngModel)]="itemForm.activeIngredient" maxlength="150" placeholder="for drugs and chemicals" />
                                            </div>
                                        }
                                        </div>
                                    </details>
                                </div>
                                <div class="fpms-panel-foot">
                                    <button type="submit" class="fpms-button fpms-button-primary fpms-icon-gap" [disabled]="busy() || !itf.form.valid">Save item</button>
                                    <button type="button" class="fpms-button fpms-button-secondary" (click)="itemForm = null">Cancel</button>
                                    <fpms-form-hint [form]="itf"></fpms-form-hint>
                                </div>
                            </form>
                        </div>
                    </div></div></div>
                }

                @if (receipt) {
                    <div class="fpms-dialog-backdrop" fpmsDialog (fpmsDialogEscape)="receipt = null"><div class="fpms-dialog" role="dialog" aria-modal="true" aria-labelledby="stock-receipt-dialog-title"><div class="fpms-dialog-body fpms-space-0">
                        <div class="fpms-panel fpms-panel-outline fpms-panel-primary">
                            <div class="fpms-panel-head"><h3 id="stock-receipt-dialog-title" class="fpms-panel-title">Record stock receipt</h3></div>
                            <form #rf="ngForm" (ngSubmit)="saveReceipt()" fpmsReview="receipt" [fpmsReviewNew]="true" novalidate>
                                <div class="fpms-panel-body">
                                    <div class="fpms-grid-row">
                                        <div class="fpms-field fpms-col-md-4">
                                            <label for="ri">Item <span class="fpms-danger">*</span></label>
                                            <select id="ri" class="fpms-control" name="itemId" [(ngModel)]="receipt.itemId" required>
                                                @for (i of activeItems(); track i.id) {
                                                    <option [value]="i.id">{{ i.displayName }} ({{ i.unit }})</option>
                                                }
                                            </select>
                                        </div>
                                        <div class="fpms-field fpms-col-md-3">
                                            <label for="rl2">Receipt number <span class="fpms-danger">*</span></label>
                                            <input id="rl2" class="fpms-control" name="lotNumber" [(ngModel)]="receipt.lotNumber" required maxlength="100" placeholder="e.g. RCPT-001" />
                                            <small class="fpms-help fpms-muted">Use a unique receipt number per product. Manufacturer batch numbers can go in Note.</small>
                                        </div>
                                        <div class="fpms-field fpms-col-md-2">
                                            <label for="rd">Received <span class="fpms-danger">*</span></label>
                                            <input id="rd" type="date" class="fpms-control" name="receivedDate" [(ngModel)]="receipt.receivedDate" required [max]="today" />
                                        </div>
                                        <div class="fpms-field fpms-col-md-3">
                                            <label for="re">Expiry date</label>
                                            <input id="re" type="date" class="fpms-control" name="expiryDate" [(ngModel)]="receipt.expiryDate" />
                                        </div>
                                    </div>
                                    <div class="fpms-grid-row">
                                        @if (receiptPackSize && receipt.inPacks) {
                                            <div class="fpms-field fpms-col-md-3">
                                                <label for="rpc">{{ receiptPackLabelPluralCap }} <span class="fpms-danger">*</span></label>
                                                <input id="rpc" type="number" min="1" step="1" class="fpms-control" name="packCount" [(ngModel)]="receipt.packCount" required />
                                                <small class="fpms-help fpms-muted">= {{ (receipt.packCount || 0) * receiptPackSize | num: 3 }} {{ unitOf(receipt.itemId) }} ({{ receiptPackSize }} {{ unitOf(receipt.itemId) }} per {{ receiptPackLabel }})</small>
                                            </div>
                                            <div class="fpms-field fpms-col-md-3">
                                                <label for="rpk">Cost per {{ receiptPackLabel }} (₱)</label>
                                                <input id="rpk" type="number" min="0" step="0.01" class="fpms-control" name="packCost" [(ngModel)]="receipt.packCost" />
                                                <small class="fpms-help fpms-muted">Sets this receipt's cost for usage and cycle reports.</small>
                                            </div>
                                        } @else {
                                            <div class="fpms-field fpms-col-md-3">
                                                <label for="rq">Quantity ({{ unitOf(receipt.itemId) }}) <span class="fpms-danger">*</span></label>
                                                <input id="rq" type="number" min="0.001" step="0.001" class="fpms-control" name="quantity" [(ngModel)]="receipt.quantity" required />
                                            </div>
                                            <div class="fpms-field fpms-col-md-3">
                                                <label for="rc">Unit cost (₱ per {{ unitOf(receipt.itemId) }})</label>
                                                <input id="rc" type="number" min="0" step="0.01" class="fpms-control" name="unitCost" [(ngModel)]="receipt.unitCost" />
                                                <small class="fpms-help fpms-muted">Sets this receipt's cost for usage and cycle reports.</small>
                                            </div>
                                        }
                                        <div class="fpms-field fpms-col-md-3">
                                            <label for="rs">Supplier</label>
                                            <input id="rs" class="fpms-control" name="supplier" [(ngModel)]="receipt.supplier" maxlength="150" />
                                        </div>
                                        <div class="fpms-field fpms-col-md-3">
                                            <label for="rn">Note</label>
                                            <input id="rn" class="fpms-control" name="note" [(ngModel)]="receipt.note" maxlength="300" placeholder="optional manufacturer batch no. or note" />
                                        </div>
                                    </div>
                                    @if (receiptPackSize) {
                                        <div class="fpms-check fpms-check-switch fpms-space-bottom-2">
                                            <input type="checkbox" class="fpms-check-input" id="inPacks" name="inPacks" [(ngModel)]="receipt.inPacks" />
                                            <label class="fpms-check-label" for="inPacks">Enter in {{ receiptPackLabel }}s</label>
                                        </div>
                                    }
                                    @if (receiptPackSize && receipt.inPacks) {
                                        @if (receipt.packCount > 0 && receipt.packCost > 0) {
                                            <p class="fpms-no-bottom">Total cost: <strong>{{ receipt.packCount * receipt.packCost | php }}</strong></p>
                                        }
                                    } @else if (receipt.quantity > 0 && receipt.unitCost > 0) {
                                        <p class="fpms-no-bottom">Total cost: <strong>{{ receipt.quantity * receipt.unitCost | php }}</strong></p>
                                    }
                                </div>
                                <div class="fpms-panel-foot">
                                    <button type="submit" class="fpms-button fpms-button-primary fpms-icon-gap" [disabled]="busy() || !rf.form.valid">Save receipt</button>
                                    <button type="button" class="fpms-button fpms-button-secondary" (click)="receipt = null">Cancel</button>
                                    <fpms-form-hint [form]="rf"></fpms-form-hint>
                                </div>
                            </form>
                        </div>
                    </div></div></div>
                }

                <!-- Filters on the page ground, the list in one panel (DEC-107, DEC-110). -->
                @if (loadError && items()) {
                    <div class="fpms-alert fpms-alert-danger" role="alert">
                        <span>Inventory could not be refreshed. Showing the last loaded data.</span>
                        <button type="button" class="fpms-button fpms-button-compact fpms-button-danger fpms-space-top-2" [disabled]="loading" (click)="loadItems()">Try again</button>
                    </div>
                }
                <div class="fpms-list-filters">
                        <fpms-list-toolbar
                            placeholder="Search by item, brand or BAI no."
                            [search]="f.search()"
                            [resultText]="f.resultText()"
                            [chips]="f.chips()"
                            [chip]="f.chip()"
                            (searchChange)="setSearch($event)"
                            (chipChange)="setChip($event)"></fpms-list-toolbar>
                </div>
                <div class="fpms-panel">
                    <div class="fpms-panel-body fpms-space-0 fpms-table-scroll">
                        @if (loadError && !items()) {
                            <div class="fpms-alert fpms-alert-danger" role="alert">
                                <p>Inventory could not be loaded. Check your connection and try again.</p>
                                <button type="button" class="fpms-button fpms-button-compact fpms-button-danger" [disabled]="loading" (click)="loadItems()">Try again</button>
                            </div>
                        } @else if (!items()) {
                            <fpms-loading></fpms-loading>
                        } @else if (f.noMatch()) {
                            <fpms-empty text="No items match. Clear the search or the filter." icon="fas fa-boxes"></fpms-empty>
                        } @else if (!items().length) {
                            <fpms-empty text="No inventory items yet. Add feed and supplement items, then record opening stock." icon="fas fa-boxes"></fpms-empty>
                        } @else {
                            <table class="fpms-data-table fpms-table-hover fpms-no-bottom">
                                <thead>
                                    <!-- The item with its code first (DEC-98); category, feed type and BAI number under its name (DEC-110). -->
                                    <tr><th scope="col">Item</th><th scope="col" class="fpms-align-end">On hand</th><th scope="col">Stock</th><th scope="col" class="fpms-align-end"><span class="fpms-visually-hidden">Actions</span></th></tr>
                                </thead>
                                <tbody>
                                    @for (i of f.visible(); track i.id) {
                                        <tr
                                            [class.fpms-muted]="!i.isActive"
                                            [fpmsRowNavigationLabel]="'Open lots for ' + i.displayName"
                                            (fpmsRowActivate)="openLots(i)">
                                            <td>
                                                <a [routerLink]="['/app/inventory/items', i.id, 'lots']" [queryParams]="lotReturnParams(i)">
                                                    @if (i.code) { <span class="fpms-pond-tag fpms-icon-gap">{{ i.code }}</span>{{ i.brand }} {{ i.productName }} } @else { {{ i.displayName }} }
                                                </a>
                                                @if (!i.isActive) { <span> (inactive)</span> }
                                                <div class="fpms-muted">
                                                    {{ i.category | label: L.InventoryCategories }}{{ i.feedType ? ' · ' + i.feedType : '' }}@if (i.baiRegistrationNo) { · <span class="fpms-nowrap">{{ i.baiRegistrationNo }}</span> }
                                                </div>
                                            </td>
                                            <td class="fpms-align-end">{{ i.quantityOnHand | num: 3 : true }} {{ i.unit }}</td>
                                            <td>
                                                @if (i.isNegativeStock) {
                                                    <fpms-badge text="Negative"></fpms-badge>
                                                } @else if (i.isLowStock) {
                                                    <fpms-badge text="Low"></fpms-badge>
                                                } @else {
                                                    <fpms-badge text="OK" tone="success"></fpms-badge>
                                                }
                                            </td>
                                            <td class="fpms-align-end fpms-nowrap">
                                                <button class="fpms-button fpms-button-compact fpms-button-secondary fpms-icon-gap" (click)="openLots(i)">Receipts</button>
                                                @if (canManage) {
                                                    <button class="fpms-button fpms-button-compact fpms-button-outline" (click)="startItem(i)">Edit</button>
                                                }
                                            </td>
                                        </tr>
                                    }
                                </tbody>
                            </table>
                        }
                    </div>
                </div>

            </div>
        </section>
    `,
})
export class InventoryComponent extends FpmsPage implements OnInit {
    readonly empty = EMPTY_GUID;
    readonly units = InventoryUnits;
    readonly packLabels = ['sack', 'pack', 'container', 'bag', 'pouch', 'bottle', 'jug', 'bucket', 'drum', 'box'];
    items = signal<any[] | null>(null);
    f = new ClientListFilter<any>(
        () => this.items(),
        (i) => [i.displayName, i.brand, i.productName, i.baiRegistrationNo, i.feedType],
        (i) => i.category,
        Object.entries(this.L.InventoryCategories).map(([value, label]) => ({ value: Number(value), label: label as string })),
        'All items',
        ['item', 'items']
    );
    activeItems = signal<any[]>([]);
    loading = true;
    loadError = false;
    selectedItem: any = null;
    itemForm: any = null;
    receipt: any = null;

    get canManage(): boolean {
        return this.can('Farm.Inventory.Manage');
    }

    defaultPackLabel(category: number): string {
        return category === 1 ? 'sack' : category === 3 ? 'container' : 'pack';
    }

    get itemPackLabel(): string {
        return this.itemForm?.packLabel || this.defaultPackLabel(this.itemForm?.category ?? 1);
    }

    onCategoryChange(category: number): void {
        if (!this.itemForm) {
            return;
        }
        const defaults = ['sack', 'pack', 'container'];
        if (!this.itemForm.packLabel || defaults.includes(this.itemForm.packLabel)) {
            this.itemForm.packLabel = this.defaultPackLabel(category);
        }
    }

    ngOnInit(): void {
        const search = this.query('search');
        const chip = this.query('chip');
        if (search) {
            this.f.search.set(search);
        }
        if (chip !== null && chip !== '') {
            this.f.chip.set(Number(chip));
        }
        void this.loadItems();
    }

    setSearch(search: string): void {
        this.f.search.set(search);
        this.syncFilterQuery();
    }

    setChip(chip: unknown): void {
        this.f.chip.set(chip);
        this.syncFilterQuery();
    }

    syncFilterQuery(): void {
        const params: Record<string, string> = {};
        if (this.selectedItem?.id) {
            params.itemId = this.selectedItem.id;
        }
        if (this.f.search()) {
            params.search = this.f.search();
        }
        if (this.f.chip() !== null) {
            params.chip = String(this.f.chip());
        }
        this.router.navigate([], {
            relativeTo: this.route,
            queryParams: params,
            replaceUrl: true,
        });
    }

    lotReturnParams(item?: any): Record<string, string> {
        const params: Record<string, string> = { itemId: item?.id ?? this.selectedItem?.id ?? '' };
        const search = this.f.search();
        if (search) {
            params.search = search;
        }
        if (this.f.chip() !== null) {
            params.chip = String(this.f.chip());
        }
        return params;
    }

    async loadItems(): Promise<void> {
        this.loading = true;
        try {
            const list = await this.api.get<any[]>('Inventory', 'GetItems');
            this.items.set(list);
            this.activeItems.set(list.filter((i) => i.isActive));
            const itemId = this.selectedItem?.id ?? this.query('itemId');
            this.selectedItem = itemId ? list.find((i) => i.id === itemId) ?? null : null;
            this.loadError = false;
        } catch (error) {
            console.warn(error);
            this.loadError = true;
        } finally {
            this.loading = false;
        }
    }

    unitOf(itemId: string): string {
        return this.items()?.find((i) => i.id === itemId)?.unit ?? '';
    }

    async selectItem(i: any): Promise<void> {
        this.selectedItem = i;
        this.syncFilterQuery();
    }

    async openLots(i: any): Promise<void> {
        this.selectedItem = i;
        await this.router.navigate(['/app/inventory/items', i.id, 'lots'], {
            queryParams: this.lotReturnParams(i),
        });
    }

    startItem(i?: any): void {
        this.receipt = null;
        this.itemForm = i
            ? { ...i, packLabel: i.packLabel || this.defaultPackLabel(i.category) }
            : { id: EMPTY_GUID, category: 1, brand: '', productName: '', unit: 'kg', packLabel: 'sack', isActive: true };
    }

    async saveItem(): Promise<void> {
        if (await this.act(() => this.api.post('Inventory', 'SaveItem', this.itemForm))) {
            this.notifySaved('Item saved.');
            this.itemForm = null;
            this.loadItems();
        }
    }

    startReceipt(): void {
        this.itemForm = null;
        this.receipt = {
            itemId: this.selectedItem?.id ?? this.activeItems()[0]?.id ?? '',
            lotNumber: '',
            receivedDate: this.today,
            expiryDate: '',
            supplier: '',
            quantity: null,
            unitCost: null,
            note: '',
            inPacks: true,
            packCount: null,
            packCost: null,
        };
    }

    get receiptPackSize(): number | null {
        return this.items()?.find((i) => i.id === this.receipt?.itemId)?.packSize ?? null;
    }

    get receiptPackLabel(): string {
        const item = this.items()?.find((i) => i.id === this.receipt?.itemId);
        return item?.packLabel || this.defaultPackLabel(item?.category ?? 1);
    }

    get receiptPackLabelPluralCap(): string {
        const p = this.receiptPackLabel;
        const plural = p.endsWith('x') || p.endsWith('ch') ? `${p}es` : `${p}s`;
        return plural.charAt(0).toUpperCase() + plural.slice(1);
    }

    async saveReceipt(): Promise<void> {
        const packs = !!this.receiptPackSize && this.receipt.inPacks;
        const body = {
            ...this.receipt,
            expiryDate: this.receipt.expiryDate || null,
            quantity: packs ? 0 : this.receipt.quantity,
            unitCost: packs ? null : this.receipt.unitCost,
            packCount: packs ? this.receipt.packCount : null,
            packCost: packs ? this.receipt.packCost : null,
        };
        let result: any;
        if (await this.act(async () => (result = await this.api.post<any>('Inventory', 'RecordReceipt', body)))) {
            this.notifySaved('Receipt saved.');
            const item = this.items()?.find((i) => i.id === body.itemId);
            this.receipt = null;
            await this.loadItems();
            if (item) {
                this.selectItem(this.items().find((i) => i.id === item.id));
            }
        }
    }

    /** Whether a folded item field holds something, so its section opens by itself (DEC-96). */
    hasItemExtras(): boolean {
        return [this.itemForm?.brand, this.itemForm?.feedType, this.itemForm?.baiRegistrationNo, this.itemForm?.reorderLevel, this.itemForm?.activeIngredient].some((v) => v != null && v !== '');
    }
}
