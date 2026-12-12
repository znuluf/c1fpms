import { Component, OnInit } from '@angular/core';
import { batchName, kgText } from '@shared/fpms/labels';
import { FpmsPage } from '@shared/fpms/fpms-page';
import { newGuid } from '@shared/fpms/farm-time';
import { numberBoxes } from '@shared/fpms/boxes';
import { agreedTerms } from '@shared/fpms/pricing';
import { TallyRow, TallyTableComponent } from '@shared/fpms/tally-table.component';
import { FPMS_IMPORTS } from '../shared-imports';
import { EntryCheckComponent } from '../entry-check.component';

/**
 * A sale on screen (DEC-235): who bought, what and for how much, its payments, and its tally in the same table as the
 * harvest's. Where the sale was handed over in the harvest's containers, the customer's kg can be corrected per container:
 * the harvest tally keeps the farm's kg, and the sale's kg and amount follow the customer's. The dispatch receipt and the
 * customer's tally sheet are printed from buttons here.
 */
@Component({
    standalone: true,
    imports: [...FPMS_IMPORTS, TallyTableComponent, EntryCheckComponent],
    template: `
        <fpms-page-header [title]="s ? 'Sale ' + s.dispatchReceiptNo : 'Sale'" [subtitle]="s ? s.customerName + ' · ' + (s.saleDate | farmDate) : ''" backLink="/app/sales" backLabel="Sales">
            @if (s) {
                @if (can('Farm.Reports')) {
                    @for (b of tracedBatches(); track b.id) {
                        <a class="fpms-button fpms-button-secondary fpms-icon-gap" [routerLink]="['/app/reports/trace', b.id]" [queryParams]="{ from: 'sales' }">Trace report{{ tracedBatches().length > 1 ? ' · ' + b.label : '' }}</a>
                    }
                }
                <a class="fpms-button fpms-button-outline fpms-icon-gap" [routerLink]="['/app/sales', s.id, 'edit']"><i class="fas fa-pen fpms-icon-gap" aria-hidden="true"></i>Edit</a>
                @if (canManage) {
                    <button type="button" class="fpms-button fpms-button-danger fpms-icon-gap" (click)="startVoid()">Void</button>
                }
                <a class="fpms-button fpms-button-secondary fpms-icon-gap" [routerLink]="['/app/sales', s.id, 'tally']"><i class="fas fa-clipboard-list fpms-icon-gap" aria-hidden="true"></i>Print customer's tally</a>
                <a class="fpms-button fpms-button-primary" [routerLink]="['/app/sales', s.id, 'receipt']"><i class="fas fa-print fpms-icon-gap" aria-hidden="true"></i>Print dispatch receipt</a>
            }
        </fpms-page-header>
        <section class="fpms-page">
            <div class="fpms-page-inner">
                @if (loadError && !s) {
                    <div class="fpms-alert fpms-alert-danger" role="alert">
                        <p>This sale could not be loaded. Check your connection and try again.</p>
                        <button type="button" class="fpms-button fpms-button-compact fpms-button-danger" [disabled]="busy()" (click)="init()">Try again</button>
                    </div>
                } @else if (!s) {
                    <fpms-loading></fpms-loading>
                } @else {
                    <fpms-entry-check [record]="4" [recordId]="s.id" [version]="checkVersion" [canCorrect]="true" [canVoid]="canManage" (correct)="router.navigate(['/app/sales', s.id, 'edit'])" (voidIt)="startVoid()"></fpms-entry-check>
                    @if (voiding) {
                        <div class="fpms-panel fpms-panel-outline fpms-panel-danger">
                            <div class="fpms-panel-body">
                                <label for="vr">Why is this sale void? <span class="fpms-danger">*</span></label>
                                <input id="vr" class="fpms-control" [(ngModel)]="voiding.reason" maxlength="200" placeholder="e.g. entered twice, customer cancelled" />
                                <small class="fpms-help fpms-muted">Its kilograms are left to sell again. The number {{ s.dispatchReceiptNo }} is not reused.</small>
                            </div>
                            <div class="fpms-panel-foot">
                                <button type="button" class="fpms-button fpms-button-danger-solid fpms-icon-gap" [disabled]="busy() || !voiding.reason.trim()" (click)="voidSale()">Void sale</button>
                                <button type="button" class="fpms-button fpms-button-secondary" (click)="voiding = null">Cancel</button>
                            </div>
                        </div>
                    }

                    <div class="fpms-stat-strip" aria-label="Sale summary">
                        <div class="fpms-stat-card">
                            <div class="fpms-stat-head"><span class="fpms-stat-label">Kg sold</span><span class="fpms-stat-icon is-blue"><i class="fas fa-weight-hanging" aria-hidden="true"></i></span></div>
                            <div class="fpms-stat-value">{{ s.totalKg | num: 2 }} kg</div>
                            <div class="fpms-stat-sub">{{ handoverText() }}</div>
                        </div>
                        <div class="fpms-stat-card">
                            <div class="fpms-stat-head"><span class="fpms-stat-label">Total amount</span><span class="fpms-stat-icon is-green"><i class="fas fa-peso-sign" aria-hidden="true"></i></span></div>
                            <div class="fpms-stat-value">{{ s.total | php }}</div>
                            <div class="fpms-stat-sub">{{ onePrice() != null ? (onePrice() | php) + ' per kg' : 'Price differs by line' }}</div>
                        </div>
                        <div class="fpms-stat-card">
                            <div class="fpms-stat-head">
                                <span class="fpms-stat-label">Payment</span>
                                <span class="fpms-stat-icon" [class.is-green]="s.paymentStatus === 3" [class.is-red]="s.isOverdue" [class.is-amber]="s.paymentStatus !== 3 && !s.isOverdue"><i class="fas" [class.fa-check]="s.paymentStatus === 3" [class.fa-clock]="s.paymentStatus !== 3" aria-hidden="true"></i></span>
                            </div>
                            <div class="fpms-stat-value">{{ s.paymentStatus | label: L.PaymentStatuses }}{{ s.isOverdue ? ' · Overdue' : '' }}</div>
                            <div class="fpms-stat-sub">
                                @if (s.balance > 0) { {{ s.balance | php }} balance{{ s.dueDate ? ', due ' + (s.dueDate | farmDate) : '' }} } @else if (s.overpaid > 0) { {{ s.overpaid | php }} overpaid } @else { Nothing owed }
                            </div>
                        </div>
                    </div>

                    <!-- DEC-268: the tally and the payments in tabs, so a long tally does not push the payments down the page.
                         The details stay beside them; the open tab is kept in the address. -->
                    <div class="fpms-tabs no-print" role="tablist" aria-label="Sale pages">
                        @for (t of tabs(); track t.id) {
                            <button type="button" role="tab" [attr.aria-selected]="tab === t.id" (click)="setTab(t.id)">{{ t.label }}</button>
                        }
                    </div>
                    <div class="fpms-detail-grid">
                        <div class="fpms-detail-side">
                            @if (tab === 'tally') {
                                <section class="fpms-panel fpms-table-card" aria-labelledby="tally-h">
                                    <div class="fpms-table-card-head">
                                        <h2 id="tally-h" class="fpms-table-card-title">Tally</h2>
                                        <p class="fpms-table-card-sub">
                                            @switch (way()) {
                                                @case ('containers') { The harvest's containers this customer took. {{ canEditKg ? 'Where the customer weighed a container differently, type their kg; the kg sold and the amount follow, and the difference stays on the harvest as not yet sold.' : '' }} }
                                                @case ('boxes') { The boxes this customer received. Change them with Edit. }
                                                @default { Sold by weight only. }
                                            }
                                        </p>
                                    </div>
                                    <div class="fpms-table-card-body">
                                        @if (way() === 'containers') {
                                            @for (g of crateGroups; track g.harvestId) {
                                                @if (crateGroups.length > 1) { <h3 class="fpms-group-label">Lot {{ g.lotCode || '—' }}</h3> }
                                                <fpms-tally-table [rows]="g.rows" [customer]="true" [editable]="canEditKg" [disabled]="busy()" [caption]="'Containers on sale ' + s.dispatchReceiptNo" (kgChange)="setKg($event.row, $event.kg)"></fpms-tally-table>
                                            }
                                            @if (canEditKg) {
                                                @if (kgError()) {
                                                    <p class="fpms-small fpms-danger fpms-space-top-2" role="alert"><i class="fas fa-exclamation-circle fpms-icon-gap" aria-hidden="true"></i>{{ kgError() }}</p>
                                                }
                                                <div class="fpms-flex fpms-gap-2 fpms-space-top-3">
                                                    <button type="button" class="fpms-button fpms-button-primary" [disabled]="busy() || !kgChanged() || !!kgError()" (click)="saveKg()">Save customer's kg</button>
                                                    @if (kgChanged()) {
                                                        <button type="button" class="fpms-button fpms-button-secondary" [disabled]="busy()" (click)="resetKg()">Undo changes</button>
                                                    }
                                                </div>
                                            }
                                        } @else if (way() === 'boxes') {
                                            <fpms-tally-table [rows]="boxRows" [caption]="'Boxes on sale ' + s.dispatchReceiptNo"></fpms-tally-table>
                                        } @else {
                                            <fpms-empty text="No containers or boxes were recorded for this sale, so only the kilos are listed." icon="fas fa-weight-hanging"></fpms-empty>
                                        }
                                    </div>
                                </section>
                            }
                            @if (tab === 'payments') {
                                <section class="fpms-panel fpms-table-card" aria-labelledby="pay-h">
                                    <div class="fpms-table-card-head">
                                        <h2 id="pay-h" class="fpms-table-card-title">Payments</h2>
                                        @if (s.balance > 0 && !payment) {
                                            <button type="button" class="fpms-button fpms-button-primary fpms-button-compact fpms-table-card-action" (click)="startPayment()"><i class="fas fa-plus fpms-icon-gap" aria-hidden="true"></i>Add payment</button>
                                        }
                                        <p class="fpms-table-card-sub">Paid {{ s.paid | php }} of {{ s.total | php }}.</p>
                                    </div>
                                    <div class="fpms-table-card-body">
                                        @if (payment) {
                                            <div class="fpms-grid-row fpms-align-end-items fpms-space-bottom-3">
                                                <div class="fpms-field fpms-col-md-3 fpms-no-bottom">
                                                    <label for="pon">Paid on</label>
                                                    <input id="pon" type="date" class="fpms-control" [(ngModel)]="payment.paidOn" [min]="s.saleDate" [max]="today" />
                                                </div>
                                                <div class="fpms-field fpms-col-md-3 fpms-no-bottom">
                                                    <label for="amt">Amount (₱)</label>
                                                    <input id="amt" type="number" inputmode="decimal" min="0.01" step="0.01" class="fpms-control" [(ngModel)]="payment.amount" />
                                                </div>
                                                <div class="fpms-field fpms-col-md-3 fpms-no-bottom">
                                                    <label for="mth">Method</label>
                                                    <input id="mth" class="fpms-control" [(ngModel)]="payment.method" maxlength="50" placeholder="cash, bank transfer, GCash" />
                                                </div>
                                                <div class="fpms-field fpms-col-md-3 fpms-no-bottom fpms-flex fpms-gap-2">
                                                    <button type="button" class="fpms-button fpms-button-primary" [disabled]="busy() || !(payment.amount > 0) || !payment.paidOn" (click)="savePayment()">Save payment</button>
                                                    <button type="button" class="fpms-button fpms-button-secondary" (click)="payment = null">Cancel</button>
                                                </div>
                                            </div>
                                        }
                                        @if (!s.payments.length) {
                                            <fpms-empty text="No payment recorded yet." icon="fas fa-money-bill-wave"></fpms-empty>
                                        } @else {
                                            <div class="fpms-table-scroll">
                                                <table class="fpms-data-table fpms-table-compact fpms-no-bottom fpms-table-cards">
                                                    <thead><tr><th scope="col">Payment date</th><th scope="col">Method</th><th scope="col">Note</th><th scope="col" class="fpms-align-end">Amount</th><th scope="col"><span class="fpms-visually-hidden">Actions</span></th></tr></thead>
                                                    <tbody>
                                                        @for (p of s.payments; track p.id) {
                                                            <tr>
                                                                <td>{{ p.paidOn | farmDate }}</td>
                                                                <td data-label="Method">{{ p.method || '—' }}</td>
                                                                <td data-label="Note">{{ p.note }}</td>
                                                                <td class="fpms-align-end" data-label="Amount">{{ p.amount | php }}</td>
                                                                <td class="fpms-align-end">
                                                                    @if (canManage) {
                                                                        <button type="button" class="fpms-button fpms-button-compact fpms-button-link fpms-danger fpms-space-0" [disabled]="busy()" (click)="removePayment(p)">Remove</button>
                                                                    }
                                                                </td>
                                                            </tr>
                                                        }
                                                    </tbody>
                                                </table>
                                            </div>
                                        }
                                    </div>
                                </section>
                            }
                        </div>

                        <aside class="fpms-panel" aria-labelledby="details-h">
                            <div class="fpms-panel-head"><h2 id="details-h" class="fpms-panel-title">Details</h2></div>
                            <div class="fpms-panel-body">
                                <dl class="fpms-facts fpms-facts-panel">
                                    <div><dt>Customer</dt><dd>@if (can('Farm.Customers')) { <a [routerLink]="['/app/resources/customers', s.customerId]">{{ s.customerName }}</a> } @else { {{ s.customerName }} }@if (s.customerAddress) { <div class="fpms-muted fpms-weight-normal">{{ s.customerAddress }}</div> }</dd></div>
                                    <div><dt>Dispatch receipt</dt><dd>{{ s.dispatchReceiptNo }}</dd></div>
                                    <div><dt>Sale date</dt><dd>{{ s.saleDate | farmDate }}</dd></div>
                                    @for (l of s.lines; track l.id) {
                                        <div>
                                            <dt>Harvest</dt>
                                            <dd><a [routerLink]="['/app/harvests', l.harvestId]">{{ l.pondCode }} · {{ l.harvestedAtUtc | farmDate }}</a>@if (l.lotCode) { <div class="fpms-muted fpms-weight-normal">Lot {{ l.lotCode }}</div> }</dd>
                                        </div>
                                        <div><dt>ABW</dt><dd>{{ l.harvestAbwG != null ? (l.harvestAbwG | num: 2) + ' g' : '—' }}</dd></div>
                                    }
                                    @for (t of terms(); track t) {
                                        <div><dt>Agreed base price</dt><dd>{{ t }}</dd></div>
                                    }
                                    <div><dt>Payment terms</dt><dd>@if (s.paymentTerms) { {{ s.paymentTerms }} } @else { <span class="fpms-none">—</span> }</dd></div>
                                    <div><dt>Recorded by</dt><dd>{{ s.recordedBy || '—' }} <div class="fpms-muted fpms-weight-normal">{{ s.creationTime | farmDateTime }}</div></dd></div>
                                </dl>
                            </div>
                        </aside>
                    </div>
                }
            </div>
        </section>
    `,
})
export class SaleDetailComponent extends FpmsPage implements OnInit {
    s: any = null;
    loadError = false;
    voiding: { reason: string } | null = null;
    payment: any = null;
    canManage = false;
    canEditKg = false;
    checkVersion = 0;
    /** DEC-268: the open tab, kept in the address as ?tab=. */
    tab = 'tally';

