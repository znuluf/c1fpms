import { Component, OnInit } from '@angular/core';
import { FpmsPage } from '@shared/fpms/fpms-page';
import { FarmTime, newGuid } from '@shared/fpms/farm-time';
import { FormDrafts } from '@shared/fpms/drafts';
import { FPMS_IMPORTS } from '../shared-imports';
import { PRICE_METHODS, countFromAbw, isBelowBaseAbw, pricingBody, referencePrice, usedAbw, usedCount } from '@shared/fpms/pricing';
import { PriceTermsComponent, SalePaymentComponent, initialPaymentOf } from '@shared/fpms/pricing-ui';
import { crateKg, formatCrateNos, parseCrateNos } from '@shared/fpms/crates';

export function saleLineErrorFields(line: any, harvestAbwG?: number | null): string[] {
    const errors: string[] = [];
    const kg = Number(line?.kg);
    const price = Number(line?.pricePerKg);
    if (!line?.harvestGradeLineId) {
        errors.push('harvest');
    }
    if (line?.kg == null || String(line.kg).trim() === '' || !Number.isFinite(kg) || kg <= 0) {
        errors.push('kg');
    }
    if (line?.pricePerKg == null || String(line.pricePerKg).trim() === '' || !Number.isFinite(price) || price < 0) {
        errors.push('price');
    }
    if (isBelowBaseAbw(line, usedAbw(line, harvestAbwG ?? null))) {
        errors.push('belowBaseAbw');
    }
    return errors;
}

/**
 * Record or edit a sale (Ref 7.3, AC-15, step E). Lines sell kg from harvest grade lines, possibly from several harvests.
 * New sale amounts use harvested kg; buyerAcceptedKg is retained only for legacy sales and reports (DEC-148). Optional
 * due date, transport details (DEC-55) and a payment received with the sale. The dispatch receipt number is assigned on
 * save. A line's price can be fixed, worked out from a base price at a base ABW or a base count, or read from a price
 * table by count (DEC-80, DEC-82), prefilled from the buyer's last terms or their price table.
 * "Sell this harvest" (?harvestId=) starts with that harvest's unsold grades and its buyer (DEC-81).
 */
