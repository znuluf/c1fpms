import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { FpmsPage } from '@shared/fpms/fpms-page';
import { FarmTime } from '@shared/fpms/farm-time';
import { FPMS_IMPORTS } from '../shared-imports';

/**
 * Trace report for one batch (DEC-72; PNS/BAFS 338:2022), or for one harvest lot code (DEC-84, /app/reports/trace/lot/:code):
 * the same sheet limited to that harvest, with feed and treatments up to its harvest and only its sales. Trace report for one batch: the fry source and certificates, the feed and chemical lots used,
 * the harvests, and every sale and disposal of that harvest. Read-only. Missing optional data reads "Not recorded".
 */
@Component({
    standalone: true,
    imports: FPMS_IMPORTS,
    template: `
        <fpms-page-header [title]="lotCode ? 'Trace · lot ' + lotCode : t ? 'Trace · ' + t.pondCode + ' · ' + t.cycleCode : 'Trace report'" [subtitle]="t ? 'Batch (pond · cycle) ' + t.pondCode + ' · ' + t.cycleCode + ' · ' + (t.batchStatus | label: L.BatchStatuses) + '.' : ''" [backLink]="back().link" [backLabel]="back().label">
            @if (t?.lotCode) {
                <a class="fpms-button fpms-button-secondary fpms-icon-gap" [routerLink]="['/app/reports/trace', t.batchId]">Whole batch</a>
            }
            @if (t) {
                <button class="fpms-button fpms-button-primary" (click)="print()"><i class="fas fa-print fpms-icon-gap"></i>Print</button>
            }
        </fpms-page-header>
        <section class="fpms-page">
            <div class="fpms-page-inner">
                @if (notFound) {
                    <div class="fpms-alert fpms-alert-warning">
                        No harvest has the lot code <strong class="fpms-monospace">{{ lotCode }}</strong>. Check the code on the crate, receipt or tally sheet,
                        or search for it in <a routerLink="/app/harvests">Harvests</a>.
                    </div>
                } @else if (!t) {
                    <fpms-loading></fpms-loading>
                } @else {
                    <div class="fpms-panel no-print">
                        <div class="fpms-panel-body fpms-space-y-2 fpms-flex fpms-wrap fpms-align-center-items">
                            <span class="fpms-weight-bold fpms-icon-gap">Prepare as</span>
                            <button type="button" class="tr-chip" [attr.aria-pressed]="!customerCopy()" (click)="customerCopy.set(false)">Internal copy</button>
                            <button type="button" class="tr-chip" [attr.aria-pressed]="customerCopy()" (click)="setCustomerCopy()" [disabled]="!customers().length">Customer copy</button>
                            @if (customerCopy()) {
                                <label class="fpms-no-bottom fpms-space-start-3 fpms-small fpms-muted">
                                    Prepared for
                                    <fpms-select class="fpms-inline-block fpms-icon-gap" [compact]="true" ariaLabel="Prepared for" [ngModel]="who()" (ngModelChange)="who.set($event)" [options]="customers() | options: same : { value: same }" />
                                </label>
                            }
                            <div class="fpms-small fpms-muted fpms-width-full fpms-space-top-1">
                                @if (customerCopy()) {
                                    For a customer who asks where their shrimp came from. It shows only their own purchase and leaves out other customers, unsold quantities and the list of missing items.
                                } @else {
                                    The full record, for the farm and for inspectors. Missing items are listed above the sheet.
                                }
                            </div>
                        </div>
                    </div>
                    @if (!customerCopy() && gaps().length) {
                        <!-- What the sheet will print as "Not recorded" (DEC-121): grouped by the sheet's sections, repeats merged, each with where to record it. -->
                        <section class="fpms-panel fpms-gaps no-print" aria-labelledby="gaps-h">
                            <div class="fpms-gaps-head">
                                <i class="fas fa-exclamation-triangle" aria-hidden="true"></i>
                                <div>
                                    <h2 id="gaps-h">{{ gaps().length }} {{ gaps().length === 1 ? 'item' : 'items' }} not recorded</h2>
                                    <p>The sheet prints "Not recorded" in {{ gaps().length === 1 ? 'its place' : 'their place' }}. Record {{ gaps().length === 1 ? 'it' : 'them' }} before a customer or inspector asks.</p>
                                </div>
                            </div>
                            @for (grp of gapGroups(); track grp.section) {
                                <h3 class="fpms-gaps-section">{{ grp.section }}</h3>
                                <ul class="fpms-gaps-list">
                                    @for (g of grp.items; track $index) {
                                        <li>
                                            <div class="fpms-gaps-what">
                                                {{ g.what }}
                                                @if (g.detail) { <div class="fpms-muted">{{ g.detail }}</div> }
                                            </div>
                                            <a class="fpms-button fpms-button-compact fpms-button-outline fpms-nowrap" [routerLink]="g.link">{{ g.action }}<i class="fas fa-arrow-right fpms-icon-gap" aria-hidden="true"></i></a>
                                        </li>
                                    }
                                </ul>
                            }
                        </section>
                    }
                    <article class="fpms-paper fpms-print-doc ts">
                        <div class="fpms-doc-head ts-letterhead">
                            <div><div class="fpms-doc-farm">{{ t.farmName }}</div></div>
                            <div class="fpms-align-end"><div class="fpms-doc-title">TRACE REPORT</div></div>
                        </div>
                        <header class="ts-head">
                            <div>
                                <div class="ts-eyebrow">{{ t.lotCode ? 'Harvest lot' : 'Production batch' }}</div>
                                @if (t.lotCode) {
                                    <h1 class="ts-title">Lot <span class="ts-code">{{ t.lotCode }}</span></h1>
                                    <div class="ts-sub">
                                        @if (t.harvests[0]; as h) { {{ h.harvestType | label: L.HarvestTypes }} harvest on {{ h.harvestedAtUtc | farmDateTime }} · }
                                        Batch (pond · cycle) {{ t.pondCode }} · {{ t.cycleCode }}
                                    </div>
                                    <!-- DEC-252: how the lot code leads to the batch, said in words. -->
                                    <div class="ts-sub">The lot code gives the pond and its harvest number. The pond held one batch on the harvest day, so this lot traces to batch {{ t.pondCode }} · {{ t.cycleCode }} and its fry.</div>
                                } @else {
                                    <h1 class="ts-title">Batch <span class="ts-code">{{ t.pondCode }} · {{ t.cycleCode }}</span></h1>
                                    <div class="ts-sub">Traced by its pond and cycle · {{ t.batchStatus | label: L.BatchStatuses }}</div>
                                }
                                <div class="ts-meta">
                                    BFAR registration @if (t.bfarRegistrationNo) { <b>{{ t.bfarRegistrationNo }}</b> } @else { <span class="ts-missing">not recorded</span> }
                                    <!-- DEC-215: the document types marked "Show on printouts" in Farm settings. -->
                                    @for (d of t.printedDocuments ?? []; track d.name) { · {{ d.name }} <b>{{ d.number }}</b> }
                                    · Generated {{ t.generatedAtUtc | farmDateTime }}@if (customerCopy()) { · Prepared for <b>{{ who() }}</b> }
                                </div>
                            </div>
                        </header>

                        @if (t.lotCode && !customerCopy()) {
                            @if (t.withdrawalNotMetCount) {
                                <div class="ts-status is-bad" role="alert">
                                    <strong>Withdrawal not over at harvest.</strong>
                                    {{ t.withdrawalNotMetCount }} {{ t.withdrawalNotMetCount === 1 ? "treatment's withdrawal period" : "treatments' withdrawal periods" }} ended after {{ t.lotHarvestDate | farmDate }}. Check before this lot is sold for food.
                                </div>
                            } @else if (lastSafeDate()) {
                                <div class="ts-status is-ok"><strong>Withdrawal periods ended.</strong> Every treatment's withdrawal period ended by {{ lastSafeDate() | farmDate }}, before this harvest.</div>
                            } @else {
                                <div class="ts-status is-none">
                                    <strong>No withdrawal period recorded.</strong>
                                    {{ t.treatments.length ? 'No treatment before this harvest has one.' : 'No treatment was recorded before this harvest.' }}
                                </div>
                            }
                        }

                        @if (customerCopy()) {
                            <dl class="ts-figures is-3">
                                <div class="ts-fig"><dt>Supplied</dt><dd>{{ suppliedKg() | num: 1 }} <small>kg to {{ who() }}</small></dd></div>
                                @if (t.lotCode) {
                                    <div class="ts-fig"><dt>Harvested</dt><dd>{{ t.lotHarvestDate | farmDate }}</dd></div>
                                } @else {
                                    <div class="ts-fig"><dt>Harvests</dt><dd>{{ t.harvests.length }}</dd></div>
                                }
                                <div class="ts-fig"><dt>Hatchery</dt><dd>{{ t.frySource?.hatcheryShortCode || t.frySource?.hatcheryName || '—' }}</dd></div>
                            </dl>
                        } @else {
                            <dl class="ts-figures">
                                <div class="ts-fig"><dt>Harvested</dt><dd>{{ t.harvestedKg | num: 1 }} <small>kg</small></dd></div>
                                <div class="ts-fig"><dt>Sold</dt><dd>{{ t.soldKg | num: 1 }} <small>kg · {{ customers().length }} {{ customers().length === 1 ? 'customer' : 'customers' }}</small></dd></div>
                                <div class="ts-fig"><dt>Not sold</dt><dd>{{ t.disposedKg | num: 1 }} <small>kg</small></dd></div>
                                <div class="ts-fig" [class.is-warn]="t.unaccountedKg > 0"><dt>Available to sell</dt><dd>{{ t.unaccountedKg | num: 1 }} <small>kg</small></dd></div>
                            </dl>
                        }

                        <!-- 01 Origin: one step back (PNS/BAFS 338:2022) -->
                        <section class="ts-sec">
                            <h2 class="ts-h"><span class="ts-num">01</span>Origin@if (t.lotCode) { <span class="ts-note">Shared by every lot of batch {{ t.pondCode }} · {{ t.cycleCode }}</span> }</h2>
                            <div class="ts-h2">Fry source</div>
                            @if (t.frySource; as f) {
                                <dl class="ts-kv">
                                    <div><dt>Hatchery</dt><dd>{{ f.hatcheryName }}{{ f.hatcheryShortCode ? ' (' + f.hatcheryShortCode + ')' : '' }}</dd></div>
                                    <div><dt>BFAR accreditation at stocking</dt><dd>@if (f.accreditationAtStocking; as a) { {{ a.certificateNo }}{{ a.expiryDate ? ' · valid to ' + (a.expiryDate | farmDate) : '' }}@if (a.expiredAtStocking) { <span class="ts-flag">Expired before stocking</span> } } @else { <span class="ts-missing">None on record when stocked</span> }</dd></div>
                                    @if (f.farmReference) { <div><dt>Farm reference</dt><dd>{{ f.farmReference }}</dd></div> }
                                    <div><dt>Fry receipt number</dt><dd>{{ f.fryReceiptNo }}</dd></div>
                                    <div><dt>Delivered</dt><dd>{{ f.deliveryDate | farmDate }} · {{ f.plReceived | num: 0 }} PL{{ f.plAgeDays != null ? ' · PL' + f.plAgeDays : '' }}</dd></div>
                                    <div><dt>Fry Source Certificate</dt><dd>@if (f.sfscNo) { {{ f.sfscNo }} } @else { <span class="ts-missing">Not recorded</span><span class="ts-d">Required by BFAR FAO 225-1</span> }</dd></div>
                                </dl>
                            } @else {
                                <p class="ts-missing">Not recorded: no fry delivery is linked to this batch.</p>
                            }
                            <div class="ts-h2">Stocking</div>
                            <dl class="ts-kv">
                                <div><dt>Stocked</dt><dd>@if (t.stocking.stockingDate) { {{ t.stocking.stockingDate | farmDate }} } @else { <span class="ts-missing">Not recorded</span> }{{ t.stocking.plStocked != null ? ' · ' + (t.stocking.plStocked | num: 0) + ' PL' : '' }}{{ t.stocking.deadAtStocking != null ? ' · ' + (t.stocking.deadAtStocking | num: 0) + ' dead' : '' }}</dd></div>
                                <div><dt>Pond {{ t.pondCode }}</dt><dd>{{ t.stocking.pondAreaM2 | num: 0 }} m²{{ t.stocking.constructionType ? ' · ' + (t.stocking.constructionType | label: L.ConstructionTypes) : '' }}{{ t.stocking.farmingSystem ? ' · ' + (t.stocking.farmingSystem | label: L.FarmingSystems) : '' }}</dd></div>
                                <div><dt>Density</dt><dd>{{ t.stocking.densityPerM2 != null ? (t.stocking.densityPerM2 | num: 1) + ' PL/m²' : '—' }}{{ t.stocking.densityFlag ? ' · ' + (t.stocking.densityFlag | label: L.DensityFlags) : '' }}</dd></div>
                            </dl>
                        </section>

                        <!-- 02 Grow-out: what went into the shrimp -->
                        <section class="ts-sec">
                            <h2 class="ts-h"><span class="ts-num">02</span>Grow-out<span class="ts-note">{{ t.lotCode ? 'Feed up to the harvest day, treatments up to the harvest' : "Over the batch's whole life" }}</span></h2>
                            <!-- DEC-201: what went into the pond before the fry, from the preparation round it was stocked from. -->
                            <div class="ts-h2">Pond preparation <span>· before stocking</span></div>
                            @if (t.preparationInputs?.length) {
                                <div class="ts-scroll">
                                    <table class="ts-table">
                                        <colgroup><col style="width: 18%" /><col style="width: 40%" /><col style="width: 24%" /><col style="width: 18%" /></colgroup>
                                        <thead><tr><th>Date</th><th>Product</th><th>Type</th><th class="n">Quantity</th></tr></thead>
                                        <tbody>
                                            @for (x of t.preparationInputs; track $index) {
                                                <tr>
                                                    <td>{{ x.date | farmDate }}@if (x.daysBeforeStocking != null) { <span class="ts-d">{{ x.daysBeforeStocking }} {{ x.daysBeforeStocking === 1 ? 'day' : 'days' }} before stocking</span> }</td>
                                                    <td>
                                                        <span class="ts-strong">{{ x.product }}</span>
                                                        <span class="ts-d">@if (x.lotNumber) { <span class="ts-code">{{ x.lotNumber }}</span> } @else { Lot not recorded } · {{ x.supplier || 'Supplier not recorded' }}</span>
                                                        @if (x.needsReconciliation) { <span class="ts-flag" title="Stock for this lot is flagged for reconciliation">Stock not reconciled</span> }
                                                    </td>
                                                    <td>{{ x.itemType || '—' }}@if (x.note) { <span class="ts-d">{{ x.note }}</span> }</td>
                                                    <td class="n">{{ x.quantity }}</td>
                                                </tr>
                                            }
                                        </tbody>
                                    </table>
                                </div>
                            } @else if (t.preparationEntryCount) {
                                <p class="ts-quiet">The pond's preparation has {{ t.preparationEntryCount }} {{ t.preparationEntryCount === 1 ? 'entry' : 'entries' }} but no pond stock recorded. If lime, chlorine or probiotic was used, add it to the preparation while the batch is open.</p>
                            } @else {
                                <p class="ts-quiet">No preparation recorded.</p>
                            }

                            <div class="ts-h2">Feed <span>· {{ t.feedingSessionsFed }} {{ t.feedingSessionsFed === 1 ? 'feeding' : 'feedings' }} fed{{ t.feedingSessionsNotFed ? ', ' + t.feedingSessionsNotFed + ' not fed' : '' }}</span></div>
                            @if (t.feedLots.length) {
                                <div class="ts-scroll">
                                    <table class="ts-table">
                                        <colgroup><col style="width: 32%" /><col style="width: 28%" /><col style="width: 26%" /><col style="width: 14%" /></colgroup>
                                        <thead><tr><th>Product</th><th>Lot and supplier</th><th>Fed</th><th class="n">Kg</th></tr></thead>
                                        <tbody>
                                            @for (l of t.feedLots; track $index) {
                                                <tr>
                                                    <td><span class="ts-strong">{{ l.product }}</span>@if (l.feedType) { <span class="ts-d">{{ l.feedType }}</span> }</td>
                                                    <td>
                                                        @if (l.lotNumber) { <span class="ts-code">{{ l.lotNumber }}</span> } @else { <span class="ts-missing">Lot not recorded</span> }
                                                        <span class="ts-d">{{ l.supplier || 'Supplier not recorded' }}</span>
                                                        @if (l.needsReconciliation) { <span class="ts-flag" title="Stock for this lot is flagged for reconciliation, so the kg may be unreliable">Stock not reconciled</span> }
                                                    </td>
                                                    <td>@if (l.firstFedOn) { {{ l.firstFedOn | farmDate }}@if (l.lastFedOn && l.lastFedOn !== l.firstFedOn) { <span class="ts-d">to {{ l.lastFedOn | farmDate }}</span> } }</td>
                                                    <td class="n">{{ l.kg | num: 1 }}</td>
                                                </tr>
                                            }
                                        </tbody>
                                        <tfoot><tr><td colspan="3">Total feed</td><td class="n">{{ feedKg() | num: 1 }}</td></tr></tfoot>
                                    </table>
                                </div>
                            } @else {
                                <p class="ts-quiet">No feed recorded.</p>
                            }

                            <div class="ts-h2">Stock applications</div>
                            @if (t.treatments.length) {
                                <div class="ts-scroll">
                                    <table class="ts-table">
                                        @if (t.lotCode) {
                                            <colgroup><col style="width: 14%" /><col style="width: 35%" /><col style="width: 16%" /><col style="width: 22%" /><col style="width: 13%" /></colgroup>
                                        } @else {
                                            <colgroup><col style="width: 15%" /><col style="width: 41%" /><col style="width: 20%" /><col style="width: 24%" /></colgroup>
                                        }
                                        <thead><tr><th>Date</th><th>Product</th><th>Reason</th><th>Withdrawal</th>@if (t.lotCode) { <th>At harvest</th> }</tr></thead>
                                        <tbody>
                                            @for (x of t.treatments; track $index) {
                                                <tr [class.is-bad]="x.withdrawalNotMet">
                                                    <td>{{ x.date | farmDate }}@if (x.endDate) { <span class="ts-d">to {{ x.endDate | farmDate }}</span> }</td>
                                                    <td>
                                                        <span class="ts-strong">{{ x.product || 'No stock drawn' }}</span>
                                                        @if (treatmentSource(x); as src) { <span class="ts-d">{{ src }}</span> }
                                                        @if (treatmentUse(x); as use) { <span class="ts-d">{{ use }}</span> }
                                                        @if (x.needsReconciliation) { <span class="ts-flag" title="Stock for this lot is flagged for reconciliation">Stock not reconciled</span> }
                                                    </td>
                                                    <td>{{ x.reason || '—' }}</td>
                                                    <td>
                                                        @if (x.withdrawalDays != null) { {{ x.withdrawalDays }} {{ x.withdrawalDays === 1 ? 'day' : 'days' }} } @else { <span class="ts-missing">Not recorded</span> }
                                                        @if (x.earliestSafeHarvestDate) { <span class="ts-d">safe from {{ x.earliestSafeHarvestDate | farmDate }}</span> }
                                                    </td>
                                                    @if (t.lotCode) {
                                                        <td>
                                                            @if (x.withdrawalNotMet) { <span class="ts-bad">Not over</span> }
                                                            @else if (x.earliestSafeHarvestDate) { <span class="ts-ok">Ended</span> }
                                                            @else { <span class="ts-quiet">—</span> }
                                                        </td>
                                                    }
                                                </tr>
                                            }
                                        </tbody>
                                    </table>
                                </div>
                            } @else {
                                <p class="ts-quiet">None recorded.</p>
                            }
                        </section>

                        <!-- 03 Harvest -->
                        <section class="ts-sec">
                            <h2 class="ts-h"><span class="ts-num">03</span>Harvest@if (!t.lotCode) { <span class="ts-note">{{ t.harvests.length }} {{ t.harvests.length === 1 ? 'harvest' : 'harvests' }}</span> }</h2>
                            @if (t.lotCode && t.harvests[0]; as h) {
                                <dl class="ts-kv">
                                    <div><dt>Harvested</dt><dd>{{ h.harvestedAtUtc | farmDateTime }} · {{ h.harvestType | label: L.HarvestTypes }}</dd></div>
                                    <div><dt>Total</dt><dd>{{ h.totalKg | num: 1 }} kg</dd></div>
                                    @if (h.finalCount != null) { <div><dt>Final count</dt><dd>{{ h.finalCount | num: 0 }}</dd></div> }
                                </dl>
                            } @else if (t.harvests.length) {
                                <div class="ts-scroll">
                                    <table class="ts-table">
                                        <colgroup><col style="width: 34%" /><col style="width: 46%" /><col style="width: 20%" /></colgroup>
                                        <thead><tr><th>Lot code</th><th>Harvested</th><th class="n">Kg</th></tr></thead>
                                        <tbody>
                                            @for (h of t.harvests; track h.harvestId) {
                                                <tr
                                                    [fpmsRowNavigation]="h.lotCode ? ['/app/reports/trace/lot', h.lotCode] : null"
                                                    [fpmsRowNavigationLabel]="h.lotCode ? 'Open trace report for lot ' + h.lotCode : ''">
                                                    <td>@if (h.lotCode) { <a class="ts-code" [routerLink]="['/app/reports/trace/lot', h.lotCode]">{{ h.lotCode }}</a> } @else { <span class="ts-quiet">—</span> }</td>
                                                    <td>{{ h.harvestedAtUtc | farmDateTime }}<span class="ts-d">{{ h.harvestType | label: L.HarvestTypes }}</span></td>
                                                    <td class="n">{{ h.totalKg | num: 1 }}</td>
                                                </tr>
                                            }
                                        </tbody>
                                        <tfoot><tr><td colspan="3">Total harvested</td><td class="n">{{ t.harvestedKg | num: 1 }}</td></tr></tfoot>
                                    </table>
                                </div>
                            } @else {
                                <p class="ts-quiet">No harvest recorded.</p>
                            }
                        </section>

                        <!-- 04 Where it went: one step forward -->
                        <section class="ts-sec">
                            <h2 class="ts-h"><span class="ts-num">04</span>Where it went</h2>
                            @if (!customerCopy()) {
                                <table class="ts-ledger">
                                    <tbody>
                                        <tr><td>Harvested</td><td class="n">{{ t.harvestedKg | num: 1 }} kg</td></tr>
                                        <tr><td>Sold to {{ customers().length }} {{ customers().length === 1 ? 'customer' : 'customers' }}</td><td class="n">− {{ t.soldKg | num: 1 }} kg</td></tr>
                                        <tr>
                                            <td>Not sold@if (t.disposals.length) { <span class="ts-d">@for (d of t.disposals; track $index; let last = $last) { {{ d.reason | label: L.DisposalReasons }} {{ d.kg | num: 1 }} kg{{ d.note ? ' (' + d.note + ')' : '' }}@if (!last) { · } }</span> }</td>
                                            <td class="n">− {{ t.disposedKg | num: 1 }} kg</td>
                                        </tr>
                                        <tr class="is-total" [class.is-warn]="t.unaccountedKg > 0"><td>Available to sell</td><td class="n">{{ t.unaccountedKg | num: 1 }} kg</td></tr>
                                    </tbody>
                                </table>
                            }
                            <div class="ts-h2">{{ customerCopy() ? 'Supplied to ' + who() : 'Sales by customer' }}</div>
                            @if (salesByCustomer().length) {
                                <div class="ts-scroll">
                                    <table class="ts-table">
                                        <colgroup><col style="width: 46%" /><col style="width: 24%" /><col style="width: 15%" /><col style="width: 15%" /></colgroup>
                                        <thead><tr><th>Dispatch receipt</th><th>Date</th><th class="n">Farm kg</th><th class="n">Customer kg</th></tr></thead>
                                        <tbody>
                                            @for (b of salesByCustomer(); track b.customer) {
                                                @if (!customerCopy()) {
                                                    <tr class="ts-group"><td colspan="4">{{ b.customer }}<small>{{ receiptCount(b.lines) }} {{ receiptCount(b.lines) === 1 ? 'receipt' : 'receipts' }} · {{ b.kg | num: 1 }} kg</small></td></tr>
                                                }
                                                @for (s of b.lines; track $index) {
                                                    <tr [fpmsRowNavigation]="['/app/sales', s.saleId]" [fpmsRowNavigationLabel]="'Open sale ' + s.dispatchReceiptNo">
                                                        <td>
                                                            <a [routerLink]="['/app/sales', s.saleId]">{{ s.dispatchReceiptNo }}</a>
                                                        </td>
                                                        <td>{{ s.saleDate | farmDate }}</td>
                                                        <td class="n">{{ s.kg | num: 1 }}</td>
                                                        <td class="n">
                                                            {{ s.customerAcceptedKg != null ? (s.customerAcceptedKg | num: 1) : '—' }}
                                                            @if (s.customerAcceptedKg != null && s.customerAcceptedKg !== s.kg) {
                                                                <span class="ts-diff" [class.is-warn]="s.customerAcceptedKg < s.kg">{{ s.customerAcceptedKg > s.kg ? '+' : '−' }}{{ abs(s.customerAcceptedKg - s.kg) | num: 1 }} ({{ s.customerAcceptedKg > s.kg ? '+' : '−' }}{{ abs((s.customerAcceptedKg - s.kg) / s.kg) * 100 | num: 1 }}%)</span>
                                                            }
                                                        </td>
                                                    </tr>
                                                }
                                            }
                                        </tbody>
                                    </table>
                                </div>
                            } @else {
                                <p class="ts-quiet">No sale recorded.</p>
                            }
                            @if (customerCopy()) {
                                <p class="ts-quiet fpms-space-top-2 fpms-no-bottom">Other customers, kilograms left to sell or not sold, and internal notes are left out of this copy.</p>
                            }
                        </section>

                        <div class="ts-signoff">
                            @if (customerCopy()) {
                                <div>Released by (farm)</div><div>Date</div><div>Received by ({{ who() }})</div>
                            } @else {
                                <div>Prepared by</div><div>Checked by (Farm Owner)</div><div>Date</div>
                            }
                        </div>
                        <p class="ts-foot">Voided entries are not listed; the activity log keeps them. This sheet reads the farm's records and is not an official certificate.</p>
                    </article>
                }
            </div>
        </section>
    `,
    styles: [
        `
            /* Trace sheet (DEC-72, DEC-84): quiet, typographic layout. Hairlines, one accent, colour only for status. */
            .ts {
                --ts-ink: var(--fpms-text);
                --ts-muted: var(--fpms-muted);
                --ts-line: var(--fpms-line);
                --ts-rule: var(--fpms-line-strong);
                --ts-bad: var(--fpms-error);
                --ts-warn: var(--fpms-warning-text);
                --ts-ok: var(--fpms-success);
                color: var(--ts-ink);
                font-size: 0.9rem;
                line-height: 1.5;
                font-variant-numeric: tabular-nums;
            }
            /* The letterhead shared with the other printed documents; the heavy rule stays under the trace heading below. */
            .ts-letterhead {
                border-bottom-width: 1px;
                margin-bottom: 1rem;
            }
            .ts-eyebrow {
                font-size: var(--fpms-text-xs);
                font-weight: 600;
                letter-spacing: 0.02em;
                color: var(--ts-muted);
            }
            .ts-head {
                display: flex;
                flex-wrap: wrap;
                justify-content: space-between;
                align-items: flex-end;
                gap: 0.75rem 2rem;
                padding-bottom: 1rem;
                border-bottom: 2px solid var(--ts-ink);
            }
            .ts-title {
                font-size: 1.75rem;
                font-weight: 600;
                line-height: 1.15;
                margin: 0.15rem 0 0.35rem;
                letter-spacing: -0.01em;
            }
            .ts-code {
                white-space: nowrap;
                font-family: var(--fpms-mono, ui-monospace, 'SFMono-Regular', Menlo, Consolas, monospace);
                font-weight: 600;
                letter-spacing: 0;
            }
            .ts-sub {
                color: var(--ts-muted);
            }
            .ts-meta {
                margin-top: 0.15rem;
                font-size: 0.8rem;
                color: var(--ts-muted);
            }
            .ts-meta b {
                font-weight: 600;
                color: var(--ts-ink);
            }

            /* One sentence that answers the food-safety question. */
            .ts-status {
                margin: 1rem 0 0;
                padding: 0.6rem 0.85rem;
                border-left: 3px solid var(--ts-ok);
                background: var(--fpms-success-50);
            }
            .ts-status.is-bad {
                border-left-color: var(--ts-bad);
                background: var(--fpms-error-50);
            }
            .ts-status.is-none {
                border-left-color: var(--ts-rule);
                background: transparent;
            }
            .ts-status strong {
                margin-right: 0.4rem;
            }
            .ts-status.is-bad strong {
                color: var(--ts-bad);
            }
            .ts-status.is-ok strong {
                color: var(--ts-ok);
            }

            /* Key figures: no boxes, hairline separators. */
            .ts-figures {
                display: grid;
                grid-template-columns: repeat(4, minmax(0, 1fr));
                margin: 1.25rem 0 0;
                border-bottom: 1px solid var(--ts-line);
                padding-bottom: 1rem;
            }
            .ts-figures.is-3 {
                grid-template-columns: repeat(3, minmax(0, 1fr));
            }
            .ts-fig {
                padding: 0 1rem;
                border-left: 1px solid var(--ts-line);
            }
            .ts-fig:first-child {
                padding-left: 0;
                border-left: 0;
            }
            .ts-fig dt {
                font-size: var(--fpms-text-xs);
                font-weight: 600;
                letter-spacing: 0.02em;
                color: var(--ts-muted);
            }
            .ts-fig dd {
                margin: 0.1rem 0 0;
                font-size: 1.35rem;
                font-weight: 600;
                line-height: 1.2;
            }
            .ts-fig dd small {
                font-size: 0.8rem;
                font-weight: 400;
                color: var(--ts-muted);
            }
            .ts-fig.is-warn dd {
                color: var(--ts-warn);
            }

            /* Sections */
            .ts-sec {
                margin-top: 2rem;
            }
            .ts-h {
                display: flex;
                align-items: baseline;
                gap: 0.75rem;
                margin: 0 0 0.75rem;
                padding-bottom: 0.4rem;
                border-bottom: 1px solid var(--ts-rule);
                font-size: 1rem;
                font-weight: 600;
                break-after: avoid;
            }
            .ts-h .ts-num {
                font-size: 0.75rem;
                color: var(--ts-muted);
                font-weight: 600;
                letter-spacing: 0.06em;
            }
            .ts-h {
                flex-wrap: wrap;
            }
            .ts-h .ts-note {
                margin-left: auto;
                font-size: 0.8rem;
                font-weight: 400;
                color: var(--ts-muted);
                text-align: right;
            }
            .ts-h2 {
                margin: 1.25rem 0 0.35rem;
                font-size: var(--fpms-text-xs);
                font-weight: 600;
                letter-spacing: 0.02em;
                color: var(--ts-muted);
                break-after: avoid;
            }
            .ts-h2 span {
                text-transform: none;
                letter-spacing: 0;
                font-weight: 400;
            }

            /* Label / value lists */
            .ts-kv {
                display: grid;
                grid-template-columns: repeat(2, minmax(0, 1fr));
                gap: 0 2.5rem;
                margin: 0;
            }
            .ts-kv > div {
                display: grid;
                grid-template-columns: 9rem minmax(0, 1fr);
                gap: 0.75rem;
                padding: 0.4rem 0;
                border-bottom: 1px solid var(--ts-line);
                break-inside: avoid;
            }
            .ts-kv dt {
                font-size: var(--fpms-text-label);
                font-weight: 400;
                color: var(--ts-muted);
            }
            .ts-kv dd {
                margin: 0;
            }

            .ts-scroll {
                overflow-x: auto;
            }
            .ts-scroll > .ts-table {
                min-width: 40rem;
            }

            /* Tables: a tinted header band, roomy rows, hairlines between them, numbers right-aligned. */
            .ts-table {
                width: 100%;
                border-collapse: collapse;
                table-layout: fixed;
                margin: 0;
            }
            .ts-table th {
                font-size: var(--fpms-text-xs);
                font-weight: 600;
                letter-spacing: 0.02em;
                color: var(--ts-ink);
                text-align: left;
                padding: 0.45rem 0.75rem;
                background: var(--fpms-ground-muted);
                border-bottom: 1px solid var(--ts-rule);
                white-space: nowrap;
            }
            .ts-table td {
                padding: 0.65rem 0.75rem;
                border-bottom: 1px solid var(--ts-line);
                vertical-align: top;
                overflow-wrap: anywhere;
            }
            .ts-table tr {
                break-inside: avoid;
            }
            .ts-table tbody tr:hover td {
                background: var(--fpms-ground-muted);
            }
            .ts-table .n {
                text-align: right;
                white-space: nowrap;
            }
            .ts-table td.n {
                font-weight: 500;
            }
            .ts-table tfoot td {
                font-weight: 600;
                border-bottom: 0;
                border-top: 2px solid var(--ts-ink);
            }
            .ts-table .ts-group td {
                padding: 0.55rem 0.75rem 0.4rem;
                font-weight: 600;
                background: transparent;
                border-bottom: 1px solid var(--ts-rule);
            }
            .ts-table .ts-group + tr td,
            .ts-table tbody tr:first-child td {
                border-top: 0;
            }
            .ts-table .ts-group td small {
                font-weight: 400;
                color: var(--ts-muted);
                margin-left: 0.4rem;
            }
            .ts-table tbody .ts-group:not(:first-child) td {
                padding-top: 1.1rem;
            }
            .ts-table tr.is-bad td {
                background: var(--fpms-error-50);
            }
            .ts-table tr.is-bad td:first-child {
                box-shadow: inset 3px 0 0 var(--ts-bad);
            }
            .ts-table .ts-strong {
                font-weight: 600;
            }
            .ts-diff {
                display: block;
                font-size: 0.75rem;
                font-weight: 400;
                color: var(--ts-muted);
            }
            .ts-diff.is-warn {
                color: var(--ts-warn);
            }
            .ts-d {
                display: block;
                font-size: 0.8rem;
                color: var(--ts-muted);
            }
            .ts-nowrap {
                white-space: nowrap;
            }
            .ts-missing {
                color: var(--ts-warn);
            }
            .ts-flag {
                display: block;
                font-size: 0.75rem;
                color: var(--ts-warn);
                white-space: nowrap;
            }
            .ts-bad {
                color: var(--ts-bad);
                font-weight: 600;
            }
            .ts-ok {
                color: var(--ts-ok);
            }
            .ts-quiet {
                color: var(--ts-muted);
            }

            /* Where it went: an account of the kilos. */
            .ts-ledger {
                width: 100%;
                max-width: 26rem;
                border-collapse: collapse;
                margin-bottom: 0.5rem;
            }
            .ts-ledger td {
                padding: 0.3rem 0;
                border-bottom: 1px solid var(--ts-line);
            }
            .ts-ledger td.n {
                text-align: right;
                white-space: nowrap;
            }
            .ts-ledger tr.is-total td {
                font-weight: 600;
                border-top: 1px solid var(--ts-ink);
                border-bottom: 0;
            }
            .ts-ledger tr.is-warn td {
                color: var(--ts-warn);
                font-weight: 600;
            }
            .ts-ledger .ts-d {
                padding-left: 1rem;
            }

            .ts-signoff {
                display: none;
            }
            .ts-foot {
                margin: 2rem 0 0;
                padding-top: 0.6rem;
                border-top: 1px solid var(--ts-line);
                font-size: 0.75rem;
                color: var(--ts-muted);
            }

            @media (max-width: 640px) {
                .ts-title {
                    font-size: 1.4rem;
                }
                .ts-h .ts-note {
                    margin-left: 0;
                    width: 100%;
                    text-align: left;
                }
                .ts-figures,
                .ts-figures.is-3 {
                    grid-template-columns: repeat(2, minmax(0, 1fr));
                    row-gap: 0.75rem;
                }
                .ts-fig:nth-child(3) {
                    padding-left: 0;
                    border-left: 0;
                }
                .ts-kv {
                    grid-template-columns: 1fr;
                }
                .ts-kv > div {
                    grid-template-columns: 8.5rem minmax(0, 1fr);
                }
            }

            @media print {
                .ts-scroll {
                    overflow: visible;
                }
                .ts-scroll > .ts-table {
                    min-width: 0;
                }
                .ts {
                    font-size: 9pt;
                    color: var(--fpms-text);
                    -webkit-print-color-adjust: exact;
                    print-color-adjust: exact;
                }
                .ts-title {
                    font-size: 18pt;
                }
                .ts-fig dd {
                    font-size: 13pt;
                }
                .ts-sec {
                    margin-top: 14pt;
                }
                .ts-h {
                    font-size: 10.5pt;
                }
                .ts-table td {
                    padding: 3.5pt 5pt;
                }
                .ts-table th {
                    padding: 3pt 5pt;
                    font-size: 6.5pt;
                }
                .ts-table thead {
                    display: table-header-group;
                }
                .ts-table tfoot {
                    display: table-row-group;
                }
                .ts-kv > div {
                    padding: 2.5pt 0;
                }
                .ts-d {
                    font-size: 7.5pt;
                    color: var(--fpms-muted);
                }
                .ts-fig dt,
                .ts-h2,
                .ts-eyebrow,
                .ts-kv dt {
                    color: var(--fpms-muted);
                }
                .ts-signoff {
                    display: grid;
                    grid-template-columns: repeat(3, 1fr);
                    gap: 0 14pt;
                    margin-top: 40pt;
                    font-size: 8pt;
                    break-inside: avoid;
                }
                .ts-signoff div {
                    border-top: 1px solid var(--fpms-text);
                    padding-top: 3pt;
                    text-align: center;
                }
            }
            .tr-chip {
                min-height: 36px;
                padding: 0 0.9rem;
                margin-right: 0.4rem;
                border-radius: 18px;
                border: 1px solid var(--fpms-line-strong);
                background: var(--fpms-ground-muted);
                color: var(--fpms-text);
                transition: background-color var(--fpms-motion) var(--fpms-ease), border-color var(--fpms-motion) var(--fpms-ease), color var(--fpms-motion) var(--fpms-ease);
                font-size: 0.9rem;
                cursor: pointer;
            }

            .tr-chip:hover,
            .tr-chip:focus-visible {
                background: var(--fpms-tide-50);
                border-color: var(--fpms-primary);
                color: var(--fpms-primary-dark);
            }
            .tr-chip:focus-visible {
                outline: 2px solid var(--fpms-primary);
                outline-offset: 2px;
            }            .tr-chip[aria-pressed='true'] {
                background: var(--fpms-primary);
                border-color: var(--fpms-primary);
                color: var(--fpms-surface);
            }
        `,
    ],
})
export class TraceReportComponent extends FpmsPage implements OnInit {
    /** DEC-224: the customer names are their own values. */
    readonly same = (b: string): string => b;
    t: any = null;
    batchId = '';
    /** Set for a lot trace (DEC-84). */
    lotCode = '';
    notFound = false;
    /** Where the sheet was opened from (?from=sales|harvests|reports); the page then belongs to that section. */
    readonly from = this.query('from');