    /** The containers per harvest, with the customer's kg as typed here. */
    crateGroups: { harvestId: string; lotCode: string | null; rows: TallyRow[] }[] = [];
    boxRows: TallyRow[] = [];

    /** DEC-268: the page's tabs, with how many containers or boxes and payments each holds. */
    tabs(): { id: string; label: string }[] {
        const s = this.s;
        const pieces = this.way() === 'containers' ? this.crateGroups.reduce((n, g) => n + g.rows.length, 0) : this.boxRows.length;
        return [
            { id: 'tally', label: pieces ? `Tally (${pieces})` : 'Tally' },
            { id: 'payments', label: s?.payments?.length ? `Payments (${s.payments.length})` : 'Payments' },
        ];
    }

    setTab(id: string): void {
        this.tab = id;
        this.router.navigate([], { relativeTo: this.route, queryParams: { tab: id }, queryParamsHandling: 'merge', replaceUrl: true });
    }

    ngOnInit(): void {
        const wanted = this.route.snapshot.queryParamMap.get('tab');
        if (wanted === 'tally' || wanted === 'payments') {
            this.tab = wanted;
        }
        this.canManage = this.can('Farm.Production.Manage');
        this.route.paramMap.subscribe(() => this.init());
    }

    async init(): Promise<void> {
        this.voiding = null;
        this.payment = null;
        this.loadError = false;
        try {
            this.show(await this.api.get<any>('Sale', 'Get', { id: this.param('id') }));
        } catch {
            this.loadError = true;
        }
    }