@Component({
    standalone: true,
    imports: [...FPMS_IMPORTS, PriceTermsComponent, SalePaymentComponent],
    template: `
        <fpms-page-header [narrow]="true" [title]="isNew ? 'Record sale' : 'Edit sale ' + (original?.dispatchReceiptNo ?? '')" [subtitle]="isNew ? 'Sell harvested kilograms to a customer. The dispatch receipt number is made when you save.' : ''" backLink="/app/sales" backLabel="Sales"></fpms-page-header>
        <section class="fpms-page">
            <div class="fpms-page-inner fpms-narrow">
                @if (loading) {
                    <fpms-loading></fpms-loading>
                } @else if (loadError) {
                    <div class="fpms-alert fpms-alert-danger" role="alert">
                        <p>Sale details could not be loaded. Check your connection and try again.</p>
                        <button type="button" class="fpms-button fpms-button-compact fpms-button-danger" [disabled]="loading" (click)="init()">Try again</button>
                    </div>
                } @else if (!buyers.length || !sellable.length) {
                    <div class="fpms-panel">
                        <div class="fpms-panel-body">
                            @if (!buyers.length) {
                                <fpms-empty text="Add an active customer first." icon="fas fa-handshake"><a routerLink="/app/resources/buyers" class="fpms-button fpms-button-compact fpms-button-primary">Go to customers</a></fpms-empty>
                            } @else {
                                <fpms-empty [text]="grading ? 'No harvest grade has kilograms left to sell. Record a harvest with its size grades first.' : 'No harvest has kilograms left to sell. Record a harvest first.'" icon="fas fa-shrimp"><a routerLink="/app/harvests" class="fpms-button fpms-button-compact fpms-button-primary">Go to harvests</a></fpms-empty>
                            }
                        </div>
                    </div>
                } @else {
                    <!-- One panel (DEC-107): the sale's parts are sections of it, with Review sale as its footer. -->
                    @if (restoredAt) {
                        <div class="fpms-alert fpms-alert-info fpms-flex fpms-align-center-items" role="status">
                            <i class="fas fa-history fpms-icon-gap" aria-hidden="true"></i>
                            <span class="fpms-margin-auto-end">Your unsaved sale from {{ restoredAt | farmDateTime }} was restored.</span>
                            <button type="button" class="fpms-button fpms-button-compact fpms-button-secondary" (click)="discardDraft()">Discard draft</button>
                        </div>
                    }
                    <form #f="ngForm" class="fpms-form-stack" (ngSubmit)="review = true" (input)="onFormChange()" (change)="onFormChange()" novalidate>
                        <div class="fpms-panel">
                            <div class="fpms-panel-body">
                                <div class="fpms-grid-row">
                                    <div class="fpms-field fpms-col-md-8 fpms-no-bottom">
                                        <label for="by">Customer <span class="fpms-danger">*</span></label>
                                        <select id="by" class="fpms-control" name="buyerId" [(ngModel)]="m.buyerId" (ngModelChange)="terms = {}" required>
                                            @for (b of buyers; track b.id) { <option [value]="b.id">{{ b.name }}</option> }
                                        </select>
                                    </div>
                                    <div class="fpms-field fpms-col-md-4 fpms-no-bottom">
                                        <label for="sd">Sale date <span class="fpms-danger">*</span></label>
                                        <input id="sd" type="date" class="fpms-control" name="saleDate" [(ngModel)]="m.saleDate" required [max]="today" />
                                    </div>
                                </div>
                            </div>
                        </div>
                        <!-- What was sold (DEC-107): a block per line, the harvest across the top so its name is never cut off, then
                             its kilograms, price and amount, each with its own label. -->
                        <div class="fpms-panel">
                            <div class="fpms-panel-head fpms-flex fpms-align-center-items fpms-wrap">
                                <h3 class="fpms-panel-title fpms-margin-auto-end">What was sold</h3>
                                <span>{{ totalKg() | num: 3 : true }} kg · <strong>{{ total() | php }}</strong></span>
                            </div>
                            <div class="fpms-panel-body fpms-padding-top-0">
                                @if (hasLegacyBuyerWeights()) {
                                    <div class="fpms-alert fpms-alert-info fpms-space-top-3" role="status">This saved sale includes customer-weight data from before the current form. It is preserved on save and continues to determine its historical amount.</div>
                                }
                                @if (abwSchemes.length) {
                                    <div class="fpms-field fpms-space-top-3">
                                        <label for="saleAbwScheme">Base ABW pricing for this sale</label>
                                        <select id="saleAbwScheme" class="custom-select" name="saleAbwScheme" [(ngModel)]="m.abwSchemeId" (ngModelChange)="applySaleAbwScheme($event)">
                                            <option value="">Choose a scheme to apply to all lines</option>
                                            @for (s of abwSchemes; track s.id) { <option [value]="s.id">{{ s.name }} · base {{ s.baseAbwG }}g</option> }
                                        </select>
                                        <small class="fpms-help fpms-muted">The selected terms are copied to every sale line and calculated against each harvest's ABW.</small>
                                    </div>
                                }
                                @for (l of m.lines; track $index) {
                                    <div class="fpms-sale-line">
                                        <div class="harvest">
                                            <label [for]="'g' + $index">{{ grading ? 'Harvest grade' : 'Harvest' }}</label>
                                            <select [id]="'g' + $index" class="fpms-control" [name]="'g' + $index" [(ngModel)]="l.harvestGradeLineId" (ngModelChange)="onGrade(l)" required>
                                                @for (o of sellable; track o.harvestGradeLineId) {
                                                    <option [value]="o.harvestGradeLineId" [disabled]="used(o.harvestGradeLineId, l)">{{ o.harvestDate | farmDate }} · {{ o.pondCode }}{{ o.lotCode ? ' · lot ' + o.lotCode : '' }}{{ gradeText(o) }} ({{ unsold(o) | num: 3 : true }} kg grade balance; {{ o.harvestAvailableKg | num: 3 : true }} kg harvest available)</option>
                                                }
                                            </select>
                                            @if (over(l)) {
                                                <small class="fpms-help fpms-danger">
                                                    @if (gradeOver(l)) { More than the {{ unsold(option(l)) | num: 3 : true }} kg left in this grade. }
                                                    @else { The sale lines total more than the {{ option(l)?.harvestAvailableKg | num: 3 : true }} kg available from this harvest after not-sold entries. }
                                                </small>
                                            }
                                        </div>
                                        <div class="rm">
                                            @if (m.lines.length > 1) {
                                                <button type="button" class="fpms-button fpms-button-compact fpms-button-danger" (click)="removeLine($index)" aria-label="Remove this line"><i class="fas fa-times" aria-hidden="true"></i></button>
                                            }
                                        </div>
                                        <div>
                                            <label [for]="'k' + $index">Total Harvested kg <span class="fpms-danger">*</span></label>
                                            <input [id]="'k' + $index" type="number" min="0.001" step="0.001" class="fpms-control" [name]="'k' + $index" [(ngModel)]="l.kg" required />
                                        </div>
                                        <div>
                                            <label [for]="'pm' + $index">Price agreed</label>
                                            <select [id]="'pm' + $index" class="custom-select" [name]="'pm' + $index" [(ngModel)]="l.priceMethod" (ngModelChange)="onMethod(l)">
                                                @for (o of methodsFor(l); track o.value) { <option [ngValue]="o.value">{{ o.label }}</option> }
                                            </select>
                                        </div>
                                        <div>
                                            <label [for]="'p' + $index">Price per kg (₱) <span class="fpms-danger">*</span></label>
                                            <input [id]="'p' + $index" type="number" min="0" step="0.01" class="fpms-control" [name]="'p' + $index" [(ngModel)]="l.pricePerKg" required />
                                        </div>
                                        <div class="amt">
                                            <span class="l">Amount</span>
                                            <strong>{{ amount(l) | php }}</strong>
                                        </div>
                                        @if (l.priceMethod > 1) {
                                            <div class="terms">
                                                <fpms-price-terms [t]="l" [key]="'l' + $index" [tables]="tablesFor(l)" [abw]="option(l)?.harvestAbwG ?? null" [count]="defaultCount(l)" [termsFrom]="l.termsFrom" (changed)="applyFormula(l)"></fpms-price-terms>
                                            </div>
                                        }
                                    </div>
                                }
                                @if (!allLinesValid()) {
                                    <div class="fpms-alert fpms-alert-danger fpms-space-top-3" role="alert">
                                        @if (m.lines.length) {
                                            <p>Complete each sale line before reviewing:</p>
                                            <ul class="fpms-space-bottom-2">
                                                @for (i of invalidLineIndexes(); track i) {
                                                    <li>Line {{ i + 1 }}: {{ lineErrorText(i) }}</li>
                                                }
                                            </ul>
                                            <button type="button" class="fpms-button fpms-button-compact fpms-button-danger" (click)="focusInvalidLine()">Go to first incomplete field</button>
                                        } @else {
                                            <p>Add at least one sale line before reviewing.</p>
                                        }
                                    </div>
                                }
                                <button type="button" class="fpms-button fpms-button-compact fpms-button-secondary fpms-space-top-3" (click)="addLine()" [disabled]="m.lines.length >= sellable.length"><i class="fas fa-plus fpms-icon-gap" aria-hidden="true"></i>{{ grading ? 'Add grade' : 'Add another harvest' }}</button>
                                <details class="fpms-fold fpms-space-top-3 fpms-no-bottom">
                                    <summary>How kg and prices work <span class="fpms-fold-hint">harvested kg, base ABW price</span></summary>
                                    <p class="fpms-space-bottom-1">Each sale amount uses total harvested kg multiplied by the price per kg. Harvested kg also remains the basis for yield and FCR.</p>
                                    <p class="fpms-no-bottom">"Base ABW pricing" works the price out from the selected base price and base ABW, adjusting for each gram above it; when shrimp ABW is below the base ABW, switch to Fixed price.</p>
                                </details>
                            </div>
                        </div>
                        @if (crateHarvests().length) {
                            <div class="fpms-panel">
                                <div class="fpms-panel-head"><h3 class="fpms-panel-title">Crates for this customer (optional)</h3></div>
                                <div class="fpms-panel-body">
                                    <p class="fpms-small fpms-muted">Type the crate numbers from the harvest's tally that went to this customer, e.g. 1-10, 15. Their dispatch receipt then lists these crates. A crate can be on one sale only.</p>
                                    @for (h of crateHarvests(); track h.id) {
                                        <div class="fpms-field" [class.fpms-no-bottom]="$last">
                                            <label [for]="'cr' + $index">{{ h.harvestedAtUtc | farmDayOf }} · {{ h.pondCode }}{{ h.lotCode ? ' · lot ' + h.lotCode : '' }} <span class="fpms-muted fpms-weight-normal">· {{ h.crates.length }} crates, {{ freeCrates(h).length }} not on another sale</span></label>
                                            <div class="fpms-input-group">
                                                <input [id]="'cr' + $index" class="fpms-control" [name]="'cr' + $index" [(ngModel)]="crateText[h.id]" placeholder="e.g. 1-10, 15" autocomplete="off" />
                                                <div class="fpms-input-group-append">
                                                    <button type="button" class="fpms-button fpms-button-secondary" (click)="takeAllCrates(h)" [disabled]="!freeCrates(h).length">All {{ freeCrates(h).length }} free crates</button>
                                                </div>
                                            </div>
                                            @if (crateError(h); as e) {
                                                <small class="fpms-help fpms-danger">{{ e }}</small>
                                            } @else if (chosenCrates(h).length) {
                                                <small class="fpms-help fpms-muted">
                                                    {{ chosenCrates(h).length }} crate(s) · {{ chosenKg(h) | num: 3 }} kg.
                                                    @if (crateMismatch(h)) {
                                                        <span class="fpms-warning-text">The lines from this harvest total {{ lineKg(h) | num: 3 }} kg.</span>
                                                        @if (canUseCrateKg(h)) { <button type="button" class="fpms-button fpms-button-link fpms-button-compact" (click)="useCrateKg(h)">Use the crates' kg</button> }
                                                    }
                                                </small>
                                            }
                                        </div>
                                    }
                                </div>
                            </div>
                        }
                        <div class="fpms-panel">
                            <div class="fpms-panel-head"><h3 class="fpms-panel-title">Payment</h3></div>
                            <div class="fpms-panel-body">
                                <fpms-sale-payment [m]="m" key="pay" [total]="total()" [minDue]="m.saleDate" [showPaidNow]="isNew"></fpms-sale-payment>
                            </div>
                        </div>

                        @if (!review) {
                            <div class="fpms-form-foot">
                                <button type="submit" class="fpms-button fpms-button-primary fpms-button-large" [disabled]="!f.form.valid || !allLinesValid() || anyOver() || anyCrateError()">Review sale</button>
                                <fpms-form-hint [form]="f"></fpms-form-hint>
                            </div>
                        } @else {
                            <div class="fpms-panel fpms-panel-outline fpms-panel-primary">
                                <div class="fpms-panel-head"><h3 class="fpms-panel-title">Check before saving</h3></div>
                                <div class="fpms-panel-body">
                                    <p class="fpms-space-bottom-1">{{ buyerName() }} · {{ m.saleDate | farmDate }} · {{ m.lines.length }} {{ grading ? 'grade line(s)' : 'line(s)' }}{{ totalChosenCrates() ? ' · ' + totalChosenCrates() + ' crate(s)' : '' }}{{ m.dueDate ? ' · due ' + (m.dueDate | farmDate) : '' }}</p>
                                    <p class="fpms-space-bottom-1">Total <strong>{{ totalKg() | num: 3 }} kg</strong> for <strong>{{ total() | php }}</strong>{{ isNew ? '; paid now ' + ((m.paidInFull ? total() : m.paidNow || 0) | php) : '' }}.</p>
                                    <p class="fpms-small fpms-muted fpms-no-bottom">{{ isNew ? 'A dispatch receipt number is assigned when you save. ' : '' }}The dispatch receipt is for the farm's records, not an official receipt.</p>
                                </div>
                                <div class="fpms-panel-foot">
                                    <button type="button" class="fpms-button fpms-button-primary fpms-icon-gap" [disabled]="busy()" (click)="save()">Save sale</button>
                                    <button type="button" class="fpms-button fpms-button-secondary" (click)="review = false">Back</button>
                                </div>
                            </div>
                        }
                    </form>
                }
            </div>
        </section>
    `,
})
export class SaleEntryComponent extends FpmsPage implements OnInit {
    loading = true;
    loadError = false;
    isNew = true;
    review = false;
    /** When a restored draft was last saved on this device (DEC-133), else null. */
    restoredAt: string | null = null;
    buyers: any[] = [];
    sellable: any[] = [];
    original: any = null;
    m: any = { lines: [] };
    readonly methods = PRICE_METHODS;

