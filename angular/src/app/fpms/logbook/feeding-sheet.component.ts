import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { batchCycle } from '@shared/fpms/labels';
import { FpmsPage } from '@shared/fpms/fpms-page';
import { FarmTime, newGuid } from '@shared/fpms/farm-time';
import { FormDrafts, OpsMemory } from '@shared/fpms/drafts';
import { FPMS_IMPORTS } from '../shared-imports';
import { FpmsOption } from '@shared/fpms/search-select.component';
import { EntryCheckComponent } from '../entry-check.component';

interface Line {
    key: number;
    lotId: string;
    kg: number | null;
    /** Display unit for entry ('kg' or 'g'); always converted to kg when saved (C-06). */
    unit?: 'kg' | 'g';
}

interface Entry {
    open: boolean;
    /** 1 = Fed, 2 = Not fed (DEC-50). */
    status: number;
    /** Each feeding tray's leftover feed in percent (DEC-182, DEC-184): 0 cleared, 1 to 100 left, null not checked. */
    trays: (number | null)[];
    lines: Line[];
    notes: string;
    /** Optional time of feeding, 24-hour "HH:mm" (DEC-71). */
    fedAt: string;
    clientRequestId: string;
}

/**
 * Feeding (Ref 6.1; Journey 4; AC-11, AC-22, AC-25; DEC-50, DEC-54, DEC-61): the farm's scheduled feedings (four by
 * default) for every open batch on the farm on one day, listed by pond (a pond filter is optional). A session is either Fed, with kilograms from one or more feed
 * lots, or Not fed. Saving a session that already exists corrects it (stock is reversed and drawn again). Unsaved entries
 * are kept as a per-user draft in the browser.
 */