    back(): { link: any; label: string } {
        if (this.from === 'sales') return { link: '/app/sales', label: 'Sales' };
        if (this.from === 'harvests') return { link: '/app/harvests', label: 'Harvests' };
        if (this.from === 'reports') return { link: '/app/reports', label: 'Reports' };
        const batch = this.batchId || this.t?.batchId;
        return batch ? { link: ['/app/production/batches', batch], label: 'Batch' } : { link: '/app/reports', label: 'Reports' };
    }
    private readonly tick = signal(0);
    customerCopy = signal(false);
    who = signal('');

    /** The customers that bought from this batch, for the "Prepared for" choice. */
    customers = computed<string[]>(() => {
        this.tick();
        return Array.from(new Set<string>((this.t?.sales ?? []).map((s: any) => s.customerName))).sort();
    });

    /** Sales shown on the sheet: all of them, or only the chosen customer's in a customer copy. */
    visibleSales = computed<any[]>(() => {
        this.tick();
        const all: any[] = this.t?.sales ?? [];
        return this.customerCopy() ? all.filter((s) => s.customerName === this.who()) : all;
    });

    suppliedKg = computed(() => {
        this.tick();
        return this.visibleSales().reduce((n, s) => n + (s.customerAcceptedKg ?? s.kg), 0);
    });