    /** Price by count is offered only on a line that already uses it: the partner farm always sells by kg (DEC-90). */
    methodsFor(l: any): typeof PRICE_METHODS {
        return PRICE_METHODS.filter((o) => o.value !== 3 || l.priceMethod === 3);
    }
    /** Active price tables with their rows (DEC-82). */
    tables: any[] = [];
    /** Active farm-level Base ABW presets; selected terms are copied onto each sale line. */
    abwSchemes: any[] = [];
    /** Harvests with a crate tally, loaded as the sale's lines name them (DEC-86): id → the harvest, or null while unknown. */
    private crateSource: Record<string, any> = {};
    /** The crate numbers typed for each harvest, e.g. "1-10, 15". */
    crateText: Record<string, string> = {};

    ngOnInit(): void {
        // Detail routes reuse this component when only the :id changes, so reload on every change.
        this.route.paramMap.subscribe(() => this.init());
    }

    async init(): Promise<void> {
        this.loading = true;
        this.loadError = false;
        try {
            const id = this.param('id');
            this.isNew = !id;
            this.review = false;
            this.original = this.isNew ? null : await this.api.get<any>('Sale', 'Get', { id });
            const [buyers, sellable, settings] = await Promise.all([
                this.api.get<any[]>('Buyer', 'GetLookup'),
                this.api.get<any[]>('Sale', 'GetSellableLines', { saleId: this.original?.id }),
                this.api.get<any[]>('Sale', 'GetBaseAbwPricingSchemes'),
            ]);
            this.buyers = buyers.filter((b) => b.isActive || b.id === this.original?.buyerId);
            this.abwSchemes = settings ?? [];
            const keep = new Set((this.original?.lines ?? []).map((l: any) => l.priceTableId).filter((x: any) => x));
            this.tables = (await this.api.get<any[]>('PriceTable', 'GetAll')).filter((t) => t.isActive || keep.has(t.id));
            this.sellable = sellable;
        if (this.original) {
            const o = this.original;
            // Preserve legacy buyer weights during edits so they remain available to historical amounts and reports.
            this.m = {
                id: o.id, buyerId: o.buyerId, saleDate: o.saleDate, dueDate: o.dueDate ?? '', paymentTerms: o.paymentTerms ?? '',
                lines: o.lines.map((l: any) => ({
                    harvestGradeLineId: l.harvestGradeLineId, originalHarvestGradeLineId: l.harvestGradeLineId, kg: l.kg, buyerAcceptedKg: l.buyerAcceptedKg, pricePerKg: l.pricePerKg,
                    priceMethod: l.priceMethod ?? 1, basePricePerKg: l.basePricePerKg, baseAbwG: l.baseAbwG, stepPerG: l.stepPerG, priceAbwG: l.priceAbwG,
                    baseCountPerKg: l.baseCountPerKg, stepPerCount: l.stepPerCount, priceCountPerKg: l.priceCountPerKg, priceTableId: l.priceTableId ?? '',
                })),
            };
        } else {
            this.m = {
                // A customer's page opens Record sale with that customer chosen (DEC-155).
                buyerId: this.buyers.find((b) => b.id === this.query('buyerId'))?.id ?? this.buyers[0]?.id ?? '', saleDate: this.today, dueDate: '', paymentTerms: '', paidNow: null, paidMethod: '', paidInFull: true,
                lines: this.sellable.length ? [this.blankLine(this.sellable[0].harvestGradeLineId)] : [],
                clientRequestId: newGuid(),
            };
            await this.startFromHarvest(this.query('harvestId'));
            // DEC-133: an unsaved sale on this device (connection lost, sign-in ended) comes back, with its request id.
            const draft = FormDrafts.load<any>(this.draftKey);
            this.restoredAt = null;
            if (draft?.data?.m) {
                this.m = { ...this.m, ...draft.data.m };
                this.crateText = { ...(draft.data.crateText ?? {}) };
                this.restoredAt = new Date(draft.savedAt).toISOString();
            }
        }
            this.crateSource = {};
            if (!this.restoredAt) {
                this.crateText = {};
            }
            const onSale: Record<string, number[]> = {};
            for (const c of this.original?.crates ?? []) {
                (onSale[c.harvestId] ??= []).push(c.crateNo);
            }
            for (const id of Object.keys(onSale)) {
                this.crateText[id] = formatCrateNos(onSale[id]);
            }
            await this.loadCrates();
        } catch (error) {
            console.warn(error);
            this.loadError = true;
        } finally {
            this.loading = false;
        }
    }