/** The pond filter's value for every pond the person looks after (DEC-127). */
const MINE = 'mine';
@Component({
    standalone: true,
    imports: [...FPMS_IMPORTS, EntryCheckComponent],
    template: `
        <fpms-page-header [narrow]="true" title="Feeding" subtitle="Each feeding in the farm's schedule, for every stocked pond on one day.">
            <a class="fpms-button fpms-button-secondary" [routerLink]="['/app/logbook/sheets']" [queryParams]="{ sheet: 'feeding' }">Print log sheet</a>
        </fpms-page-header>
        <section class="fpms-page">
            <div class="fpms-page-inner fpms-narrow">
                <!-- One line of filters on the page ground (DEC-105), not a box of its own. -->
                <div class="fpms-filter-bar fpms-space-bottom-3">
                    @if (!inWizard) {
                        <label class="fpms-filter">
                            <span class="fpms-filter-name">Pond</span>
                            <fpms-select [(ngModel)]="batchFilter" (ngModelChange)="load()" ariaLabel="Ponds" [compact]="true" [options]="pondFilterChoices()" />
                        </label>
                    }
                    <label class="fpms-filter">
                        <span class="fpms-filter-name">Date</span>
                        <input type="date" [(ngModel)]="feedDate" (ngModelChange)="load()" [max]="today" />
                    </label>
                    <button type="button" class="fpms-button fpms-button-secondary" (click)="feedDate = today; load()" [disabled]="feedDate === today">Today</button>
                </div>
                @if (!batches.length && !loading && !loadError) {
                    <p class="fpms-muted">No pond is stocked. Stock a batch first (Production → Stock a batch).</p>
                }

                @if (restoredAt) {
                    <div class="fpms-alert fpms-alert-info fpms-flex fpms-align-center-items" role="status">
                        <i class="fas fa-history fpms-icon-gap"></i>
                        <span class="fpms-margin-auto-end">Your unsaved feeding entries from {{ restoredAt | farmDateTime }} were restored.</span>
                        <button type="button" class="fpms-button fpms-button-compact fpms-button-secondary" (click)="discardDraft()">Discard draft</button>
                    </div>
                }

                @if (keptCount) {
                    <div class="fpms-alert fpms-alert-info fpms-flex fpms-align-center-items" role="status">
                        <i class="fas fa-cloud-upload-alt fpms-icon-gap" aria-hidden="true"></i>
                        <span class="fpms-margin-auto-end">
                            {{ keptCount }} feeding{{ keptCount === 1 ? ' is' : 's are' }} kept on this tablet: the farm server could not be reached.
                            {{ keptCount === 1 ? 'It is' : 'They are' }} sent by {{ keptCount === 1 ? 'itself' : 'themselves' }} when the connection is back; until then the sheet does not show {{ keptCount === 1 ? 'it' : 'them' }}.
                        </span>
                        <button type="button" class="fpms-button fpms-button-compact fpms-button-secondary" (click)="openOutbox()">See kept entries</button>
                    </div>
                }

                @if (results.length) {
                    <!-- After saving (DEC-118): what was saved, one feeding per row, and anything to check. Each saved tile is marked too. -->
                    <section class="fpms-panel fpms-saved" [class.fpms-saved-warn]="hasWarnings" aria-labelledby="fs-saved-h">
                        <div class="fpms-panel-body">
                            <h3 id="fs-saved-h" class="fpms-saved-h">
                                <i class="fas fa-check-circle" aria-hidden="true"></i>
                                Saved {{ results.length }} feeding{{ results.length === 1 ? '' : 's' }}
                                <span class="fpms-saved-when">{{ feedDate | farmDate }} · {{ savedKg | num: 3 : true }} kg from stock</span>
                            </h3>
                            <dl class="fpms-facts fpms-no-bottom">
                                @for (r of results; track $index) {
                                    <div>
                                        <dt>{{ r.session.pondCode }} · {{ r.session.session | label: L.FeedingSessions }}{{ r.wasUpdate ? ' (corrected)' : '' }}</dt>
                                        <dd>{{ describeSaved(r.session) }}</dd>
                                    </div>
                                }
                            </dl>
                            @if (hasWarnings) {
                                <h4 class="fpms-section-h fpms-space-top-3">Check this</h4>
                                <ul class="fpms-notices fpms-saved-notices">
                                    @for (r of results; track $index) {
                                        @for (w of r.warnings; track $index) {
                                            <li class="warn"><i class="fas fa-exclamation-triangle" aria-hidden="true"></i><span>{{ r.session.pondCode }} {{ r.session.session | label: L.FeedingSessions }}: {{ w.message }}</span></li>
                                        }
                                    }
                                </ul>
                            }
                            <!-- What next (DEC-173): the sheet stays open for the next feeding; these are places to go. -->
                            <nav class="fpms-go" aria-label="Go to">
                                <span class="fpms-go-label">Go to</span>
                                @if (focusBatchId) {
                                    <a [routerLink]="['/app/production/batches', focusBatchId]" [queryParams]="{ tab: 'feeding' }">Batch feeding</a>
                                }
                                <a routerLink="/app/overview/log-status">Daily log status</a>
                                <a routerLink="/app/logbook/new">Record other operations</a>
                            </nav>
                        </div>
                    </section>
                }

                @if (!selectableFeedLots.length && !loading && !loadError) {
                    <div class="fpms-alert fpms-alert-info fpms-small">
                        No feed receipts are currently usable. Ask a Farm Owner to record a stock receipt or reconcile stock and expiry in Inventory.
                    </div>
                }

                @if (loading) {
                    <fpms-loading></fpms-loading>
                } @else if (loadError) {
                    <div class="fpms-alert fpms-alert-danger" role="alert">
                        <p>The feeding sheet could not be loaded. Check your connection and try again. Entries already kept on this tablet are not lost.</p>
                        <button type="button" class="fpms-button fpms-button-compact fpms-button-danger" [disabled]="loading" (click)="retry()">Try again</button>
                    </div>
                } @else if (sheet) {
                    @for (row of sheet.rows; track row.batchId) {
                        <div class="fpms-panel" [class.fpms-panel-outline]="row.batchId === focusBatchId" [class.fpms-panel-primary]="row.batchId === focusBatchId">
                            <div class="fpms-panel-head fpms-flex fpms-align-center-items">
                                <h3 class="fpms-panel-title fpms-margin-auto-end">
                                    <a [routerLink]="['/app/production/batches', row.batchId]" [title]="row.batchCode"><span class="fpms-pond-tag">{{ row.pondCode }}</span> <span class="fpms-muted tw:font-normal">{{ batchCycle(row.batchCode) }}</span></a>
                                </h3>
                                <span class="fpms-muted">{{ plannedDone(row) }} of {{ plannedCount(row) }} entered{{ extraCount(row) ? ' · ' + extraCount(row) + ' extra' : '' }} · {{ fedKg(row) | num: 3 : true }} kg</span>
                                @if (row.status !== 2) { <fpms-badge class="fpms-space-start-2" [text]="row.status | label: L.BatchStatuses"></fpms-badge> }
                            </div>
                            <div class="fpms-panel-body">
                                <!-- A tile per feeding (DEC-96); each keeps its own height, so an open one does not stretch its neighbour (DEC-105). -->
                                <div class="fpms-slots">
                                    @for (s of slots(row); track s) {
                                        <div class="fpms-slots-cell">
                                            @let existing = row.sessions[s - 1];
                                            @let e = entry(row.batchId, s);
                                            <div class="fpms-slot" [class.fpms-slot-justsaved]="!e.open && !!justSaved[row.batchId + '.' + s]" [class.fpms-slot-open]="e.open" [class.fpms-slot-now]="!existing && !e.open && currentSlot(row) === s" [class.fpms-slot-later]="!existing && !e.open && isLater(s, row)" [class.fpms-slot-fed]="existing && existing.status !== 2 && !e.open" [class.fpms-slot-skipped]="existing && existing.status === 2 && !e.open">
                                                <div class="fpms-flex fpms-align-center-items fpms-space-bottom-1">
                                                    @if (!existing) {
                                                        <div class="fpms-check fpms-check-box fpms-margin-auto-end">
                                                            <input type="checkbox" class="fpms-check-input" [id]="'fed' + row.batchId + s" [(ngModel)]="e.open" (ngModelChange)="keepDraft()" [disabled]="!canCreate || !selectableFeedLots.length" />
                                                            <label class="fpms-check-label fpms-weight-bold" [for]="'fed' + row.batchId + s">Record {{ s | label: L.FeedingSessions }}</label>
                                                            @if (isExtra(s, row)) { <span class="fpms-chip fpms-space-start-1">Extra</span> }
                                                        </div>
                                                        @if (usualTime(s, row)) {
                                                            <span class="fpms-slot-time" title="Usual time"><i class="far fa-clock" aria-hidden="true"></i><span class="fpms-visually-hidden">usually </span>{{ usualTime(s, row) }}</span>
                                                        }
                                                    } @else if (existing.status === 2) {
                                                        <strong class="fpms-margin-auto-end">{{ s | label: L.FeedingSessions }}@if (isExtra(s, row)) { <span class="fpms-chip">Extra</span> }: <span class="fpms-muted">Not fed</span></strong>
                                                    } @else {
                                                        <strong class="fpms-margin-auto-end">{{ s | label: L.FeedingSessions }}@if (isExtra(s, row)) { <span class="fpms-chip">Extra</span> }: {{ existing.kg | num: 3 : true }} kg</strong>
                                                    }
                                                    @if (existing) {
                                                        @if (existing.canEdit && !e.open) {
                                                            <button type="button" class="fpms-button fpms-button-compact fpms-button-outline fpms-icon-gap" (click)="startEdit(row.batchId, s, existing)">Correct</button>
                                                        }
                                                        @if (existing.canVoid && !e.open && voiding?.id !== existing.id) {
                                                            <button type="button" class="fpms-button fpms-button-compact fpms-button-danger" (click)="voiding = { id: existing.id, reason: '' }">Void</button>
                                                        }
                                                    }
                                                </div>

                                                @if (!existing && !e.open && currentSlot(row) === s) {
                                                    <div class="fpms-slot-tag">Current feeding</div>
                                                }
                                                @if (existing && !e.open && justSaved[row.batchId + '.' + s]; as w) {
                                                    <div class="fpms-slot-saved" role="status"><i class="fas fa-check" aria-hidden="true"></i>Saved just now</div>
                                                    @for (m of w.warnings; track $index) {
                                                        <div class="fpms-slot-warn"><i class="fas fa-exclamation-triangle fpms-icon-gap" aria-hidden="true"></i>{{ m }}</div>
                                                    }
                                                }
                                                @if (existing && !e.open) {
                                                    <div class="fpms-small">
                                                        @for (l of existing.lines; track l.lotId) {
                                                            <div>{{ l.label }}{{ existing.lines.length > 1 ? ': ' + (l.kg | num: 3 : true) + ' kg' : '' }}</div>
                                                        }
                                                        @if (traysText(existing)) {
                                                            <div><strong>{{ traysText(existing) }}</strong></div>
                                                        }
                                                        @if (existing.notes) { <div>{{ existing.notes }}</div> }
                                                        <div class="fpms-muted">{{ existing.fedAtTime ? 'Fed ' + existing.fedAtTime + ' · ' : '' }}{{ existing.recordedBy }}, {{ existing.creationTime | farmDateTime }}</div>
                                                    </div>
                                                    @if (flagged(existing.id) && !justSaved[row.batchId + '.' + s] && voiding?.id !== existing.id) {
                                                        <div class="fpms-space-top-2">
                                                            <fpms-entry-check [record]="2" [recordId]="existing.id" [flags]="feedFlags" [compact]="true" [canCorrect]="!!existing.canEdit" [canVoid]="!!existing.canVoid" (correct)="startEdit(row.batchId, s, existing)" (voidIt)="voiding = { id: existing.id, reason: '' }" (changed)="reloadFlags()"></fpms-entry-check>
                                                        </div>
                                                    }
                                                    @if (voiding?.id === existing.id) {
                                                        <div class="fpms-space-top-2">
                                                            <label class="fpms-small fpms-space-bottom-1" [for]="'vr' + existing.id">Reason for voiding <span class="fpms-danger">*</span></label>
                                                            <input [id]="'vr' + existing.id" class="fpms-control fpms-control-compact fpms-space-bottom-1" [(ngModel)]="voiding.reason" maxlength="500" placeholder="e.g. entered on the wrong pond" />
                                                            <button type="button" class="fpms-button fpms-button-compact fpms-button-danger-solid fpms-icon-gap" (click)="voidSession(existing)" [disabled]="busy() || !voiding.reason.trim()">Void feeding</button>
                                                            <button type="button" class="fpms-button fpms-button-compact fpms-button-secondary" (click)="voiding = null">Cancel</button>
                                                            <small class="fpms-block fpms-muted fpms-space-top-1">Its feed is returned to stock with reversing movements.</small>
                                                        </div>
                                                    }
                                                }

                                                @if (e.open) {
                                                    <div class="fpms-button-group fpms-button-group-toggle fpms-space-bottom-2" role="group" aria-label="Fed or not fed">
                                                        <button type="button" class="fpms-button" [class.fpms-button-primary]="e.status === 1" [class.fpms-button-outline]="e.status !== 1" [attr.aria-pressed]="e.status === 1" (click)="setFed(e)">Fed</button>
                                                        <button type="button" class="fpms-button" [class.fpms-button-secondary]="e.status === 2" [class.fpms-button-outline]="e.status !== 2" [attr.aria-pressed]="e.status === 2" (click)="setNotFed(e)">Not fed</button>
                                                    </div>
                                                    @if (e.status === 1 && previousFed(row, s); as prev) {
                                                        <!-- DEC-127: the day's routine repeats; one tap copies the last feeding's receipt and kilos, to adjust. -->
                                                        <button type="button" class="fpms-button fpms-button-compact fpms-button-outline fpms-same-as fpms-space-bottom-2" (click)="sameAs(e, prev)">
                                                            <i class="fas fa-redo fpms-icon-gap" aria-hidden="true"></i>Same as {{ prev.session | label: L.FeedingSessions }} · {{ kgOf(prev) | num: 1 }} kg
                                                        </button>
                                                    }
                                                    @if (e.status === 2) {
                                                        <small class="fpms-block fpms-muted fpms-space-bottom-1">Saved as a deliberate skip (for example a molt, a treatment or bad weather). No stock is drawn.</small>
                                                    }
                                                    @for (l of (e.status === 1 ? e.lines : []); track l.key) {
                                                        <!-- The receipt on its own line, so its name is never cut off; its amount + unit toggle under it. -->
                                                        <div class="fpms-feed-line fpms-space-bottom-1">
                                                            <div class="lot">
                                                                <fpms-select [compact]="true" [(ngModel)]="l.lotId" (ngModelChange)="keepDraft()" ariaLabel="Feed receipt" placeholder="Choose a receipt" [options]="lotChoices(l)" />
                                                            </div>
                                                            <div class="kg">
                                                                <div class="fpms-input-group fpms-input-group-compact">
                                                                    <input type="number" [min]="l.unit === 'g' ? 1 : 0.001" [max]="l.unit === 'g' ? 1000000 : 1000" [step]="l.unit === 'g' ? 1 : 0.001" inputmode="decimal" class="fpms-control" [(ngModel)]="l.kg" (ngModelChange)="keepDraft()" [attr.aria-label]="l.unit === 'g' ? 'Grams fed' : 'Kilograms fed'" />
                                                                    <div class="fpms-input-group-append">
                                                                        <button type="button" class="fpms-button fpms-button-compact fpms-button-outline" (click)="toggleUnit(l)" title="Switch between kg and g">{{ l.unit === 'g' ? 'g' : 'kg' }}</button>
                                                                    </div>
                                                                </div>
                                                            </div>
                                                            <div class="rm">
                                                                @if (e.lines.length > 1) {
                                                                    <button type="button" class="fpms-button fpms-button-compact fpms-button-link fpms-danger fpms-padding-inline-0" (click)="removeLine(e, l)" aria-label="Remove feed receipt"><i class="fas fa-times"></i></button>
                                                                }
                                                            </div>
                                                        </div>
                                                        @if (l.unit === 'g' && l.kg > 0) {
                                                            <small class="fpms-block fpms-muted fpms-space-bottom-1">= {{ lineKg(l) | num: 3 : true }} kg</small>
                                                        }
                                                        @if (short(l)) {
                                                            <small class="fpms-block fpms-warning-text fpms-space-bottom-1"><i class="fas fa-exclamation-triangle fpms-icon-gap"></i>More than this receipt's stock on hand; it will save and be flagged for reconciliation.</small>
                                                        }
                                                    }
                                                    @if (e.status === 1) {
                                                        <button type="button" class="fpms-button fpms-button-compact fpms-button-link fpms-padding-inline-0" (click)="addLine(e)"><i class="fas fa-plus fpms-icon-gap" aria-hidden="true"></i>Another feed</button>
                                                    }
                                                    @if (e.status === 1) {
                                                        <div class="fpms-grid-row fpms-align-center-items fpms-space-top-1">
                                                            <label class="fpms-col-auto fpms-no-bottom" [for]="'fat' + row.batchId + s">Time fed @if (isExtra(s, row)) { <span class="fpms-danger">*</span> } @else { <span class="fpms-weight-normal fpms-muted">(optional)</span> }</label>
                                                            <div class="fpms-col-auto">
                                                                <input type="time" class="fpms-control fpms-control-compact" [id]="'fat' + row.batchId + s" [(ngModel)]="e.fedAt" (ngModelChange)="keepDraft()" />
                                                            </div>
                                                            @if (isExtra(s, row) && !e.fedAt) { <small class="fpms-col-12 fpms-muted">An extra feeding needs the time it was fed.</small> }
                                                        </div>
                                                        <!-- DEC-182: one check per feeding tray; a pond can have two or more, added the same way as another feed. -->
                                                        <div class="fpms-tray-inputs fpms-space-top-2" role="group" [attr.aria-label]="'Feeding tray checks, ' + row.pondCode">
                                                            <span class="fpms-group-label">Feeding tray check
                                                                @if (trayExpected(row)) { <span class="fpms-weight-normal fpms-muted">(expected at this feeding)</span> } @else { <span class="fpms-weight-normal fpms-muted">(optional)</span> }</span>
                                                            @for (t of e.trays; track $index; let ti = $index) {
                                                                <div class="fpms-tray-input">
                                                                    <!-- DEC-184: how much feed is left in the tray; 0 is cleared, empty is not checked. -->
                                                                    <label class="fpms-filter fpms-tray-box">
                                                                        <span class="fpms-filter-name">Tray {{ ti + 1 }}</span>
                                                                        <input type="number" min="0" max="100" step="5" inputmode="numeric" [id]="'tr' + row.batchId + s + '-' + ti" [ngModel]="t" (ngModelChange)="setTray(e, ti, $event)" placeholder="not checked" [attr.aria-label]="'Tray ' + (ti + 1) + ' feed left, percent'" />
                                                                        <span class="fpms-filter-name fpms-tray-unit">% left</span>
                                                                    </label>
                                                                    @if (e.trays.length > 1) {
                                                                        <button type="button" class="fpms-button fpms-button-compact fpms-button-link fpms-danger fpms-padding-inline-0" (click)="removeTray(e, ti)" [attr.aria-label]="'Remove tray ' + (ti + 1)"><i class="fas fa-times" aria-hidden="true"></i></button>
                                                                    }
                                                                </div>
                                                            }
                                                            <small class="fpms-help fpms-muted fpms-tray-hint">0 = cleared (all eaten). Leave empty if the tray was not checked.</small>
                                                            @if (e.trays.length < maxTrays) {
                                                                <button type="button" class="fpms-button fpms-button-compact fpms-button-link fpms-padding-inline-0" (click)="addTray(e)"><i class="fas fa-plus fpms-icon-gap" aria-hidden="true"></i>Another tray</button>
                                                            }
                                                        </div>
                                                    }
                                                    @if (e.status === 2) {
                                                        <div class="fpms-space-top-1" role="group" aria-label="Common reasons">
                                                            @for (r of notFedReasons; track r) {
                                                                <button type="button"
                                                                    class="fpms-button fpms-button-compact fpms-space-y-0 fpms-padding-inline-2 fpms-icon-gap fpms-space-bottom-1"
                                                                    [class.fpms-button-secondary]="e.notes === r"
                                                                    [class.fpms-button-outline]="e.notes !== r"
                                                                    [attr.aria-pressed]="e.notes === r"
                                                                    (click)="selectNotFedReason(e, r)">{{ r }}</button>
                                                            }
                                                        </div>
                                                    }
                                                    <input class="fpms-control fpms-control-compact fpms-space-top-1" [(ngModel)]="e.notes" (ngModelChange)="keepDraft()" maxlength="500" [placeholder]="e.status === 2 ? 'Reason (optional): pick one above or type your own' : 'Notes (optional)'" aria-label="Notes" />
                                                    @if (existing) {
                                                        <button type="button" class="fpms-button fpms-button-compact fpms-button-link fpms-padding-inline-0" (click)="cancelEdit(row.batchId, s)">Cancel correction</button>
                                                    }
                                                    @if (e.status === 1 && total(e) > 1000) {
                                                        <small class="fpms-block fpms-danger">More than 1,000 kg in one feeding is not allowed.</small>
                                                    }
                                                }
                                            </div>
                                        </div>
                                    }
                                </div>
                                <!-- DEC-206: a feeding beyond the plan, for example after a heavy molt or when trays came back clean. -->
                                @if (canAddExtra(row)) {
                                    <button type="button" class="fpms-button fpms-button-compact fpms-button-outline fpms-space-top-2" (click)="addExtra(row)">
                                        <i class="fas fa-plus fpms-icon-gap" aria-hidden="true"></i>Add an extra feeding
                                    </button>
                                }
                            </div>
                        </div>
                    } @empty {
                        <fpms-empty text="No pond is stocked on this date." icon="fas fa-utensils"></fpms-empty>
                    }

                    @if (canCreate && sheet.rows.length) {
                        <div class="fpms-flex fpms-align-center-items fpms-space-bottom-3 fpms-savebar" [class.fpms-savebar-sticky]="!inWizard">
                            <button type="button" class="fpms-button fpms-button-primary fpms-button-large fpms-space-end-3 fpms-nowrap" (click)="save()" [disabled]="busy() || !pending().length || !valid()">
                                @if (busy()) { <i class="fas fa-spinner fa-spin fpms-icon-gap"></i> }
                                Save {{ pending().length || '' }} feeding{{ pending().length === 1 ? '' : 's' }}
                            </button>
                            <span class="fpms-small fpms-muted">Only ticked or corrected feedings are saved; fed ones draw stock from their lots.</span>
                        </div>
                    }
                }
            </div>
        </section>
    `,
})
export class FeedingSheetComponent extends FpmsPage implements OnInit {
    /** Unsaved entries are kept as a browser draft, so leaving never needs to ask. */
    protected override keepsDrafts = true;
    /** Quick picks for why a feeding was skipped; they only fill the reason text, which staff can still edit (DEC-61). */
    /** DEC-197: the farm checks trays after every feeding; a feeding saved without a check shows as a gap in the daily records. */
    trayExpected(row: any): boolean {
        return !!(row?.trayCheckEveryFeeding ?? this.sheet?.trayCheckEveryFeeding);
    }