    private show(sale: any): void {
        this.s = sale;
        this.checkVersion++;
        this.crateGroups = this.buildCrateGroups();
        this.boxRows = numberBoxes(sale?.boxes).map((b) => ({ crateNo: b.crateNo, kg: b.kg, containerName: b.containerName }));
        // One harvest per line: the containers' kg gives the line's kg (DEC-234), so the customer's kg can be corrected here.
        this.canEditKg = this.can('Farm.Sales') && this.crateGroups.length > 0 && this.crateGroups.every((g) => (sale.lines ?? []).filter((l: any) => l.harvestId === g.harvestId).length === 1);
        this.setPageTitle(sale ? `Sale ${sale.dispatchReceiptNo}` : null);
    }

    private buildCrateGroups(): { harvestId: string; lotCode: string | null; rows: TallyRow[] }[] {
        if (this.s?.boxes?.length) {
            return [];
        }
        const groups = new Map<string, { harvestId: string; lotCode: string | null; rows: TallyRow[] }>();
        for (const c of this.s?.crates ?? []) {
            const g = groups.get(c.harvestId) ?? { harvestId: c.harvestId, lotCode: c.lotCode ?? null, rows: [] };
            const harvestKg = Number(c.harvestKg ?? c.kg);
            g.rows.push({ harvestId: c.harvestId, crateNo: c.crateNo, containerName: c.containerName, kg: harvestKg, customerKg: Math.abs(Number(c.kg) - harvestKg) >= 0.001 ? Number(c.kg) : null });
            groups.set(c.harvestId, g);
        }
        return [...groups.values()];
    }