    applySaleAbwScheme(schemeId: string): void {
        const scheme = this.abwSchemes.find((s) => s.id === schemeId);
        if (!scheme) return;
        for (const line of this.m.lines ?? []) {
            line.priceMethod = 2;
            this.copyAbwScheme(line, scheme);
            this.applyFormula(line);
        }
    }

    private copyAbwScheme(line: any, scheme: any): void {
        line.basePricePerKg = scheme.basePricePerKg;
        line.baseAbwG = scheme.baseAbwG;
        line.stepPerG = scheme.stepPerG;
        line.priceAbwG = null;
    }

    option(l: any): any {
        return this.sellable.find((o) => o.harvestGradeLineId === l.harvestGradeLineId);
    }

    /** Unsold kg of a grade line, not counting this sale's own kg (they are available again while editing). */
    unsold(o: any): number {
        return o ? o.unsoldKg : 0;
    }

    used(id: string, self: any): boolean {
        return this.m.lines.some((l: any) => l !== self && l.harvestGradeLineId === id);
    }

    gradeOver(l: any): boolean {
        const o = this.option(l);
        return !!o && Number(l.kg) > o.unsoldKg + 0.0005;
    }

    /** A disposition is harvest-wide, not grade-specific: all sale lines from that harvest share the remaining balance. */
    harvestOver(l: any): boolean {
        const o = this.option(l);
        if (!o) return false;
        const total = this.m.lines
            .filter((x: any) => this.option(x)?.harvestId === o.harvestId)
            .reduce((sum: number, x: any) => sum + (Number(x.kg) || 0), 0);
        return total > o.harvestAvailableKg + 0.0005;
    }

