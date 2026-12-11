import { Component, OnInit } from '@angular/core';
import { FpmsPage } from '@shared/fpms/fpms-page';
import { batchCycle, pondSystemWarning } from '@shared/fpms/labels';
import * as L from '@shared/fpms/labels';
import { FarmTime, newGuid } from '@shared/fpms/farm-time';
import { FormDrafts } from '@shared/fpms/drafts';
import { FPMS_IMPORTS } from '../shared-imports';

/** Pond detail: Table 3 master data (Ref 4.1), status and history (Ref 4.2). */
@Component({
    standalone: true,
    imports: FPMS_IMPORTS,
    template: `
        <fpms-page-header [narrow]="true" [title]="isNew ? 'New pond' : 'Pond ' + (pond?.pondCode ?? '')" [subtitle]="isNew ? 'Add a grow-out pond to this farm. The code and name are made from the name prefix (or the construction type) and number.' : (pond ? pond.name + ' · ' + (pond.farmingSystem | label: L.FarmingSystems) : '')" backLink="/app/ponds" backLabel="Ponds">
            @if (pond && !isNew) {
                @if (pond.lotNumber != null) {
                    <span class="tw:inline-flex tw:items-center tw:rounded-sm tw:bg-gray-tint tw:px-2 tw:py-1 tw:font-mono tw:text-xs tw:font-semibold tw:text-ink-2" title="Pond lot number used as PP in harvest lot codes">Lot {{ lotNo(pond.lotNumber) }}</span>
                }
                <fpms-badge [text]="pond.status | label: L.PondDisplayStatuses"></fpms-badge>
            }
        </fpms-page-header>
        <section class="fpms-page">
            <div class="fpms-page-inner fpms-narrow">
                @if (!pond) {
                    <fpms-loading></fpms-loading>
                } @else if (isNew) {
                    <ng-container *ngTemplateOutlet="formTpl"></ng-container>
                } @else {
                    <!-- Summary band (DEC-99): the pond's size and what is in it, then any notices. -->
                    <section class="fpms-summary" aria-label="Summary">
                        <dl class="fpms-figures">
                            <div class="fpms-figure"><dt class="l">Area</dt><dd class="v">{{ pond.areaM2 | num: 0 }}<span class="u">m²</span></dd></div>
                            <div class="fpms-figure"><dt class="l">Maximum depth</dt><dd class="v">{{ pond.maxDepthM | num: 2 }}<span class="u">m</span></dd></div>
                            <div class="fpms-figure"><dt class="l">Construction</dt><dd class="v">{{ pond.constructionType | label: L.ConstructionTypes }}</dd></div>
                            <div class="fpms-figure" [class.warn]="pond.preparationWarning">
                                @if (pond.currentBatchId) {
                                    <dt class="l">Open batch</dt>
                                    <dd class="v"><a [routerLink]="['/app/production/batches', pond.currentBatchId]">{{ batchCycle(pond.currentBatchCode) }}</a></dd>
                                    <dd class="s">Cycle stocked in this pond</dd>
                                } @else if (pond.preparedDaysAgo != null) {
                                    <dt class="l">Ready to stock</dt>
                                    <dd class="v">Prepared</dd>
                                    <dd class="s">{{ pond.preparedDaysAgo === 0 ? 'today' : pond.preparedDaysAgo + ' days ago' }}</dd>
                                } @else {
                                    <dt class="l">Open batch</dt>
                                    <dd class="v">None</dd>
                                    <dd class="s">{{ pond.status | label: L.PondDisplayStatuses }}</dd>
                                }
                            </div>
                        </dl>
                        @if (pond.preparationWarning || pond.isArchived || pond.isReserved || systemWarning) {
                            <ul class="fpms-notices">
                                @if (pond.preparationWarning) {
                                    <li class="warn" role="status"><i class="fas fa-exclamation-triangle" aria-hidden="true"></i><span>{{ pond.preparationWarning }}</span></li>
                                }
                                @if (pond.isReserved) {
                                    <li role="status"><i class="fas fa-calendar-check" aria-hidden="true"></i><span>This pond is reserved for fry delivery <strong>{{ pond.reservedByDelivery }}</strong>. Its physical status remains {{ pond.status | label: L.PondDisplayStatuses }}.</span></li>
                                }
                                @if (pond.isArchived) {
                                    <li role="status">
                                        <i class="fas fa-archive" aria-hidden="true"></i>
                                        <span class="fpms-margin-auto-end">This pond is archived. It is hidden from the pond list and cannot be edited, prepared or stocked.</span>
                                        @if (canManage) {
                                            <button type="button" class="fpms-button fpms-button-compact fpms-button-secondary" [disabled]="busy()" (click)="restore()"><i class="fas fa-undo fpms-icon-gap" aria-hidden="true"></i>Restore pond</button>
                                        }
                                    </li>
                                }
                                @if (systemWarning) {
                                    <li class="warn" role="status"><i class="fas fa-exclamation-triangle" aria-hidden="true"></i><span>{{ systemWarning }}</span></li>
                                }
                            </ul>
                        }
                    </section>

                    <div class="fpms-tabs no-print" role="tablist" aria-label="Pond pages">
                        @for (x of tabs; track x.id) {
                            <button type="button" role="tab" [attr.aria-selected]="tab === x.id" (click)="setTab(x.id)">{{ x.label }}{{ x.count != null ? ' (' + x.count + ')' : '' }}</button>
                        }
                    </div>

                    @if (tab === 'overview') {
                        <div class="fpms-grid-row">
                            <div class="fpms-col-lg-7">
                                <!-- DEC-203: a short preparation summary; the work itself is on the Preparation tab. -->
                                <section class="fpms-panel" aria-labelledby="ov-prep-h">
                                    <div class="fpms-panel-head">
                                        <h3 id="ov-prep-h" class="fpms-panel-title"><i class="fas fa-broom" aria-hidden="true"></i>Preparation</h3>
                                        <div class="fpms-panel-tools">
                                            <button type="button" class="fpms-button fpms-button-compact fpms-button-outline" (click)="setTab('preparation')">{{ pond.canAddPreparationEntry && !pond.openRound ? 'Start preparation' : 'Open preparation' }}</button>
                                        </div>
                                    </div>
                                    <div class="fpms-panel-body">
                                        @if (pond.openRound; as r) {
                                            <p class="fpms-space-bottom-2">
                                                <fpms-badge [text]="r.preparedAtUtc ? 'Prepared' : 'In progress'" tone="info"></fpms-badge>
                                                Started {{ r.startedAtUtc | farmDate }} · {{ r.entries.length }} {{ r.entries.length === 1 ? 'entry' : 'entries' }} · pond stock {{ r.stockCost | php }}
                                            </p>
                                            @if (latestEntry(r); as e) {
                                                <p class="fpms-small fpms-muted fpms-no-bottom">Latest: {{ e.observedAtUtc | farmDate }} · {{ entryTitle(e) }}</p>
                                            }
                                        } @else {
                                            <p class="fpms-no-bottom fpms-muted">{{ prepStateText() }}</p>
                                        }
                                    </div>
                                </section>
                            </div>
                            <div class="fpms-col-lg-5">
                                <div class="fpms-panel">
                                    <div class="fpms-panel-head"><h3 class="fpms-panel-title"><i class="fas fa-flag" aria-hidden="true"></i>Status</h3></div>
                                    <div class="fpms-panel-body">
                                        <p class="fpms-space-bottom-3">
                                            Shown as <fpms-badge [text]="pond.status | label: L.PondDisplayStatuses"></fpms-badge>
                                            {{ pond.currentBatchId ? 'while its batch is open.' : '' }}
                                        </p>
                                        @if (canManage && !pond.isArchived) {
                                            <details class="fpms-fold" [open]="newStatus !== pond.manualStatus">
                                            <summary>Change status <span class="fpms-fold-hint">set it by hand, with a note</span></summary>
                                            <div class="fpms-field fpms-space-bottom-2">
                                                <label for="ms">Manual status</label>
                                                <select id="ms" class="fpms-control" [(ngModel)]="newStatus">
                                                    @for (o of Options.pondManualStatus; track o.value) {
                                                        <option [ngValue]="o.value">{{ o.label }}</option>
                                                    }
                                                </select>
                                            </div>
                                            <div class="fpms-field fpms-space-bottom-2">
                                                <label for="sn">Note</label>
                                                <input id="sn" class="fpms-control" [(ngModel)]="statusNote" maxlength="500" />
                                            </div>
                                            <button class="fpms-button fpms-button-outline fpms-button-compact" [disabled]="busy() || newStatus === pond.manualStatus" (click)="setStatus()">Change status</button>
                                            </details>
                                        }
                                        @if (canManage && pond.canArchive) {
                                            <div class="fpms-small fpms-muted fpms-space-bottom-2">No longer used, or added by mistake? Archiving keeps the record but hides the pond from the list and from stocking. You can restore it later.</div>
                                            <button type="button" class="fpms-button fpms-button-secondary fpms-button-compact" [disabled]="busy()" (click)="archive()"><i class="fas fa-archive fpms-icon-gap"></i>Archive pond</button>
                                        } @else if (canManage && !pond.isArchived) {
                                            <div class="fpms-small fpms-muted fpms-no-bottom"><i class="fas fa-archive fpms-icon-gap"></i>This pond can be archived once its batch is closed and no preparation is in progress.</div>
                                        }
                                    </div>
                                </div>
                            </div>
                        </div>
                    }

                    @if (tab === 'preparation') {
                        @let r = pond.openRound;
                        <section class="fpms-panel fpms-prep" aria-labelledby="prep-h">
                            <div class="fpms-panel-head">
                                <h3 id="prep-h" class="fpms-panel-title"><i class="fas fa-broom" aria-hidden="true"></i>{{ r ? 'Current preparation' : 'Preparation' }}</h3>
                                @if (r) {
                                    <fpms-badge [text]="r.preparedAtUtc ? 'Prepared · ready to stock' : 'In progress'" tone="info"></fpms-badge>
                                }
                                <div class="fpms-panel-tools tw:flex tw:flex-wrap tw:gap-2">
                                    @if (pond.canMarkPrepared) {
                                        <button type="button" class="fpms-button fpms-button-compact fpms-button-primary" [disabled]="busy()" (click)="startAction('prepared')"><i class="fas fa-check fpms-icon-gap" aria-hidden="true"></i>Mark prepared</button>
                                    }
                                    @if (canManage && r?.preparedAtUtc) {
                                        <button type="button" class="fpms-button fpms-button-compact fpms-button-secondary" [disabled]="busy()" (click)="startAction('reopen')">Reopen</button>
                                    }
                                    @if (canManage && r) {
                                        <button type="button" class="fpms-button fpms-button-compact fpms-button-secondary fpms-danger" [disabled]="busy()" (click)="startAction('abandon')">Abandon</button>
                                    }
                                </div>
                            </div>
                            @if (r) {
                                <dl class="fpms-figures fpms-figures-sm fpms-prep-figures">
                                    <div class="fpms-figure"><dt class="l">Started</dt><dd class="v">{{ r.startedAtUtc | farmDate }}</dd><dd class="s">{{ daysAgo(r.startedAtUtc) }}</dd></div>
                                    <div class="fpms-figure" [class.warn]="pond.preparationWarning">
                                        <dt class="l">Status</dt>
                                        <dd class="v">{{ r.preparedAtUtc ? 'Prepared' : 'In progress' }}</dd>
                                        <dd class="s">{{ r.preparedAtUtc ? (r.preparedAtUtc | farmDate) + ' by ' + r.preparedBy : 'Mark prepared when the pond is ready' }}</dd>
                                    </div>
                                    <div class="fpms-figure"><dt class="l">Entries</dt><dd class="v">{{ r.entries.length }}</dd><dd class="s">{{ countOf(r, 1) }} work · {{ countOf(r, 2) }} stock applied</dd></div>
                                    <div class="fpms-figure"><dt class="l">Pond stock used</dt><dd class="v">{{ r.stockCost | php }}</dd><dd class="s">Joins the batch's cost at stocking</dd></div>
                                </dl>
                            }
                            @if (prepAction || prepWarnings.length) {
                                <div class="fpms-panel-body fpms-prep-notes">
                                    @if (prepWarnings.length) {
                                        <div class="fpms-alert fpms-alert-warning fpms-small" role="status">
                                            <i class="fas fa-exclamation-triangle fpms-icon-gap" aria-hidden="true"></i>Saved. Check the stock:
                                            @for (w of prepWarnings; track $index) { <div>{{ w }}</div> }
                                        </div>
                                    }
                                    @if (prepAction?.kind === 'prepared') {
                                        <!-- DEC-262: when the pond was ready; a past time for records written up later. -->
                                        <div class="fpms-prep-reason" role="group" aria-labelledby="pa-l">
                                            <label id="pa-l" for="pa">Prepared on <span class="fpms-danger">*</span></label>
                                            <p class="fpms-small fpms-muted fpms-space-bottom-1">Pond {{ pond.pondCode }} shows as Prepared and can be chosen in Stock a batch. Not before the last entry{{ lastEntryInput() ? ', ' + farmTimeOf(lastEntryInput()) : '' }}.</p>
                                            <input id="pa" type="datetime-local" class="fpms-control fpms-space-bottom-2 tw:max-w-xs" [(ngModel)]="prepAction.at" [min]="lastEntryInput()" [max]="nowInput" required />
                                            <button type="button" class="fpms-button fpms-button-compact fpms-button-primary fpms-icon-gap" [disabled]="busy() || !prepAction.at" (click)="confirmAction()">Mark prepared</button>
                                            <button type="button" class="fpms-button fpms-button-compact fpms-button-secondary" (click)="prepAction = null">Cancel</button>
                                        </div>
                                    } @else if (prepAction) {
                                        <div class="fpms-prep-reason" role="group" aria-labelledby="pr-l">
                                            <label id="pr-l" for="pr">{{ actionTitle }}: reason <span class="fpms-danger">*</span></label>
                                            @if (prepAction.kind === 'void') { <p class="fpms-small fpms-muted fpms-space-bottom-1">Any pond stock on the entry goes back to its lot. The entry and the reason are kept in the pond history.</p> }
                                            <input id="pr" class="fpms-control fpms-space-bottom-2" [(ngModel)]="prepAction.reason" maxlength="500" />
                                            <button type="button" class="fpms-button fpms-button-compact fpms-button-primary fpms-icon-gap" [disabled]="busy() || !prepAction.reason?.trim()" (click)="confirmAction()">{{ actionTitle }}</button>
                                            <button type="button" class="fpms-button fpms-button-compact fpms-button-secondary" (click)="prepAction = null">Cancel</button>
                                        </div>
                                    }
                                </div>
                            }
                            <div class="fpms-panel-body">
                                <div class="fpms-grid-row">
                                    <div [class.fpms-col-lg-7]="pond.canAddPreparationEntry" [class.fpms-col-12]="!pond.canAddPreparationEntry">
                                        <h4 class="fpms-prep-h">What was done</h4>
                                        @if (r?.entries?.length) {
                                            <ng-container *ngTemplateOutlet="entryListTpl; context: { $implicit: r }"></ng-container>
                                        } @else {
                                            <fpms-empty icon="fas fa-broom" [text]="prepStateText()"></fpms-empty>
                                        }
                                    </div>
                                    @if (pond.canAddPreparationEntry) {
                                        <div class="fpms-col-lg-5">
                                            <aside class="fpms-prep-add" aria-labelledby="prep-add-h">
                                                <h4 id="prep-add-h" class="fpms-prep-h">Add an entry</h4>
                                                @if (prepRestored) {
                                                    <div class="fpms-small fpms-info fpms-space-bottom-2"><i class="fas fa-history fpms-icon-gap" aria-hidden="true"></i>Your unsaved entry was restored. <a href="javascript:;" (click)="discardPrep()">Discard</a></div>
                                                }
                                                <ng-container *ngTemplateOutlet="entryFormTpl; context: { $implicit: prep, mode: 'add' }"></ng-container>
                                            </aside>
                                        </div>
                                    }
                                </div>
                            </div>
                        </section>

                        <section class="fpms-panel fpms-table-card" aria-labelledby="prep-past-h">
                            <div class="fpms-table-card-head">
                                <h3 id="prep-past-h" class="fpms-table-card-title">Earlier preparations ({{ pond.pastRounds.length }})</h3>
                                <p class="fpms-table-card-sub">Each preparation belongs to the batch stocked after it. Its pond stock is in that batch's cost.</p>
                            </div>
                            <div class="fpms-table-card-body">
                                @if (!pond.pastRounds.length) {
                                    <fpms-empty icon="fas fa-history" text="No earlier preparations. Each one appears here once its pond is stocked."></fpms-empty>
                                } @else {
                                    <div class="fpms-table-scroll">
                                        <table class="fpms-data-table fpms-table-compact fpms-no-bottom fpms-table-cards">
                                            <thead>
                                                <tr><th scope="col">Started</th><th scope="col">Used by</th><th scope="col" class="fpms-align-end">Entries</th><th scope="col" class="fpms-align-end">Pond stock</th><th scope="col"><span class="sr-only">Entries</span></th></tr>
                                            </thead>
                                            <tbody>
                                                @for (pr of pond.pastRounds; track pr.id) {
                                                    <tr>
                                                        <td data-label="Started">{{ pr.startedAtUtc | farmDate }}</td>
                                                        <td data-label="Used by">
                                                            @if (pr.usedByBatchId) {
                                                                <a [routerLink]="['/app/production/batches', pr.usedByBatchId]">{{ pr.usedByBatchCode }}</a>
                                                                <div class="fpms-small fpms-muted">stocked {{ pr.usedAtUtc | farmDate }}</div>
                                                            } @else {
                                                                <span class="fpms-muted">No batch (abandoned {{ pr.usedAtUtc | farmDate }})</span>
                                                            }
                                                        </td>
                                                        <td data-label="Entries" class="fpms-align-end">{{ pr.entries.length }}</td>
                                                        <td data-label="Pond stock" class="fpms-align-end fpms-nowrap">{{ pr.stockCost | php }}</td>
                                                        <td class="fpms-align-end">
                                                            <button type="button" class="fpms-button-link" [attr.aria-expanded]="openPast === pr.id" (click)="openPast = openPast === pr.id ? null : pr.id">{{ openPast === pr.id ? 'Hide entries' : 'Show entries' }}</button>
                                                        </td>
                                                    </tr>
                                                    @if (openPast === pr.id) {
                                                        <tr class="fpms-prep-past-row">
                                                            <td colspan="5">
                                                                @if (pr.canEditEntries) {
                                                                    <p class="fpms-small fpms-muted fpms-space-bottom-2"><i class="fas fa-info-circle fpms-icon-gap" aria-hidden="true"></i>Batch {{ pr.usedByBatchCode }} is still open, so this preparation can be corrected. A correction needs a reason and is kept in the pond history.</p>
                                                                }
                                                                <ng-container *ngTemplateOutlet="entryListTpl; context: { $implicit: pr }"></ng-container>
                                                            </td>
                                                        </tr>
                                                    }
                                                }
                                            </tbody>
                                        </table>
                                    </div>
                                }
                            </div>
                        </section>
                    }

                    @if (tab === 'details') {
                        @if (editing) {
                            <ng-container *ngTemplateOutlet="formTpl"></ng-container>
                        } @else {
                            <div class="fpms-panel">
                                <div class="fpms-panel-head">
                                    <h3 class="fpms-panel-title"><i class="fas fa-water" aria-hidden="true"></i>Pond master data</h3>
                                    @if (canManage && !pond.isArchived) {
                                        <div class="fpms-panel-tools"><button type="button" class="fpms-button fpms-button-compact fpms-button-outline" (click)="editing = true"><i class="fas fa-pen fpms-icon-gap"></i>Edit</button></div>
                                    }
                                </div>
                                <div class="fpms-panel-body">
                                    <dl class="fpms-grid-row fpms-no-bottom fpms-dl">
                                        <dt class="fpms-col-sm-4">Pond code</dt><dd class="fpms-col-sm-8">{{ pond.pondCode }}</dd>
                                        <dt class="fpms-col-sm-4">Name</dt><dd class="fpms-col-sm-8">{{ pond.name }}</dd>
                                        <dt class="fpms-col-sm-4">Construction</dt><dd class="fpms-col-sm-8">{{ pond.constructionType | label: L.ConstructionTypes }}</dd>
                                        <dt class="fpms-col-sm-4">Area</dt><dd class="fpms-col-sm-8">{{ pond.areaM2 | num: 2 }} m²</dd>
                                        <dt class="fpms-col-sm-4">Maximum depth</dt><dd class="fpms-col-sm-8">{{ pond.maxDepthM | num: 2 }} m</dd>
                                        <dt class="fpms-col-sm-4">Farming system</dt>
                                        <dd class="fpms-col-sm-8">{{ pond.farmingSystem | label: L.FarmingSystems }}{{ pond.farmingSystemOverride == null ? ' (farm setting)' : ' (this pond)' }}</dd>
                                        <dt class="fpms-col-sm-4">Inlet</dt><dd class="fpms-col-sm-8">@if (pond.inletType) { {{ pond.inletType }} } @else { <span class="fpms-none">—</span> }</dd>
                                        <dt class="fpms-col-sm-4">Outlet</dt><dd class="fpms-col-sm-8">@if (pond.outletType) { {{ pond.outletType }} } @else { <span class="fpms-none">—</span> }</dd>
                                        <dt class="fpms-col-sm-4">Aeration</dt><dd class="fpms-col-sm-8">@if (pond.aerationSystem) { {{ pond.aerationSystem }} } @else { <span class="fpms-none">—</span> }</dd>
                                        <dt class="fpms-col-sm-4">Location</dt><dd class="fpms-col-sm-8">@if (pond.latitude != null && pond.longitude != null) { {{ pond.latitude | num: 6 }}, {{ pond.longitude | num: 6 }} } @else { <span class="fpms-none">—</span> }</dd>
                                    </dl>
                                    @if (lockedCount) {
                                        <p class="fpms-small fpms-muted fpms-space-top-3 fpms-no-bottom"><i class="fas fa-lock fpms-icon-gap"></i>Some fields are locked because of this pond's batches. Open Edit to see which and why.</p>
                                    }
                                </div>
                            </div>
                        }
                    }

                    @if (tab === 'batches') {
                        <div class="fpms-panel">
                            <div class="fpms-panel-body fpms-space-0 fpms-table-scroll">
                                <table class="fpms-data-table fpms-table-compact fpms-no-bottom">
                                    <thead><tr><th>Batch</th><th>Cycle</th><th>Status</th><th>Stocked</th></tr></thead>
                                    <tbody>
                                        @for (b of pond.batches; track b.id) {
                                            <tr
                                                [class.fpms-row-info]="b.id === pond.currentBatchId"
                                                [fpmsRowNavigation]="['/app/production/batches', b.id]"
                                                [fpmsRowNavigationLabel]="'Open cycle ' + batchCycle(b.batchCode)">
                                                <td class="fpms-nowrap"><a [routerLink]="['/app/production/batches', b.id]">{{ batchCycle(b.batchCode) }}</a></td>
                                                <td class="fpms-small fpms-muted fpms-nowrap">{{ b.cycleCode }}</td>
                                                <td><fpms-badge [text]="b.status | label: L.BatchStatuses"></fpms-badge></td>
                                                <td class="fpms-nowrap fpms-small">{{ b.stockingDate | farmDate }}</td>
                                            </tr>
                                        } @empty {
                                            <tr><td colspan="4" class="fpms-muted fpms-align-center fpms-space-y-3">No batches yet.</td></tr>
                                        }
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    }

                    @if (tab === 'history') {
                        <div class="fpms-panel">
                            <div class="fpms-panel-head">
                                <h3 class="fpms-panel-title"><i class="fas fa-history" aria-hidden="true"></i>History</h3>
                                <div class="fpms-panel-tools">
                                    <fpms-select ariaLabel="Show" [compact]="true" [(ngModel)]="historyType" [options]="historyTypes | options: 'label' : { value: 'value', lead: [{ value: null, label: 'All changes' }] }" />
                                </div>
                            </div>
                            <div class="fpms-panel-body fpms-space-0">
                                <ul class="fpms-list-group fpms-list-group-flush">
                                    @for (h of filteredHistory; track $index) {
                                        <li class="fpms-list-item fpms-space-y-2">
                                            <span class="fpms-records"><span class="meta fpms-block">{{ h.changeDateUtc | farmDateTime }} · {{ h.changeType | label: L.PondChangeTypes }} · {{ h.recordedBy }}</span>
                                            <span class="what fpms-block">{{ h.description }}</span></span>
                                        </li>
                                    } @empty {
                                        <li class="fpms-list-item fpms-muted fpms-align-center fpms-space-y-3">Nothing recorded.</li>
                                    }
                                </ul>
                            </div>
                        </div>
                    }
                }
            </div>
        </section>

        <!-- One preparation round's entries, oldest first: when, what kind, what was done or applied, and who recorded it. -->
        <ng-template #entryListTpl let-r>
            <ol class="fpms-prep-list">
                @for (e of r.entries; track e.id) {
                    <li class="fpms-prep-item">
                        <div class="fpms-prep-when"><strong>{{ e.observedAtUtc | farmDate }}</strong><span>{{ e.observedAtUtc | farmTime }}</span></div>
                        <div class="fpms-prep-icon" [class.is-stock]="e.kind === 2" aria-hidden="true"><i class="fas" [class.fa-tools]="e.kind !== 2" [class.fa-flask]="e.kind === 2"></i></div>
                        <div class="fpms-prep-body">
                            @if (editEntry?.id === e.id) {
                                <ng-container *ngTemplateOutlet="entryFormTpl; context: { $implicit: editEntry, mode: 'edit' }"></ng-container>
                            } @else {
                                <span class="sr-only">{{ e.kind === 2 ? 'Pond stock applied' : 'Work done' }}:</span>
                                @if (e.kind === 2) {
                                    <div class="fpms-prep-title">{{ entryTypes(e) }}<span class="fpms-prep-cost">{{ entryCost(e) | php }}</span></div>
                                    @for (u of e.usages; track u.lotId) {
                                        <div>{{ u.itemName }} <span class="fpms-muted">· lot {{ u.lotNumber || '—' }}</span> · <strong>{{ u.quantity | num: 3 : true }} {{ u.unit }}</strong></div>
                                    }
                                    @if (!e.usages.length) { <div class="fpms-muted">No stock left on this entry.</div> }
                                    @if (e.description) { <div class="fpms-muted">{{ e.description }}</div> }
                                } @else {
                                    <div class="fpms-prep-title fpms-prep-text">{{ e.description }}</div>
                                }
                                <div class="fpms-prep-meta">
                                    <span>{{ e.kind === 2 ? 'Pond stock applied' : 'Work done' }} · {{ e.recordedBy }}</span>
                                    @if (r.canEditEntries && !editEntry) {
                                        <span class="fpms-prep-acts"><button type="button" class="fpms-button-link" (click)="startEdit(e, r)">Edit</button><button type="button" class="fpms-button-link fpms-danger" (click)="startAction('void', e.id)">Remove</button></span>
                                    }
                                </div>
                            }
                        </div>
                    </li>
                }
            </ol>
        </ng-template>

        <ng-template #entryFormTpl let-m let-mode="mode">
            <div class="fpms-space-bottom-2" role="group" [attr.aria-label]="mode === 'add' ? 'New preparation entry' : 'Change preparation entry'">
                <div class="fpms-field fpms-space-bottom-2">
                    <span class="fpms-group-label" [id]="mode + '-k'">What kind of entry</span>
                    <div class="fpms-prep-kinds" role="radiogroup" [attr.aria-labelledby]="mode + '-k'">
                        <div class="fpms-check fpms-check-radio fpms-choice-row">
                            <input type="radio" class="fpms-check-input" [id]="mode + '-k1'" [name]="mode + '-kind'" [value]="1" [(ngModel)]="m.kind" (ngModelChange)="changed(mode)" />
                            <label class="fpms-check-label" [for]="mode + '-k1'"><span class="fpms-choice-title"><i class="fas fa-tools fpms-icon-gap" aria-hidden="true"></i>Work done</span></label>
                        </div>
                        <div class="fpms-check fpms-check-radio fpms-choice-row">
                            <input type="radio" class="fpms-check-input" [id]="mode + '-k2'" [name]="mode + '-kind'" [value]="2" [(ngModel)]="m.kind" (ngModelChange)="changed(mode)" />
                            <label class="fpms-check-label" [for]="mode + '-k2'"><span class="fpms-choice-title"><i class="fas fa-flask fpms-icon-gap" aria-hidden="true"></i>Pond stock applied</span></label>
                        </div>
                    </div>
                </div>
                <div class="fpms-field fpms-space-bottom-2">
                    <label [for]="mode + '-pt'" class="fpms-small fpms-no-bottom">{{ m.kind === 2 ? 'Applied at' : 'Done at' }}</label>
                    <input [id]="mode + '-pt'" type="datetime-local" class="fpms-control fpms-control-compact" [(ngModel)]="m.observedAt" (ngModelChange)="changed(mode)" [max]="nowInput" />
                </div>
                @if (m.kind === 2) {
                    @if (!prepLots.length) {
                        <div class="fpms-alert fpms-alert-info fpms-small">No Pond Stocks in stock records. Record a receipt under Inventory first, then add the application.</div>
                    }
                    <span class="fpms-group-label">Pond stock used <span class="fpms-danger">*</span></span>
                    @for (u of m.usages; track u.key) {
                        <div class="tw:flex tw:flex-wrap tw:md:flex-nowrap tw:gap-2 tw:items-end fpms-space-bottom-1">
                            <div class="tw:basis-full tw:md:basis-0 tw:flex-1 tw:min-w-0">
                                <label [for]="mode + '-l' + u.key" class="fpms-small fpms-no-bottom">Pond stock lot</label>
                                <fpms-select [compact]="true" [inputId]="mode + '-l' + u.key" [(ngModel)]="u.lotId" (ngModelChange)="changed(mode)" ariaLabel="Pond stock lot" placeholder="Choose a lot" [options]="prepLotGroups() | groupOptions" />
                            </div>
                            <div class="tw:w-32">
                                <label [for]="mode + '-q' + u.key" class="fpms-small fpms-no-bottom">Quantity{{ prepLot(u.lotId)?.unit ? ' (' + prepLot(u.lotId).unit + ')' : '' }}</label>
                                <input [id]="mode + '-q' + u.key" type="number" min="0.001" step="0.001" inputmode="decimal" class="fpms-control fpms-control-compact" [(ngModel)]="u.quantity" (ngModelChange)="changed(mode)" />
                            </div>
                            @if (m.usages.length > 1) {
                                <button type="button" class="fpms-button fpms-button-compact fpms-button-secondary" (click)="removeUsage(m, u)" aria-label="Remove this lot"><i class="fas fa-times" aria-hidden="true"></i></button>
                            }
                        </div>
                        @if (mode === 'add' && prepLotShort(u)) {
                            <small class="fpms-warning-text fpms-block fpms-space-bottom-1"><i class="fas fa-exclamation-triangle fpms-icon-gap" aria-hidden="true"></i>More than this lot's stock on hand. It will save and the lot will be flagged for reconciliation.</small>
                        }
                    }
                    <button type="button" class="fpms-button fpms-button-compact fpms-button-secondary fpms-space-bottom-2" [disabled]="!prepLots.length" (click)="addUsage(m)"><i class="fas fa-plus fpms-icon-gap" aria-hidden="true"></i>Add another lot</button>
                    <div class="fpms-field fpms-space-bottom-2">
                        <label [for]="mode + '-dx'" class="fpms-small fpms-no-bottom">Note</label>
                        <input [id]="mode + '-dx'" class="fpms-control fpms-control-compact" [(ngModel)]="m.description" (ngModelChange)="changed(mode)" maxlength="1000" placeholder="e.g. Broadcast on the dry bottom, then tilled" />
                    </div>
                } @else {
                    <div class="fpms-field fpms-space-bottom-2">
                        <label [for]="mode + '-dx'" class="fpms-small fpms-no-bottom">What was done</label>
                        <textarea [id]="mode + '-dx'" rows="2" class="fpms-control fpms-control-compact" [(ngModel)]="m.description" (ngModelChange)="changed(mode)" maxlength="1000"></textarea>
                        @if (m.kind === 1) { <small class="fpms-help fpms-muted">Put pond stock in the pond? Choose Pond stock applied instead, so the stock and its cost are recorded.</small> }
                    </div>
                }
                @if (mode === 'edit' && m.needsReason) {
                    <div class="fpms-field fpms-space-bottom-2">
                        <label for="edit-why" class="fpms-small fpms-no-bottom">Reason for the correction <span class="fpms-danger">*</span></label>
                        <input id="edit-why" class="fpms-control fpms-control-compact" [(ngModel)]="m.reason" maxlength="500" placeholder="e.g. Two more bags were spread at the inlet" />
                        <small class="fpms-help fpms-muted">The pond is stocked. The batch's cost and trace change with this entry; the reason and the old entry are kept in the pond history.</small>
                    </div>
                }
                @if (mode === 'add') {
                    <button class="fpms-button fpms-button-compact fpms-button-outline fpms-icon-gap" [disabled]="busy() || !prepValid(m)" (click)="addPrep()">Add entry</button>
                } @else {
                    <button class="fpms-button fpms-button-compact fpms-button-primary fpms-icon-gap" [disabled]="busy() || !prepValid(m) || (m.needsReason && !m.reason?.trim())" (click)="saveEntry()">Save</button>
                    <button class="fpms-button fpms-button-compact fpms-button-secondary" (click)="editEntry = null">Cancel</button>
                }
            </div>
        </ng-template>

        <ng-template #formTpl>
            <form #f="ngForm" (ngSubmit)="save()" fpmsReview="pond" [fpmsReviewNew]="isNew" novalidate>
                <fieldset [disabled]="!canManage">
                    <div class="fpms-panel">
                        <div class="fpms-panel-head"><h3 class="fpms-panel-title"><i class="fas fa-water" aria-hidden="true"></i>Pond master data</h3></div>
                        <div class="fpms-panel-body">
                            <div class="fpms-grid-row">
                                @if (isNew) {
                                    <div class="fpms-field fpms-col-md-6">
                                        <label for="ctype">Construction (pond type) <span class="fpms-danger">*</span></label>
                                        <select id="ctype" class="fpms-control" name="constructionType" [(ngModel)]="pond.constructionType" required>
                                            @for (o of Options.construction; track o.value) {
                                                <option [ngValue]="o.value">{{ o.label }}</option>
                                            }
                                        </select>
                                        <small class="fpms-help fpms-warning-text"><i class="fas fa-exclamation-circle fpms-icon-gap"></i>Check the type before saving. It cannot be changed afterwards.</small>
                                    </div>
                                    <div class="fpms-field fpms-col-md-6">
                                        <label for="pfx">Name prefix</label>
                                        <fpms-select
                                            inputId="pfx"
                                            name="prefixId"
                                            [(ngModel)]="pond.prefixId"
                                            [placeholder]="'From construction type (' + typePrefix.name + ')'"
                                            [options]="prefixes | options: prefixLabel : { when: prefixOffered, lead: [{ value: null, label: 'From construction type (' + typePrefix.name + ')' }] }"
                                        />
                                        <small class="fpms-help fpms-muted">Names the pond and its code. Fixed once saved. <a routerLink="/app/ponds/prefixes">Manage prefixes</a></small>
                                    </div>
                                    <div class="fpms-field fpms-col-md-4">
                                        <label for="num">Pond number</label>
                                        <input id="num" type="number" min="1" max="999" step="1" class="fpms-control" name="number" [(ngModel)]="pond.number" [placeholder]="nextNumber" />
                                    </div>
                                    <div class="fpms-field fpms-col-md-8">
                                        <label>Pond code and name</label>
                                        <p class="fpms-control-plain fpms-weight-bold" aria-live="polite">{{ previewCode }} <span class="fpms-weight-normal fpms-muted">{{ previewName }}</span></p>
                                    </div>
                                } @else {
                                    <div class="fpms-field fpms-col-md-4">
                                        <label>Pond code</label>
                                        <p class="fpms-control-plain fpms-weight-bold">{{ pond.pondCode }}</p>
                                    </div>
                                    <div class="fpms-field fpms-col-md-8">
                                        <label>Name</label>
                                        <p class="fpms-control-plain">{{ pond.name }}</p>
                                    </div>
                                }
                            </div>
                            <div class="fpms-grid-row">
                                <div class="fpms-field fpms-col-md-4">
                                    <label for="len">Length (m)</label>
                                    <input id="len" type="number" min="0.01" step="0.01" class="fpms-control" name="lengthM" [(ngModel)]="pond.lengthM" (ngModelChange)="recalcArea()" [disabled]="isLocked('areaM2')" />
                                </div>
                                <div class="fpms-field fpms-col-md-4">
                                    <label for="wid">Width (m)</label>
                                    <input id="wid" type="number" min="0.01" step="0.01" class="fpms-control" name="widthM" [(ngModel)]="pond.widthM" (ngModelChange)="recalcArea()" [disabled]="isLocked('areaM2')" />
                                </div>
                                <div class="fpms-field fpms-col-md-4">
                                    <label for="area">Area (m²)</label>
                                    <input id="area" type="number" min="0.01" step="0.01" class="fpms-control" name="areaM2" [(ngModel)]="pond.areaM2" [readonly]="areaFromSides()" [disabled]="isLocked('areaM2')" required aria-describedby="areaHelp" />
                                    <small id="areaHelp" class="fpms-help fpms-muted">
                                        @if (isLocked('areaM2')) { <i class="fas fa-lock fpms-icon-gap"></i>{{ lockReason('areaM2') }} } @else if (areaFromSides()) { Worked out from length × width. } @else { Enter length and width to work it out, or type the area. }
                                    </small>
                                </div>
                            </div>
                            <div class="fpms-grid-row">
                                <div class="fpms-field fpms-col-md-6">
                                    <label for="max">Maximum depth (m) <span class="fpms-danger">*</span></label>
                                    <input id="max" type="number" min="0.01" max="100" step="0.01" class="fpms-control" name="maxDepthM" [(ngModel)]="pond.maxDepthM" [disabled]="isLocked('maxDepthM')" required />
                                </div>
                            </div>
                            <div class="fpms-grid-row">
                                @if (!isNew) {
                                    <div class="fpms-field fpms-col-md-4">
                                        <label for="ctype2">Construction (pond type)</label>
                                        <select id="ctype2" class="fpms-control" name="constructionType2" [(ngModel)]="pond.constructionType" [disabled]="isLocked('constructionType')">
                                            @for (o of Options.construction; track o.value) {
                                                <option [ngValue]="o.value">{{ o.label }}</option>
                                            }
                                        </select>
                                        @if (isLocked('constructionType')) {
                                            <small class="fpms-help fpms-muted"><i class="fas fa-lock fpms-icon-gap"></i>{{ lockReason('constructionType') }}</small>
                                        }
                                    </div>
                                }
                                <div class="fpms-field fpms-col-md-4">
                                    <label for="fs">Farming system</label>
                                    <select id="fs" class="fpms-control" name="farmingSystemOverride" [(ngModel)]="pond.farmingSystemOverride" [disabled]="isLocked('farmingSystemOverride')">
                                        <option [ngValue]="null">Farm setting ({{ farmSystem | label: L.FarmingSystems }})</option>
                                        @for (o of Options.farmingSystem; track o.value) {
                                            <option [ngValue]="o.value">{{ o.label }}</option>
                                        }
                                    </select>
                                    @if (isLocked('farmingSystemOverride')) {
                                        <small class="fpms-help fpms-muted"><i class="fas fa-lock fpms-icon-gap"></i>{{ lockReason('farmingSystemOverride') }}</small>
                                    }
                                </div>
                            </div>
                            @if (systemWarning) {
                                <div class="fpms-alert fpms-alert-warning fpms-space-y-2 fpms-small" role="status">
                                    <i class="fas fa-exclamation-triangle fpms-icon-gap"></i>{{ systemWarning }} You can still save the pond.
                                </div>
                            }
                            <details #morePond class="fpms-fold" [open]="morePond.open || hasPondExtras()">
                                <summary>More details <span class="fpms-fold-hint">inlet, outlet, aeration, map location</span></summary>
                                <div class="fpms-grid-row">
                                    <div class="fpms-field fpms-col-md-4">
                                        <label for="inlet">Inlet type</label>
                                        <input id="inlet" class="fpms-control" name="inletType" [(ngModel)]="pond.inletType" maxlength="100" placeholder="e.g. PVC pipe with screen" />
                                    </div>
                                    <div class="fpms-field fpms-col-md-4">
                                        <label for="outlet">Outlet type</label>
                                        <input id="outlet" class="fpms-control" name="outletType" [(ngModel)]="pond.outletType" maxlength="100" placeholder="e.g. Monk / central drain" />
                                    </div>
                                    <div class="fpms-field fpms-col-md-4">
                                        <label for="aer">Aeration system</label>
                                        <input id="aer" class="fpms-control" name="aerationSystem" [(ngModel)]="pond.aerationSystem" maxlength="300" placeholder="Type, count, horsepower" />
                                    </div>
                                </div>
                                <div class="fpms-grid-row">
                                    <div class="fpms-field fpms-col-md-4">
                                        <label for="lat">Latitude</label>
                                        <input id="lat" type="number" step="0.000001" min="-90" max="90" class="fpms-control" name="latitude" [(ngModel)]="pond.latitude" />
                                    </div>
                                    <div class="fpms-field fpms-col-md-4">
                                        <label for="lng">Longitude</label>
                                        <input id="lng" type="number" step="0.000001" min="-180" max="180" class="fpms-control" name="longitude" [(ngModel)]="pond.longitude" />
                                    </div>
                                </div>
                            </details>
                            @if (!isNew) {
                                <div class="fpms-field fpms-no-bottom">
                                    <label for="cn">Change note @if (noteRequired) { <span class="fpms-danger">*</span> } @else { (optional) }</label>
                                    <input id="cn" class="fpms-control" name="changeNote" [(ngModel)]="pond.changeNote" maxlength="500" [required]="noteRequired" placeholder="Why the infrastructure changed, e.g. added 2 paddlewheels" />
                                    <small class="fpms-help fpms-muted">
                                        @if (noteRequired) {
                                            Required because area or depth changed. Earlier batches keep the area they were stocked with.
                                        } @else {
                                            Changes are added to the pond history.
                                        }
                                    </small>
                                </div>
                            }
                        </div>
                        @if (canManage) {
                            <div class="fpms-panel-foot">
                                <button type="submit" class="fpms-button fpms-button-primary fpms-icon-gap" [disabled]="busy() || !f.form.valid">Save pond</button>
                                @if (isNew) {
                                    <a routerLink="/app/ponds" class="fpms-button fpms-button-secondary">Cancel</a>
                                } @else {
                                    <button type="button" class="fpms-button fpms-button-secondary" (click)="cancelEdit()">Cancel</button>
                                }
                                <fpms-form-hint [form]="f"></fpms-form-hint>
                            </div>
                        }
                    </div>
                </fieldset>
            </form>
        </ng-template>
    `,
    styles: [
        `
            .fpms-tabs {
                display: flex;
                flex-wrap: wrap;
                gap: 4px;
                margin: 0.25rem 0 1rem;
                border-bottom: 1px solid var(--fpms-line);
            }
            .fpms-tabs button {
                padding: 0.6rem 0.9rem;
                border: 0;
                border-bottom: 3px solid transparent;
                margin-bottom: -1px;
                background: transparent;
                color: var(--fpms-text);
                font-size: 0.92rem;
                cursor: pointer;
            }
            .fpms-tabs button[aria-selected='true'] {
                border-bottom-color: var(--fpms-primary);
                color: var(--fpms-primary);
                font-weight: 600;
            }
        `,
    ],
})
export class PondDetailComponent extends FpmsPage implements OnInit {
    /** "Batch B" from the batch code, for the summary band. */
    readonly batchCycle = batchCycle;

