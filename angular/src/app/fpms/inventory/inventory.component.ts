import { Component, OnInit, computed, signal } from '@angular/core';
import { FpmsPage } from '@shared/fpms/fpms-page';
import { EMPTY_GUID } from '@shared/fpms/farm-time';
import { INVENTORY_CATEGORY_ORDER, InventoryCategoryGroups, InventoryCategoryHints, InventoryUnits } from '@shared/fpms/labels';
import { FPMS_IMPORTS } from '../shared-imports';
import { FpmsOption } from '@shared/fpms/search-select.component';
import { ClientListFilter } from '@shared/fpms/client-list';
import { PagerState } from '@shared/fpms/pager';
import { FarmTime } from '@shared/fpms/farm-time';
import { ReviewFigure, ReviewTable } from '@shared/fpms/feedback';

/**
 * Inventory ledger (Refs 3.2, 3.3; D-14, D-19). Three tabs (DEC-159): Items, stock on hand by category (Feed Stocks and Pond Stocks since DEC-189;
 * supplements, additives and probiotics, chemicals, medicines, after PNS/BAFS 84:2010); Receipts, every stock receipt;
 * Usage, what came in and was used over a period (moved here from Reports, DEC-154).
 */
/** The category tabs, in the farm's order (DEC-159). */
const CATEGORY_CHIPS = INVENTORY_CATEGORY_ORDER.map((value) => ({ value, label: InventoryCategoryGroups[value] }));