    /** DEC-234: the way it was handed over, read from what was recorded. */
    way(): 'containers' | 'boxes' | 'weight' {
        return this.s?.boxes?.length ? 'boxes' : this.s?.crates?.length ? 'containers' : 'weight';
    }

    handoverText(): string {
        switch (this.way()) {
            case 'boxes':
                return `In ${this.boxRows.length} ${this.boxRows.length === 1 ? 'box' : 'boxes'}`;
            case 'containers': {
                const n = this.crateGroups.reduce((s, g) => s + g.rows.length, 0);
                return `In ${n} of the harvest's ${n === 1 ? 'container' : 'containers'}`;
            }
            default:
                return 'By weight only';
        }
    }

    onePrice(): number | null {
        const prices = new Set<number>((this.s?.lines ?? []).map((l: any) => Number(l.pricePerKg)));
        return prices.size === 1 ? [...prices][0] : null;
    }

    terms(): string[] {
        return agreedTerms(this.s?.lines);
    }

    tracedBatches(): { id: string; label: string }[] {
        const seen = new Map<string, string>();
        for (const l of this.s?.lines ?? []) {
            if (!seen.has(l.batchId)) {
                seen.set(l.batchId, batchName(l.pondCode, l.batchCode));
            }
        }
        return Array.from(seen, ([id, label]) => ({ id, label }));
    }

