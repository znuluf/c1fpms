import { Component, OnInit } from '@angular/core';
import { batchCycle, priceTermsLabel } from '@shared/fpms/labels';
import { FpmsPage } from '@shared/fpms/fpms-page';
import { EMPTY_GUID, FarmTime, newGuid } from '@shared/fpms/farm-time';
import { NumPipe } from '@shared/fpms/pipes';
import { FpmsOption } from '@shared/fpms/search-select.component';
import { FormDrafts } from '@shared/fpms/drafts';
import { FPMS_IMPORTS } from '../shared-imports';
import { PRICE_METHODS, isBelowBaseGrams, pricingBody, referencePrice, usedAbw } from '@shared/fpms/pricing';
import { SalePaymentComponent } from '@shared/fpms/pricing-ui';
import { crateKg, formatCrateNos, parseCrateNos } from '@shared/fpms/crates';
import { PLAIN_BOX_ID, boxGroupComplete, boxesKg } from '@shared/fpms/boxes';
import { SaleBoxesComponent } from './sale-boxes.component';

const NUM = new NumPipe();

export function saleLineErrorFields(line: any, harvestAbwG?: number | null): string[] {
    const errors: string[] = [];
    const kg = Number(line?.kg);
    const price = Number(line?.pricePerKg);
    if (!line?.harvestId) {
        errors.push('harvest');
    }
    if (line?.kg == null || String(line.kg).trim() === '' || !Number.isFinite(kg) || kg <= 0) {
        errors.push('kg');
    }
    if (line?.pricePerKg == null || String(line.pricePerKg).trim() === '' || !Number.isFinite(price) || price < 0) {
        errors.push('price');
    }
    if (isBelowBaseGrams(line, usedAbw(line, harvestAbwG ?? null))) {
        errors.push('belowBaseGrams');
    }
    return errors;
}

/**
 * Record or edit a sale (Ref 7.3, AC-15, step E). Lines sell kg from harvests (DEC-191); an older sale may hold several.
 * New sale amounts use harvested kg; customerAcceptedKg is retained only for legacy sales and reports (DEC-148). Optional
 * due date, transport details (DEC-55) and a payment received with the sale. The dispatch receipt number is assigned on
 * save. A line's price is worked out from the sale's Base-[grams] terms (DEC-210) or typed; the terms start from the
 * customer's last sale, else the farm's first price.
 * "Sell this harvest" (?harvestId=) starts with that harvest's kg left and its customer (DEC-81).
 * DEC-158: a sale sells from one harvest. It is added from the harvest's page (Add sale); started anywhere else, it first
 * asks for the harvest. The price starts from the sale's Base-[grams] terms and can be changed; a customer can be added on
 * the spot; payment is Unpaid, Partial or Paid with an optional payment date.
 */