@Component({
    standalone: true,
    imports: FPMS_IMPORTS,
    template: `
        <fpms-page-header title="Inventory" [subtitle]="mode === 'receipts' ? 'Feed and pond stock receipts, newest first.' : mode === 'use' ? 'What came in, was used and was adjusted in a period, with its cost.' : 'Feed Stocks and Pond Stocks on hand.'">
            @if (canManage && mode !== 'use') {
                <!-- DEC-245: feeds and pond stocks come in on separate receipts. -->
                <!-- Both receipts are everyday actions of equal weight, told apart by label and icon, not by colour. -->
                <button class="fpms-button fpms-button-primary fpms-icon-gap" (click)="startReceipt(1)"><i class="fas fa-seedling fpms-icon-gap" aria-hidden="true"></i>Record feed receipt</button>
                <button class="fpms-button fpms-button-primary fpms-icon-gap" (click)="startReceipt(2)"><i class="fas fa-flask fpms-icon-gap" aria-hidden="true"></i>Record pond stock receipt</button>
                @if (mode === 'stock') {
                    <button class="fpms-button fpms-button-outline" (click)="startItem()"><i class="fas fa-plus fpms-icon-gap"></i>Add item</button>
                }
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
                                            <label for="cat">Stock <span class="fpms-danger">*</span></label>
                                            <select id="cat" class="fpms-control" name="category" [(ngModel)]="itemForm.category" (ngModelChange)="onCategoryChange($event)">
                                                @for (o of Options.inventoryCategory; track o.value) {
                                                    <option [ngValue]="o.value">{{ o.label }}</option>
                                                }
                                            </select>
                                            <small class="fpms-help fpms-muted">{{ categoryHints[itemForm.category] }}</small>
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
                                            <label for="cd">Product code</label>
                                            <input id="cd" class="fpms-control fpms-uppercase" name="code" [(ngModel)]="itemForm.code" maxlength="20" placeholder="e.g. N314" aria-describedby="cd-h" />
                                            <small id="cd-h" class="fpms-help fpms-muted">What the farm calls it; shown first.</small>
                                        </div>
                                    </div>
                                    <div class="fpms-grid-row">
                                        <div class="fpms-field fpms-col-md-8">
                                            <label for="pn">Product name <span class="fpms-danger">*</span></label>
                                            <input id="pn" class="fpms-control" name="productName" [(ngModel)]="itemForm.productName" required maxlength="150" />
                                        </div>
                                        <!-- DEC-179: every category has a type, suggested from Farm › Settings › Item types; another can still be typed. -->
                                            <div class="fpms-field fpms-col-md-4">
                                                <label for="ft">{{ itemForm.category === 1 ? 'Feed type' : 'Type' }}</label>
                                                <input id="ft" class="fpms-control" name="feedType" [(ngModel)]="itemForm.feedType" maxlength="50" list="itemTypes" [placeholder]="typeHint()" />
                                                <datalist id="itemTypes">
                                                    @for (t of typesFor(itemForm.category); track t) { <option [value]="t"></option> }
                                                </datalist>
                                                <small class="fpms-help fpms-muted">
                                                    @if (typesFor(itemForm.category).length) { Choose one of the farm's types or type another. } @else { No types yet for this category. }
                                                    <a routerLink="/app/farm/settings/item-types">Item types</a>
                                                </small>
                                            </div>
                                    </div>
                                    <div class="fpms-grid-row">
                                        <div class="fpms-field fpms-col-md-4">
                                            <label for="plb">Package unit</label>
                                            <fpms-select inputId="plb" name="packLabel" [(ngModel)]="itemForm.packLabel" placeholder="Choose a package unit" [options]="packUnitOptions()" />
                                            <small class="fpms-help fpms-muted">
                                                How it is bought, e.g. sack for feed, bottle for a medicine.
                                                @if (canManage) { Add another under <a routerLink="/app/farm/settings/item-types" fragment="package-units">Package units</a>. }
                                            </small>
                                        </div>
                                        <div class="fpms-field fpms-col-md-4">
                                            <label for="ps">Size ({{ itemForm.unit }} per {{ itemPackLabel }})</label>
                                            <input id="ps" type="number" min="0.001" step="0.001" class="fpms-control" name="packSize" [(ngModel)]="itemForm.packSize" placeholder="e.g. 20" />
                                            <small class="fpms-help fpms-muted">Lets receipts be entered in {{ itemPackLabel }}s.</small>
                                        </div>
                                        @if (itemForm.category === 2) {
                                            <div class="fpms-field fpms-col-md-4">
                                                <label for="wdd">Withdrawal period (days)</label>
                                                <input id="wdd" type="number" min="0" max="365" step="1" class="fpms-control" name="defaultWithdrawalDays" [(ngModel)]="itemForm.defaultWithdrawalDays" />
                                                <small class="fpms-help fpms-muted">For medicines and treatments; pre-filled when applied. Leave blank when none.</small>
                                            </div>
                                        }
                                    </div>
                                    <details #moreItem class="fpms-fold" [open]="moreItem.open || hasItemExtras()">
                                        <summary>More details <span class="fpms-fold-hint">brand, reorder level</span></summary>
                                        <div class="fpms-grid-row">
                                            <div class="fpms-field fpms-col-md-4">
                                                <label for="br">Brand</label>
                                                <input id="br" class="fpms-control" name="brand" [(ngModel)]="itemForm.brand" maxlength="100" />
                                            </div>
                                            <div class="fpms-field fpms-col-md-4">
                                                <label for="rl">Reorder level ({{ itemForm.unit }})</label>
                                                <input id="rl" type="number" min="0" step="0.001" class="fpms-control" name="reorderLevel" [(ngModel)]="itemForm.reorderLevel" />
                                                <small class="fpms-help fpms-muted">Stock at or below this shows as Low.</small>
                                            </div>
                                        </div>
                                    </details>
                                </div>
                                <div class="fpms-panel-foot">
                                    <button type="submit" class="fpms-button fpms-button-primary fpms-icon-gap" [disabled]="busy() || !itf.form.valid">Save item</button>
                                    <button type="button" class="fpms-button fpms-button-secondary" (click)="itemForm = null">Cancel</button>
                                    <fpms-form-hint [form]="itf"></fpms-form-hint>
                                    @if (itemForm.id !== empty && itemForm.isActive) {
                                        <button type="button" class="fpms-button fpms-button-link fpms-danger fpms-margin-auto-start" [disabled]="busy()" (click)="setItemActive(itemForm, false)">Remove item</button>
                                    }
                                </div>
                            </form>
                        </div>
                    </div></div></div>
                }

                @if (receipt) {
                    <!-- DEC-163: one supplier receipt, one line per item. Each line takes the amount printed on the receipt;
                         the cost per kg (or per unit) is worked out from it. -->
                    <div class="fpms-dialog-backdrop" fpmsDialog (fpmsDialogEscape)="receipt = null"><div class="fpms-dialog" role="dialog" aria-modal="true" aria-labelledby="stock-receipt-dialog-title"><div class="fpms-dialog-body fpms-space-0">
                        <div class="fpms-panel fpms-panel-outline fpms-panel-primary">
                            <div class="fpms-panel-head"><div class="tw:min-w-0">
                                <h3 id="stock-receipt-dialog-title" class="fpms-panel-title">{{ receipt.category === 1 ? 'Record feed receipt' : 'Record pond stock receipt' }}</h3>
                                <p class="fpms-small fpms-muted fpms-no-bottom">{{ receipt.category === 1 ? 'Feed Stocks only. Lime, chlorine, probiotics and the like go on a pond stock receipt.' : 'Pond Stocks only. Feeds go on a feed receipt.' }} Both can use the supplier's receipt number.</p>
                            </div></div>
                            <form #rf="ngForm" (ngSubmit)="saveReceipt()" [fpmsReview]="receipt.category === 1 ? 'feed receipt' : 'pond stock receipt'" [fpmsReviewNew]="true" [fpmsReviewFigures]="receiptFigures" [fpmsReviewTables]="receiptTables" novalidate>
                                <div class="fpms-panel-body">
                                    <div data-review-section="Receipt">
                                    <div class="fpms-grid-row">
                                        <div class="fpms-field fpms-col-md-3">
                                            <label for="rl2">Receipt number <span class="fpms-danger">*</span></label>
                                            <input id="rl2" class="fpms-control" name="lotNumber" [(ngModel)]="receipt.lotNumber" (blur)="checkSameNumber()" required maxlength="100" placeholder="as printed, e.g. SI-4471" />
                                        </div>
                                        <div class="fpms-field fpms-col-md-3">
                                            <label for="rd">Date received <span class="fpms-danger">*</span></label>
                                            <input id="rd" type="date" class="fpms-control" name="receivedDate" [(ngModel)]="receipt.receivedDate" required [max]="today" />
                                        </div>
                                        <!-- DEC-247: the supplier comes from Inventory's Suppliers tab; a new one is typed and added there. -->
                                        <div class="fpms-field fpms-col-md-6">
                                            <label for="rs">Supplier</label>
                                            <fpms-select inputId="rs" name="supplierId" [(ngModel)]="receipt.supplierId" placeholder="Choose a supplier" [options]="supplierChoices()" />
                                            @if (receipt.supplierId === 'new') {
                                                <input class="fpms-control fpms-space-top-2" name="supplierName" [(ngModel)]="receipt.supplierName" required maxlength="150" placeholder="New supplier's name, as on the receipt" aria-label="New supplier's name" />
                                                <small class="fpms-help fpms-muted">Added to Suppliers when the receipt is saved. Add the phone and address there.</small>
                                            }
                                        </div>
                                    </div>
                                    <div class="fpms-field">
                                        <label for="rn">Note</label>
                                        <input id="rn" class="fpms-control" name="note" [(ngModel)]="receipt.note" maxlength="300" placeholder="optional, e.g. manufacturer batch numbers" />
                                    </div>
                                    </div>
                                    <!-- DEC-246: a receipt number already saved for this category is pointed out, so a delivery is not entered twice. -->
                                    @if (sameNumber().length && sameNumberFor === (receipt.lotNumber ?? '').trim()) {
                                        <div class="fpms-alert fpms-alert-warning fpms-small" role="status">
                                            <i class="fas fa-exclamation-triangle fpms-icon-gap" aria-hidden="true"></i>{{ sameNumberText() }}
                                            @for (m of sameNumber(); track m.id) {
                                                <a class="fpms-icon-gap" [routerLink]="['/app/inventory/receipts', m.id]" target="_blank">Open {{ m.number }} of {{ m.receivedDate | farmDate }}</a>
                                            }
                                        </div>
                                    }
                                    <h4 class="fpms-section-h fpms-small">Items on the receipt</h4>
                                    @if (!receiptItems().length) {
                                        <fpms-empty [text]="receipt.category === 1 ? 'No Feed Stocks items yet. Add the feed under Items first.' : 'No Pond Stocks items yet. Add them under Items first.'" icon="fas fa-box-open"></fpms-empty>
                                    }
                                    <!-- DEC-255: the review shows the items as a table (receiptTables), so their fields are left out of its rows. -->
                                    <div data-review-skip>
                                    @for (l of receipt.lines; track l.key; let i = $index) {
                                        <div class="fpms-receipt-line">
                                            <div class="item">
                                                <label [for]="'ri' + l.key">Item <span class="fpms-danger">*</span></label>
                                                <fpms-select [inputId]="'ri' + l.key" [name]="'ri' + l.key" [(ngModel)]="l.itemId" (ngModelChange)="onLineItem(l)" required placeholder="Choose an item" [options]="itemChoices(l)" />
                                            </div>
                                            <div class="qty">
                                                <label [for]="'rq' + l.key">Quantity <span class="fpms-danger">*</span></label>
                                                <div class="fpms-input-group">
                                                    <input [id]="'rq' + l.key" type="number" min="0.001" step="0.001" class="fpms-control" [name]="'rq' + l.key" [(ngModel)]="l.count" required />
                                                    @if (packSizeOf(l.itemId)) {
                                                        <select class="fpms-control fpms-receipt-unit" [name]="'ru' + l.key" [(ngModel)]="l.inPacks" [attr.aria-label]="'Counted in'">
                                                            <option [ngValue]="true">{{ packLabelOf(l.itemId) }}s</option>
                                                            <option [ngValue]="false">{{ unitOf(l.itemId) }}</option>
                                                        </select>
                                                    } @else {
                                                        <span class="fpms-input-group-addon">{{ unitOf(l.itemId) }}</span>
                                                    }
                                                </div>
                                            </div>
                                            <div class="amt">
                                                <label [for]="'ra' + l.key">Amount (₱)</label>
                                                <input [id]="'ra' + l.key" type="number" min="0" step="0.01" class="fpms-control" [name]="'ra' + l.key" [(ngModel)]="l.lineTotal" placeholder="on the receipt" />
                                            </div>
                                            <div class="exp">
                                                <label [for]="'re' + l.key">Expiry date</label>
                                                <input [id]="'re' + l.key" type="date" class="fpms-control" [name]="'re' + l.key" [(ngModel)]="l.expiryDate" [min]="receipt.receivedDate || null" />
                                            </div>
                                            <div class="rm">
                                                @if (receipt.lines.length > 1) {
                                                    <button type="button" class="fpms-button fpms-button-compact fpms-button-danger" (click)="receipt.lines.splice(i, 1)" aria-label="Remove this item"><i class="fas fa-times" aria-hidden="true"></i></button>
                                                }
                                            </div>
                                            <p class="sum fpms-small fpms-muted fpms-no-bottom">{{ lineSummary(l) }}</p>
                                        </div>
                                    }
                                    </div>
                                    <div class="fpms-flex fpms-wrap fpms-align-center-items fpms-gap-2 fpms-space-top-2">
                                        <button type="button" class="fpms-button fpms-button-compact fpms-button-secondary" (click)="addReceiptLine()" [disabled]="receipt.lines.length >= receiptItems().length"><i class="fas fa-plus fpms-icon-gap" aria-hidden="true"></i>Add item</button>
                                        <span class="fpms-margin-auto-start">Receipt total <strong>{{ receiptTotal() | php }}</strong></span>
                                    </div>
                                </div>
                                <div class="fpms-panel-foot">
                                    <button type="submit" class="fpms-button fpms-button-primary fpms-icon-gap" [disabled]="busy() || !rf.form.valid || !receiptItems().length">Save receipt</button>
                                    <button type="button" class="fpms-button fpms-button-secondary" (click)="receipt = null">Cancel</button>
                                    <fpms-form-hint [form]="rf"></fpms-form-hint>
                                </div>
                            </form>
                        </div>
                    </div></div></div>
                }
                @if (mode === 'stock' && items()) {
                    <div class="fpms-stat-strip no-print" aria-label="Inventory summary">
                        <div class="fpms-stat-card">
                            <div class="fpms-stat-head"><span class="fpms-stat-label">Active items</span><span class="fpms-stat-icon is-blue"><i class="fas fa-boxes" aria-hidden="true"></i></span></div>
                            <div class="fpms-stat-value">{{ stock().active | num: 0 }}</div>
                            <div class="fpms-stat-sub">{{ stock().feeds | num: 0 }} Feed {{ stock().feeds === 1 ? 'Stock' : 'Stocks' }} · {{ stock().others | num: 0 }} Pond {{ stock().others === 1 ? 'Stock' : 'Stocks' }}</div>
                        </div>
                        <div class="fpms-stat-card">
                            <div class="fpms-stat-head"><span class="fpms-stat-label">Feed on hand</span><span class="fpms-stat-icon is-orange"><i class="fas fa-seedling" aria-hidden="true"></i></span></div>
                            <div class="fpms-stat-value">{{ stock().feedKg | num: 0 }} kg</div>
                            <div class="fpms-stat-sub">Active feeds measured in kg</div>
                        </div>
                        <div class="fpms-stat-card">
                            <div class="fpms-stat-head"><span class="fpms-stat-label">Low stock</span><span class="fpms-stat-icon" [class.is-amber]="stock().low > 0"><i class="fas fa-arrow-down" aria-hidden="true"></i></span></div>
                            <div class="fpms-stat-value">{{ stock().low | num: 0 }}</div>
                            <div class="fpms-stat-sub">At or below the reorder level</div>
                        </div>
                        <div class="fpms-stat-card">
                            <div class="fpms-stat-head"><span class="fpms-stat-label">To reconcile</span><span class="fpms-stat-icon" [class.is-red]="stock().negative > 0"><i class="fas fa-exclamation" aria-hidden="true"></i></span></div>
                            <div class="fpms-stat-value">{{ stock().negative | num: 0 }}</div>
                            <div class="fpms-stat-sub">More used than received</div>
                        </div>
                    </div>
                }
                @if (mode === 'receipts') {
                    <section class="fpms-panel fpms-table-card" aria-labelledby="receipts-h">
                        <div class="fpms-table-card-head">
                            <h2 id="receipts-h" class="fpms-table-card-title">Stock receipts</h2>
                            <p class="fpms-table-card-sub">One row per supplier receipt. Select a receipt to see its items, edit it or void it.</p>
                            <div class="fpms-table-card-tools">
                                <fpms-list-toolbar
                                    placeholder="Search by receipt number, item or supplier"
                                    [search]="r.search()"
                                    [resultText]="r.resultText()"
                                    [chips]="r.chips()"
                                    [chip]="r.chip()"
                                    [maxChips]="6"
                                    (searchChange)="r.search.set($event)"
                                    (chipChange)="r.chip.set($event)"></fpms-list-toolbar>
                            </div>
                        </div>
                        <div class="fpms-table-card-body">
                            @if (receiptsError && !receipts()) {
                                <div class="fpms-alert fpms-alert-danger" role="alert">
                                    <p>Stock receipts could not be loaded. Check your connection and try again.</p>
                                    <button type="button" class="fpms-button fpms-button-compact fpms-button-danger" [disabled]="busy()" (click)="loadReceipts()">Try again</button>
                                </div>
                            } @else if (!receipts()) {
                                <fpms-loading></fpms-loading>
                            } @else if (r.noMatch()) {
                                <fpms-empty text="No receipts match. Clear the search or the filter." icon="fas fa-truck-loading"></fpms-empty>
                            } @else if (!receipts()!.length) {
                                <fpms-empty text="No stock receipts yet. Record one when a delivery arrives." icon="fas fa-truck-loading"></fpms-empty>
                            } @else {
                                <div class="fpms-table-scroll">
                                    <!-- DEC-246: one row per supplier receipt; its items are on its page. -->
                                    <table class="fpms-data-table fpms-table-hover fpms-no-bottom fpms-table-cards">
                                        <thead><tr><th scope="col">Received · receipt</th><th scope="col">Items</th><th scope="col">Supplier</th><th scope="col" class="fpms-align-end">Amount</th><th scope="col">Stock</th></tr></thead>
                                        <tbody>
                                            @for (x of r.visible(); track x.id) {
                                                <tr [fpmsRowNavigation]="['/app/inventory/receipts', x.id]" [fpmsRowNavigationLabel]="'Open receipt ' + x.number">
                                                    <td class="fpms-nowrap"><a [routerLink]="['/app/inventory/receipts', x.id]">{{ x.receivedDate | farmDate }}</a><div class="fpms-muted">{{ x.number }}</div></td>
                                                    <td data-label="Items">{{ x.itemNames }}<div class="fpms-muted">{{ receiptKindText(x) }}</div></td>
                                                    <td data-label="Supplier">
                                                        @if (x.supplierId) { <a [routerLink]="['/app/inventory/suppliers', x.supplierId]">{{ x.supplier }}</a> } @else { <span class="fpms-none">—</span> }
                                                    </td>
                                                    <td class="fpms-align-end fpms-nowrap" data-label="Amount">{{ x.total | php }}@if (x.hasMissingCost) { <div class="fpms-muted">Some lines have no amount</div> }</td>
                                                    <td data-label="Stock">@if (x.isUsed) { <fpms-badge text="In use" tone="secondary"></fpms-badge> } @else { <span class="fpms-muted">Not used yet</span> }</td>
                                                </tr>
                                            }
                                        </tbody>
                                    </table>
                                </div>
                            }
                        </div>
                    </section>
                } @else if (mode === 'stock') {
                @if (loadError && items()) {
                    <div class="fpms-alert fpms-alert-danger" role="alert">
                        <span>Inventory could not be refreshed. Showing the last loaded data.</span>
                        <button type="button" class="fpms-button fpms-button-compact fpms-button-danger fpms-space-top-2" [disabled]="loading" (click)="loadItems()">Try again</button>
                    </div>
                }
                <section class="fpms-panel fpms-table-card" aria-labelledby="items-h">
                    <div class="fpms-table-card-head">
                        <h2 id="items-h" class="fpms-table-card-title">Stock on hand</h2>
                        <p class="fpms-table-card-sub">Select an item to see its receipts and lots.</p>
                        <div class="fpms-table-card-tools">
                            <fpms-list-toolbar
                                placeholder="Search by item or brand"
                                [search]="f.search()"
                                [resultText]="f.resultText()"
                                [chips]="f.chips()"
                                [chip]="f.chip()"
                                [maxChips]="6"
                                (searchChange)="setSearch($event)"
                                (chipChange)="setChip($event)"></fpms-list-toolbar>
                        </div>
                    </div>
                    <div class="fpms-table-card-body">
                        @if (loadError && !items()) {
                            <div class="fpms-alert fpms-alert-danger" role="alert">
                                <p>Inventory could not be loaded. Check your connection and try again.</p>
                                <button type="button" class="fpms-button fpms-button-compact fpms-button-danger" [disabled]="loading" (click)="loadItems()">Try again</button>
                            </div>
                        } @else if (!items()) {
                            <fpms-loading></fpms-loading>
                        } @else if (f.noMatch()) {
                            <fpms-empty text="No items match. Clear the search or the filter." icon="fas fa-boxes"></fpms-empty>
                        } @else if (!items()!.length) {
                            <fpms-empty text="No inventory items yet. Add your Feed Stocks and Pond Stocks, then record opening stock." icon="fas fa-boxes"></fpms-empty>
                        } @else {
                            <div class="fpms-table-scroll">
                                <table class="fpms-data-table fpms-table-hover fpms-no-bottom fpms-table-cards">
                                    <thead>
                                        <!-- The item with its code first (DEC-98); category, feed type and BAI number under its name (DEC-110). -->
                                        <tr><th scope="col">Item</th><th scope="col" class="fpms-align-end">On hand</th><th scope="col">Stock</th><th scope="col" class="fpms-align-end"><span class="fpms-visually-hidden">Actions</span></th></tr>
                                    </thead>
                                    <tbody>
                                        @for (i of f.visible(); track i.id) {
                                            <tr
                                                [fpmsRowNavigationLabel]="'Open lots for ' + i.displayName"
                                                (fpmsRowActivate)="openLots(i)">
                                                <td>
                                                    <a [routerLink]="['/app/inventory/items', i.id, 'lots']" [queryParams]="lotReturnParams(i)">
                                                        @if (i.code) { <span class="fpms-pond-tag fpms-icon-gap">{{ i.code }}</span>{{ i.brand }} {{ i.productName }} } @else { {{ i.displayName }} }
                                                    </a>
                                                    <div class="fpms-muted">
                                                        {{ i.category | label: L.InventoryCategories }}{{ i.feedType ? ' · ' + i.feedType : '' }}
                                                    </div>
                                                </td>
                                                <td class="fpms-align-end" data-label="On hand">{{ i.quantityOnHand | num: 3 : true }} {{ i.unit }}</td>
                                                <td data-label="Stock">
                                                    @if (i.isNegativeStock) {
                                                        <fpms-badge text="Negative"></fpms-badge>
                                                    } @else if (!(i.quantityOnHand > 0)) {
                                                        <!-- An item never received or used up is not "OK": there is none to use. -->
                                                        <fpms-badge text="None in stock" tone="secondary"></fpms-badge>
                                                    } @else if (i.isLowStock) {
                                                        <fpms-badge text="Low"></fpms-badge>
                                                    } @else {
                                                        <fpms-badge text="OK" tone="success"></fpms-badge>
                                                    }
                                                </td>
                                                <td class="fpms-align-end fpms-nowrap">
                                                    <span class="fpms-actions-stack">
                                                        <button class="fpms-button fpms-button-compact fpms-button-secondary" (click)="openLots(i)">Receipts of this item</button>
                                                        @if (canManage) {
                                                            <button class="fpms-button fpms-button-compact fpms-button-outline" (click)="startItem(i)">Edit</button>
                                                        }
                                                    </span>
                                                </td>
                                            </tr>
                                        }
                                    </tbody>
                                </table>
                            </div>
                        }
                    </div>
                </section>
                <!-- DEC-178: removed items leave the receipt and usage pickers; their receipts and history stay. -->
                @if (removedItems().length) {
                    <details class="fpms-dt-removed fpms-dt-removed-cats">
                        <summary>Removed items ({{ removedItems().length }})</summary>
                        <ul class="fpms-dt-list">
                            @for (i of removedItems(); track i.id) {
                                <li>
                                    <div class="fpms-dt-what fpms-muted"><strong>{{ i.displayName }}</strong> · {{ i.category | label: L.InventoryCategories }} · {{ i.quantityOnHand | num: 3 : true }} {{ i.unit }} on hand</div>
                                    @if (canManage) {
                                        <button type="button" class="fpms-button fpms-button-compact fpms-button-outline" [disabled]="busy()" (click)="setItemActive(i, true)">Restore</button>
                                    }
                                </li>
                            }
                        </ul>
                    </details>
                }
                } @else {
                    <div class="fpms-list-filters no-print">
                        <div class="fpms-filter-bar">
                            <label class="fpms-filter">
                                <span class="fpms-filter-name">Item</span>
                                <fpms-select [(ngModel)]="use.itemId" ariaLabel="Item" [compact]="true" [options]="items() | options: 'displayName' : { lead: [{ value: null, label: 'All items' }] }" />
                            </label>
                            <span class="fpms-filter fpms-filter-range" role="group" aria-label="Dates">
                                <span class="fpms-filter-name" aria-hidden="true">Dates</span>
                                <input type="date" aria-label="From" [(ngModel)]="use.from" [max]="use.to || null" />
                                <span class="fpms-filter-sep" aria-hidden="true">–</span>
                                <input type="date" aria-label="To" [(ngModel)]="use.to" [min]="use.from" />
                            </span>
                            <button class="fpms-button fpms-button-primary" (click)="runUse()" [disabled]="busy() || !use.from || !use.to || use.from > use.to || useRangeTooLong()">Show</button>
                            <p class="fpms-filter-note">
                                @if (useRangeTooLong()) { <span class="fpms-danger"><i class="fas fa-exclamation-circle fpms-icon-gap"></i>Choose a range of 24 months or less.</span> }
                                @else { What came in, was used and was adjusted in the period, with its cost. }
                            </p>
                        </div>
                    </div>
                    @if (busy()) {
                        <fpms-loading></fpms-loading>
                    } @else if (usage) {
                        <div class="fpms-flex fpms-justify-end fpms-space-bottom-2 no-print">
                            <button type="button" class="fpms-button fpms-button-secondary fpms-button-compact" (click)="exportUse()"><i class="fas fa-file-csv fpms-icon-gap"></i>Export CSV</button>
                        </div>
                        <section class="fpms-summary" aria-label="Summary"><dl class="fpms-figures fpms-figures-sm">
                            <div class="fpms-figure"><dt class="l">Feed used</dt><dd class="v">{{ usage.feedUsedKg | num: 1 }} kg</dd></div>
                            <div class="fpms-figure"><dt class="l">Cost of all used</dt><dd class="v">{{ usage.totalUsageCost | php }}</dd></div>
                            <div class="fpms-figure"><dt class="l">Items with activity</dt><dd class="v">{{ usage.items.length }}</dd></div>
                        </dl></section>
                        <div class="fpms-panel"><div class="fpms-panel-head"><h3 class="fpms-panel-title">Summary by item</h3></div>
                            <div class="fpms-panel-body fpms-space-0 fpms-table-scroll">
                                <table class="fpms-data-table fpms-table-compact fpms-no-bottom fpms-table-cards">
                                    <thead><tr>
                                        <th fpmsSort="itemName" [pager]="ps('ii')">Item</th><th class="fpms-align-end" fpmsSort="opening" [pager]="ps('ii')">Opening</th><th class="fpms-align-end" fpmsSort="receipts" [pager]="ps('ii')">In</th>
                                        <th class="fpms-align-end" fpmsSort="usage" [pager]="ps('ii')">Used</th><th class="fpms-align-end" fpmsSort="adjustments" [pager]="ps('ii')">Adjusted</th><th class="fpms-align-end" fpmsSort="closing" [pager]="ps('ii')">Closing</th><th class="fpms-align-end" fpmsSort="usageCost" [pager]="ps('ii')">Cost</th>
                                    </tr></thead>
                                    <tbody>
                                        @for (i of view('ii', usage.items); track $index) {
                                            <tr>
                                                <td>{{ i.itemName }}<div class="fpms-muted">in {{ i.unit }}</div></td>
                                                <td class="fpms-align-end" data-label="Opening">{{ i.opening | num: 3 : true }}</td><td class="fpms-align-end" data-label="In">{{ i.receipts | num: 3 : true }}</td>
                                                <td class="fpms-align-end" data-label="Used">{{ i.usage | num: 3 : true }}</td><td class="fpms-align-end" data-label="Adjusted">{{ i.adjustments | num: 3 : true }}</td>
                                                <td class="fpms-align-end fpms-weight-bold" data-label="Closing" [class.fpms-danger]="i.closing < 0">{{ i.closing | num: 3 : true }}</td>
                                                <td class="fpms-align-end" data-label="Cost">{{ i.usageCost | php }}</td>
                                            </tr>
                                        } @empty {
                                            <tr><td colspan="7" class="fpms-muted fpms-align-center fpms-space-y-3">Nothing came in or was used in this range.</td></tr>
                                        }
                                    </tbody>
                                </table>
                            </div>
                        </div>
                        <div class="fpms-panel"><div class="fpms-panel-head"><h3 class="fpms-panel-title">Movements</h3></div>
                            <div class="fpms-panel-body fpms-space-0 fpms-table-scroll">
                                <table class="fpms-data-table fpms-table-compact fpms-no-bottom fpms-table-cards">
                                    <thead><tr>
                                        <th fpmsSort="movementDateUtc" [pager]="ps('im', 'movementDateUtc desc')">Date</th><th fpmsSort="itemName" [pager]="ps('im', 'movementDateUtc desc')" title="Item and lot">Item</th><th>Type</th>
                                        <th class="fpms-align-end" fpmsSort="quantity" [pager]="ps('im', 'movementDateUtc desc')" title="Quantity and unit cost">Qty</th><th>Batch</th><th>Reason</th>
                                    </tr></thead>
                                    <tbody>
                                        @for (m of view('im', usage.movements, 'movementDateUtc desc'); track $index) {
                                            <tr>
                                                <td>{{ m.movementDateUtc | farmDateTime }}</td><td data-label="Item"><span>{{ m.itemName }}</span><span class="fpms-muted fpms-block">Lot {{ m.lotNumber }}</span></td>
                                                <td data-label="Type">{{ m.type | label: L.MovementTypes }}</td><td class="fpms-align-end fpms-nowrap" data-label="Qty"><span>{{ m.quantity | num: 3 }} {{ m.unit }}</span><span class="fpms-muted fpms-block">{{ m.unitCost | php }} each</span></td>
                                                <td data-label="Batch">{{ m.batchCode || '—' }}</td><td data-label="Reason">{{ m.reason }}</td>
                                            </tr>
                                        } @empty {
                                            <tr><td colspan="6" class="fpms-muted fpms-align-center fpms-space-y-3">No movements in this range.</td></tr>
                                        }
                                    </tbody>
                                </table>
                            </div>
                            <fpms-pager [state]="ps('im')"></fpms-pager>
                        </div>
                    }
                }

            </div>
        </section>
    `,
})
export class InventoryComponent extends FpmsPage implements OnInit {
    readonly empty = EMPTY_GUID;
    readonly units = InventoryUnits;
    /** DEC-225: the farm's package units, from Farm › Settings › Item types. */
    readonly packageUnits = signal<string[]>([]);
    items = signal<any[] | null>(null);
    /** The stock list shows current items; removed ones fold away under it (DEC-178). */
    f = new ClientListFilter<any>(
        () => this.items()?.filter((i) => i.isActive) ?? null,
        (i) => [i.displayName, i.brand, i.productName, i.feedType],
        (i) => i.category,
        CATEGORY_CHIPS,
        'All items',
        ['item', 'items']
    );
    /** Every supplier receipt, one row each (DEC-246); null while loading. */
    receipts = signal<any[] | null>(null);
    receiptsError = false;
    r = new ClientListFilter<any>(
        () => this.receipts(),
        (x) => [x.itemNames, x.number, x.supplier],
        (x) => x.category,
        [
            { value: 1, label: 'Feed receipts' },
            { value: 2, label: 'Pond stock receipts' },
        ],
        'All receipts',
        ['receipt', 'receipts']
    );
    readonly categoryHints = InventoryCategoryHints;
    activeItems = signal<any[]>([]);
    loading = true;
    loadError = false;
    selectedItem: any = null;
    itemForm: any = null;
    receipt: any = null;
    /** DEC-247: the farm's suppliers, for the receipt form. */
    suppliers = signal<any[]>([]);
    /** DEC-246: receipts of the open form's category already saved under its number. */
    sameNumber = signal<any[]>([]);
    sameNumberFor = '';
    stock = computed(() => {
        const active = (this.items() ?? []).filter((i) => i.isActive);
        const feeds = active.filter((i) => i.category === 1);
        return {
            active: active.length,
            feeds: feeds.length,
            others: active.length - feeds.length,
            feedKg: feeds.filter((i) => (i.unit ?? '').toLowerCase() === 'kg').reduce((n, i) => n + Math.max(0, Number(i.quantityOnHand) || 0), 0),
            low: active.filter((i) => i.isLowStock && !i.isNegativeStock).length,
            negative: active.filter((i) => i.isNegativeStock).length,
        };
    });
    /** Which tab is open (DEC-159): Items (stock on hand), Receipts, or Usage over a period (DEC-154). */
    mode: 'stock' | 'receipts' | 'use' = 'stock';
    use: { itemId: string | null; from: string; to: string } = { itemId: null, from: FarmTime.addDays(FarmTime.today(), -30), to: FarmTime.today() };
    usage: any = null;
    private pagers: Record<string, PagerState> = {};