    // ---- The customer's kg per container (DEC-235)

    setKg(row: TallyRow, kg: number | null): void {
        const value = kg === null || (kg as any) === '' ? null : Number(kg);
        for (const g of this.crateGroups) {
            const i = g.rows.findIndex((r) => r.harvestId === row.harvestId && r.crateNo === row.crateNo);
            if (i >= 0) {
                g.rows = g.rows.map((r, j) => (j === i ? { ...r, customerKg: value != null && Math.abs(value - r.kg) < 0.001 ? null : value } : r));
            }
        }
    }

    private saved(): Map<string, number> {
        return new Map<string, number>((this.s?.crates ?? []).map((c: any) => [`${c.harvestId}:${c.crateNo}`, Number(c.kg)]));
    }

    private typed(r: TallyRow): number | null {
        return r.customerKg == null || (r.customerKg as any) === '' ? r.kg : Number(r.customerKg);
    }

    kgChanged(): boolean {
        const saved = this.saved();
        return this.crateGroups.some((g) => g.rows.some((r) => Math.abs((this.typed(r) ?? 0) - (saved.get(`${r.harvestId}:${r.crateNo}`) ?? r.kg)) >= 0.001));
    }

    kgError(): string | null {
        for (const g of this.crateGroups) {
            for (const r of g.rows) {
                const kg = this.typed(r);
                if (kg == null || !isFinite(kg) || kg <= 0 || kg > 1000) {
                    return `Enter the kg the customer received in container ${r.crateNo}, more than 0 and up to 1,000 kg.`;
                }
            }
        }
        return null;
    }