    readonly notFedReasons = ['Molting', 'Rain / weather', 'Low DO', 'Treatment', 'Tray not cleared', 'Power outage'];

    /** Back to Fed: a quick reason picked while Not fed was chosen is not a note on a feeding that happened. */
    /** The day's latest fed feeding before this one, for "Same as" (DEC-127); null when there is none. */
    previousFed(row: any, s: number): any {
        for (let k = s - 2; k >= 0; k--) {
            const x = row.sessions?.[k];
            if (x && x.status !== 2 && x.lines?.length) {
                return x;
            }
        }
        return null;
    }

    kgOf(x: any): number {
        return (x.lines ?? []).reduce((sum: number, l: any) => sum + (Number(l.kg) || 0), 0);
    }

    /** Copies a feeding's lots and kilos into this one; the time fed and notes stay as typed. */
    sameAs(e: Entry, prev: any): void {
        e.status = 1;
        e.lines = prev.lines
            .filter((l: any) => this.lotSelectable(this.feedLots.find((o: any) => o.lotId === l.lotId)))
            .map((l: any) => this.newLine(l.lotId, l.kg));
        if (!e.lines.length) {
            e.lines = [this.newLine()];
        }
        this.keepDraft();
    }

    setFed(e: Entry): void {
        e.status = 1;
        if (this.notFedReasons.includes(e.notes)) {
            e.notes = '';
        }
        this.keepDraft();
    }

