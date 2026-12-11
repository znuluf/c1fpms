import { Component, OnInit, signal } from '@angular/core';
import { FpmsPage } from '@shared/fpms/fpms-page';
import { FPMS_IMPORTS } from '../shared-imports';

/** One inventory lot and its movement ledger. */
@Component({
    standalone: true,
    imports: FPMS_IMPORTS,
    template: `
        <fpms-page-header
            [narrow]="true"
            [title]="lot()?.lotNumber ? 'Receipt ' + lot().lotNumber : 'Stock receipt'"
            [subtitle]="lot() ? lot().itemName + '. Received ' + (lot().receivedDate | farmDate) + '.' : ''"
            [backLink]="backLink"
            backLabel="Inventory">
            @if (lot()) {
                @if (lot().isExpired) { <fpms-badge text="Expired"></fpms-badge> }
                @else if (lot().needsReconciliation) { <fpms-badge text="Reconcile"></fpms-badge> }
                @else if (lot().isNegative) { <fpms-badge text="Negative"></fpms-badge> }
            }
        </fpms-page-header>
        <section class="fpms-page">
            <div class="fpms-page-inner fpms-narrow">
                @if (!lot()) {
                    <fpms-loading></fpms-loading>
                } @else {
                    @if (adjust()) {
                        <div class="fpms-dialog-backdrop">
                            <div class="fpms-dialog fpms-dialog-sm" role="dialog" aria-modal="true" aria-labelledby="inventory-lot-adjust-title">
                                <div class="fpms-dialog-body fpms-space-0">
                                    <div class="fpms-panel fpms-panel-outline fpms-panel-primary">
                                        <div class="fpms-panel-head">
                                            <h3 id="inventory-lot-adjust-title" class="fpms-panel-title">
                                                Adjust receipt {{ lot().lotNumber }} (on hand {{ lot().quantityOnHand | num: 3 : true }} {{ lot().unit }})
                                            </h3>
                                        </div>
                                        <form #af="ngForm" (ngSubmit)="saveAdjust()" novalidate>
                                            <div class="fpms-panel-body">
                                                <div class="fpms-grid-row">
                                                    <div class="fpms-field fpms-col-md-4">
                                                        <label for="aq">Quantity change ({{ lot().unit }}) <span class="fpms-danger">*</span></label>
                                                        <input id="aq" type="number" step="0.001" class="fpms-control" name="quantity" [(ngModel)]="adjust().quantity" required />
                                                        <small class="fpms-help fpms-muted">Positive adds stock; negative removes it.</small>
                                                    </div>
                                                    <div class="fpms-field fpms-col-md-3">
                                                        <label for="ad">Date</label>
                                                        <input id="ad" type="date" class="fpms-control" name="date" [(ngModel)]="adjust().date" [min]="lot()?.receivedDate || null" [max]="today" />
                                                    </div>
                                                    <div class="fpms-field fpms-col-md-5">
                                                        <label for="ar">Reason <span class="fpms-danger">*</span></label>
                                                        <input id="ar" class="fpms-control" name="reason" [(ngModel)]="adjust().reason" required maxlength="300" />
                                                    </div>
                                                </div>
                                                @if (adjust().quantity) {
                                                    <p class="fpms-no-bottom">New balance: <strong>{{ lot().quantityOnHand + adjust().quantity | num: 3 : true }} {{ lot().unit }}</strong></p>
                                                }
                                            </div>
                                            <div class="fpms-panel-foot">
                                                <button type="submit" class="fpms-button fpms-button-primary" [disabled]="busy() || !af.form.valid || !adjust().quantity">Save adjustment</button>
                                                <button type="button" class="fpms-button fpms-button-secondary" (click)="adjust.set(null)">Cancel</button>
                                            </div>
                                        </form>
                                    </div>
                                </div>
                            </div>
                        </div>
                    }

                    <section class="fpms-summary" aria-label="Receipt summary">
                        <dl class="fpms-figures is-three">
                            <div class="fpms-figure"><dt class="l">On hand</dt><dd class="v">{{ lot().quantityOnHand | num: 3 : true }}<span class="u">{{ lot().unit }}</span></dd></div>
                            <div class="fpms-figure"><dt class="l">Unit cost</dt><dd class="v">{{ lot().unitCost | php }}</dd></div>
                            <div class="fpms-figure"><dt class="l">Expiry date</dt><dd class="v">{{ lot().expiryDate ? (lot().expiryDate | farmDate) : '—' }}</dd></div>
                            <div class="fpms-figure is-text is-wide"><dt class="l">Supplier</dt><dd class="v">@if (lot().supplierId) { <a [routerLink]="['/app/inventory/suppliers', lot().supplierId]">{{ lot().supplier }}</a> } @else { {{ lot().supplier || '—' }} }</dd></div>
                        </dl>
                    </section>
                    <!-- DEC-246: this item's line on the supplier's receipt; the receipt page shows the other items on it. -->
                    <p class="fpms-space-bottom-3">
                        <a [routerLink]="['/app/inventory/receipts', lot().receiptKey]"><i class="fas fa-receipt fpms-icon-gap" aria-hidden="true"></i>Open the whole receipt</a>
                    </p>

                    @if (canManage) {
                        <div class="fpms-actions-stack fpms-space-bottom-3">
                            <button type="button" class="fpms-button fpms-button-outline" (click)="startAdjust()">Adjust stock</button>
                            @if (lot().needsReconciliation && lot().quantityOnHand >= 0) {
                                <button type="button" class="fpms-button fpms-button-secondary" [disabled]="busy()" (click)="clearFlag()">Mark reconciled</button>
                            }
                        </div>
                        <!-- DEC-237: a shortfall is reconciled by adjusting the stock, not by clearing the flag. -->
                        @if (lot().needsReconciliation && lot().quantityOnHand < 0) {
                            <div class="fpms-alert fpms-alert-warning fpms-space-bottom-3" role="status">
                                <i class="fas fa-exclamation-triangle fpms-icon-gap" aria-hidden="true"></i>More was used from this receipt than was received, so it shows {{ lot().quantityOnHand | num: 3 : true }} {{ lot().unit }}. Count the stock and record it with <strong>Adjust stock</strong>; then it can be marked reconciled.
                            </div>
                        }
                    }

                    <div class="fpms-panel">
                        <div class="fpms-panel-head"><h2 class="fpms-panel-title">Movement ledger</h2></div>
                        <div class="fpms-panel-body fpms-space-0 fpms-table-scroll">
                            <table class="fpms-data-table fpms-table-compact fpms-no-bottom">
                                <thead>
                                    <tr><th scope="col">Date</th><th scope="col">Type</th><th scope="col" class="fpms-align-end">Quantity</th><th scope="col" class="fpms-align-end">Unit cost</th><th scope="col" class="fpms-align-end">Balance</th><th scope="col">Batch</th><th scope="col">Source / reason</th><th scope="col">By</th></tr>
                                </thead>
                                <tbody>
                                    @for (m of movements(); track m.id) {
                                        <tr>
                                            <td class="fpms-nowrap">{{ m.movementDateUtc | farmDateTime }}</td>
                                            <td>{{ m.type | label: L.MovementTypes }}</td>
                                            <td class="fpms-align-end" [class.fpms-danger]="m.quantity < 0">{{ m.quantity | num: 3 }}</td>
                                            <td class="fpms-align-end">{{ m.unitCost | php }}</td>
                                            <td class="fpms-align-end">{{ m.runningBalance | num: 3 }}</td>
                                            <td>
                                                @if (m.batchId) {
                                                    <a [routerLink]="['/app/production/batches', m.batchId]">{{ m.batchCode }}</a>
                                                }
                                            </td>
                                            <td class="fpms-small">{{ m.source }}{{ m.source && m.reason ? ' · ' : '' }}{{ m.reason }}</td>
                                            <td class="fpms-small fpms-muted">{{ m.recordedBy }}</td>
                                        </tr>
                                    } @empty {
                                        <tr><td colspan="8" class="fpms-align-center fpms-muted fpms-space-y-3">No movements.</td></tr>
                                    }
                                </tbody>
                            </table>
                        </div>
                        <div class="fpms-panel-foot fpms-small fpms-muted">Movements are never edited. Corrections are recorded as adjustments with a reason.</div>
                    </div>
                }
            </div>
        </section>
    `,
})
export class InventoryLotDetailComponent extends FpmsPage implements OnInit {
    lot = signal<any | null>(null);
    movements = signal<any[]>([]);
    adjust = signal<any | null>(null);