    /** Total kg of feed listed. */
    feedKg = computed(() => {
        this.tick();
        return (this.t?.feedLots ?? []).reduce((n: number, l: any) => n + (l.kg || 0), 0);
    });

    /** The visible sales grouped by customer, with each customer's farm kg. */
    salesByCustomer = computed<{ customer: string; kg: number; lines: any[] }[]>(() => {
        this.tick();
        const by = new Map<string, { customer: string; kg: number; lines: any[] }>();
        for (const s of this.visibleSales()) {
            const g = by.get(s.customerName) ?? { customer: s.customerName, kg: 0, lines: [] };
            g.kg += s.kg;
            g.lines.push(s);
            by.set(s.customerName, g);
        }
        return Array.from(by.values());
    });

    /** A treatment's lot and supplier, as one quiet line. */
    treatmentSource(x: any): string {
        return [x.lotNumber ? 'Lot ' + x.lotNumber : '', x.supplier].filter((v) => !!v).join(' · ');
    }

    /** How much was used and how: quantity, dose and method, prescription. */
    treatmentUse(x: any): string {
        const dose = [x.dosage != null ? `${x.dosage} ${x.dosageUnit || ''}`.trim() : '', x.method].filter((v) => !!v).join(', ');
        return [x.quantity, dose, x.prescriptionRef ? 'Rx ' + x.prescriptionRef : ''].filter((v) => !!v).join(' · ');
    }