@Component({
    standalone: true,
    imports: [...FPMS_IMPORTS, SalePaymentComponent, SaleBoxesComponent],
    template: `
        <fpms-page-header [narrow]="true" [title]="isNew ? 'Add sale' : 'Edit sale ' + (original?.dispatchReceiptNo ?? '')" [subtitle]="isNew ? (harvestId ? 'Sell kilograms from this harvest. The dispatch receipt number is made when you save.' : 'Choose the harvest the shrimp come from.') : ''" [backLink]="!isNew && original ? ['/app/sales', original.id] : harvestId ? ['/app/harvests', harvestId] : '/app/sales'" [backLabel]="!isNew && original ? 'Sale' : harvestId ? 'Harvest' : 'Sales'"></fpms-page-header>
        <section class="fpms-page">
            <div class="fpms-page-inner fpms-narrow">
                @if (loading) {
                    <fpms-loading></fpms-loading>
                } @else if (loadError) {
                    <div class="fpms-alert fpms-alert-danger" role="alert">
                        <p>Sale details could not be loaded. Check your connection and try again.</p>
                        <button type="button" class="fpms-button fpms-button-compact fpms-button-danger" [disabled]="loading" (click)="init()">Try again</button>
                    </div>
                } @else if (!sellable.length) {
                    <div class="fpms-panel">
                        <div class="fpms-panel-body">
                            <fpms-empty text="No harvest has kilograms left to sell. Record a harvest first." icon="fas fa-shrimp"><a routerLink="/app/harvests" class="fpms-button fpms-button-compact fpms-button-primary">Go to harvests</a></fpms-empty>
                        </div>
                    </div>
                } @else if (isNew && !harvestId) {
                    <!-- DEC-158: a sale sells from one harvest, so a sale started outside a harvest first picks it. -->
                    <section class="fpms-panel fpms-table-card" aria-labelledby="pick-h">
                        <div class="fpms-table-card-head">
                            <div>
                                <h2 id="pick-h" class="fpms-table-card-title">Harvests with shrimp to sell</h2>
                                <p class="fpms-table-card-sub">Newest first. A sale is added to the harvest it sells from.</p>
                            </div>
                        </div>
                        <div class="fpms-table-card-body">
                            @for (o of harvestChoices(); track o.harvestId) {
                                <button type="button" class="fpms-recent-row fpms-pick-row" (click)="pickHarvest(o.harvestId)">
                                    <span><strong>{{ o.pondCode }}</strong><span class="fpms-muted"> · {{ batchCycle(o.batchCode) }} · {{ o.harvestDate | farmDate }}{{ o.lotCode ? ' · lot ' + o.lotCode : '' }}</span></span>
                                    <span>{{ o.harvestAvailableKg | num: 2 }} kg unsold <i class="fas fa-arrow-right fpms-icon-gap" aria-hidden="true"></i></span>
                                </button>
                            }
                        </div>
                    </section>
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
                        @if (harvestInfo(); as hi) {
                                <dl class="fpms-sale-from" aria-label="Harvest sold from">
                                    <div><dt>Pond</dt><dd>{{ hi.pondCode }}</dd></div>
                                    <div><dt>Cycle</dt><dd>{{ batchCycle(hi.batchCode) }}</dd></div>
                                    <div><dt>Harvest date</dt><dd>{{ hi.harvestDate | farmDate }}</dd></div>
                                    <div><dt>ABW</dt><dd>{{ hi.harvestAbwG ? (hi.harvestAbwG | num: 2) + ' g' : '—' }}</dd></div>
                                    <div><dt>Unsold</dt><dd>{{ hi.harvestAvailableKg | num: 2 }} kg</dd></div>
                                </dl>
                        }
                        <div class="fpms-panel">
                            <div class="fpms-panel-body">
                                <div class="fpms-grid-row">
                                    <div class="fpms-field fpms-col-md-8 fpms-no-bottom">
                                        <label for="by">Customer <span class="fpms-danger">*</span></label>
                                        @if (customers.length) {
                                            <div class="fpms-input-group">
                                                <fpms-select inputId="by" name="customerId" [(ngModel)]="m.customerId" (ngModelChange)="onCustomer()" required placeholder="Choose a customer" [options]="customers | options: 'name'" [disabled]="hasPayments()" />
                                                @if (can('Farm.Customers') && !quick && !hasPayments()) {
                                                    <div class="fpms-input-group-append">
                                                        <button type="button" class="fpms-button fpms-button-secondary" (click)="startQuickAdd()"><i class="fas fa-plus fpms-icon-gap" aria-hidden="true"></i>New customer</button>
                                                    </div>
                                                }
                                            </div>
                                        } @else {
                                            <p class="fpms-muted fpms-small fpms-no-bottom">No customer yet. Add one below.</p>
                                            <input type="hidden" name="customerId" [(ngModel)]="m.customerId" required />
                                        }
                                        @if (hasPayments()) {
                                            <!-- DEC-243: payments came from this customer, so the sale keeps them. -->
                                            <small class="fpms-help fpms-muted"><i class="fas fa-lock fpms-icon-gap" aria-hidden="true"></i>This sale has payments from this customer, so the customer stays. For another customer, void the sale and record it again.</small>
                                        }
                                        @if (quick) {
                                            <!-- Quick add: the few details a sale needs. The rest are added on the customer's page. -->
                                            <div class="fpms-quick-add" role="group" aria-labelledby="qa-h">
                                                <h3 id="qa-h" class="fpms-section-h fpms-small fpms-no-bottom">New customer</h3>
                                                <div class="fpms-grid-row">
                                                    <div class="fpms-field fpms-col-md-6">
                                                        <label for="qan">Customer name <span class="fpms-danger">*</span></label>
                                                        <input id="qan" class="fpms-control" [ngModelOptions]="{ standalone: true }" [(ngModel)]="quick.name" maxlength="120" autocomplete="off" />
                                                    </div>
                                                    <div class="fpms-field fpms-col-md-6">
                                                        <label for="qap">Phone</label>
                                                        <input id="qap" class="fpms-control" type="tel" [ngModelOptions]="{ standalone: true }" [(ngModel)]="quick.phone" maxlength="30" autocomplete="off" />
                                                    </div>
                                                </div>
                                                <div class="fpms-field">
                                                    <span class="fpms-group-label" id="qat-l">Type</span>
                                                    <div class="fpms-radio-row" role="radiogroup" aria-labelledby="qat-l">
                                                        @for (o of quickTypes; track o.value) {
                                                            <div class="fpms-check fpms-check-radio fpms-check-inline">
                                                                <input type="radio" class="fpms-check-input" [id]="'qat' + o.value" name="qaType" [ngModelOptions]="{ standalone: true }" [value]="o.value" [(ngModel)]="quick.customerType" />
                                                                <label class="fpms-check-label" [for]="'qat' + o.value">{{ o.label }}</label>
                                                            </div>
                                                        }
                                                    </div>
                                                </div>
                                                @if (quick.customerType === 1) {
                                                    <div class="fpms-check fpms-check-box fpms-space-bottom-2">
                                                        <input type="checkbox" class="fpms-check-input" id="qapn" [ngModelOptions]="{ standalone: true }" [(ngModel)]="quick.privacyNoticeAcknowledged" />
                                                        <label class="fpms-check-label" for="qapn">I told this customer that their name and contact details are kept for the farm's sales records (Data Privacy Act of 2012). <span class="fpms-danger">*</span></label>
                                                    </div>
                                                }
                                                <div class="fpms-flex fpms-gap-2">
                                                    <button type="button" class="fpms-button fpms-button-primary fpms-button-compact" [disabled]="busy() || !quick.name?.trim() || (quick.customerType === 1 && !quick.privacyNoticeAcknowledged)" (click)="saveQuickAdd()">Add customer</button>
                                                    @if (customers.length) {
                                                        <button type="button" class="fpms-button fpms-button-secondary fpms-button-compact" (click)="quick = null">Cancel</button>
                                                    }
                                                </div>
                                            </div>
                                        }
                                    </div>
                                    <div class="fpms-field fpms-col-md-4 fpms-no-bottom">
                                        <label for="sd">Sale date <span class="fpms-danger">*</span></label>
                                        <input id="sd" type="date" class="fpms-control" name="saleDate" [(ngModel)]="m.saleDate" required [max]="saleDateMax()" [attr.aria-describedby]="hasPayments() ? 'sdHelp' : null" />
                                        @if (hasPayments()) {
                                            <small id="sdHelp" class="fpms-help fpms-muted">Not after its first payment, {{ firstPaymentDate() | farmDate }}.</small>
                                        }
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
                                @if (hasLegacyCustomerWeights()) {
                                    <div class="fpms-alert fpms-alert-info fpms-space-top-3" role="status">This saved sale includes customer-weight data from before the current form. It is preserved on save and continues to determine its historical amount.</div>
                                }
                                <!-- DEC-210: the sale's Base-[grams] terms, from the customer's last sale, a farm price, or typed for this sale only. -->
                                <fieldset class="fpms-space-top-3" aria-labelledby="terms-l">
                                    <div class="tw:grid tw:grid-cols-3 tw:gap-3 tw:items-start">
                                        <div class="fpms-field tw:col-span-3 fpms-no-bottom">
                                            <label id="terms-l" for="terms">Price terms</label>
                                            <fpms-select inputId="terms" name="terms" [(ngModel)]="m.termsSource" (ngModelChange)="pickTerms($event)" [options]="basePrices | options: termsLabel : { value: priceChoice, lead: lastTerms ? [{ value: 'last', label: 'Last used with this customer · ' + termsLabel(lastTerms) }] : [], tail: TERMS_TAIL }" />
                                        </div>
                                        @if (m.termsSource !== 'none') {
                                            <div class="fpms-field fpms-no-bottom">
                                                <label for="tg">Base (g)</label>
                                                <input id="tg" type="number" min="1" max="60" step="0.5" inputmode="decimal" class="fpms-control" name="tg" [(ngModel)]="m.terms.baseGrams" (ngModelChange)="termsTyped()" />
                                            </div>
                                            <div class="fpms-field fpms-no-bottom">
                                                <label for="tp">₱/kg at base</label>
                                                <input id="tp" type="number" min="0" step="0.01" inputmode="decimal" class="fpms-control" name="tp" [(ngModel)]="m.terms.basePricePerKg" (ngModelChange)="termsTyped()" />
                                            </div>
                                            <div class="fpms-field fpms-no-bottom">
                                                <label for="ts">₱ per g above</label>
                                                <input id="ts" type="number" min="0" step="0.01" inputmode="decimal" class="fpms-control" name="ts" [(ngModel)]="m.terms.stepPerG" (ngModelChange)="termsTyped()" />
                                            </div>
                                        }
                                    </div>
                                    <small class="fpms-help fpms-muted fpms-block tw:mt-2">
                                        @if (m.termsSource === 'none') {
                                            Type the agreed price per kg on each line.
                                        } @else if (termsComplete()) {
                                            {{ termsLabel(m.terms) }}: the price per kg is worked out from each harvest's ABW. Changes here apply to this sale only; the farm's prices stay as they are.
                                        } @else {
                                            Enter the base grams, the price at the base and the amount per gram above.
                                        }
                                    </small>
                                </fieldset>
                                @for (l of m.lines; track $index) {
                                    <div class="fpms-sale-line">
                                        <div class="harvest" [class.fpms-visually-hidden]="!showLinePicker()">
                                            <label [for]="'g' + $index">Harvest</label>
                                            <fpms-select [inputId]="'g' + $index" [name]="'g' + $index" [(ngModel)]="l.harvestId" (ngModelChange)="onHarvest(l)" required placeholder="Choose a harvest" [options]="pickHarvests(l)" />
                                            @if (over(l)) {
                                                <small class="fpms-help fpms-danger">
                                                    More than the {{ option(l)?.harvestAvailableKg | num: 3 : true }} kg left to sell from this harvest. Lower the kg.
                                                </small>
                                            }
                                        </div>
                                        <div class="rm">
                                            @if (m.lines.length > 1) {
                                                <button type="button" class="fpms-button fpms-button-compact fpms-button-danger" (click)="removeLine($index)" aria-label="Remove this line"><i class="fas fa-times" aria-hidden="true"></i></button>
                                            }
                                        </div>
                                        <div>
                                            <label [for]="'k' + $index">Kg sold <span class="fpms-danger">*</span></label>
                                            @let from = kgSource(l);
                                            <input [id]="'k' + $index" type="number" min="0.001" step="0.001" class="fpms-control" [name]="'k' + $index" [(ngModel)]="l.kg" required [readonly]="!!from" [attr.aria-describedby]="from ? 'kf' + $index : null" />
                                            @if (from) {
                                                <!-- DEC-234: the kg comes from what was handed over, so it cannot disagree with it. -->
                                                <small class="fpms-help fpms-muted" [id]="'kf' + $index">{{ from === 'boxes' ? 'From the boxes' : 'From the containers' }}</small>
                                            }
                                        </div>
                                        <div>
                                            <label [for]="'p' + $index">Price per kg (₱) <span class="fpms-danger">*</span></label>
                                            <input [id]="'p' + $index" type="number" min="0" step="0.01" class="fpms-control" [name]="'p' + $index" [(ngModel)]="l.pricePerKg" required />
                                        </div>
                                        <div class="price-basis fpms-small">
                                            <!-- Lines the note up with the kg and price boxes, under their labels. -->
                                            <span class="spacer" aria-hidden="true">&nbsp;</span>
                                            <div class="basis">
                                            @if (formula(l); as fp) {
                                                @if (overridden(l)) {
                                                    <span class="fpms-warning-text"><i class="fas fa-pen fpms-icon-gap" aria-hidden="true"></i>Changed from the Base-{{ l.baseGrams }} price of {{ fp | php }}.</span>
                                                    <button type="button" class="fpms-button fpms-button-link fpms-button-compact" (click)="useFormula(l)">Use {{ fp | php }}</button>
                                                } @else {
                                                    <span class="fpms-muted">{{ termsLabel(l) }} at ABW {{ usedAbwOf(l) | num: 2 }} g.</span>
                                                }
                                            } @else if (m.termsSource !== 'none' && termsComplete()) {
                                                @if (option(l)?.harvestAbwG) {
                                                    <span class="fpms-warning-text"><i class="fas fa-exclamation-triangle fpms-icon-gap" aria-hidden="true"></i>The harvest's ABW ({{ option(l)?.harvestAbwG | num: 2 }} g) is below Base-{{ m.terms.baseGrams }}. Check the ABW or the base grams.</span>
                                                } @else {
                                                    <span class="fpms-muted">No ABW on this harvest, so type the agreed price.</span>
                                                }
                                            } @else {
                                                <span class="fpms-muted">Type the agreed price per kg.</span>
                                            }
                                            </div>
                                        </div>
                                        <div class="amt">
                                            <span class="l">Amount</span>
                                            <strong>{{ amount(l) | php }}</strong>
                                        </div>
                                    </div>
                                }
                                <!-- DEC-174: what is missing shows once something is typed on a line, not on an empty new sale. -->
                                @if (!allLinesValid() && linesStarted()) {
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
                                @if (m.lines.length < lineOptions().length) {
                                    <button type="button" class="fpms-button fpms-button-compact fpms-button-secondary fpms-space-top-3" (click)="addLine()"><i class="fas fa-plus fpms-icon-gap" aria-hidden="true"></i>{{ harvestId ? 'Add line' : 'Add another harvest' }}</button>
                                }
                                <details class="fpms-fold fpms-space-top-3 fpms-no-bottom">
                                    <summary>How kg and prices work <span class="fpms-fold-hint">kg sold × price per kg</span></summary>
                                    <p class="fpms-space-bottom-1">The amount is the kg sold times the price per kg. Kg sold cannot be more than the harvest's unsold kg.</p>
                                    <p class="fpms-no-bottom">The price comes from the sale's Base-[grams] terms: the price at the base grams, plus the amount per gram for each gram the harvest's ABW is above the base. Choose the customer's last terms, a farm price, or type terms for this sale. Change a line's price when a different one was agreed.</p>
                                </details>
                            </div>
                        </div>
                        <!-- DEC-234: a sale is handed over one way, and that way gives the kg sold. -->
                        <div class="fpms-panel">
                            <div class="fpms-panel-head"><h3 class="fpms-panel-title" id="ho-l">How it was handed over</h3></div>
                            <div class="fpms-panel-body">
                                @let options = handoverOptions();
                                @if (options.length > 1) {
                                    <div class="fpms-radio-row" role="radiogroup" aria-labelledby="ho-l">
                                        @for (o of options; track o.value) {
                                            <div class="fpms-check fpms-check-radio fpms-check-inline">
                                                <input type="radio" class="fpms-check-input" [id]="'ho-' + o.value" name="handover" [value]="o.value" [ngModel]="m.handover" (ngModelChange)="setHandover($event)" />
                                                <label class="fpms-check-label" [for]="'ho-' + o.value">{{ o.label }}</label>
                                            </div>
                                        }
                                    </div>
                                } @else {
                                    <p class="fpms-no-bottom"><strong>{{ options[0]?.label }}</strong></p>
                                }
                                <small class="fpms-help fpms-muted">
                                    @switch (m.handover) {
                                        @case ('containers') { The customer takes the containers as weighed on the harvest's tally. Kg sold is their kg. }
                                        @case ('boxes') { The shrimp is packed into boxes. Kg sold is the boxes' kg. If they hold less than was harvested (water, spills), the rest stays on the harvest as not yet sold; record it there as not sold. }
                                        @default { Type the kg sold. }
                                    }
                                    @for (why of handoverWhyNot(); track why) {
                                        {{ why }}
                                    }
                                </small>
                                @if (legacyBoth()) {
                                    <div class="fpms-alert fpms-alert-info fpms-small fpms-space-top-3 fpms-no-bottom" role="status">
                                        This sale has both boxes and containers. Saving keeps the boxes, as the receipt shows them, and frees containers {{ legacyCrateText() }} for other sales.
                                    </div>
                                }
                            </div>
                        </div>
                        @if (m.handover === 'containers' && crateHarvests().length) {
                            <div class="fpms-panel">
                                <div class="fpms-panel-head"><h3 class="fpms-panel-title">Containers for this customer</h3></div>
                                <div class="fpms-panel-body">
                                    <p class="fpms-small fpms-muted">Type the container numbers from the harvest's tally that went to this customer, e.g. 1-10, 15. A container can be on one sale only. When the sale takes the whole harvest, all its containers are filled in.</p>
                                    @for (h of crateHarvests(); track h.id) {
                                        <div class="fpms-field" [class.fpms-no-bottom]="$last">
                                            <label [for]="'cr' + $index">{{ h.harvestedAtUtc | farmDayOf }} · {{ h.pondCode }}{{ h.lotCode ? ' · lot ' + h.lotCode : '' }} <span class="fpms-muted fpms-weight-normal">· {{ h.crates.length }} containers, {{ freeCrates(h).length }} not on another sale</span></label>
                                            <div class="fpms-input-group">
                                                <input [id]="'cr' + $index" class="fpms-control" [name]="'cr' + $index" [(ngModel)]="crateText[h.id]" placeholder="e.g. 1-10, 15" autocomplete="off" />
                                                <div class="fpms-input-group-append">
                                                    <button type="button" class="fpms-button fpms-button-secondary" (click)="takeAllCrates(h)" [disabled]="!freeCrates(h).length">All {{ freeCrates(h).length }} free containers</button>
                                                </div>
                                            </div>
                                            @if (crateError(h); as e) {
                                                <small class="fpms-help fpms-danger">{{ e }}</small>
                                            } @else if (chosenCrates(h).length) {
                                                <small class="fpms-help fpms-muted">
                                                    {{ chosenCrates(h).length }} {{ chosenCrates(h).length === 1 ? 'container' : 'containers' }} · {{ chosenKg(h) | num: 3 : true }} kg.
                                                    <!-- Only a sale with two lines from one harvest types its kg, so only it can differ. -->
                                                    @if (crateMismatch(h)) {
                                                        <span class="fpms-warning-text">The lines from this harvest total {{ lineKg(h) | num: 3 : true }} kg.</span>
                                                    }
                                                </small>
                                            } @else {
                                                <small class="fpms-help fpms-muted">Type the numbers of the containers this customer took.</small>
                                            }
                                        </div>
                                    }
                                </div>
                            </div>
                        }
                        @if (m.handover === 'boxes') {
                            <fpms-sale-boxes [groups]="m.boxes" [soldKg]="totalKg()" [names]="boxNames()" (changed)="onFormChange()" />
                        }
                        <div class="fpms-panel">
                            <div class="fpms-panel-head"><h3 class="fpms-panel-title">Payment</h3></div>
                            <div class="fpms-panel-body">
                                @if (isNew) {
                                    <!-- DEC-158: the payment as the farm says it: unpaid, part paid or paid, and when. -->
                                    <div class="fpms-field">
                                        <span class="fpms-group-label" id="pst">Payment status <span class="fpms-danger">*</span></span>
                                        <div class="fpms-button-group-toggle" role="radiogroup" aria-labelledby="pst">
                                            @for (o of payOptions; track o.value) {
                                                <button type="button" class="fpms-chip" role="radio" [attr.aria-checked]="m.payStatus === o.value" [attr.aria-pressed]="m.payStatus === o.value" (click)="setPayStatus(o.value)">{{ o.label }}</button>
                                            }
                                        </div>
                                        <!-- A new sale starts with no status, so a payment is never recorded without choosing it. -->
                                        @if (!m.payStatus) {
                                            <small class="fpms-help fpms-muted">Choose Unpaid, Partial or Paid.</small>
                                        }
                                    </div>
                                    <div class="fpms-grid-row">
                                        @if (m.payStatus === 2) {
                                            <div class="fpms-field fpms-col-md-4">
                                                <label for="ppaid">Amount paid (₱) <span class="fpms-danger">*</span></label>
                                                <input id="ppaid" type="number" min="0.01" step="0.01" class="fpms-control" name="paidNow" [(ngModel)]="m.paidNow" required />
                                                @if (partialTooMuch()) { <small class="fpms-help fpms-danger">Less than the {{ total() | php }} total; choose Paid when it is all paid.</small> }
                                            </div>
                                        }
                                        @if (m.payStatus !== 1) {
                                            <div class="fpms-field fpms-col-md-4">
                                                <label for="pdate">Payment date</label>
                                                <input id="pdate" type="date" class="fpms-control" name="paidOn" [(ngModel)]="m.paidOn" [min]="m.saleDate" [max]="today" />
                                                <small class="fpms-help fpms-muted">Empty means the sale date.</small>
                                            </div>
                                            <div class="fpms-field fpms-col-md-4">
                                                <label for="pby">Paid by</label>
                                                <input id="pby" class="fpms-control" name="paidMethod" [(ngModel)]="m.paidMethod" maxlength="50" placeholder="Cash, bank transfer, GCash" />
                                            </div>
                                        }
                                        @if (m.payStatus !== 3) {
                                            <div class="fpms-field fpms-col-md-4">
                                                <label for="pdue">Due date</label>
                                                <input id="pdue" type="date" class="fpms-control" name="dueDate" [(ngModel)]="m.dueDate" [min]="m.saleDate" [max]="dueMax()" />
                                                <small class="fpms-help fpms-muted">Shows Overdue when unpaid after it.</small>
                                            </div>
                                        }
                                    </div>
                                } @else {
                                    <fpms-sale-payment [m]="m" key="pay" [total]="total()" [minDue]="m.saleDate" [showPaidNow]="false"></fpms-sale-payment>
                                }
                            </div>
                        </div>

                        @if (!review) {
                            @if (belowPaid()) {
                                <!-- DEC-243: a corrected total cannot drop below what the customer already paid. -->
                                <div class="fpms-alert fpms-alert-danger fpms-small" role="alert">
                                    <i class="fas fa-exclamation-circle fpms-icon-gap" aria-hidden="true"></i>{{ paidText() }} is already paid, more than the corrected total of {{ total() | php }}. Check the kg and price.
                                </div>
                            }
                            <div class="fpms-form-foot">
                                <button type="submit" class="fpms-button fpms-button-primary fpms-button-large" [disabled]="!f.form.valid || !allLinesValid() || anyOver() || anyCrateError() || partialTooMuch() || !!quick || (isNew && !m.payStatus) || belowPaid()">Review sale</button>
                                <button type="button" class="fpms-button fpms-button-secondary fpms-button-large" (click)="cancel()">Cancel</button>
                                @if (hasPayments() && !belowPaid()) {
                                    <span class="fpms-small fpms-muted">{{ paidText() }} is already paid, so the total cannot go below it.</span>
                                }
                                <fpms-form-hint [form]="f"></fpms-form-hint>
                            </div>
                        } @else {
                            <div class="fpms-panel fpms-panel-outline fpms-panel-primary">
                                <div class="fpms-panel-head"><h3 class="fpms-panel-title">Check before saving</h3></div>
                                <div class="fpms-panel-body">
                                    <!-- DEC-255: the sale's figures, then who and when, then its lines as a table, as on the dispatch receipt. -->
                                    <dl class="fpms-review-figures">
                                        <div><dt>Total amount</dt><dd>{{ total() | php }}</dd></div>
                                        <div><dt>Kg sold</dt><dd>{{ totalKg() | num: 3 : true }} kg</dd></div>
                                        @if (isNew) { <div><dt>Payment</dt><dd>{{ m.payStatus === 3 ? 'Paid in full' : m.payStatus === 2 ? 'Partly paid' : 'Unpaid' }}</dd></div> }
                                    </dl>
                                    <h4 class="fpms-review-group-title">Sale</h4>
                                    <dl class="fpms-review-rows tw:mb-4">
                                        <div><dt>Customer</dt><dd>{{ customerName() }}</dd></div>
                                        <div><dt>Sale date</dt><dd>{{ m.saleDate | farmDate }}</dd></div>
                                        @if (totalChosenCrates() || boxCount()) {
                                            <div><dt>Handed over</dt><dd>{{ totalChosenCrates() ? totalChosenCrates() + (totalChosenCrates() === 1 ? ' container' : ' containers') : '' }}{{ totalChosenCrates() && boxCount() ? ' · ' : '' }}{{ boxCount() ? boxCount() + (boxCount() === 1 ? ' box' : ' boxes') : '' }}</dd></div>
                                        }
                                        @if (isNew && paymentText()) { <div><dt>Paid now</dt><dd>{{ paymentText() }}</dd></div> }
                                        @if (m.dueDate) { <div><dt>Balance due</dt><dd>{{ m.dueDate | farmDate }}</dd></div> }
                                    </dl>
                                    <h4 class="fpms-review-group-title">{{ m.lines.length === 1 ? 'What was sold' : 'What was sold, ' + m.lines.length + ' lines' }}</h4>
                                    <div class="fpms-table-scroll fpms-review-table-wrap tw:mb-3">
                                        <table class="fpms-data-table fpms-table-cards fpms-review-table fpms-no-bottom">
                                            <thead>
                                                <tr>
                                                    <th scope="col">Harvest</th>
                                                    @if (m.handover === 'containers') { <th scope="col">Containers</th> }
                                                    <th scope="col" class="fpms-align-end">Kg</th>
                                                    <th scope="col" class="fpms-align-end">Price</th>
                                                    <th scope="col" class="fpms-align-end">Amount</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                @for (l of m.lines; track $index) {
                                                    @let o = option(l);
                                                    <tr>
                                                        <td>{{ o ? o.pondCode + ' · ' + (o.harvestDate | farmDate) : 'Harvest' }}@if (o?.lotCode) { <div class="fpms-muted fpms-weight-normal">Lot {{ o.lotCode }}</div> }</td>
                                                        @if (m.handover === 'containers') { <td data-label="Containers">{{ crateText[l.harvestId] || '—' }}</td> }
                                                        <td class="fpms-align-end fpms-nowrap" data-label="Kg">{{ (+l.kg || 0) | num: 3 : true }}</td>
                                                        <td class="fpms-align-end fpms-nowrap" data-label="Price">{{ (+l.pricePerKg || 0) | php }}/kg<div class="fpms-muted">{{ l.priceMethod === 2 ? 'Base-' + l.baseGrams : 'Fixed price' }}</div></td>
                                                        <td class="fpms-align-end fpms-nowrap" data-label="Amount">{{ amount(l) | php }}</td>
                                                    </tr>
                                                }
                                            </tbody>
                                            @if (m.lines.length > 1) {
                                                <tfoot>
                                                    <tr>
                                                        <td [attr.colspan]="m.handover === 'containers' ? 2 : 1">Total</td>
                                                        <td class="fpms-align-end fpms-nowrap" data-label="Kg">{{ totalKg() | num: 3 : true }}</td>
                                                        <td></td>
                                                        <td class="fpms-align-end fpms-nowrap" data-label="Amount">{{ total() | php }}</td>
                                                    </tr>
                                                </tfoot>
                                            }
                                        </table>
                                    </div>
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
    customers: any[] = [];
    sellable: any[] = [];
    original: any = null;
    m: any = { lines: [] };
    readonly methods = PRICE_METHODS;
    readonly batchCycle = batchCycle;

    /** DEC-187: a due date is at most 180 days after the sale (the server's limit); later is usually a mistyped year. */
    dueMax(): string | null {
        return this.m?.saleDate ? FarmTime.addDays(this.m.saleDate, 180) : null;
    }

    methodsFor(_l: any): typeof PRICE_METHODS {
        return PRICE_METHODS;
    }
    /** The farm's active Base-[grams] prices (DEC-210); the chosen terms are copied onto each sale line. */
    basePrices: any[] = [];
    /** The harvest the sale sells from (DEC-158); null only while choosing it, or for an older sale from several. */
    harvestId: string | null = null;
    /** The quick-add customer form, while open. */
    quick: any = null;
    readonly quickTypes = [
        { value: 2, label: 'Company' },
        { value: 1, label: 'Individual' },
    ];
    readonly payOptions = [
        { value: 1, label: 'Unpaid' },
        { value: 2, label: 'Partial' },
        { value: 3, label: 'Paid' },
    ];

    /** One row per harvest with kilograms left, newest first, for choosing the harvest. */
    harvestChoices(): any[] {
        const seen = new Map<string, any>();
        for (const o of this.sellable) {
            if (o.harvestAvailableKg > 0 && !seen.has(o.harvestId)) {
                seen.set(o.harvestId, o);
            }
        }
        return [...seen.values()].sort((a, b) => String(b.harvestedAtUtc).localeCompare(String(a.harvestedAtUtc)));
    }

    harvestInfo(): any {
        return this.harvestId ? (this.sellable.find((o) => o.harvestId === this.harvestId) ?? null) : null;
    }

    /** The harvests a sale line may sell from: the sale's own, or every one for an older sale from several harvests. */
    lineOptions(): any[] {
        return this.harvestId ? this.sellable.filter((o) => o.harvestId === this.harvestId) : this.sellable;
    }

    /** The line's harvest picker shows only when there is a choice to make. */
    showLinePicker(): boolean {
        return !this.harvestId || this.lineOptions().length > 1;
    }

    async pickHarvest(id: string): Promise<void> {
        await this.router.navigate([], { relativeTo: this.route, queryParams: { harvestId: id }, queryParamsHandling: 'merge', replaceUrl: true });
        await this.init();
    }

    startQuickAdd(): void {
        this.quick = { name: '', phone: '', customerType: 2, privacyNoticeAcknowledged: false };
    }

    async saveQuickAdd(): Promise<void> {
        const q = this.quick;
        let id: string | undefined;
        const ok = await this.act(async () => {
            id = await this.api.post<string>('Customer', 'Save', {
                id: EMPTY_GUID, name: q.name.trim(), phone: q.phone?.trim() || null, customerType: q.customerType, contactPerson: null, address: null,
                isActive: true, privacyNoticeAcknowledged: q.customerType === 1 && q.privacyNoticeAcknowledged,
            });
            this.customers = (await this.api.get<any[]>('Customer', 'GetLookup')).filter((b) => b.isActive || b.id === this.original?.customerId);
        });
        if (ok && id) {
            this.m.customerId = id;
            this.quick = null;
            this.notifySaved(`Customer ${q.name.trim()} added.`);
        }
    }

    setPayStatus(v: number): void {
        this.review = false;
        this.m.payStatus = v;
        this.m.paidInFull = v === 3;
        if (v !== 2) {
            this.m.paidNow = null;
        }
        if (v === 3) {
            this.m.dueDate = '';
        }
    }

    partialTooMuch(): boolean {
        return this.isNew && this.m.payStatus === 2 && Number(this.m.paidNow) >= this.total() && this.total() > 0;
    }

    /** The payment saved with a new sale, for the review: "₱600,000.00 · Bank transfer · Dec 11, 2026". */
    paymentText(): string {
        const p = this.firstPayment();
        if (!p) {
            return '';
        }
        const peso = '₱' + p.amount.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
        return [peso, p.method, FarmTime.date(p.paidOn)].filter(Boolean).join(' · ');
    }

    payLabel(): string {
        const peso = (n: number) => '₱' + n.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
        return this.m.payStatus === 3 ? 'paid in full' : this.m.payStatus === 2 ? `${peso(Number(this.m.paidNow) || 0)} paid` : 'unpaid';
    }

    /** The payment saved with a new sale, from the payment status (DEC-158). */
    private firstPayment(): { paidOn: string; amount: number; method: string } | null {
        const amount = this.m.payStatus === 3 ? this.total() : this.m.payStatus === 2 ? Number(this.m.paidNow) || 0 : 0;
        if (!(amount > 0)) {
            return null;
        }
        const method = (this.m.paidMethod || '').trim() || (this.m.payStatus === 3 ? 'Cash' : '');
        return { paidOn: this.m.paidOn || this.m.saleDate, amount: Math.round(amount * 100) / 100, method };
    }

    /** True when the agreed price differs from the Base-[grams] price. */
    overridden(l: any): boolean {
        const f = this.formula(l);
        return f !== null && l.pricePerKg !== null && l.pricePerKg !== '' && Math.abs(Number(l.pricePerKg) - f) >= 0.005;
    }

    useFormula(l: any): void {
        this.review = false;
        this.applyFormula(l);
    }

    /** The price terms list (DEC-210): the farm's prices, then these two. Searchable once the farm has many (DEC-241). */
    readonly TERMS_TAIL = [
        { value: 'custom', label: 'Custom for this sale' },
        { value: 'none', label: 'No base price (type the price per kg)' },
    ];
    readonly priceChoice = (s: any): string => 'p:' + s.id;

    /** The customer's terms from their last priced sale (DEC-210), offered first; null when they have none. */
    lastTerms: any = null;
    /** DEC-267: the price chosen on the customer's page, by its id in the farm's prices; null when none. */
    customerPriceId: string | null = null;

    /** "Base-15 · ₱280/kg · +₱10/g" with the farm's label when it has one (DEC-210). */
    termsLabel(t: any): string {
        return priceTermsLabel(t);
    }

    termsComplete(): boolean {
        const t = this.m?.terms ?? {};
        return [t.baseGrams, t.basePricePerKg, t.stepPerG].every((v) => v !== null && v !== '' && v !== undefined && !isNaN(Number(v)));
    }

    usedAbwOf(l: any): number | null {
        return usedAbw(l, this.option(l)?.harvestAbwG ?? null);
    }

    /** Chooses the sale's terms: the customer's last, a farm price, typed for this sale, or none (DEC-210). */
    pickTerms(source: string): void {
        this.review = false;
        const from = source === 'last' ? this.lastTerms : source.startsWith('p:') ? this.basePrices.find((x) => 'p:' + x.id === source) : null;
        if (from) {
            this.m.terms = { baseGrams: from.baseGrams, basePricePerKg: from.basePricePerKg, stepPerG: from.stepPerG };
        }
        this.applyTerms();
    }

    /** A typed change makes the terms this sale's own; the farm's prices are not changed. */
    termsTyped(): void {
        this.review = false;
        this.m.termsSource = 'custom';
        this.applyTerms();
    }

    /** Puts the sale's terms on every line and works out each price; a line with no ABW keeps a typed price. */
    private applyTerms(): void {
        for (const line of this.m.lines ?? []) {
            this.termsOnLine(line);
        }
    }

    private termsOnLine(line: any): void {
        if (this.m.termsSource === 'none' || !this.termsComplete()) {
            line.priceMethod = 1;
            return;
        }
        line.priceMethod = 2;
        line.baseGrams = Number(this.m.terms.baseGrams);
        line.basePricePerKg = Number(this.m.terms.basePricePerKg);
        line.stepPerG = Number(this.m.terms.stepPerG);
        line.priceAbwG = null;
        if (this.formula(line) === null) {
            line.priceMethod = 1;
        } else {
            this.applyFormula(line);
        }
    }

    /** A new sale starts from the customer's chosen price, else their last terms, else the farm's first price (DEC-210, DEC-267). */
    /** The chosen customer's last Base-[grams] terms, offered as "Last used with this customer". */
    private async loadLastTerms(): Promise<void> {
        this.lastTerms = null;
        this.customerPriceId = null;
        if (this.m.customerId) {
            try {
                const t = await this.api.get<any>('Sale', 'GetCustomerPriceTerms', { customerId: this.m.customerId });
                this.lastTerms = t && t.priceMethod === 2 && t.baseGrams != null ? t : null;
                this.customerPriceId = t?.defaultPriceTermsId ?? null;
            } catch {
                this.lastTerms = null;
            }
        }
    }

    private async defaultTerms(): Promise<void> {
        await this.loadLastTerms();
        const first = this.basePrices[0];
        // DEC-267: the customer's chosen price comes first, then the terms last used with them, then the farm's first price.
        const chosen = this.basePrices.find((p) => p.id === this.customerPriceId);
        this.m.termsSource = chosen ? 'p:' + chosen.id : this.lastTerms ? 'last' : first ? 'p:' + first.id : 'none';
        this.m.terms = { baseGrams: null, basePricePerKg: null, stepPerG: null };
        this.pickTerms(this.m.termsSource);
    }

    /** Another customer: their last terms are offered, unless terms were already typed for this sale. */
    async onCustomer(): Promise<void> {
        // DEC-236: boxes are plain boxes; an older sale's named box (perhaps the previous customer's) becomes a plain one.
        if (this.m.customerId !== this.original?.customerId) {
            (this.m.boxes ?? []).forEach((g: any) => (g.containerTypeId = PLAIN_BOX_ID));
        }
        // DEC-226: "Last used with this customer" never offers the previous customer's terms; typed terms are kept.
        if (!this.isNew || this.m.termsSource === 'custom') {
            await this.loadLastTerms();
            if (this.m.termsSource === 'last' && !this.lastTerms) {
                this.m.termsSource = 'custom';
            }
            return;
        }
        await this.defaultTerms();
    }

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
            this.boxNameCache = null;
            const [customers, sellable, settings] = await Promise.all([
                this.api.get<any[]>('Customer', 'GetLookup'),
                this.api.get<any[]>('Sale', 'GetSellableLines', { saleId: this.original?.id }),
                this.api.get<any[]>('Sale', 'GetBaseGramsPrices'),
            ]);
            this.customers = customers.filter((b) => b.isActive || b.id === this.original?.customerId);
            this.basePrices = settings ?? [];
            this.sellable = sellable;
            this.quick = null;
        if (this.original) {
            const o = this.original;
            const ids = new Set<string>((o.lines ?? []).map((l: any) => l.harvestId));
            this.harvestId = ids.size === 1 ? [...ids][0] : null;
            // Preserve legacy customer weights during edits so they remain available to historical amounts and reports.
            this.m = {
                id: o.id, customerId: o.customerId, saleDate: o.saleDate, dueDate: o.dueDate ?? '', paymentTerms: o.paymentTerms ?? '',
                payStatus: 0,
                lines: o.lines.map((l: any) => ({
                    harvestId: l.harvestId, originalHarvestId: l.harvestId, kg: l.kg, customerAcceptedKg: l.customerAcceptedKg, pricePerKg: l.pricePerKg,
                    priceMethod: l.priceMethod ?? 1, basePricePerKg: l.basePricePerKg, baseGrams: l.baseGrams, stepPerG: l.stepPerG, priceAbwG: l.priceAbwG,
                })),
                boxes: (o.boxes ?? []).map((b: any) => ({ containerTypeId: b.containerTypeId ?? PLAIN_BOX_ID, count: b.count, kg: b.kg, auto: false, packed: false })),
            };
            // DEC-210: a saved sale opens with the terms its lines were priced on, as this sale's own.
            const priced = this.m.lines.find((l: any) => l.priceMethod === 2);
            this.m.termsSource = priced ? 'custom' : 'none';
            this.m.terms = priced
                ? { baseGrams: priced.baseGrams, basePricePerKg: priced.basePricePerKg, stepPerG: priced.stepPerG }
                : { baseGrams: null, basePricePerKg: null, stepPerG: null };
        } else {
            this.m = {
                // A customer's page opens Record sale with that customer chosen (DEC-155).
                customerId: this.customers.find((b) => b.id === this.query('customerId'))?.id ?? this.customers[0]?.id ?? '', saleDate: this.today, dueDate: '', paymentTerms: '', paidNow: null, paidMethod: '', paidInFull: true,
                payStatus: 0, paidOn: '',
                lines: [],
                boxes: [],
                clientRequestId: newGuid(),
            };
            const wanted = this.query('harvestId');
            this.harvestId = wanted && this.sellable.some((o) => o.harvestId === wanted && o.harvestAvailableKg > 0) ? wanted : null;
            this.m.lines = this.lineOptions().length ? [this.blankLine(this.lineOptions()[0].harvestId)] : [];
            await this.startFromHarvest(this.harvestId);
            await this.defaultTerms();
            if (!this.customers.length && this.can('Farm.Customers')) {
                this.startQuickAdd();
            }
            // DEC-133: an unsaved sale on this device (connection lost, sign-in ended) comes back, with its request id.
            const draft = FormDrafts.load<any>(this.draftKey);
            this.restoredAt = null;
            if (draft?.data?.m) {
                this.m = { ...this.m, ...draft.data.m };
                this.m.boxes ??= [];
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
            // DEC-234: how the sale was handed over, read from what it holds; a new sale starts on the likely way.
            this.m.handover ??= this.defaultHandover();
            if (this.isNew && !this.restoredAt && this.m.handover === 'containers') {
                this.takeWholeHarvests();
            }
            // A saved sale whose kg does not match what it holds keeps its typed kg; it is never changed just by opening it.
            this.typedKg = false;
            this.typedKg = !this.isNew && this.syncKg(true);
            if (!this.typedKg) {
                this.syncKg();
            }
        } catch (error) {
            console.warn(error);
            this.loadError = true;
        } finally {
            this.loading = false;
        }
    }

    option(l: any): any {
        return this.sellable.find((o) => o.harvestId === l.harvestId);
    }

    /** DEC-224: the line's harvest choices; one already on another line cannot be chosen twice. */
    pickHarvests(l: any): FpmsOption[] {
        return this.lineOptions().map((o) => ({
            value: o.harvestId,
            label: `${FarmTime.date(o.harvestDate)} · ${o.pondCode}${o.lotCode ? ' · lot ' + o.lotCode : ''} (${NUM.transform(o.harvestAvailableKg, 3, true)} kg left)`,
            hint: batchCycle(o.batchCode),
            disabled: this.used(o.harvestId, l) || undefined,
        }));
    }

    used(id: string, self: any): boolean {
        return this.m.lines.some((l: any) => l !== self && l.harvestId === id);
    }

    /** Kg left in the line's harvest, not counting this sale's own kg (they are available again while editing). */
    over(l: any): boolean {
        const o = this.option(l);
        return !!o && Number(l.kg) > o.harvestAvailableKg + 0.0005;
    }

    anyOver(): boolean {
        return this.m.lines.some((l: any) => this.over(l));
    }

    addLine(): void {
        this.review = false;
        const free = this.lineOptions().find((o) => !this.m.lines.some((l: any) => l.harvestId === o.harvestId));
        const line = this.blankLine(free?.harvestId ?? '');
        this.m.lines.push(line);
        this.termsOnLine(line);
        this.loadCrates();
    }

    removeLine(index: number): void {
        this.review = false;
        this.m.lines.splice(index, 1);
    }

    onHarvest(l: any): void {
        this.termsOnLine(l);
        void this.loadCrates().then(() => this.syncKg());
    }

    // ---- How the sale was handed over (DEC-234)

    /** True for a saved sale whose kg did not match its containers or boxes when opened: its kg stays typed. */
    typedKg = false;

    /** Read from what the sale holds: boxes, else containers, else by weight. A new sale starts on the likely way. */
    private defaultHandover(): 'containers' | 'boxes' | 'weight' {
        if (this.original) {
            return this.original.boxes?.length ? 'boxes' : this.original.crates?.length ? 'containers' : 'weight';
        }
        // The harvest's containers go as they are when it has a tally; otherwise the kg is typed.
        return this.crateHarvests().some((h) => this.freeCrates(h).length) ? 'containers' : 'weight';
    }

    handoverOptions(): { value: string; label: string }[] {
        const options: { value: string; label: string }[] = [];
        if (this.crateHarvests().length || this.m.handover === 'containers') {
            options.push({ value: 'containers', label: "In the harvest's containers" });
        }
        // DEC-236: boxes need no setup, so they are always a choice.
        options.push({ value: 'boxes', label: 'In boxes' });
        options.push({ value: 'weight', label: 'By weight only' });
        return options;
    }

    /** Why "In the harvest's containers" or "In boxes" is not offered, so a single choice is not a puzzle. */
    handoverWhyNot(): string[] {
        const why: string[] = [];
        const ids = this.lineHarvestIds();
        const loaded = ids.length > 0 && ids.every((id) => !!this.crateSource[id]);
        if (loaded && !this.crateHarvests().length && this.m.handover !== 'containers') {
            why.push(ids.length === 1
                ? "Not in containers: this harvest was recorded as a total weight, without a container tally."
                : "Not in containers: these harvests were recorded as total weights, without a container tally.");
        }
        return why;
    }

    /** The other way's entries are kept while the form is open (switching back restores them) but are not saved. */
    setHandover(v: 'containers' | 'boxes' | 'weight'): void {
        this.m.handover = v;
        this.typedKg = false;
        if (v === 'containers' && this.isNew) {
            this.takeWholeHarvests();
        }
        this.onFormChange();
    }

    /** Where the line's kg comes from, or null when it is typed. */
    kgSource(l: any): 'containers' | 'boxes' | null {
        if (this.typedKg) {
            return null;
        }
        if (this.m.handover === 'containers') {
            const h = this.crateSource[l.harvestId];
            return h?.crates?.length && this.linesOf(h).length === 1 ? 'containers' : null;
        }
        // Boxes give the kg once some are entered; before that the kg is typed, and Pack the kg sold fills the boxes from it.
        if (this.m.handover === 'boxes' && (this.m.lines ?? []).length === 1 && (this.m.boxes ?? []).some(boxGroupComplete)) {
            return 'boxes';
        }
        return null;
    }

    /** Sets each line's kg from its containers or boxes. With `dryRun`, only says whether any kg would change. */
    private syncKg(dryRun = false): boolean {
        let changed = false;
        for (const l of this.m.lines ?? []) {
            const from = this.kgSource(l);
            if (!from) {
                continue;
            }
            const chosen = from === 'containers' ? this.chosenCrates(this.crateSource[l.harvestId]) : [];
            const kg = from === 'boxes' ? boxesKg(this.m.boxes) : chosen.length ? crateKg(chosen) : null;
            if (kg !== (l.kg === '' || l.kg == null ? null : Number(l.kg))) {
                changed = true;
                if (!dryRun) {
                    l.kg = kg;
                }
            }
        }
        return changed;
    }

    /** A saved sale with both boxes and containers (from before DEC-234) is kept in boxes, as its receipt shows it. */
    legacyBoth(): boolean {
        return !this.isNew && !!this.original?.boxes?.length && !!this.original?.crates?.length && this.m.handover === 'boxes';
    }

    legacyCrateText(): string {
        return formatCrateNos((this.original?.crates ?? []).map((c: any) => c.crateNo));
    }

    // ---- Crates for this customer (DEC-86)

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
                    const h = await this.api.get<any>('Harvest', 'Get', { id });
                    // DEC-235: this sale's containers count for the customer's kg recorded on the sale's page.
                    for (const c of h?.crates ?? []) {
                        if (c.saleId && c.saleId === this.original?.id && c.saleKg != null) {
                            c.kg = c.saleKg;
                        }
                    }
                    this.crateSource[id] = h;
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
                return `Container ${n} is not on this harvest's tally (it has containers 1 to ${h.crates.length}).`;
            }
            if (crate.saleId && crate.saleId !== this.original?.id) {
                return `Container ${n} is already on another sale.`;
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

    /**
     * DEC-231: when the harvest's containers go straight to the customer, a new sale that takes all its kg starts with all its
     * free containers, so the receipt and the customer's tally list them without typing. Only when their kg is the kg sold.
     */
    private takeWholeHarvests(): void {
        for (const h of this.crateHarvests()) {
            const free = this.freeCrates(h);
            if (free.length && !this.crateText[h.id]?.trim() && Math.abs(crateKg(free) - this.lineKg(h)) < 0.001) {
                this.crateText[h.id] = formatCrateNos(free.map((c: any) => c.crateNo));
            }
        }
    }

    takeAllCrates(h: any): void {
        this.crateText[h.id] = formatCrateNos(this.freeCrates(h).map((c: any) => c.crateNo));
        this.onFormChange();
    }

    /**
     * The crates to send: every chosen crate, or null (leave the sale's crates as they are) when a harvest's tally could
     * not be read, so an edit never wipes crates this form could not show.
     */
    private cratesBody(): any[] | null {
        if (!this.can('Farm.Harvests') || this.lineHarvestIds().some((id) => !this.crateSource[id])) {
            return null;
        }
        // DEC-234: one way per sale; a sale in boxes or by weight frees its containers.
        if (this.m.handover !== 'containers') {
            return [];
        }
        return this.crateHarvests().flatMap((h) => this.chosenCrates(h).map((c: any) => ({ harvestId: h.id, crateNo: c.crateNo })));
    }

    /** "Sell this harvest": the kg left in the harvest. */
    private async startFromHarvest(harvestId: string | null): Promise<void> {
        const own = harvestId ? this.sellable.find((o) => o.harvestId === harvestId && o.harvestAvailableKg > 0) : null;
        if (!own) {
            return;
        }
        // DEC-231: a harvest has no customer, so the sale's customer is always chosen here.
        this.m.lines = [{ ...this.blankLine(own.harvestId), kg: own.harvestAvailableKg }];
    }

    private blankLine(harvestId: string): any {
        return {
            harvestId, kg: null, pricePerKg: null, priceMethod: 1,
            basePricePerKg: null, baseGrams: null, stepPerG: null, priceAbwG: null,
        };
    }

    /** The method's price; null until every term is filled (and for Fixed). Matches the server's SaleLine helpers. */
    formula(l: any): number | null {
        return referencePrice(l, usedAbw(l, this.option(l)?.harvestAbwG ?? null));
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
        const kg = (!this.isNew && l.harvestId === l.originalHarvestId ? this.num(l.customerAcceptedKg) : null) ?? (Number(l.kg) || 0);
        return Math.round(kg * (Number(l.pricePerKg) || 0) * 100) / 100;
    }

    hasLegacyCustomerWeights(): boolean {
        return !this.isNew && (this.m.lines ?? []).some((l: any) => l.customerAcceptedKg != null && l.harvestId === l.originalHarvestId);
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

    /** True once a line has kg typed, or there is more than one line, so an empty new sale is not met with errors. */
    linesStarted(): boolean {
        const lines = (this.m.lines ?? []) as any[];
        return lines.length > 1 || lines.some((l) => l.kg !== null && l.kg !== undefined && l.kg !== '');
    }

    invalidLineIndexes(): number[] {
        return (this.m.lines ?? []).map((line: any, index: number) => this.lineErrors(line).length ? index : -1).filter((index: number) => index >= 0);
    }

    lineErrorText(index: number): string {
        const fromContainers = this.m.handover === 'containers' && !!this.crateSource[this.m.lines[index]?.harvestId]?.crates?.length;
        const descriptions: Record<string, string> = {
            harvest: 'choose a harvest',
            kg: fromContainers ? 'type the numbers of the containers this customer took' : 'enter the kg sold, more than 0',
            price: 'enter a price of zero or more',
            belowBaseGrams: 'the ABW is below the base grams; check the ABW or the base grams',
        };
        return this.lineErrors(this.m.lines[index]).map((field) => descriptions[field]).join(', ');
    }

    focusInvalidLine(): void {
        const index = this.invalidLineIndexes()[0];
        if (index == null) {
            return;
        }
        const field = this.lineErrors(this.m.lines[index])[0];
        const input = document.getElementById(({ harvest: 'g', kg: 'k', price: 'p', belowBaseGrams: 'pm' } as Record<string, string>)[field] + index);
        input?.focus();
    }

    totalKg(): number {
        return (this.m.lines ?? []).reduce((s: number, l: any) => s + (Number(l.kg) || 0), 0);
    }

    total(): number {
        return (this.m.lines ?? []).reduce((s: number, l: any) => s + this.amount(l), 0);
    }

    // ---- Boxes handed over (DEC-228)

    /** An older sale's named boxes, so they still show their name (DEC-236). */
    boxNames(): Record<string, string> {
        if (!this.boxNameCache) {
            this.boxNameCache = Object.fromEntries((this.original?.boxes ?? []).filter((b: any) => b.containerTypeId).map((b: any) => [b.containerTypeId, b.containerName]));
        }
        return this.boxNameCache;
    }

    private boxNameCache: Record<string, string> | null = null;

    boxCount(): number {
        return (this.m.boxes ?? []).filter(boxGroupComplete).reduce((s: number, g: any) => s + Number(g.count), 0);
    }

    /** The boxes sent with the sale; a plain box is sent with no container (DEC-236). */
    private boxesBody(): any[] {
        if (this.m.handover !== 'boxes') {
            return [];
        }
        return (this.m.boxes ?? []).filter(boxGroupComplete).map((g: any) => ({ containerTypeId: g.containerTypeId === PLAIN_BOX_ID ? null : g.containerTypeId, count: Number(g.count), kg: Number(g.kg) }));
    }

    customerName(): string {
        return this.customers.find((b) => b.id === this.m.customerId)?.name ?? '';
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
        this.syncKg();
        this.review = false;
        this.keepDraft();
    }

    /** DEC-243: payments on the sale being edited lock its customer and limit its date and total. */
    hasPayments(): boolean {
        return !this.isNew && !!this.original?.payments?.length;
    }

    firstPaymentDate(): string | null {
        const dates = ((this.original?.payments ?? []) as any[]).map((p) => String(p.paidOn)).sort();
        return dates[0] ?? null;
    }

    saleDateMax(): string {
        const first = this.firstPaymentDate();
        return first && first < this.today ? first : this.today;
    }

    paid(): number {
        return ((this.original?.payments ?? []) as any[]).reduce((n, p) => n + (Number(p.amount) || 0), 0);
    }

    paidText(): string {
        return '₱' + this.paid().toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    }

    belowPaid(): boolean {
        return this.hasPayments() && Math.round(this.total() * 100) < Math.round(this.paid() * 100);
    }

    /** Leaves without saving: back to the sale, or for a new sale to where it was started, its draft dropped. */
    cancel(): void {
        if (this.isNew) {
            FormDrafts.clear(this.draftKey);
            void this.router.navigate(this.harvestId ? ['/app/harvests', this.harvestId] : ['/app/sales']);
        } else {
            void this.router.navigate(['/app/sales', this.original?.id]);
        }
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
            rowVersion: this.isNew ? null : this.original?.rowVersion, customerId: this.m.customerId, saleDate: this.m.saleDate, dueDate: this.m.dueDate || null, paymentTerms: this.m.paymentTerms,
            lines: this.m.lines.map((l: any) => ({
                harvestId: l.harvestId, kg: Number(l.kg), customerAcceptedKg: this.original && l.harvestId === l.originalHarvestId ? this.num(l.customerAcceptedKg) : null, pricePerKg: Number(l.pricePerKg),
                ...pricingBody(l),
            })),
            crates: this.cratesBody(),
            boxes: this.boxesBody(),
        };
        const paid = this.isNew ? this.firstPayment() : null;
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
            // DEC-232: a correction returns to its sale. A new sale opens its own page, where its dispatch receipt is
            // printed and its payment recorded, wherever it was added from (DEC-235).
            void this.nav.returnTo(`/app/sales/${sale.id}`);
        }
    }
}