    get canManage(): boolean {
        return this.can('Farm.Inventory.Manage');
    }

    /** Sack for feed and pack for the rest, when the farm still has that unit; else its first unit. */
    defaultPackLabel(category: number): string {
        const preferred = category === 1 ? 'sack' : 'pack';
        const units = this.packageUnits();
        return !units.length || units.includes(preferred) ? preferred : units[0];
    }

    /** DEC-225: the item's package unit choices; an item keeps its own unit after it leaves the farm's list. */
    packUnitOptions(): FpmsOption[] {
        const units = [...this.packageUnits()];
        const own = this.itemForm?.packLabel;
        if (own && !units.includes(own)) {
            units.push(own);
        }
        return units.map((u) => ({ value: u, label: u }));
    }

    get itemPackLabel(): string {
        return this.itemForm?.packLabel || this.defaultPackLabel(this.itemForm?.category ?? 1);
    }

    onCategoryChange(category: number): void {
        if (!this.itemForm) {
            return;
        }
        const defaults = ['sack', 'pack', 'container', 'bottle'];
        if (!this.itemForm.packLabel || defaults.includes(this.itemForm.packLabel)) {
            this.itemForm.packLabel = this.defaultPackLabel(category);
        }
        // DEC-226: a withdrawal period is for Pond Stocks only, and a type from the other category's list does not apply.
        if (Number(category) !== 2) {
            this.itemForm.defaultWithdrawalDays = null;
        }
        const type = (this.itemForm.feedType ?? '').trim().toLowerCase();
        const other = this.itemTypes().filter((t) => t.category !== Number(category)).map((t) => t.name.toLowerCase());
        const own = this.typesFor(Number(category)).map((t) => t.toLowerCase());
        if (type && other.includes(type) && !own.includes(type)) {
            this.itemForm.feedType = '';
        }
    }