    setNotFed(e: Entry): void {
        e.status = 2;
        this.keepDraft();
    }

    selectNotFedReason(e: Entry, reason: string): void {
        e.notes = e.notes === reason ? '' : reason;
        this.keepDraft();
    }
    loading = true;
    /** The ponds and feed lots, or the day's sheet, could not be read; the page offers Try again. */
    loadError = false;
    private started = false;
    batches: any[] = [];
    batchFilter: string | null = null;
    readonly MINE = MINE;

    mineCount(): number {
        return this.batches.filter((b) => b.isMine).length;
    }
    feedDate = FarmTime.today();
    focusBatchId: string | null = null;
    /** Shown in the logging wizard, which has already fixed the pond. */
    readonly inWizard = !!this.embedded;
    sheet: any = null;
    feedLots: any[] = [];
    get selectableFeedLots(): any[] {
        return this.feedLots.filter((lot) => this.lotSelectable(lot));
    }
    lotSelectable(lot: any): boolean {
        return !!lot && Number(lot.quantityOnHand) > 0 && lot.isExpired !== true;
    }
    lotOptions(line: Line): any[] {
        const selected = this.feedLots.find((lot) => lot.lotId === line.lotId);
        if (selected && !this.lotSelectable(selected) && !this.selectableFeedLots.some((lot) => lot.lotId === selected.lotId)) {
            return [...this.selectableFeedLots, selected];
        }
        return this.selectableFeedLots;
    }
    /** DEC-224: the receipt picker's choices; a receipt that cannot be used now stays only on a line that has it. */
    lotChoices(line: Line): FpmsOption[] {
        return this.lotOptions(line).map((o) => ({ value: o.lotId, label: this.lotLabel(o), hint: o.itemName, disabled: (!this.lotSelectable(o) && line.lotId !== o.lotId) || undefined }));
    }