    /** Unsaved entries are kept as a browser draft, so leaving never needs to ask. */
    protected override keepsDrafts = true;
    pond: any = null;
    isNew = false;
    newStatus = 1;
    statusNote = '';

    get canManage(): boolean {
        return this.can('Farm.Ponds.Manage');
    }

    prefixes: any[] = [];
    farmSystem = 2;

    tab = 'overview';
    editing = false;
    historyType: number | null = null;
    editEntry: any = null;
    prepAction: { kind: 'reopen' | 'abandon' | 'void' | 'prepared'; entryId?: string; reason: string; at?: string } | null = null;
    /** Pond Stocks lots for applications (DEC-201): every product but feed, with stock first. */
    prepLots: any[] = [];
    private usageKey = 0;
    private original: { areaM2: number; maxDepthM: number } | null = null;
    private tabChosen = false;

    readonly historyTypes = L.Options.pondChangeType;

    get tabs(): { id: string; label: string; count: number | null }[] {
        return [
            { id: 'overview', label: 'Overview', count: null },
            { id: 'preparation', label: 'Preparation', count: null },
            { id: 'details', label: 'Details', count: null },
            { id: 'batches', label: 'Batches', count: this.pond?.batches?.length ?? 0 },
            { id: 'history', label: 'History', count: this.pond?.history?.length ?? 0 },
        ];
    }