    /** Distinct dispatch receipts among a customer's sale lines. */
    receiptCount(lines: any[]): number {
        return new Set(lines.map((l) => l.saleId)).size;
    }

    abs(n: number): number {
        return Math.abs(n);
    }

    /** Lot sheet: the latest earliest-safe-harvest date among the treatments before the harvest, if any has a withdrawal period. */
    lastSafeDate = computed<string | null>(() => {
        this.tick();
        const dates: string[] = (this.t?.treatments ?? []).map((x: any) => x.earliestSafeHarvestDate).filter((d: string | null) => !!d);
        return dates.length ? dates.sort()[dates.length - 1] : null;
    });

    /** Things the sheet prints as "Not recorded", each with the place to record it. */
    gaps = computed<{ what: string; where: string; action: string; link: any[]; when?: string }[]>(() => {
        this.tick();
        const t = this.t;
        if (!t) {
            return [];
        }
        const out: { what: string; where: string; action: string; link: any[]; when?: string }[] = [];
        const f = t.frySource;
        const delivery = f ? ['/app/resources/fry-deliveries', f.deliveryId] : ['/app/resources/fry-deliveries'];
        if (f) {
            // PL health certificates are no longer recorded (field review, DEC-156), so their absence is not a gap.
            if (!f.sfscNo) out.push({ what: 'Shrimp Fry Source Certificate number', where: 'Origin · ' + f.fryReceiptNo, action: 'Open fry delivery', link: delivery });
            // DEC-209: the accreditation linked at stocking, not today's: a lot traces to the paper that applied then.
            if (!f.accreditationAtStocking) out.push({ what: 'Hatchery BFAR accreditation on the stocking day', where: 'Origin · ' + f.hatcheryName, action: 'Open hatcheries', link: ['/app/resources/hatcheries'] });
            else if (f.accreditationAtStocking.expiredAtStocking) out.push({ what: 'Hatchery BFAR accreditation was expired at stocking', where: 'Origin · ' + f.hatcheryName, action: 'Open hatcheries', link: ['/app/resources/hatcheries'] });
        }
        // DEC-215: the number comes from the farm's documents, so the fix is there.
        if (!t.bfarRegistrationNo) out.push({ what: 'Farm BFAR registration number', where: 'Documents', action: 'Open documents', link: ['/app/farm/documents'] });
        for (const l of t.feedLots ?? []) {
            if (!l.lotNumber) out.push({ what: `Lot number for ${l.product}`, where: 'Grow-out · feed', action: 'Open inventory', link: ['/app/inventory'] });
        }
        for (const x of t.treatments ?? []) {
            if (x.withdrawalDays == null) out.push({ what: `Withdrawal period for ${x.product || 'a treatment'}`, where: 'Grow-out · stock applications', action: 'Open inventory', link: ['/app/inventory'], when: x.date });
        }
        return out;
    });