    async loadReceipts(): Promise<void> {
        try {
            this.receipts.set(await this.api.get<any[]>('StockReceipt', 'GetAll'));
            this.receiptsError = false;
        } catch (error) {
            console.warn(error);
            this.receiptsError = true;
            this.receipts.set(this.receipts() ?? null);
        }
    }

    useRangeTooLong(): boolean {
        return !!this.use.from && !!this.use.to && this.use.to > FarmTime.addMonths(this.use.from, 24);
    }

    async runUse(): Promise<void> {
        let result: any;
        const ok = await this.act(async () => {
            result = await this.api.get('Report', 'GetInventoryMovements', { from: this.use.from, to: this.use.to, itemId: this.use.itemId });
        });
        if (ok) {
            this.pagers = {};
            this.usage = result;
        }
    }

    async exportUse(): Promise<void> {
        await this.exportCsv('ExportReport', { report: 'FeedAndAdditivesUsage', itemId: this.use.itemId, from: this.use.from, to: this.use.to, cycleId: null, batchId: null, customerId: null });
    }

    /** Client-side paging and sorting for the two use tables. */
    ps(id: string, defaultSort = ''): PagerState {
        return (this.pagers[id] ??= new PagerState(defaultSort));
    }

    view(id: string, rows: any[] | null | undefined, defaultSort = ''): any[] {
        const p = this.ps(id, defaultSort);
        let list = rows ?? [];
        const [key, dir] = p.sort.split(' ');
        if (key) {
            const sign = dir === 'desc' ? -1 : 1;
            list = [...list].sort((a, b) => {
                const x = a[key];
                const y = b[key];
                if (x == null && y == null) { return 0; }
                if (x == null) { return 1; }
                if (y == null) { return -1; }
                return (typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y), undefined, { numeric: true })) * sign;
            });
        }
        p.total = list.length;
        p.page = Math.min(p.page, p.pages);
        return list.slice((p.page - 1) * p.size, p.page * p.size);
    }

    ngOnInit(): void {
        // The tab comes from the route (DEC-159); the old ?view=use address opens the Usage tab.
        if (this.query('view') === 'use') {
            void this.router.navigate(['/app/inventory/use'], { replaceUrl: true });
            return;
        }
        this.mode = this.route.snapshot.data['view'] ?? 'stock';
        if (this.mode === 'receipts') {
            void this.loadReceipts();
        }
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
        void this.loadItemTypes();
        this.receipt = null;
        this.itemForm = i
            ? { ...i, packLabel: i.packLabel || this.defaultPackLabel(i.category) }
            : { id: EMPTY_GUID, category: 1, brand: '', productName: '', unit: 'kg', packLabel: 'sack', isActive: true };
    }

    removedItems = computed(() => (this.items() ?? []).filter((i) => !i.isActive));

    /** The farm's item types by category (DEC-179), suggested on the item form. */
    itemTypes = signal<{ category: number; name: string }[]>([]);

    typesFor(category: number): string[] {
        return this.itemTypes().filter((t) => t.category === category).map((t) => t.name);
    }

    typeHint(): string {
        const names = this.typesFor(this.itemForm?.category);
        return names.length ? names.slice(0, 3).join(', ').toLowerCase() + (names.length > 3 ? ', …' : '') : 'optional';
    }

    private async loadItemTypes(): Promise<void> {
        void this.loadPackageUnits();
        try {
            this.itemTypes.set((await this.api.get<{ category: number; name: string }[]>('Inventory', 'GetItemTypes')) ?? []);
        } catch {
            this.itemTypes.set([]);
        }
    }

    private async loadPackageUnits(): Promise<void> {
        try {
            this.packageUnits.set((await this.api.get<string[]>('Inventory', 'GetPackageUnits')) ?? []);
        } catch {
            this.packageUnits.set([]);
        }
        // A new item starts on a unit the farm has.
        const f = this.itemForm;
        if (f && f.id === EMPTY_GUID && this.packageUnits().length && !this.packageUnits().includes(f.packLabel)) {
            f.packLabel = this.defaultPackLabel(f.category);
        }
    }

    /** Remove or restore an item (DEC-178). Removing with stock on hand asks first, as that stock leaves the pickers too. */
    async setItemActive(item: any, active: boolean, undoing = false): Promise<void> {
        const onHand = Number(item.quantityOnHand) || 0;
        if (!active && !undoing && onHand > 0) {
            const ok = await this.confirm(
                `${onHand} ${item.unit} is still on hand. Removing takes it off the receipt and usage lists; its receipts and history stay, and you can restore it later.`,
                `Remove ${item.displayName}?`,
                { confirmText: 'Remove item', danger: true }
            );
            if (!ok) {
                return;
            }
        }
        if (await this.act(() => this.api.post('Inventory', 'SaveItem', { ...item, isActive: active }))) {
            if (!undoing) {
                this.notifySaved(active ? `${item.displayName} restored.` : `${item.displayName} removed. Its receipts and history are kept.`, () => this.setItemActive({ ...item, isActive: active }, !active, true));
            }
            this.itemForm = null;
            this.loadItems();
        }
    }

    async saveItem(): Promise<void> {
        if (await this.act(() => this.api.post('Inventory', 'SaveItem', this.itemForm))) {
            this.notifySaved('Item saved.');
            this.itemForm = null;
            this.loadItems();
        }
    }

    private lineKey = 0;

    /** DEC-245: a receipt is for Feed Stocks (1) or Pond Stocks (2), never both. */
    startReceipt(category: number): void {
        this.itemForm = null;
        const first = this.selectedItem?.category === category ? this.selectedItem.id : (this.activeItems().find((i) => i.category === category)?.id ?? '');
        this.receipt = {
            category,
            lotNumber: '',
            receivedDate: this.today,
            supplierId: null,
            supplierName: '',
            note: '',
            lines: [this.newReceiptLine(first)],
        };
        this.sameNumber.set([]);
        this.sameNumberFor = '';
        void this.loadSuppliers();
    }

    private async loadSuppliers(): Promise<void> {
        try {
            this.suppliers.set(await this.api.get<any[]>('StockSupplier', 'GetLookup'));
        } catch (error) {
            console.warn(error); // the form still takes a new supplier by name
        }
    }

    /** Active suppliers, then a new one typed by name (DEC-247). */
    supplierChoices(): FpmsOption[] {
        return [
            ...this.suppliers().map((s) => ({ value: s.id, label: s.name })),
            { value: 'new', label: 'New supplier…' },
        ];
    }

    /** "Feed receipt · 2 items" for the Receipts list. */
    receiptKindText(x: any): string {
        return `${x.category === 1 ? 'Feed receipt' : 'Pond stock receipt'} · ${x.itemCount === 1 ? '1 item' : x.itemCount + ' items'}`;
    }

    /** DEC-246: looks up the typed receipt number among this category's receipts; returns what it found. */
    async checkSameNumber(): Promise<any[]> {
        const number = (this.receipt?.lotNumber ?? '').trim();
        if (!number) {
            this.sameNumber.set([]);
            this.sameNumberFor = '';
            return [];
        }
        if (number !== this.sameNumberFor) {
            try {
                const found = await this.api.get<any[]>('StockReceipt', 'GetSameNumber', { number, category: this.receipt.category });
                this.sameNumber.set(found);
                this.sameNumberFor = number;
            } catch (error) {
                console.warn(error); // the server still refuses the same number for the same item
                return [];
            }
        }
        return this.sameNumber();
    }

    sameNumberText(): string {
        const list = this.sameNumber();
        const kind = this.receipt?.category === 1 ? 'feed receipt' : 'pond stock receipt';
        const first = list[0];
        const from = first?.supplier ? ` from ${first.supplier}` : '';
        return list.length === 1
            ? `A ${kind} numbered ${first.number}${from} is already recorded. Check that this is not the same delivery.`
            : `${list.length} ${kind}s numbered ${first.number} are already recorded. Check that this is not the same delivery.`;
    }

    private newReceiptLine(itemId: string): any {
        return { key: ++this.lineKey, itemId, count: null, inPacks: !!this.packSizeOf(itemId), lineTotal: null, expiryDate: '' };
    }

    addReceiptLine(): void {
        const free = this.receiptItems().find((i) => !this.receipt.lines.some((l: any) => l.itemId === i.id));
        this.receipt.lines.push(this.newReceiptLine(free?.id ?? ''));
    }

    /** DEC-224: a receipt line's item choices; an item already on another line cannot be chosen twice. */
    itemChoices(l: any): FpmsOption[] {
        return this.receiptItems().map((it: any) => ({ value: it.id, label: it.displayName, hint: it.itemType ?? undefined, disabled: this.lineItemTaken(it.id, l) || undefined }));
    }

    /** The active items of the open receipt's category. */
    receiptItems(): any[] {
        return this.activeItems().filter((i: any) => i.category === this.receipt?.category);
    }

    lineItemTaken(itemId: string, self: any): boolean {
        return this.receipt.lines.some((l: any) => l !== self && l.itemId === itemId);
    }

    onLineItem(l: any): void {
        l.inPacks = !!this.packSizeOf(l.itemId);
    }

    packSizeOf(itemId: string): number | null {
        return this.items()?.find((i) => i.id === itemId)?.packSize ?? null;
    }

    packLabelOf(itemId: string): string {
        const item = this.items()?.find((i) => i.id === itemId);
        return item?.packLabel || this.defaultPackLabel(item?.category ?? 1);
    }

    /** The line's quantity in the item's unit (kg, L, pcs). */
    lineQuantity(l: any): number {
        const n = Number(l.count) || 0;
        const size = this.packSizeOf(l.itemId);
        return l.inPacks && size ? n * size : n;
    }

    /** "= 100 kg · ₱85.00 per kg": what the line comes to, so the person checks it against the receipt. */
    lineSummary(l: any): string {
        const qty = this.lineQuantity(l);
        const unit = this.unitOf(l.itemId);
        if (!qty) {
            return 'Enter the quantity as printed on the receipt.';
        }
        const peso = (n: number) => '₱' + n.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
        const parts = [l.inPacks && this.packSizeOf(l.itemId) ? `= ${qty.toLocaleString('en-PH')} ${unit}` : ''];
        const total = Number(l.lineTotal);
        if (l.lineTotal !== null && l.lineTotal !== '' && total >= 0) {
            parts.push(`${peso(total / qty)} per ${unit}`);
            const size = this.packSizeOf(l.itemId);
            if (size) {
                parts.push(`${peso((total / qty) * size)} per ${this.packLabelOf(l.itemId)}`);
            }
        } else {
            parts.push('No amount: usage reports will show no cost for it');
        }
        return parts.filter(Boolean).join(' · ');
    }

    /** One item of the receipt as a row of the review's table: name, quantity, amount, cost per unit, expiry. */
    reviewLineCells(l: any): string[] {
        const qty = this.lineQuantity(l);
        const unit = this.unitOf(l.itemId);
        const num = (n: number) => n.toLocaleString('en-PH', { maximumFractionDigits: 3 });
        const packs = l.inPacks && this.packSizeOf(l.itemId);
        const total = Number(l.lineTotal);
        const hasAmount = l.lineTotal !== null && l.lineTotal !== '' && total >= 0;
        return [
            this.items()?.find((it) => it.id === l.itemId)?.displayName ?? '',
            packs ? `${num(Number(l.count) || 0)} ${this.packLabelOf(l.itemId)}s · ${num(qty)} ${unit}` : `${num(qty)} ${unit}`,
            hasAmount ? pesoText(total) : 'No amount',
            hasAmount && qty ? `${pesoText(total / qty)}/${unit}` : '—',
            l.expiryDate ? FarmTime.date(l.expiryDate) : 'None',
        ];
    }

    receiptTotal(): number {
        return (this.receipt?.lines ?? []).reduce((n: number, l: any) => n + (Number(l.lineTotal) || 0), 0);
    }

    async saveReceipt(): Promise<void> {
        const r = this.receipt;
        // DEC-246: a receipt number seen for the first time here is checked once more before saving.
        const seen = this.sameNumberFor === (r.lotNumber ?? '').trim();
        const same = await this.checkSameNumber();
        if (same.length && !seen) {
            const go = await this.feedback.review({ title: 'This receipt number is already recorded', message: this.sameNumberText(), confirmText: 'Save anyway', cancelText: 'Back to the receipt' });
            if (!go) {
                return;
            }
        }
        const isNew = r.supplierId === 'new';
        const body = {
            lotNumber: r.lotNumber, receivedDate: r.receivedDate, note: r.note || null, category: r.category,
            supplierId: isNew ? null : r.supplierId, supplier: isNew ? r.supplierName : null,
            lines: r.lines.map((l: any) => {
                const packs = l.inPacks && !!this.packSizeOf(l.itemId);
                return {
                    itemId: l.itemId, expiryDate: l.expiryDate || null,
                    quantity: packs ? 0 : Number(l.count), packCount: packs ? Number(l.count) : null,
                    lineTotal: l.lineTotal === null || l.lineTotal === '' ? null : Number(l.lineTotal),
                };
            }),
        };
        let saved: any[] = [];
        if (await this.act(async () => (saved = await this.api.post<any[]>('Inventory', 'RecordReceiptLines', body)))) {
            const kind = r.category === 1 ? 'Feed receipt' : 'Pond stock receipt';
            this.notifySaved(r.lines.length === 1 ? `${kind} saved.` : `${kind} saved with ${r.lines.length} items.`);
            this.receipt = null;
            // The saved receipt opens on its own page, item by item, to check against the paper (DEC-255).
            const receiptId = saved?.[0]?.receiptId;
            if (receiptId && !this.embedded) {
                void this.router.navigate(['/app/inventory/receipts', receiptId]);
                return;
            }
            await this.loadItems();
            if (this.mode === 'receipts') {
                await this.loadReceipts();
            }
        }
    }

    /** Whether a folded item field holds something, so its section opens by itself (DEC-96). */
    hasItemExtras(): boolean {
        return [this.itemForm?.brand, this.itemForm?.feedType, this.itemForm?.reorderLevel].some((v) => v != null && v !== '');
    }

    /** The receipt total and its number of items, at the top of the review. */
    readonly receiptFigures = (): ReviewFigure[] => [
        { label: 'Receipt total', value: pesoText(this.receiptTotal()) },
        { label: 'Items', value: String(this.receipt?.lines?.length ?? 0) },
    ];

    /** DEC-255: the receipt's items in the review, one row each, in the columns of the paper receipt. */
    readonly receiptTables = (): ReviewTable[] => [
        {
            title: 'Items on the receipt',
            columns: [{ label: 'Item' }, { label: 'Quantity', end: true }, { label: 'Amount', end: true }, { label: 'Unit cost', end: true }, { label: 'Expiry', nowrap: true }],
            rows: (this.receipt?.lines ?? []).map((l: any) => this.reviewLineCells(l)),
            foot: (this.receipt?.lines?.length ?? 0) > 1 ? ['Receipt total', '', pesoText(this.receiptTotal()), '', ''] : undefined,
        },
    ];
}

/** ₱2,400.00 */
function pesoText(n: number): string {
    return '₱' + n.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