    setTab(id: string): void {
        this.tab = id;
        this.router.navigate([], { relativeTo: this.route, queryParams: { tab: id }, queryParamsHandling: 'merge', replaceUrl: true });
    }

    get filteredHistory(): any[] {
        const all: any[] = this.pond?.history ?? [];
        return this.historyType == null ? all : all.filter((h) => h.changeType === this.historyType);
    }

    /** True when both length and width are filled in: the area then follows them and the server uses their product. */
    areaFromSides(): boolean {
        return Number(this.pond?.lengthM) > 0 && Number(this.pond?.widthM) > 0;
    }

    /** With length and width filled in, the area is their product, to two decimals. Ponds made before length and width were asked for keep a typed area. */
    recalcArea(): void {
        const l = Number(this.pond.lengthM);
        const w = Number(this.pond.widthM);
        if (l > 0 && w > 0) {
            this.pond.areaM2 = Math.round(l * w * 100) / 100;
        }
    }

    /** The API reports which fields are locked and why (same rules as saving). */
    isLocked(field: string): boolean {
        return !this.isNew && !!this.pond?.lockedFields?.[field];
    }

    lockReason(field: string): string {
        return this.pond?.lockedFields?.[field] ?? '';
    }

    get lockedCount(): number {
        return Object.keys(this.pond?.lockedFields ?? {}).length;
    }