    over(l: any): boolean {
        return this.gradeOver(l) || this.harvestOver(l);
    }

    anyOver(): boolean {
        return this.m.lines.some((l: any) => this.over(l));
    }

    addLine(): void {
        this.review = false;
        const free = this.sellable.find((o) => !this.m.lines.some((l: any) => l.harvestGradeLineId === o.harvestGradeLineId));
        const line = this.blankLine(free?.harvestGradeLineId ?? '');
        if (this.m.abwSchemeId) {
            const scheme = this.abwSchemes.find((s) => s.id === this.m.abwSchemeId);
            if (scheme) {
                line.priceMethod = 2;
                this.copyAbwScheme(line, scheme);
            }
        }
        this.m.lines.push(line);
        if (line.priceMethod > 1) this.applyFormula(line);
        this.loadCrates();
    }

    removeLine(index: number): void {
        this.review = false;
        this.m.lines.splice(index, 1);
    }

    onGrade(l: any): void {
        if (l.priceMethod > 1) {
            this.applyFormula(l);
        }
        this.loadCrates();
    }

    // ---- Crates for this buyer (DEC-86)

    /** The harvests this sale's lines sell from. */
    private lineHarvestIds(): string[] {
        return [...new Set<string>((this.m.lines ?? []).map((l: any) => this.option(l)?.harvestId).filter((id: any) => !!id))];
    }