    /**
     * The gaps by section of the sheet (Origin, Farm, Grow-out, Where it went), with the same item for several records
     * on one line: "4 treatments: Nov 2, Nov 5, Nov 9, Nov 12" (DEC-121).
     */
    gapGroups = computed(() => {
        const sections = new Map<string, { what: string; detail: string; action: string; link: any[]; whens: string[]; count: number; part: string }[]>();
        for (const g of this.gaps()) {
            const [section, ...rest] = g.where.split(' · ');
            const part = rest.join(' · ');
            const items = sections.get(section) ?? [];
            const same = items.find((i) => i.what === g.what && i.action === g.action && i.part === part);
            if (same) {
                same.count++;
                if (g.when) same.whens.push(g.when);
            } else {
                items.push({ what: g.what, detail: '', action: g.action, link: g.link, whens: g.when ? [g.when] : [], count: 1, part });
            }
            sections.set(section, items);
        }
        const order = ['Origin', 'Farm profile', 'Grow-out', 'Where it went'];
        return [...sections.entries()]
            .sort((a, b) => (order.indexOf(a[0]) + 99) % 99 - (order.indexOf(b[0]) + 99) % 99)
            .map(([section, items]) => ({
                section: section === 'Farm profile' ? 'Farm' : section,
                items: items.map((i) => {
                    const dates = [...new Set(i.whens)].sort().map((d) => FarmTime.date(String(d).substring(0, 10)));
                    const records = i.count > 1 ? `${i.count} records` : '';
                    const when = dates.length ? (dates.length > 4 ? dates.slice(0, 4).join(', ') + ' and more' : dates.join(', ')) : '';
                    return { ...i, detail: [i.part && i.part !== i.what ? i.part : '', records + (records && when ? ': ' : '') + when].filter(Boolean).join(' · ') };
                }),
            }));
    });