    private get sizeChanged(): boolean {
        const o = this.original;
        return !!o && (Number(this.pond.areaM2) !== o.areaM2 || Number(this.pond.maxDepthM) !== o.maxDepthM);
    }

    /** After a batch has closed, an area or depth correction needs a reason in the pond history. */
    get noteRequired(): boolean {
        return !this.isNew && !!this.pond?.sizeChangeNeedsNote && this.sizeChanged;
    }

    /** The earlier preparation whose entries are shown. */
    openPast: string | null = null;

    latestEntry(r: any): any {
        const list: any[] = r?.entries ?? [];
        return list.length ? list[list.length - 1] : null;
    }

    /** One line for an entry: the work done, or what was applied. */
    entryTitle(e: any): string {
        if (e.kind !== 2) {
            return e.description;
        }
        return `Applied: ${(e.usages ?? []).map((u: any) => u.itemName).join(', ') || 'no stock left'}`;
    }

    /** An application's heading: the types of the items applied, from the farm's own presets (DEC-205). */
    entryTypes(e: any): string {
        const types = [...new Set((e.usages ?? []).map((u: any) => (u.itemType ?? '').trim()).filter((t: string) => !!t))];
        return types.length ? types.join(', ') : 'Pond stock applied';
    }

    entryCost(e: any): number {
        return (e.usages ?? []).reduce((n: number, u: any) => n + (Number(u.cost) || 0), 0);
    }