    /** Loads the crate tally of each harvest on the sale, once. Without access to harvests the crates are left alone. */
    async loadCrates(): Promise<void> {
        if (!this.can('Farm.Harvests')) {
            return;
        }
        for (const id of this.lineHarvestIds()) {
            if (!(id in this.crateSource)) {
                this.crateSource[id] = null;
                try {
                    this.crateSource[id] = await this.api.get<any>('Harvest', 'Get', { id });
                } catch {
                    delete this.crateSource[id];
                }
            }
        }
    }

    /** The harvests on this sale that have a crate tally, in the order of the lines. */
    crateHarvests(): any[] {
        return this.lineHarvestIds().map((id) => this.crateSource[id]).filter((h) => h?.crates?.length);
    }

    /** Crates not on another sale: free ones and this sale's own. */
    freeCrates(h: any): any[] {
        return (h.crates ?? []).filter((c: any) => !c.saleId || c.saleId === this.original?.id);
    }

    crateError(h: any): string | null {
        const { nos, error } = parseCrateNos(this.crateText[h.id] ?? '');
        if (error) {
            return error;
        }
        for (const n of nos) {
            const crate = h.crates.find((c: any) => c.crateNo === n);
            if (!crate) {
                return `Crate ${n} is not on this harvest's tally (it has crates 1 to ${h.crates.length}).`;
            }
            if (crate.saleId && crate.saleId !== this.original?.id) {
                return `Crate ${n} is already on another sale.`;
            }
        }
        return null;
    }

    anyCrateError(): boolean {
        return this.crateHarvests().some((h) => !!this.crateError(h));
    }

    chosenCrates(h: any): any[] {
        const { nos, error } = parseCrateNos(this.crateText[h.id] ?? '');
        return error ? [] : h.crates.filter((c: any) => nos.includes(c.crateNo));
    }

    chosenKg(h: any): number {
        return crateKg(this.chosenCrates(h));
    }

    totalChosenCrates(): number {
        return this.crateHarvests().reduce((n, h) => n + this.chosenCrates(h).length, 0);
    }

    private linesOf(h: any): any[] {
        return (this.m.lines ?? []).filter((l: any) => this.option(l)?.harvestId === h.id);
    }

    lineKg(h: any): number {
        return this.linesOf(h).reduce((s: number, l: any) => s + (Number(l.kg) || 0), 0);
    }

    crateMismatch(h: any): boolean {
        return Math.abs(this.chosenKg(h) - this.lineKg(h)) >= 0.001;
    }

    takeAllCrates(h: any): void {
        this.review = false;
        this.crateText[h.id] = formatCrateNos(this.freeCrates(h).map((c: any) => c.crateNo));
    }

    /** " · 60/70" after a harvest in the line picker; nothing for an ungraded harvest on a farm that does not grade (DEC-100). */
    gradeText(o: any): string {
        return this.grading || (o.sizeLabel && o.sizeLabel !== 'Ungraded / mixed') ? ` · ${o.sizeLabel}` : '';
    }

    /** The size grade of a sale line, read from the harvest's grade lines. */
    private gradeOf(h: any, l: any): string | null {
        return (h.gradeLines ?? []).find((g: any) => g.id === l.harvestGradeLineId)?.sizeGradeId ?? null;
    }