    get canManage(): boolean {
        return this.can('Farm.Inventory.Manage');
    }

    get backLink(): string {
        const params = new URLSearchParams();
        const itemId = this.query('itemId');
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
            this.lot.set(null);
            return;
        }
        const [lots, movements] = await Promise.all([
            this.api.get<any[]>('Inventory', 'GetLots', {}),
            this.api.get<any[]>('Inventory', 'GetMovements', { lotId: id }),
        ]);
        const lot = lots.find((x) => x.id === id) ?? null;
        this.lot.set(lot);
        this.movements.set(movements);
        if (lot) this.setPageTitle(`Receipt ${lot.lotNumber}`);
    }

    startAdjust(): void {
        const lot = this.lot();
        if (lot) {
            this.adjust.set({ quantity: null, reason: '', date: this.today });
        }
    }

    async saveAdjust(): Promise<void> {
        const lot = this.lot();
        const adjustment = this.adjust();
        if (!lot || !adjustment) return;
        if (await this.act(() => this.api.post('Inventory', 'RecordAdjustment', {
            lotId: lot.id,
            quantity: adjustment.quantity,
            reason: adjustment.reason,
            date: adjustment.date || null,
        }))) {
            this.notifySaved('Adjustment recorded.');
            this.adjust.set(null);
            await this.load();
        }
    }

    async clearFlag(): Promise<void> {
        const lot = this.lot();
        if (!lot) return;
        if (await this.act(() => this.api.post('Inventory', 'ClearReconciliationFlag', { id: lot.id }))) {
            this.notifySaved('Receipt marked reconciled.');
            await this.load();
        }
    }
}