    /** DEC-224: the pond filter's choices. */
    pondFilterChoices(): FpmsOption[] {
        const lead: FpmsOption[] = [{ value: null, label: 'All stocked ponds' }];
        if (this.mineCount() > 1) {
            lead.push({ value: MINE, label: `Your ponds (${this.mineCount()})` });
        }
        return [...lead, ...(this.batches ?? []).map((b: any) => ({ value: b.id, label: `${b.pondCode} · ${b.cycleCode ?? b.batchCode}${b.isMine ? ' (yours)' : ''}` }))];
    }

    lotLabel(lot: any): string {
        if (lot.isExpired) return `${lot.label} — expired`;
        if (Number(lot.quantityOnHand) <= 0) return `${lot.label} — 0 kg on hand`;
        return lot.label;
    }

    private refreshFeedLots(lots: any[]): void {
        const usable = lots.filter((lot) => this.lotSelectable(lot));
        const correctionLots: any[] = [];
        for (const [key, entry] of Object.entries(this.entries)) {
            if (!entry.open || entry.status === 2) continue;
            const [batchId, sessionText] = key.split('.');
            if (!this.existingOf(batchId, Number(sessionText))) continue;
            for (const line of entry.lines) {
                const historical = this.feedLots.find((lot) => lot.lotId === line.lotId);
                if (historical && !this.lotSelectable(historical) && !usable.some((lot) => lot.lotId === historical.lotId)) {
                    correctionLots.push(historical);
                }
            }
        }
        this.feedLots = [...usable, ...correctionLots.filter((lot, index, all) => all.findIndex((x) => x.lotId === lot.lotId) === index)];
    }
    entries: Record<string, Entry> = {};
    results: any[] = [];
    restoredAt: string | null = null;
    voiding: { id: string; reason: string } | null = null;
    private lineKey = 0;

    get canCreate(): boolean {
        return this.can('Farm.Logs.Create');
    }

    get hasWarnings(): boolean {
        return this.results.some((r) => r.warnings?.length);
    }

    async ngOnInit(): Promise<void> {
        FormDrafts.purgeExpired();
        this.loading = true;
        this.loadError = false;
        let batches: any[];
        let lots: any[];
        try {
            [batches, lots] = await Promise.all([
                this.api.get<any[]>('Batch', 'GetAll', { openOnly: true }),
                this.api.get<any[]>('Inventory', 'GetLotOptions', { category: 1 }),
            ]);
        } catch (error) {
            console.warn(error);
            this.loadError = true;
            this.loading = false;
            return;
        }
        this.started = true;
        this.batches = batches.sort((x, y) => String(x.pondCode).localeCompare(String(y.pondCode), undefined, { numeric: true }));
        this.refreshFeedLots(lots);
        this.focusBatchId = this.query('batchId');
        if (this.inWizard && this.focusBatchId) {
            // The wizard is for one pond: only that pond's sessions are listed.
            this.batchFilter = this.focusBatchId;
        } else if (!this.focusBatchId) {
            // A technician starts on the pond they look after (DEC-127); "All stocked ponds" is one choice away.
            const mine = this.batches.filter((b) => b.isMine);
            if (mine.length) {
                this.batchFilter = mine.length === 1 ? mine[0].id : MINE;
            }
        }
        const date = this.query('date');
        if (date && /^\d{4}-\d{2}-\d{2}$/.test(date) && date <= this.today) {
            this.feedDate = date;
        }
        // DEC-54: the sheet is farm-wide by default; the pond filter is chosen on the page.
        await this.load();
    }

    private get draftKey(): string {
        return `feeding.${this.batchFilter ?? 'farm'}.${this.feedDate}`;
    }

    /** Feedings of this visit kept on this tablet (DEC-135). */
    keptCount = 0;

    openOutbox(): void {
        this.outbox.panelOpen.set(true);
    }

    /** The pond code of a row on the sheet, for the kept entry's name. */
    private pondOf(batchId: string): string {
        return (this.sheet?.rows ?? []).find((r: any) => r.batchId === batchId)?.pondCode ?? '';
    }

    /** Try again: the ponds and feed lots first when those failed, else the day's sheet. */
    async retry(): Promise<void> {
        await (this.started ? this.load() : this.ngOnInit());
    }

    async load(): Promise<void> {
        this.loadError = false;
        this.keptCount = 0;
        this.results = [];
        this.justSaved = {};
        this.voiding = null;
        this.restoredAt = null;
        if (!this.feedDate) {
            this.sheet = null;
            this.loading = false;
            return;
        }
        this.loading = true;
        const one = this.batchFilter && this.batchFilter !== MINE ? this.batchFilter : null;
        if (one) {
            OpsMemory.set({ ...OpsMemory.get(), batchId: one });
        }
        const params: any = { feedDate: this.feedDate };
        if (one) {
            params.batchId = one;
        }
        const sheet = await this.run(() => this.api.get<any>('Feeding', 'GetSheet', params));
        if (sheet === undefined) {
            this.sheet = null;
            this.loadError = true;
            this.loading = false;
            return;
        }
        await this.reloadFlags();
        // "Your ponds" (DEC-127): the farm's sheet, cut to the ponds this person looks after.
        const mine = new Set(this.batches.filter((b) => b.isMine).map((b) => b.id));
        this.sheet = sheet && this.batchFilter === MINE ? { ...sheet, rows: (sheet.rows ?? []).filter((r: any) => mine.has(r.batchId)) } : sheet;
        this.entries = {};
        for (const row of this.sheet?.rows ?? []) {
            for (const s of this.slots(row)) {
                this.entries[`${row.batchId}.${s}`] = this.closedEntry();
            }
        }
        const draft = FormDrafts.load<Record<string, Entry>>(this.draftKey);
        let restored = 0;
        for (const [k, e] of Object.entries(draft?.data ?? {})) {
            if (e.open && (this.entries[k] || this.isDraftedExtra(k))) {
                this.entries[k] = {
                    ...e,
                    status: e.status ?? 1,
                    trays: Array.isArray(e.trays) ? e.trays.map((t: any) => (typeof t === 'number' && t >= 0 && t <= 100 ? t : null)) : [null],
                    fedAt: e.fedAt ?? '',
                    lines: e.lines.map((l) => ({ ...l, unit: l.unit ?? 'kg', key: ++this.lineKey })),
                };
                restored++;
            }
        }
        this.restoredAt = restored ? new Date(draft!.savedAt).toISOString() : null;
        this.loading = false;
    }