    /**
     * The crates' kg for one line: all of them when the sale has one line from the harvest; with graded crates, the crates
     * of the line's grade (ungraded crates count for the grade no crate names). Null when it cannot be told.
     */
    private crateKgFor(h: any, l: any): number | null {
        const chosen = this.chosenCrates(h);
        if (this.linesOf(h).length === 1) {
            return crateKg(chosen);
        }
        if (!h.crates.some((c: any) => c.sizeGradeId)) {
            return null;
        }
        const grade = this.gradeOf(h, l);
        const named = new Set(h.crates.map((c: any) => c.sizeGradeId).filter((g: any) => !!g));
        return crateKg(chosen.filter((c: any) => (c.sizeGradeId ? c.sizeGradeId === grade : !named.has(grade))));
    }

    canUseCrateKg(h: any): boolean {
        return this.linesOf(h).every((l: any) => this.crateKgFor(h, l) !== null);
    }

    useCrateKg(h: any): void {
        this.review = false;
        for (const l of this.linesOf(h)) {
            const kg = this.crateKgFor(h, l);
            if (kg !== null && kg > 0) {
                l.kg = kg;
            }
        }
    }

    /**
     * The crates to send: every chosen crate, or null (leave the sale's crates as they are) when a harvest's tally could
     * not be read, so an edit never wipes crates this form could not show.
     */
    private cratesBody(): any[] | null {
        if (!this.can('Farm.Harvests') || this.lineHarvestIds().some((id) => !this.crateSource[id])) {
            return null;
        }
        return this.crateHarvests().flatMap((h) => this.chosenCrates(h).map((c: any) => ({ harvestId: h.id, crateNo: c.crateNo })));
    }

    /** "Sell this harvest": every unsold grade of the harvest, its buyer, and that buyer's last terms or price table. */
    private async startFromHarvest(harvestId: string | null): Promise<void> {
        const own = harvestId ? this.sellable.filter((o) => o.harvestId === harvestId && o.unsoldKg > 0) : [];
        if (!own.length) {
            return;
        }
        const gradeBalance = own.reduce((sum, o) => sum + o.unsoldKg, 0);
        const harvestAvailable = own[0].harvestAvailableKg;
        // Dispositions are harvest-wide, not grade-specific. Do not silently assign their kg to an arbitrary grade.
        const canPrefillAll = gradeBalance <= harvestAvailable + 0.0005;
        this.m.lines = own.map((o) => ({ ...this.blankLine(o.harvestGradeLineId), kg: canPrefillAll ? o.unsoldKg : null }));
        const buyerId = own[0].harvestBuyerId;
        if (buyerId && this.buyers.some((b) => b.id === buyerId && b.isActive)) {
            // The harvest's buyer is a useful starting point, but pricing is selected independently for each sale.
            this.m.buyerId = buyerId;
        }
    }

    private blankLine(harvestGradeLineId: string): any {
        return {
            harvestGradeLineId, kg: null, pricePerKg: null, priceMethod: 1,
            basePricePerKg: null, baseAbwG: null, stepPerG: null, priceAbwG: null, baseCountPerKg: null, stepPerCount: null, priceCountPerKg: null, priceTableId: '',
        };
    }

    /** Pricing terms are chosen for this sale; no buyer's previous pricing is copied. */
    async onMethod(l: any): Promise<void> {
        if (l.priceMethod === 2 && this.m.abwSchemeId) {
            const scheme = this.abwSchemes.find((s) => s.id === this.m.abwSchemeId);
            if (scheme) this.copyAbwScheme(l, scheme);
        }
        this.applyFormula(l);
    }

    /** Tables for a line: the buyer's own first, then tables for any customer; another customer's table only if already chosen. */
    tablesFor(l: any): any[] {
        return this.tables
            .filter((t) => !t.buyerId || t.buyerId === this.m.buyerId || t.id === l.priceTableId)
            .sort((a, b) => Number(b.buyerId === this.m.buyerId) - Number(a.buyerId === this.m.buyerId));
    }

    /** The count a count-based price starts from: the grade's middle count, else from the harvest's ABW. */
    defaultCount(l: any): number | null {
        const o = this.option(l);
        return o?.defaultCountPerKg ?? countFromAbw(o?.harvestAbwG ?? null);
    }

    /** The method's price; null until every term is filled (and for Fixed). Matches the server's SaleLine helpers. */
    formula(l: any): number | null {
        return referencePrice(l, usedAbw(l, this.option(l)?.harvestAbwG ?? null), usedCount(l, this.defaultCount(l)), this.tablesFor(l));
    }

    applyFormula(l: any): void {
        const p = this.formula(l);
        if (p !== null && p >= 0) {
            l.pricePerKg = p;
        }
    }