    countOf(r: any, kind: number): number {
        return (r?.entries ?? []).filter((e: any) => (e.kind ?? 1) === kind).length;
    }

    daysAgo(utc: string): string {
        const days = Math.max(0, Math.floor((Date.now() - new Date(utc).getTime()) / 86400000));
        return days === 0 ? 'today' : days === 1 ? '1 day ago' : `${days} days ago`;
    }

    /** What the pond's preparation state means when no round is open, or the round has no entry yet. */
    prepStateText(): string {
        const p = this.pond;
        if (!p) {
            return '';
        }
        if (p.isArchived) {
            return 'Archived ponds are not prepared. Restore the pond first.';
        }
        if (p.openRound?.preparedAtUtc) {
            return 'Prepared and ready to stock. Reopen the preparation to add entries.';
        }
        if (p.canAddPreparationEntry) {
            return p.openRound ? 'No entries yet.' : 'No preparation in progress. The first entry starts one, and the pond becomes Under preparation.';
        }
        if (p.currentBatchId) {
            return 'A batch is in the pond. Preparation for the next stocking starts after its harvest.';
        }
        return 'Preparation cannot start while the pond is under maintenance or inactive.';
    }

    prepLot(lotId: string): any {
        return this.prepLots.find((o) => o.lotId === lotId);
    }