    /** Feeding numbers shown for a row: the farm's schedule, plus any feeding logged beyond it (DEC-61). */
    /** Feedings entered on this pond's sheet (Not fed counts), for the line beside its name. */
    fedCount(row: any): number {
        return ((row.sessions as any[]) ?? []).filter((x) => !!x).length;
    }

    /** Kilograms fed on this pond's sheet; Not fed feedings add nothing. */
    fedKg(row: any): number {
        return ((row.sessions as any[]) ?? []).filter((x) => x && x.status !== 2).reduce((n, x) => n + (Number(x.kg) || 0), 0);
    }

    /** "Batch B" from the batch code; the full code is in the link's tooltip. */
    readonly batchCycle = batchCycle;

    slots(row: any): number[] {
        // DEC-198: each batch follows its own culture plan; the sheet's times are the fallback. DEC-206: plus any
        // extra feeding saved or being entered.
        let opened = 0;
        for (const [k, e] of Object.entries(this.entries)) {
            if (e.open && k.startsWith(row.batchId + '.')) {
                opened = Math.max(opened, Number(k.split('.')[1]) || 0);
            }
        }
        const count = Math.max(this.plannedCount(row), row.sessions?.length ?? 0, opened);
        return Array.from({ length: count }, (_, i) => i + 1);
    }

    /** The feedings the day's culture plan expects for this pond (DEC-198). */
    plannedCount(row: any): number {
        return (row.feedingTimes ?? this.sheet?.feedingTimes)?.length ?? 0;
    }

    /** DEC-206: a feeding numbered beyond the plan is an extra: never missing, and saved with the time it was fed. */
    isExtra(s: number, row: any): boolean {
        return s > this.plannedCount(row);
    }

    /** A drafted extra feeding (DEC-206) for a pond on the sheet, within the eight a day. */
    private isDraftedExtra(key: string): boolean {
        const [batchId, n] = key.split('.');
        return !!this.sheet?.rows?.some((r: any) => r.batchId === batchId) && Number(n) >= 1 && Number(n) <= 8;
    }

    plannedDone(row: any): number {
        return ((row.sessions as any[]) ?? []).filter((x, i) => !!x && i < this.plannedCount(row)).length;
    }

    extraCount(row: any): number {
        return ((row.sessions as any[]) ?? []).filter((x, i) => !!x && i >= this.plannedCount(row)).length;
    }

    /** Up to eight feedings a day (the server's limit), for a batch still in the pond. */
    canAddExtra(row: any): boolean {
        return this.canCreate && row.status === 2 && this.slots(row).length < 8 && !!this.selectableFeedLots.length;
    }

    addExtra(row: any): void {
        const n = this.slots(row).length + 1;
        this.entries[`${row.batchId}.${n}`] = { ...this.closedEntry(), open: true };
        this.keepDraft();
    }

    private extraNeedsTime(batchId: string, session: number, e: Entry): boolean {
        const row = this.sheet?.rows?.find((r: any) => r.batchId === batchId);
        return !!row && e.status === 1 && this.isExtra(session, row) && !e.fedAt;
    }

    /** Minutes since midnight on the farm clock; used only to point at the feeding that is current on today's sheet. */
    private farmMinutesNow(): number {
        return this.minutesNow();
    }