    private num(v: any): number | null {
        return v === '' || v == null ? null : Number(v);
    }

    amount(l: any): number {
        const kg = (!this.isNew && l.harvestGradeLineId === l.originalHarvestGradeLineId ? this.num(l.buyerAcceptedKg) : null) ?? (Number(l.kg) || 0);
        return Math.round(kg * (Number(l.pricePerKg) || 0) * 100) / 100;
    }

    hasLegacyBuyerWeights(): boolean {
        return !this.isNew && (this.m.lines ?? []).some((l: any) => l.buyerAcceptedKg != null && l.harvestGradeLineId === l.originalHarvestGradeLineId);
    }

    private lineErrors(l: any): string[] {
        return saleLineErrorFields(l, this.option(l)?.harvestAbwG ?? null);
    }

    validLines(): any[] {
        return (this.m.lines ?? []).filter((l: any) => this.lineErrors(l).length === 0);
    }

    allLinesValid(): boolean {
        return (this.m.lines ?? []).length > 0 && this.validLines().length === this.m.lines.length;
    }

    invalidLineIndexes(): number[] {
        return (this.m.lines ?? []).map((line: any, index: number) => this.lineErrors(line).length ? index : -1).filter((index: number) => index >= 0);
    }

    lineErrorText(index: number): string {
        const descriptions: Record<string, string> = {
            harvest: 'choose a harvest grade',
            kg: 'enter a positive harvested weight',
            price: 'enter a price of zero or more',
            belowBaseAbw: 'ABW is below the base ABW — switch to Fixed price',
        };
        return this.lineErrors(this.m.lines[index]).map((field) => descriptions[field]).join(', ');
    }

    focusInvalidLine(): void {
        const index = this.invalidLineIndexes()[0];
        if (index == null) {
            return;
        }
        const field = this.lineErrors(this.m.lines[index])[0];
        const input = document.getElementById(({ harvest: 'g', kg: 'k', price: 'p', belowBaseAbw: 'pm' } as Record<string, string>)[field] + index);
        input?.focus();
    }

    totalKg(): number {
        return (this.m.lines ?? []).reduce((s: number, l: any) => s + (Number(l.kg) || 0), 0);
    }

    total(): number {
        return (this.m.lines ?? []).reduce((s: number, l: any) => s + this.amount(l), 0);
    }

    buyerName(): string {
        return this.buyers.find((b) => b.id === this.m.buyerId)?.name ?? '';
    }

    private get draftKey(): string {
        return `sale.${this.query('harvestId') ?? 'new'}`;
    }

    keepDraft(): void {
        if (this.isNew && !this.loading) {
            FormDrafts.save(this.draftKey, { m: this.m, crateText: this.crateText });
        }
    }

    onFormChange(): void {
        this.review = false;
        this.keepDraft();
    }

    discardDraft(): void {
        FormDrafts.clear(this.draftKey);
        this.restoredAt = null;
        void this.init();
    }

    async save(): Promise<void> {
        if (!this.allLinesValid()) {
            this.review = false;
            this.focusInvalidLine();
            return;
        }
        const body: any = {
            id: this.m.id,
            clientRequestId: this.isNew ? (this.m.clientRequestId ??= newGuid()) : null,
            rowVersion: this.isNew ? null : this.original?.rowVersion, buyerId: this.m.buyerId, saleDate: this.m.saleDate, dueDate: this.m.dueDate || null, paymentTerms: this.m.paymentTerms,
            lines: this.m.lines.map((l: any) => ({
                harvestGradeLineId: l.harvestGradeLineId, kg: Number(l.kg), buyerAcceptedKg: this.original && l.harvestGradeLineId === l.originalHarvestGradeLineId ? this.num(l.buyerAcceptedKg) : null, pricePerKg: Number(l.pricePerKg),
                ...pricingBody(l),
            })),
            crates: this.cratesBody(),
        };
        const paid = this.isNew ? initialPaymentOf(this.m, this.total(), this.m.saleDate) : null;
        if (paid) {
            body.initialPayment = paid;
        }
        let sale: any;
        const ok = await this.act(async () => (sale = this.isNew ? await this.api.post<any>('Sale', 'Create', body) : await this.api.put<any>('Sale', 'Update', body)));
        if (ok) {
            if (this.isNew) {
                FormDrafts.clear(this.draftKey);
            }
            this.notifySaved(this.isNew ? `Sale saved as ${sale.dispatchReceiptNo}.` : 'Sale saved.');
            if (sale?.warnings?.length) {
                this.showWarnings(sale.warnings);
            }
            this.router.navigate(['/app/sales', sale.id], { replaceUrl: true });
        }
    }
}