    setCustomerCopy(): void {
        if (!this.who() || !this.customers().includes(this.who())) {
            this.who.set(this.customers()[0] ?? '');
        }
        this.customerCopy.set(true);
    }

    /** A4 page with a footer naming the sheet and the page count (Chrome and Edge print margin boxes). */
    private readonly pageStyle = (() => {
        const el = document.createElement('style');
        el.id = 'fpms-trace-page';
        document.head.appendChild(el);
        inject(DestroyRef).onDestroy(() => el.remove());
        return el;
    })();

    private setPageFooter(): void {
        const t = this.t;
        const quote = (v: string) => '"' + (v ?? '').replace(/["\\]/g, '').replace(/\s+/g, ' ') + '"';
        const name = !t ? 'Trace report' : t.lotCode ? `${t.farmName} · Trace report, lot ${t.lotCode}` : `${t.farmName} · Trace report, batch ${t.batchCode}`;
        this.pageStyle.textContent =
            `@page { size: A4; margin: 14mm 12mm 16mm 12mm; ` +
            `@bottom-left { content: ${quote(name)}; font-size: 8pt; color: var(--print-muted); } ` +
            `@bottom-right { content: "Page " counter(page) " of " counter(pages); font-size: 8pt; color: var(--print-muted); } }`;
    }

    ngOnInit(): void {
        this.route.paramMap.subscribe(() => this.init());
    }

    async init(): Promise<void> {
        this.lotCode = this.param('code') ?? '';
        this.batchId = this.lotCode ? '' : (this.param('id') ?? '');
        this.t = null;
        this.notFound = false;
        this.t = this.lotCode
            ? await this.run(() => this.api.get<any>('Trace', 'GetLotTrace', { lotCode: this.lotCode }))
            : await this.run(() => this.api.get<any>('Trace', 'GetBatchTrace', { batchId: this.batchId }));
        this.notFound = !!this.lotCode && !this.t;
        this.customerCopy.set(false);
        this.who.set('');
        this.tick.update((n) => n + 1);
        this.setPageFooter();
        this.setPageTitle(this.lotCode ? `Trace lot ${this.lotCode}` : this.t ? `Trace ${this.t.batchCode}` : null);
    }
}