    resetKg(): void {
        this.crateGroups = this.buildCrateGroups();
    }

    async saveKg(): Promise<void> {
        const body = {
            saleId: this.s.id,
            rowVersion: this.s.rowVersion,
            crates: this.crateGroups.flatMap((g) => g.rows.map((r) => ({ harvestId: r.harvestId, crateNo: r.crateNo, kg: this.typed(r) }))),
        };
        let sale: any;
        if (await this.act(async () => (sale = await this.api.post<any>('Sale', 'SetContainerKg', body)))) {
            this.notifySaved(`Customer's kg saved. Kg sold is now ${kgText(sale.totalKg)} kg.`);
            if (sale?.warnings?.length) {
                this.showWarnings(sale.warnings);
            }
            this.show(sale);
        }
    }

    // ---- Payments and void (from the dispatch receipt, DEC-188)

    startPayment(): void {
        this.payment = { paidOn: this.today, amount: this.s.balance, method: '', clientRequestId: newGuid() };
        setTimeout(() => document.getElementById('amt')?.focus());
    }

    async savePayment(): Promise<void> {
        const p = this.payment;
        let sale: any;
        if (await this.act(async () => (sale = await this.api.post<any>('Sale', 'AddPayment', { saleId: this.s.id, paidOn: p.paidOn, amount: p.amount, method: p.method, clientRequestId: p.clientRequestId })))) {
            this.notifySaved('Payment saved.');
            if (sale?.warnings?.length) {
                this.showWarnings(sale.warnings);
            }
            this.payment = null;
            this.show(sale);
        }
    }

    async removePayment(p: any): Promise<void> {
        if (!(await this.confirm("The sale's balance goes up by this amount.", 'Remove payment?', { confirmText: 'Remove payment', rows: [{ label: 'Paid on', after: p.paidOn }, { label: 'Amount', after: '₱' + p.amount }] }))) return;
        let sale: any;
        if (await this.act(async () => (sale = await this.api.delete<any>('Sale', 'RemovePayment', { id: p.id })))) {
            this.notifySaved('Payment removed.');
            this.show(sale);
        }
    }

    startVoid(): void {
        this.voiding = { reason: '' };
        setTimeout(() => document.getElementById('vr')?.focus());
    }

    async voidSale(): Promise<void> {
        if (await this.act(() => this.api.post('Sale', 'Void', { id: this.s.id, reason: this.voiding!.reason.trim() }))) {
            this.notifySaved(`Sale ${this.s.dispatchReceiptNo} voided.`);
            // DEC-232: back to the page the sale was opened from (such as the harvest), never to a page of this sale.
            const from = this.nav.previous();
            void this.nav.returnTo(from && !from.startsWith(`/app/sales/${this.s.id}`) ? from : '/app/sales');
        }
    }
}