    private static readMinutes(): number {
        const [h, m] = new Intl.DateTimeFormat('en-GB', { timeZone: FarmTime.zone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date()).split(':');
        return Number(h) * 60 + Number(m);
    }

    /**
     * The farm clock in minutes, read once a minute rather than during rendering, so the two passes of one render
     * see the same time and the current-feeding cue moves on as the clock does.
     */
    private readonly minutesNow = (() => {
        const now = signal(FeedingSheetComponent.readMinutes());
        const timer = setInterval(() => now.set(FeedingSheetComponent.readMinutes()), 60000);
        inject(DestroyRef).onDestroy(() => clearInterval(timer));
        return now;
    })();

    private usualMinutes(s: number, row: any): number | null {
        const t = /^(\d{1,2}):(\d{2})$/.exec(this.usualTime(s, row));
        return t ? Number(t[1]) * 60 + Number(t[2]) : null;
    }

    /**
     * On today's sheet, the feeding not yet recorded whose usual time is the latest one that has begun (or begins within
     * half an hour). It is a pointer, not a task: nothing is assigned or overdue (DEC-31), and 0 means no cue.
     */
    currentSlot(row: any): number {
        if (this.feedDate !== this.today) {
            return 0;
        }
        const now = this.farmMinutesNow() + 30;
        let current = 0;
        for (const s of this.slots(row)) {
            const at = this.usualMinutes(s, row);
            if (!row.sessions?.[s - 1] && at !== null && at <= now) {
                current = s;
            }
        }
        return current;
    }

    /** A feeding whose usual time is still ahead today; shown quieter, never hidden. */
    isLater(s: number, row: any): boolean {
        const at = this.usualMinutes(s, row);
        return this.feedDate === this.today && at !== null && at > this.farmMinutesNow() + 30;
    }

    /** The schedule's usual time for a feeding, shown as a hint; the time field itself stays optional (DEC-71). */
    usualTime(s: number, row?: any): string {
        return (row?.feedingTimes ?? this.sheet?.feedingTimes)?.[s - 1] ?? '';
    }

    entry(batchId: string, s: number): Entry {
        return this.entries[`${batchId}.${s}`];
    }

    private closedEntry(): Entry {
        return { open: false, status: 1, trays: [null], lines: [this.newLine()], notes: '', fedAt: '', clientRequestId: newGuid() };
    }

    private newLine(lotId?: string, kg?: number | null): Line {
        return { key: ++this.lineKey, lotId: lotId ?? this.selectableFeedLots[0]?.lotId ?? '', kg: kg ?? null, unit: 'kg' };
    }

    /** Canonical kilograms for a line (converts grams to kg when entered in g, C-06). */
    lineKg(l: Line): number {
        const raw = Number(l.kg) || 0;
        return l.unit === 'g' ? Math.round(raw) / 1000 : raw;
    }

    /** Switches a line between kg and g, converting the displayed value cleanly (C-06). */
    toggleUnit(l: Line): void {
        const current = Number(l.kg);
        if (l.unit === 'g') {
            l.unit = 'kg';
            l.kg = l.kg != null && Number.isFinite(current) ? Math.round(current) / 1000 : null;
        } else {
            l.unit = 'g';
            l.kg = l.kg != null && Number.isFinite(current) ? Math.round(current * 1000) : null;
        }
        this.keepDraft();
    }

    /** Up to ten feeding trays a pond (DEC-182). */
    readonly maxTrays = 10;

    addTray(e: Entry): void {
        e.trays = [...e.trays, null];
        this.keepDraft();
    }

    removeTray(e: Entry, index: number): void {
        e.trays = e.trays.filter((_, i) => i !== index);
        this.keepDraft();
    }

    /** Keeps a tray's leftover as a whole number from 0 to 100, or null (not checked) when the box is emptied. */
    setTray(e: Entry, index: number, value: any): void {
        const n = value === '' || value === null || value === undefined ? null : Math.round(Number(value));
        const v = n === null || !Number.isFinite(n) ? null : Math.min(100, Math.max(0, n));
        e.trays = e.trays.map((t, i) => (i === index ? v : t));
        this.keepDraft();
    }

    /** A feeding's trays in words (DEC-184): "Tray cleared", "Trays: cleared, 15% left, not checked". */
    traysText(x: any): string {
        const list: (number | null)[] = x?.trayLeftovers ?? [];
        if (!list.some((t) => t !== null && t !== undefined)) {
            return x?.trayStatus === 3 ? 'Tray: feed left' : '';
        }
        const say = (t: number | null) => (t === null || t === undefined ? 'not checked' : t === 0 ? 'cleared' : `${t}% left`);
        return list.length === 1 ? `Tray ${say(list[0])}` : `Trays: ${list.map(say).join(', ')}`;
    }

    addLine(e: Entry): void {
        e.lines.push(this.newLine());
        this.keepDraft();
    }

    removeLine(e: Entry, l: Line): void {
        e.lines = e.lines.filter((x) => x !== l);
        this.keepDraft();
    }

    startEdit(batchId: string, s: number, existing: any): void {
        const lines = existing.lines.map((l: any) => this.newLine(l.lotId, l.kg));
        // Keep a historical unavailable lot visible only for this correction, clearly marked and not available to new lines.
        for (const l of existing.lines) {
            if (!this.feedLots.some((o) => o.lotId === l.lotId)) {
                this.feedLots = [...this.feedLots, { lotId: l.lotId, label: `${l.label} (unavailable in stock)`, unit: 'kg', quantityOnHand: 0, isExpired: false }];
            }
        }
        this.entries[`${batchId}.${s}`] = { open: true, status: existing.status ?? 1, trays: existing.trayLeftovers?.length ? [...existing.trayLeftovers] : [null], lines: lines.length ? lines : [this.newLine()], notes: existing.notes ?? '', fedAt: existing.fedAtTime ?? '', clientRequestId: newGuid() };
        this.keepDraft();
    }

    cancelEdit(batchId: string, s: number): void {
        this.entries[`${batchId}.${s}`] = this.closedEntry();
        this.keepDraft();
    }

    total(e: Entry): number {
        return e.lines.reduce((sum, l) => sum + this.lineKg(l), 0);
    }

    short(l: Line): boolean {
        const lot = this.feedLots.find((o) => o.lotId === l.lotId);
        return !!lot && this.lineKg(l) > lot.quantityOnHand;
    }

    pending(): { batchId: string; session: number; e: Entry }[] {
        return Object.entries(this.entries)
            .filter(([, e]) => e.open)
            .map(([k, e]) => ({ batchId: k.split('.')[0], session: Number(k.split('.')[1]), e }));
    }

    valid(): boolean {
        return this.pending().every(({ batchId, session, e }) => e.status === 2 || (!this.extraNeedsTime(batchId, session, e) && e.lines.length > 0 && e.lines.every((l) => l.lotId && this.lineKg(l) > 0) && this.total(e) <= 1000));
    }

    /** Feedings saved by the last Save, by "batchId.session", with their warnings (DEC-118). */
    justSaved: Record<string, { warnings: string[] }> = {};
    savedKg = 0;

    private kgText(kg: number | null | undefined): string {
        return Number(kg ?? 0).toLocaleString('en-PH', { maximumFractionDigits: 3 });
    }

    private lotName(lotId: string): string {
        return this.feedLots.find((o) => o.lotId === lotId)?.label ?? 'feed receipt';
    }

    private feedingName(batchId: string, session: number): string {
        const pond = this.sheet?.rows?.find((r: any) => r.batchId === batchId)?.pondCode ?? '';
        return `${pond} · ${this.L.FeedingSessions[session] ?? 'Feeding ' + session}`;
    }

    /** An entry in words: "27 kg N313 grower · receipt G-2210 · fed 10:00", or "Not fed · Molting". */
    private describeEntry(e: Entry): string {
        if (e.status === 2) {
            return 'Not fed' + (e.notes ? ' · ' + e.notes : '');
        }
        const lines = e.lines.map((l) => `${this.kgText(this.lineKg(l))} kg ${this.lotName(l.lotId)}`).join(' + ');
        const tray = this.traysText({ trayLeftovers: e.trays }) ? ` · ${this.traysText({ trayLeftovers: e.trays }).toLowerCase()}` : '';
        return lines + (e.fedAt ? ' · fed ' + e.fedAt : '') + tray + (e.notes ? ' · ' + e.notes : '');
    }

    /** A saved feeding in the same words. */
    describeSaved(x: any): string {
        if (!x) {
            return '';
        }
        if (x.status === 2) {
            return 'Not fed' + (x.notes ? ' · ' + x.notes : '');
        }
        const lines = (x.lines ?? []).map((l: any) => `${this.kgText(l.kg)} kg ${l.label}`).join(' + ');
        const tray = this.traysText(x) ? ` · ${this.traysText(x).toLowerCase()}` : '';
        return lines + (x.fedAtTime ? ' · fed ' + x.fedAtTime : '') + tray + (x.notes ? ' · ' + x.notes : '');
    }

    /**
     * "This is Jun's pond." when a technician who has a pond of their own records for a pond someone else looks after
     * (DEC-127): said in the review, never blocked, so covering stays easy.
     */
    private othersPond(batchId: string): string {
        if (this.can('Farm.Production.Manage') || !this.batches.some((b) => b.isMine)) {
            return '';
        }
        const b = this.batches.find((x) => x.id === batchId);
        const who = b?.lookingAfterName;
        return b && !b.isMine && who ? `${who} ${b.coverActive || (b.technicianNames?.length ?? 1) < 2 ? 'looks' : 'look'} after this pond.` : '';
    }

    private existingOf(batchId: string, session: number): any {
        return this.sheet?.rows?.find((r: any) => r.batchId === batchId)?.sessions?.[session - 1] ?? null;
    }

    async save(): Promise<void> {
        // Review (DEC-116, DEC-118): one row per feeding; a correction shows what it was; a lot short of stock is flagged.
        const items = this.pending();
        const corrections = items.filter((i) => this.existingOf(i.batchId, i.session));
        if (this.feedback.reviewMode === 'all' || corrections.length || items.some((i) => this.othersPond(i.batchId))) {
            const fed = items.filter((i) => i.e.status === 1);
            const kg = fed.reduce((sum, i) => sum + this.total(i.e), 0);
            const notFed = items.length - fed.length;
            const rows = items.map((i) => {
                const was = this.existingOf(i.batchId, i.session);
                const short = i.e.status === 1 && i.e.lines.some((l) => this.short(l));
                const other = this.othersPond(i.batchId);
                const notes = [short ? "More than the receipt's stock on hand; it will be flagged." : '', other].filter(Boolean);
                return {
                    label: this.feedingName(i.batchId, i.session),
                    before: was ? this.describeSaved(was) : undefined,
                    after: this.describeEntry(i.e),
                    note: notes.length ? notes.join(' ') : undefined,
                };
            });
            const ok = await this.feedback.review({
                title: corrections.length === items.length ? 'Check your corrections' : 'Check the feedings before saving',
                message: `${FarmTime.date(this.feedDate)}: ${fed.length} fed, ${this.kgText(kg)} kg drawn from stock${notFed ? `; ${notFed} not fed` : ''}.${corrections.length ? ' A corrected feeding returns its old feed to stock first.' : ''}`,
                rows,
                confirmText: `Save ${items.length} feeding${items.length === 1 ? '' : 's'}`,
                cancelText: 'Back to editing',
            });
            if (!ok) {
                return;
            }
        }
        const sessions = this.pending().map(({ batchId, session, e }) => ({
            batchId,
            feedDate: this.feedDate,
            session,
            notes: e.notes,
            fedAtTime: e.status === 1 && e.fedAt ? e.fedAt : null,
            clientRequestId: e.clientRequestId,
            // DEC-127: a feeding the sheet showed as not recorded; if someone saved it meanwhile, the server names them.
            expectNew: !this.existingOf(batchId, session),
            status: e.status,
            trayStatus: 0,
            // DEC-182, DEC-184: each tray's leftover percent (null not checked); the server keeps their summary.
            trayLeftovers: e.status === 1 && e.trays.some((t) => t !== null) ? e.trays : [],
            lines: e.status === 2 ? [] : e.lines.map((l) => ({ lotId: l.lotId, kg: this.lineKg(l) })),
        }));
        let res: any[] = [];
        let kept = false;
        const label = `${sessions.length} feeding${sessions.length === 1 ? '' : 's'}, ${FarmTime.date(this.feedDate)}: ${[...new Set(this.pending().map((p) => this.pondOf(p.batchId)))].join(', ')}`;
        if (
            !(await this.act(async () => {
                const r = await this.outbox.save<any[]>('Feeding', 'SaveSheet', { sessions }, label);
                kept = r.kept;
                res = r.kept ? [] : r.result;
            }))
        ) {
            return;
        }
        FormDrafts.clear(this.draftKey);
        if (kept) {
            // DEC-135: nothing reached the server, so the sheet cannot reload; the entries leave the sheet and wait in the outbox.
            for (const p of this.pending()) {
                this.entries[`${p.batchId}.${p.session}`] = this.closedEntry();
            }
            this.keptCount += sessions.length;
            this.feedback.toast({ tone: 'info', text: `Kept ${sessions.length} feeding${sessions.length === 1 ? '' : 's'} on this tablet.`, detail: 'Sent by itself when the farm server can be reached.' });
            return;
        }
        await this.load();
        this.results = res;
        this.justSaved = Object.fromEntries(res.map((r) => [`${r.session.batchId}.${r.session.session}`, { warnings: (r.warnings ?? []).map((w: any) => w.message) }]));
        this.savedKg = res.reduce((sum, r) => sum + (r.session.status === 2 ? 0 : Number(r.session.kg) || 0), 0);
        this.refreshFeedLots(await this.api.get<any[]>('Inventory', 'GetLotOptions', { category: 1 }));
        // The note in the corner is seen where Save was pressed; the panel at the top and each saved tile say the rest.
        const toCheck = res.reduce((n, r) => n + (r.warnings?.length ?? 0), 0);
        this.notifySaved(
            `Saved ${res.length} feeding${res.length === 1 ? '' : 's'}.`,
            undefined,
            `${this.kgText(this.savedKg)} kg from stock${toCheck ? ` · ${toCheck} to check, marked on the sheet` : ''}.`
        );
    }

    /** DEC-188: feedings whose amount is far above the batch's average, until someone answers them. */
    feedFlags: any[] = [];

    async reloadFlags(): Promise<void> {
        try {
            this.feedFlags = ((await this.api.get<any[]>('EntryFlag', 'GetOpen')) ?? []).filter((f) => f.record === 2);
        } catch {
            this.feedFlags = [];
        }
    }

    flagged(id: string): boolean {
        return this.feedFlags.some((f) => f.recordId === id);
    }

    async voidSession(existing: any): Promise<void> {
        const reason = this.voiding?.reason.trim();
        if (!reason) {
            return;
        }
        const name = this.feedingName(existing.batchId, existing.session);
        const fed = existing.status !== 2;
        const ok = await this.confirm(
            fed ? 'Its feed is returned to stock with reversing movements. The feeding stays in the history as voided.' : 'The feeding stays in the history as voided.',
            `Void ${name}?`,
            { confirmText: 'Void feeding', rows: [{ label: 'Saved as', after: this.describeSaved(existing) }, { label: 'Reason', after: reason }] }
        );
        if (!ok) {
            return;
        }
        if (await this.act(() => this.api.post('Feeding', 'Void', { id: existing.id, reason }))) {
            this.notifySaved(`${name} voided.`, undefined, fed ? `${this.kgText(existing.kg)} kg returned to stock.` : undefined);
            await this.load();
            this.refreshFeedLots(await this.api.get<any[]>('Inventory', 'GetLotOptions', { category: 1 }));
        }
    }

    // ---------------------------------------------------------------- drafts (AC-25)

    keepDraft(): void {
        const open = Object.fromEntries(Object.entries(this.entries).filter(([, e]) => e.open));
        if (Object.keys(open).length) {
            FormDrafts.save(this.draftKey, open);
        } else {
            FormDrafts.clear(this.draftKey);
        }
    }

    discardDraft(): void {
        FormDrafts.clear(this.draftKey);
        for (const k of Object.keys(this.entries)) {
            this.entries[k] = this.closedEntry();
        }
        this.restoredAt = null;
    }
}