    prepLotShort(u: any): boolean {
        const lot = this.prepLot(u.lotId);
        return !!lot && !!u.quantity && Number(u.quantity) > lot.quantityOnHand;
    }

    /** The Pond Stocks lots grouped by the item's type (DEC-189), types A to Z, untyped last. */
    prepLotGroups(): { label: string; lots: any[] }[] {
        const types = [...new Set(this.prepLots.map((o) => (o.itemType ?? '').trim()).filter((t) => !!t))].sort((a, b) => a.localeCompare(b));
        return types
            .map((t) => ({ label: t, lots: this.prepLots.filter((o) => (o.itemType ?? '').trim() === t) }))
            .concat([{ label: types.length ? 'No type' : 'Pond Stocks', lots: this.prepLots.filter((o) => !(o.itemType ?? '').trim()) }])
            .filter((g) => g.lots.length);
    }

    private newUsage(lotId?: string, quantity?: number | null): any {
        return { key: ++this.usageKey, lotId: lotId ?? this.prepLots[0]?.lotId ?? '', quantity: quantity ?? null };
    }

    addUsage(m: any): void {
        m.usages.push(this.newUsage());
    }

    removeUsage(m: any, u: any): void {
        m.usages = m.usages.filter((x: any) => x !== u);
    }

    prepValid(m: any): boolean {
        if (!m?.observedAt) {
            return false;
        }
        if (m.kind === 2) {
            return m.usages.length > 0 && m.usages.every((u: any) => u.lotId && Number(u.quantity) > 0);
        }
        return !!m.description?.trim();
    }

    changed(mode: string): void {
        if (mode === 'add') {
            this.keepPrepDraft();
        }
    }

    private entryBody(m: any): any {
        const application = m.kind === 2;
        return {
            observedAt: FarmTime.fromLocalInput(m.observedAt),
            kind: m.kind,
            description: m.description ?? '',
            usages: application ? m.usages.map((u: any) => ({ lotId: u.lotId, quantity: Number(u.quantity) })) : [],
        };
    }

    private async loadPrepLots(): Promise<void> {
        const needed = this.pond?.canAddPreparationEntry || this.pond?.openRound?.canEditEntries || (this.pond?.pastRounds ?? []).some((r: any) => r.canEditEntries);
        if (!needed || this.prepLots.length) {
            return;
        }
        const lots = await this.api.get<any[]>('Inventory', 'GetLotOptions', {});
        this.prepLots = [...(lots ?? []).filter((o) => o.category !== 1)].sort(
            (a, b) => (a.quantityOnHand > 0 ? 0 : 1) - (b.quantityOnHand > 0 ? 0 : 1) || String(a.expiryDate ?? '9999').localeCompare(String(b.expiryDate ?? '9999')),
        );
        if (!this.prep.usages.some((u: any) => u.lotId)) {
            this.prep.usages = [this.newUsage()];
        }
    }

    cancelEdit(): void {
        this.editing = false;
        this.load(this.pond.id);
    }

    startEdit(e: any, round: any): void {
        this.prepAction = null;
        this.editEntry = {
            id: e.id, observedAt: FarmTime.toLocalInput(e.observedAtUtc), kind: e.kind, description: e.description ?? '',
            usages: e.usages.length ? e.usages.map((u: any) => this.newUsage(u.lotId, u.quantity)) : [this.newUsage()],
            needsReason: !!round?.editNeedsReason, reason: '',
        };
    }

    async saveEntry(): Promise<void> {
        const x = this.editEntry!;
        const body = { entryId: x.id, ...this.entryBody(x), reason: x.reason || null };
        let result: any;
        if (await this.act(async () => (result = await this.api.post('Pond', 'EditPreparationEntry', body)))) {
            this.editEntry = null;
            this.notifySaved('Preparation entry saved.');
            this.showStockWarnings(result);
            this.load(this.pond.id);
        }
    }

    /** Stock shortfall, low stock or an expired lot: saved anyway, shown until the next entry (AC-12). */
    prepWarnings: string[] = [];

    private showStockWarnings(result: any): void {
        this.prepWarnings = result?.warnings ?? [];
    }

    startAction(kind: 'reopen' | 'abandon' | 'void' | 'prepared', entryId?: string): void {
        this.editEntry = null;
        this.prepAction = { kind, entryId, reason: '', at: kind === 'prepared' ? FarmTime.nowInput() : '' };
    }

    farmTimeOf(local: string): string {
        return FarmTime.dateTime(FarmTime.fromLocalInput(local));
    }

    /** The open round's last entry, as a datetime-local value: the earliest Prepared on (DEC-262). */
    lastEntryInput(): string {
        const times = (this.pond?.openRound?.entries ?? []).map((e: any) => FarmTime.toLocalInput(e.observedAtUtc)).sort();
        return times.length ? times[times.length - 1] : '';
    }

    get actionTitle(): string {
        const k = this.prepAction?.kind;
        return k === 'reopen' ? 'Reopen preparation' : k === 'abandon' ? 'Abandon round' : 'Remove entry';
    }

    async confirmAction(): Promise<void> {
        const a = this.prepAction!;
        if (a.kind === 'prepared') {
            if (await this.act(() => this.api.post('Pond', 'MarkPrepared', { id: this.pond.id, preparedAt: FarmTime.fromLocalInput(a.at) }))) {
                this.prepAction = null;
                this.notifySaved('Pond marked prepared.');
                this.load(this.pond.id);
            }
            return;
        }
        const call =
            a.kind === 'void'
                ? () => this.api.post('Pond', 'VoidPreparationEntry', { entryId: a.entryId, reason: a.reason })
                : () => this.api.post('Pond', a.kind === 'reopen' ? 'ReopenPreparation' : 'AbandonPreparation', { pondId: this.pond.id, reason: a.reason });
        if (await this.act(call)) {
            this.prepAction = null;
            this.notifySaved(a.kind === 'void' ? 'Entry removed.' : a.kind === 'reopen' ? 'Preparation reopened.' : 'Preparation round abandoned.');
            this.load(this.pond.id);
        }
    }
    prep: any = this.newPrep();
    prepRestored = false;
    readonly nowInput = FarmTime.nowInput();

    private static readonly CONSTRUCTION_PREFIX: Record<number, { code: string; name: string }> = {
        1: { code: 'EP', name: 'Earthen Pond' },
        2: { code: 'CP', name: 'Concrete Pond' },
        3: { code: 'HP', name: 'HDPE-lined Pond' },
    };

    /** The prefix the construction type gives when no name prefix is chosen (the API's default). */
    get typePrefix(): { code: string; name: string } {
        return PondDetailComponent.CONSTRUCTION_PREFIX[Number(this.pond?.constructionType)] ?? PondDetailComponent.CONSTRUCTION_PREFIX[1];
    }

    /** The farm's prefixes (Ponds › Prefixes) offered when adding a pond: the ones not removed (DEC-178). */
    readonly prefixOffered = (x: any): boolean => x.isActive;
    readonly prefixLabel = (x: any): string => `${x.name} (${x.shortCode})`;

    /** The prefix that names the new pond: the one chosen, or else the construction type's. */
    private get namePrefix(): { code: string; name: string } {
        const chosen = this.prefixes.find((x) => x.id === this.pond?.prefixId);
        return chosen ? { code: chosen.shortCode, name: chosen.name } : this.typePrefix;
    }

    /** The number the next pond with that prefix gets, from the ponds that already have it. */
    get nextNumber(): number {
        return this.prefixes.find((x) => x.shortCode === this.namePrefix.code)?.nextNumber ?? 1;
    }

    /** Same pattern as the API: the prefix's short code plus a two-digit number. */
    get previewCode(): string {
        return `${this.namePrefix.code}-${String(this.pond?.number || this.nextNumber).padStart(2, '0')}`;
    }

    get previewName(): string {
        return `${this.namePrefix.name} ${this.pond?.number || this.nextNumber}`;
    }

    get systemWarning(): string | null {
        const system = this.pond?.farmingSystemOverride ?? this.farmSystem;
        return this.pond ? pondSystemWarning(Number(this.pond.constructionType), Number(system)) : null;
    }

    ngOnInit(): void {
        // Detail routes reuse this component when only the :id changes, so reload on every change.
        this.route.paramMap.subscribe(() => this.init());
    }

    async init(): Promise<void> {
        const id = this.param('id');
        this.isNew = !id;
        this.tabChosen = false;
        if (this.isNew) {
            const [prefixes, farmSystem] = await Promise.all([this.api.get<any[]>('Pond', 'GetPrefixes'), this.api.get<number>('Pond', 'GetFarmFarmingSystem')]);
            this.prefixes = prefixes;
            this.farmSystem = farmSystem;
            this.pond = {
                id: '00000000-0000-0000-0000-000000000000',
                prefixId: null,
                number: null,
                areaM2: null,
                lengthM: null,
                widthM: null,
                maxDepthM: null,
                constructionType: 1,
                farmingSystemOverride: null,
                inletType: '',
                outletType: '',
                aerationSystem: '',
            };
        } else {
            this.load(id);
        }
    }

    async load(id: string): Promise<void> {
        this.pond = await this.api.get<any>('Pond', 'Get', { id });
        this.original = { areaM2: Number(this.pond.areaM2), maxDepthM: Number(this.pond.maxDepthM) };
        this.editing = false;
        this.editEntry = null;
        this.prepAction = null;
        if (!this.tabChosen) {
            const wanted = this.query('tab');
            this.tab = this.tabs.some((x) => x.id === wanted) ? wanted! : 'overview';
            this.tabChosen = true;
        }
        this.setPageTitle(this.pond ? `Pond ${this.pond.pondCode}` : null);
        this.farmSystem = this.pond.farmFarmingSystem;
        const draft = FormDrafts.load<any>(this.prepDraftKey);
        this.prep = draft ? { ...this.newPrep(), ...draft.data } : this.newPrep();
        this.prep.usages = (this.prep.usages ?? []).map((u: any) => this.newUsage(u.lotId, u.quantity));
        if (!this.prep.usages.length) {
            this.prep.usages = [this.newUsage()];
        }
        this.prepRestored = !!draft;
        await this.loadPrepLots();
        this.newStatus = this.pond.manualStatus;
        this.statusNote = '';
    }

    async save(): Promise<void> {
        if (this.isNew) {
            let id: string;
            if (await this.act(async () => (id = await this.api.post<string>('Pond', 'Create', this.pond)))) {
                this.notifySaved('Pond created. Status: Available.');
                this.router.navigate(['/app/ponds', id], { replaceUrl: true });
            }
        } else if (await this.act(() => this.api.put('Pond', 'Update', this.pond))) {
            this.notifySaved('Pond saved.');
            this.load(this.pond.id);
        }
    }

    private newPrep(): any {
        return { observedAt: FarmTime.nowInput(), kind: 1, description: '', usages: [this.newUsage()], clientRequestId: newGuid() };
    }

    private get prepDraftKey(): string {
        return `prep.${this.pond?.id}`;
    }

    /** Per-user draft of the preparation entry (AC-25); deleted on save or discard. */
    keepPrepDraft(): void {
        if (this.pond?.id && (this.prep.description?.trim() || this.prep.kind === 2)) {
            FormDrafts.save(this.prepDraftKey, this.prep);
        }
    }

    discardPrep(): void {
        FormDrafts.clear(this.prepDraftKey);
        this.prep = this.newPrep();
        this.prepRestored = false;
    }

    async addPrep(): Promise<void> {
        const body = { pondId: this.pond.id, ...this.entryBody(this.prep), clientRequestId: this.prep.clientRequestId };
        let kept = false;
        let saved: any;
        const label = `Preparation entry, ${this.pond.pondCode}, ${FarmTime.dateTime(body.observedAt)}`;
        if (await this.act(async () => {
            saved = await this.outbox.save('Pond', 'AddPreparationEntry', body, label);
            kept = saved.kept;
        })) {
            FormDrafts.clear(this.prepDraftKey);
            if (kept) {
                // DEC-135: kept on this tablet; the pond's list shows it once it reaches the server.
                this.prep = this.newPrep();
                this.prepRestored = false;
                this.feedback.toast({ tone: 'info', text: 'Preparation entry kept on this tablet.', detail: 'Sent by itself when the farm server can be reached; the list shows it then.' });
                return;
            }
            this.notifySaved('Preparation entry added.');
            this.showStockWarnings(saved?.result);
            this.load(this.pond.id);
        }
    }

    async archive(): Promise<void> {
        const message = `Pond ${this.pond.pondCode} will be hidden from the pond list and cannot be edited, prepared or stocked. Its batches and history are kept, and its number and code stay reserved. You can restore it later.`;
        if (!(await this.confirm(message, `Archive pond ${this.pond.pondCode}?`))) {
            return;
        }
        if (await this.act(() => this.api.post('Pond', 'Archive', { id: this.pond.id }))) {
            this.notifySaved(`Pond ${this.pond.pondCode} archived.`);
            this.load(this.pond.id);
        }
    }

    async restore(): Promise<void> {
        if (!(await this.confirm(`Pond ${this.pond.pondCode} will show in the pond list again and can be edited, prepared and stocked.`, `Restore pond ${this.pond.pondCode}?`))) {
            return;
        }
        if (await this.act(() => this.api.post('Pond', 'Restore', { id: this.pond.id }))) {
            this.notifySaved(`Pond ${this.pond.pondCode} restored.`);
            this.load(this.pond.id);
        }
    }

    async setStatus(): Promise<void> {
        if (await this.act(() => this.api.post('Pond', 'SetManualStatus', { id: this.pond.id, manualStatus: this.newStatus, note: this.statusNote }))) {
            this.notifySaved('Status changed.');
            this.load(this.pond.id);
        }
    }

    /** Whether a folded pond field holds something, so its section opens by itself (DEC-96). */
    hasPondExtras(): boolean {
        return [this.pond.inletType, this.pond.outletType, this.pond.aerationSystem, this.pond.latitude, this.pond.longitude].some((v) => v != null && v !== '');
    }

    lotNo(n: number | null | undefined): string {
        return n == null ? '' : String(n).padStart(2, '0');
    }
}
