import { Component, HostListener, OnInit, signal } from '@angular/core';
import { FpmsPage } from '@shared/fpms/fpms-page';
import { FarmTime } from '@shared/fpms/farm-time';
import { FPMS_IMPORTS } from '../shared-imports';
import { DocumentsComponent as DocumentFilesComponent } from '@shared/fpms/documents.component';

const EMPTY_GUID = '00000000-0000-0000-0000-000000000000';
/** Value of the "Other – type a title" choice in the preset list. */
const CUSTOM = 'custom';

/**
 * Compliance records, farm level (Ref 2.2, AC-03, decision D-30). Permits are tracked by category, reference number
 * and dates; a photo or PDF of each can be kept with it (DEC-162). Nothing needs approval. Owner only.
 */
@Component({
    standalone: true,
    imports: [...FPMS_IMPORTS, DocumentFilesComponent],
    template: `
        <fpms-page-header title="Permits and licenses" subtitle="Tracked by reference number and expiry date, soonest-expiring first.">
            <button class="fpms-button fpms-button-primary fpms-icon-gap" (click)="startCreate()"><i class="fas fa-plus fpms-icon-gap"></i>Add permit</button>
            <button class="fpms-button fpms-button-secondary" [class.active]="showConfig" (click)="showConfig = !showConfig"><i class="fas fa-tags fpms-icon-gap"></i>Presets</button>
        </fpms-page-header>
        <section class="fpms-page">
            <div class="fpms-page-inner">
                @if (status(); as s) {
                    <div class="fpms-grid-row">
                        @for (t of tiles; track t.value) {
                            <div class="fpms-col-6 fpms-col-md-3">
                                <button type="button" class="fpms-status-tile t-{{ t.tone }}" [class.active]="filterStatus === t.value" [attr.aria-pressed]="filterStatus === t.value" (click)="toggleStatus(t.value)">
                                    <div class="v">{{ s[t.count] }}</div>
                                    <div class="l">{{ t.label }}</div>
                                </button>
                            </div>
                        }
                    </div>

                    <div class="fpms-panel">
                        <div class="fpms-panel-head"><h3 class="fpms-panel-title">Required permits</h3></div>
                        <div class="fpms-panel-body fpms-space-y-2">
                            @if (!s.requiredPermits.length) {
                                <span class="fpms-muted fpms-small">No preset is marked "Required". Mark one under Categories &amp; presets to get reminders.</span>
                            }
                            <div class="fpms-flex fpms-wrap">
                                @for (r of s.requiredPermits; track r.presetId) {
                                    <div class="fpms-space-end-5 fpms-space-bottom-1">
                                        <i class="fas fpms-icon-gap" [class.fa-check-circle]="r.isSatisfied" [class.fpms-success]="r.isSatisfied" [class.fa-exclamation-circle]="!r.isSatisfied" [class.fpms-warning-text]="!r.isSatisfied" aria-hidden="true"></i>
                                        {{ r.name }}
                                        <span class="fpms-small fpms-muted">
                                            @if (r.isSatisfied) {
                                                {{ r.validUntil ? 'valid until ' + (r.validUntil | farmDate) : 'no expiry' }}
                                            } @else {
                                                no active record ·
                                                <a href="javascript:;" (click)="startCreate(r.presetId)">add</a>
                                            }
                                        </span>
                                    </div>
                                }
                            </div>
                            @if (s.missingPermits.length) {
                                <p class="fpms-small fpms-muted fpms-no-bottom fpms-space-top-1">
                                    <i class="fas fa-info-circle fpms-icon-gap"></i>Reminder only: production is never blocked. Stocking the first batch of a cycle repeats this reminder.
                                </p>
                            }
                        </div>
                    </div>
                }

                @if (showConfig) {
                    <div class="fpms-panel fpms-panel-outline fpms-panel-primary">
                        <div class="fpms-panel-head"><h3 class="fpms-panel-title">Categories and preset titles</h3></div>
                        <div class="fpms-panel-body fpms-space-0">
                            @for (c of categories(); track c.id) {
                                <div class="fpms-border-bottom fpms-space-2">
                                    <div class="fpms-grid-row fpms-align-center-items">
                                        <div class="fpms-col-md-5 fpms-space-bottom-1">
                                            <input class="fpms-control fpms-control-compact fpms-weight-bold" [(ngModel)]="c.name" maxlength="100" [attr.aria-label]="'Category name'" />
                                        </div>
                                        <div class="fpms-col-auto fpms-space-bottom-1">
                                            <div class="fpms-check fpms-check-box">
                                                <input type="checkbox" class="fpms-check-input" [id]="'rx-' + c.id" [(ngModel)]="c.requiresExpiryDate" />
                                                <label class="fpms-check-label fpms-small" [attr.for]="'rx-' + c.id">Requires expiry date</label>
                                            </div>
                                        </div>
                                        <div class="fpms-col-auto fpms-space-bottom-1">
                                            <div class="fpms-check fpms-check-box">
                                                <input type="checkbox" class="fpms-check-input" [id]="'ca-' + c.id" [(ngModel)]="c.isActive" />
                                                <label class="fpms-check-label fpms-small" [attr.for]="'ca-' + c.id">Active</label>
                                            </div>
                                        </div>
                                        <div class="fpms-col-auto fpms-space-bottom-1 fpms-small fpms-muted">{{ c.documentCount }} current</div>
                                        <div class="fpms-grid-col fpms-align-end fpms-space-bottom-1">
                                            <button class="fpms-button fpms-button-compact fpms-button-outline" [disabled]="busy() || !c.name" (click)="saveCategory(c)">Save category</button>
                                        </div>
                                    </div>
                                    <div class="fpms-table-scroll">
                                    <table class="fpms-data-table fpms-table-compact fpms-no-bottom fpms-space-top-1">
                                        <thead class="fpms-small fpms-muted">
                                            <tr><th>Preset title</th><th>Default issuing agency</th><th title="Show a reminder when there is no active record">Required</th><th>Active</th><th class="fpms-align-end"><span class="fpms-visually-hidden">Actions</span></th></tr>
                                        </thead>
                                        <tbody>
                                            @for (p of c.presets; track p.id) {
                                                <tr>
                                                    <td><input class="fpms-control fpms-control-compact" [(ngModel)]="p.name" maxlength="200" aria-label="Preset title" /></td>
                                                    <td><input class="fpms-control fpms-control-compact" [(ngModel)]="p.defaultIssuingAgency" maxlength="200" aria-label="Default issuing agency" /></td>
                                                    <td><input type="checkbox" [(ngModel)]="p.isRequired" [attr.aria-label]="'Required: ' + p.name" /></td>
                                                    <td><input type="checkbox" [(ngModel)]="p.isActive" [attr.aria-label]="'Active: ' + p.name" /></td>
                                                    <td class="fpms-align-end"><button class="fpms-button fpms-button-compact fpms-button-outline" [disabled]="busy() || !p.name" (click)="savePreset(p)">Save</button></td>
                                                </tr>
                                            }
                                            <tr>
                                                <td><input class="fpms-control fpms-control-compact" placeholder="New preset title" [(ngModel)]="newPreset[c.id].name" maxlength="200" aria-label="New preset title" /></td>
                                                <td><input class="fpms-control fpms-control-compact" placeholder="Agency (optional)" [(ngModel)]="newPreset[c.id].defaultIssuingAgency" maxlength="200" aria-label="New preset agency" /></td>
                                                <td><input type="checkbox" [(ngModel)]="newPreset[c.id].isRequired" aria-label="New preset required" /></td>
                                                <td></td>
                                                <td class="fpms-align-end"><button class="fpms-button fpms-button-compact fpms-button-primary" [disabled]="busy() || !newPreset[c.id].name" (click)="savePreset(newPreset[c.id], true)">Add</button></td>
                                            </tr>
                                        </tbody>
                                    </table>
                                    </div>
                                </div>
                            }
                            <div class="fpms-space-2 fpms-grid-row fpms-align-center-items">
                                <div class="fpms-col-md-5 fpms-space-bottom-1"><input class="fpms-control fpms-control-compact" placeholder="New category name" aria-label="New category name" [(ngModel)]="newCategory.name" maxlength="100" /></div>
                                <div class="fpms-col-auto fpms-space-bottom-1">
                                    <div class="fpms-check fpms-check-box">
                                        <input type="checkbox" class="fpms-check-input" id="rx-new" [(ngModel)]="newCategory.requiresExpiryDate" />
                                        <label class="fpms-check-label fpms-small" for="rx-new">Requires expiry date</label>
                                    </div>
                                </div>
                                <div class="fpms-grid-col fpms-align-end fpms-space-bottom-1"><button class="fpms-button fpms-button-compact fpms-button-primary" [disabled]="busy() || !newCategory.name" (click)="saveCategory(newCategory, true)">Add category</button></div>
                            </div>
                        </div>
                        <div class="fpms-panel-foot fpms-small fpms-muted">"Requires expiry date" stops records in that category from being marked perpetual. "Required" presets show a reminder when no active record exists. Changes are recorded in the activity log.</div>
                    </div>
                }

                <!-- Filters on the page ground, the list in one panel; five columns so it fits 1,000 px (DEC-115). -->
                <div class="fpms-list-filters">
                        <div class="fpms-grid-row fpms-align-center-items">
                            <div class="fpms-col-md-6 fpms-space-bottom-2">
                                <input type="search" class="fpms-control" placeholder="Search title, reference number or agency" aria-label="Search" [(ngModel)]="search" (ngModelChange)="searchChanged()" />
                            </div>
                            <div class="fpms-col-6 fpms-col-md-3 fpms-space-bottom-2">
                                <select class="fpms-control" aria-label="Filter by category" [(ngModel)]="filterCategory" (ngModelChange)="loadDocuments()">
                                    <option [ngValue]="null">All categories</option>
                                    @for (c of categories(); track c.id) {
                                        <option [ngValue]="c.id">{{ c.name }}</option>
                                    }
                                </select>
                            </div>
                            <div class="fpms-col-6 fpms-col-md-3 fpms-space-bottom-2">
                                <select class="fpms-control" aria-label="Filter by status" [(ngModel)]="filterStatus" (ngModelChange)="loadDocuments()">
                                    <option [ngValue]="null">All statuses</option>
                                    @for (t of tiles; track t.value) {
                                        <option [ngValue]="t.value">{{ t.label }}</option>
                                    }
                                </select>
                            </div>
                            <div class="fpms-col-auto fpms-space-bottom-1">
                                <div class="fpms-check fpms-check-box">
                                    <input type="checkbox" class="fpms-check-input" id="arch" [(ngModel)]="includeArchived" (ngModelChange)="loadDocuments()" />
                                    <label class="fpms-check-label" for="arch">Show archived</label>
                                </div>
                            </div>
                            @if (filtered) {
                                <div class="fpms-col-auto fpms-space-bottom-1"><button class="fpms-button fpms-button-compact fpms-button-link" (click)="clearFilters()">Clear filters</button></div>
                            }
                        </div>
                </div>
                <div class="fpms-panel">
                    <div class="fpms-panel-body fpms-space-0 fpms-table-scroll">
                        @if (!documents()) {
                            <fpms-loading></fpms-loading>
                        } @else if (!documents()!.length) {
                            @if (filtered) {
                                <fpms-empty text="No records match these filters." icon="fas fa-filter"></fpms-empty>
                            } @else {
                                <fpms-empty text="No permits or licenses recorded yet." icon="far fa-file-alt">
                                    <button class="fpms-button fpms-button-compact fpms-button-primary" (click)="startCreate()">Add the first permit</button>
                                </fpms-empty>
                            }
                        } @else {
                            <table class="fpms-data-table fpms-table-hover fpms-no-bottom">
                                <thead>
                                    <tr><th>Document</th><th>Issued by</th><th>Status · expires</th><th class="fpms-align-end"><span class="fpms-visually-hidden">Actions</span></th></tr>
                                </thead>
                                <tbody>
                                    @for (d of documents(); track d.id) {
                                        <tr [class.fpms-muted]="d.isArchived">
                                            <td>
                                                <a href="javascript:;" class="fpms-weight-bold" (click)="view(d)">{{ d.title }}</a>
                                                <div class="fpms-muted">{{ d.categoryName }} · <span class="fpms-nowrap">{{ d.documentNumber }}</span></div>
                                            </td>
                                            <td>
                                                {{ d.issuingAgency || '—' }}
                                                <div class="fpms-muted fpms-nowrap">{{ d.issueDate ? 'Issued ' + (d.issueDate | farmDate) : 'Issue date not given' }}</div>
                                            </td>
                                            <td>
                                                <div class="fpms-badge-stack">
                                                    <fpms-badge [text]="d.expiryStatus | label: L.ExpiryStatuses"></fpms-badge>
                                                    @if (d.isArchived) { <fpms-badge text="Archived" tone="secondary"></fpms-badge> }
                                                </div>
                                                @if (d.isPerpetual) {
                                                    <div class="fpms-muted">Perpetual</div>
                                                } @else {
                                                    <div class="fpms-nowrap">{{ d.expiryDate | farmDate }}</div>
                                                    <div class="fpms-muted fpms-nowrap">{{ relative(d.daysToExpiry) }}</div>
                                                }
                                            </td>
                                            <td class="fpms-align-end">
                                                <div class="fpms-actions-stack">
                                                    <button class="fpms-button fpms-button-compact fpms-button-outline" (click)="view(d)" [attr.aria-label]="'View ' + d.title">View</button>
                                                    @if (!d.isArchived) {
                                                        <button class="fpms-button fpms-button-compact fpms-button-secondary" (click)="startEdit(d)" [attr.aria-label]="'Edit ' + d.title">Edit</button>
                                                        @if (!d.isPerpetual) {
                                                            <button class="fpms-button fpms-button-compact" [class.fpms-button-warning]="d.expiryStatus >= 2" [class.fpms-button-secondary]="d.expiryStatus < 2" (click)="startRenew(d)" [attr.aria-label]="'Renew ' + d.title">Renew</button>
                                                        }
                                                    }
                                                    <button class="fpms-button fpms-button-compact fpms-button-secondary" [disabled]="busy()" (click)="archive(d)" [attr.aria-label]="(d.isArchived ? 'Restore ' : 'Archive ') + d.title">{{ d.isArchived ? 'Restore' : 'Archive' }}</button>
                                                </div>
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

        <!-- View (read only) -->
        @if (viewing(); as v) {
            <div class="fpms-dialog-backdrop" (click)="closeView()">
                <div class="fpms-dialog fpms-dialog-sm" role="dialog" aria-modal="true" aria-labelledby="viewTitle" (click)="$event.stopPropagation()">
                    <div class="fpms-dialog-head">
                        <h2 id="viewTitle" class="fpms-margin-auto-end">{{ v.title }}</h2>
                        <button type="button" class="fpms-dialog-close" aria-label="Close" (click)="closeView()"><span aria-hidden="true">&times;</span></button>
                    </div>
                    <div class="fpms-dialog-body">
                        <div class="fpms-space-bottom-3">
                            <fpms-badge [text]="v.expiryStatus | label: L.ExpiryStatuses"></fpms-badge>
                            @if (v.isArchived) { <fpms-badge text="Archived" tone="secondary"></fpms-badge> }
                            @if (!v.isPerpetual) { <span class="fpms-small fpms-muted fpms-icon-gap">{{ relative(v.daysToExpiry) }}</span> }
                        </div>
                        <dl class="fpms-grid-row fpms-dl fpms-no-bottom">
                            <dt class="fpms-col-sm-4">Category</dt><dd class="fpms-col-sm-8">{{ v.categoryName }}</dd>
                            <dt class="fpms-col-sm-4">Reference no.</dt><dd class="fpms-col-sm-8"><strong>{{ v.documentNumber }}</strong></dd>
                            <dt class="fpms-col-sm-4">Issuing agency</dt><dd class="fpms-col-sm-8">{{ v.issuingAgency || '—' }}</dd>
                            <dt class="fpms-col-sm-4">Issue date</dt><dd class="fpms-col-sm-8">{{ (v.issueDate | farmDate) || '—' }}</dd>
                            <dt class="fpms-col-sm-4">Expiry date</dt><dd class="fpms-col-sm-8">{{ v.isPerpetual ? 'Perpetual / no expiry date' : (v.expiryDate | farmDate) }}</dd>
                            <dt class="fpms-col-sm-4">Notes / location</dt><dd class="fpms-col-sm-8" style="white-space: pre-line">{{ v.notes || '—' }}</dd>
                            @if (v.renewedFromId) {
                                <dt class="fpms-col-sm-4">Renewal of</dt><dd class="fpms-col-sm-8"><a href="javascript:;" (click)="openById(v.renewedFromId)">earlier record</a></dd>
                            }
                            <dt class="fpms-col-sm-4">Recorded</dt><dd class="fpms-col-sm-8 fpms-small">{{ v.creationTime | farmDateTime }} by {{ v.recordedBy || '—' }}</dd>
                            @if (v.lastModificationTime) {
                                <dt class="fpms-col-sm-4">Last changed</dt><dd class="fpms-col-sm-8 fpms-small">{{ v.lastModificationTime | farmDateTime }} by {{ v.lastModifiedBy || '—' }}</dd>
                            }
                        </dl>
                        <!-- DEC-162: the permit itself, as a photo or PDF, kept with its record. -->
                        <fpms-documents class="fpms-block fpms-space-top-3" [ownerType]="3" [ownerId]="v.id" [kinds]="[7, 5, 6]" emptyText="No copy yet. Add a photo or PDF of the permit so it can be shown at an inspection."></fpms-documents>
                    </div>
                    <div class="fpms-dialog-foot">
                        @if (!v.isArchived) {
                            <button class="fpms-button fpms-button-secondary fpms-margin-auto-end" (click)="closeView(); startEdit(v)"><i class="fas fa-pen fpms-icon-gap"></i>Edit</button>
                            @if (!v.isPerpetual) {
                                <button class="fpms-button fpms-button-outline" (click)="closeView(); startRenew(v)"><i class="fas fa-redo fpms-icon-gap"></i>Renew</button>
                            }
                        }
                        <button class="fpms-button fpms-button-primary" (click)="closeView()">Close</button>
                    </div>
                </div>
            </div>
        }

        <!-- Add / Edit / Renew. Clicking outside does not close it, so a half-typed record is not lost by accident. -->
        @if (form) {
            <div class="fpms-dialog-backdrop">
                <div class="fpms-dialog" role="dialog" aria-modal="true" aria-labelledby="formTitle">
                    <div class="fpms-dialog-head">
                        <h2 id="formTitle" class="fpms-margin-auto-end">{{ formTitle }}</h2>
                        <button type="button" class="fpms-dialog-close" aria-label="Close" (click)="closeForm()"><span aria-hidden="true">&times;</span></button>
                    </div>
                    <form #df="ngForm" (ngSubmit)="saveForm()" fpmsReview="permit" [fpmsReviewNew]="form.mode !== 'edit'" novalidate autocomplete="off">
                        <div class="fpms-dialog-body">
                            @if (form.mode === 'renew') {
                                <div class="fpms-alert fpms-alert-info fpms-space-y-2 fpms-small">
                                    <i class="fas fa-info-circle fpms-icon-gap"></i>Enter the renewed permit's details. The current record ({{ form.renewedFromNumber }}) will be archived when you save, so it stops sending expiry reminders.
                                </div>
                            }
                            <div class="fpms-grid-row">
                                <div class="fpms-field fpms-col-md-6">
                                    <label for="f-cat">Category <span class="fpms-danger">*</span></label>
                                    <select id="f-cat" class="fpms-control" name="categoryId" [(ngModel)]="form.categoryId" (ngModelChange)="categoryChanged()" required>
                                        <option [ngValue]="null" disabled>Select a category</option>
                                        @for (c of formCategories; track c.id) {
                                            <option [ngValue]="c.id">{{ c.name }}</option>
                                        }
                                    </select>
                                </div>
                                <div class="fpms-field fpms-col-md-6">
                                    <label for="f-preset">Document title <span class="fpms-danger">*</span></label>
                                    <select id="f-preset" class="fpms-control" name="presetChoice" [(ngModel)]="form.presetChoice" (ngModelChange)="presetChanged()" [disabled]="!form.categoryId" required>
                                        <option [ngValue]="null" disabled>{{ form.categoryId ? 'Select a title' : 'Choose a category first' }}</option>
                                        @for (p of formPresets; track p.id) {
                                            <option [ngValue]="p.id">{{ p.name }}</option>
                                        }
                                        @if (form.categoryId) {
                                            <option [ngValue]="CUSTOM">Other – type a title</option>
                                        }
                                    </select>
                                </div>
                            </div>
                            @if (form.presetChoice === CUSTOM) {
                                <div class="fpms-field">
                                    <label for="f-title">Title <span class="fpms-danger">*</span></label>
                                    <input id="f-title" class="fpms-control" name="title" [(ngModel)]="form.title" required maxlength="200" />
                                </div>
                            }
                            <div class="fpms-grid-row">
                                <div class="fpms-field fpms-col-md-6">
                                    <label for="f-num">Reference number <span class="fpms-danger">*</span></label>
                                    <input id="f-num" class="fpms-control" name="documentNumber" [(ngModel)]="form.documentNumber" required maxlength="100" autocomplete="off" placeholder="e.g. ECC-R12-2026-8891" />
                                    <small class="fpms-help fpms-muted">Copy it as written on the paper.</small>
                                    @if (form.mode === 'renew') {
                                        @if (form.numberYearUpdated) {
                                            <small class="fpms-help fpms-muted">The year in the number is updated for you. Check it against the new paper and fix it if the agency gave a different number.</small>
                                        } @else {
                                            <small class="fpms-help fpms-muted">Carried over from the current record. Change it if the agency issued a new number.</small>
                                        }
                                    }
                                </div>
                                <div class="fpms-field fpms-col-md-6">
                                    <label for="f-exp">Expiry date @if (!form.isPerpetual) { <span class="fpms-danger">*</span> }</label>
                                    <input id="f-exp" type="date" class="fpms-control" name="expiryDate" [(ngModel)]="form.expiryDate" [disabled]="form.isPerpetual" [required]="!form.isPerpetual" [min]="form.issueDate || ''" />
                                    @if (dateError) {
                                        <small class="fpms-danger">{{ dateError }}</small>
                                    } @else if (form.expiryHint && form.expiryDate === form.suggestedExpiry) {
                                        <small class="fpms-help fpms-muted">{{ form.expiryHint }}</small>
                                    }
                                    <div class="fpms-check fpms-check-box fpms-space-top-2">
                                        <input type="checkbox" class="fpms-check-input" id="f-perp" name="isPerpetual" [(ngModel)]="form.isPerpetual" [disabled]="requiresExpiry" />
                                        <label class="fpms-check-label" for="f-perp">No expiry date (perpetual)</label>
                                    </div>
                                    @if (requiresExpiry) {
                                        <small class="fpms-help fpms-muted fpms-space-top-0">Records in this category must have an expiry date.</small>
                                    }
                                </div>
                            </div>
                            <!-- Optional details fold away (DEC-96); they open by themselves when a preset or the record fills one. -->
                            <details class="fpms-fold fpms-no-bottom" [open]="!!form.issuingAgency || !!form.issueDate || !!form.notes">
                                <summary>More details <span class="fpms-fold-hint">issuing agency, issue date, where the paper copy is kept</span></summary>
                                <div class="fpms-grid-row">
                                    <div class="fpms-field fpms-col-md-6">
                                        <label for="f-agency">Issuing agency</label>
                                        <input id="f-agency" class="fpms-control" name="issuingAgency" [(ngModel)]="form.issuingAgency" maxlength="200" autocomplete="off" />
                                    </div>
                                    <div class="fpms-field fpms-col-md-6">
                                        <label for="f-issue">Issue date</label>
                                        <input id="f-issue" type="date" class="fpms-control" name="issueDate" [(ngModel)]="form.issueDate" [max]="today" />
                                    </div>
                                </div>
                                <div class="fpms-field fpms-no-bottom">
                                    <label for="f-notes">Notes or location</label>
                                    <textarea id="f-notes" rows="2" class="fpms-control" name="notes" [(ngModel)]="form.notes" maxlength="500" placeholder="e.g. hard copy in binder 2 at the farm office"></textarea>
                                </div>
                            </details>
                        </div>
                        <div class="fpms-dialog-foot">
                            <button type="submit" class="fpms-button fpms-button-primary" [disabled]="busy() || !df.form.valid || !!dateError">
                                @if (busy()) {
                                    <i class="fas fa-spinner fa-spin fpms-icon-gap"></i>
                                }
                                {{ form.mode === 'renew' ? 'Save renewal' : 'Save' }}
                            </button>
                            <button type="button" class="fpms-button fpms-button-secondary" (click)="closeForm()">Cancel</button>
                            <fpms-form-hint [form]="df"></fpms-form-hint>
                        </div>
                    </form>
                </div>
            </div>
        }
    `,
})
export class DocumentsComponent extends FpmsPage implements OnInit {
    readonly CUSTOM = CUSTOM;
    readonly tiles = [
        { value: 1, label: 'Active', count: 'activeCount', tone: 'success' },
        { value: 2, label: 'Expiring soon', count: 'expiringSoonCount', tone: 'warning' },
        { value: 3, label: 'Expired', count: 'expiredCount', tone: 'danger' },
        { value: 0, label: 'No expiry', count: 'noExpiryCount', tone: 'info' },
    ];

    categories = signal<any[]>([]);
    documents = signal<any[] | null>(null);
    status = signal<any>(null);
    viewing = signal<any>(null);

    showConfig = false;
    search = '';
    filterCategory: string | null = null;
    filterStatus: number | null = null;
    includeArchived = false;
    form: any = null;
    newCategory: any = { name: '', requiresExpiryDate: false, isActive: true };
    newPreset: Record<string, any> = {};
    today = FarmTime.today();
    private searchTimer: any;

    ngOnInit(): void {
        this.loadCategories();
        this.loadDocuments();
        this.loadStatus();
    }

    // ------------------------------------------------------------ loading and filters

    async loadCategories(): Promise<void> {
        const list = await this.api.get<any[]>('Compliance', 'GetCategories');
        list.forEach((c) => (this.newPreset[c.id] ??= this.blankPreset(c.id)));
        this.categories.set(list);
    }

    async loadDocuments(): Promise<void> {
        this.documents.set(
            await this.api.get<any[]>('Compliance', 'GetDocuments', {
                categoryId: this.filterCategory,
                status: this.filterStatus,
                includeArchived: this.includeArchived,
                search: this.search?.trim() || null,
            })
        );
    }

    async loadStatus(): Promise<void> {
        this.status.set(await this.api.get<any>('Compliance', 'GetStatus'));
    }

    get filtered(): boolean {
        return !!this.search?.trim() || this.filterCategory !== null || this.filterStatus !== null || this.includeArchived;
    }

    toggleStatus(value: number): void {
        this.filterStatus = this.filterStatus === value ? null : value;
        this.loadDocuments();
    }

    searchChanged(): void {
        clearTimeout(this.searchTimer);
        this.searchTimer = setTimeout(() => this.loadDocuments(), 300);
    }

    clearFilters(): void {
        this.search = '';
        this.filterCategory = null;
        this.filterStatus = null;
        this.includeArchived = false;
        this.loadDocuments();
    }

    relative(days: number | null): string {
        if (days === null || days === undefined) {
            return '';
        }
        if (days === 0) {
            return 'expires today';
        }
        return days > 0 ? `in ${days} day${days === 1 ? '' : 's'}` : `${-days} day${days === -1 ? '' : 's'} ago`;
    }

    // ------------------------------------------------------------ view

    view(d: any): void {
        this.viewing.set(d);
    }

    async openById(id: string): Promise<void> {
        this.viewing.set(await this.api.get<any>('Compliance', 'GetDocument', { id }));
    }

    // ------------------------------------------------------------ add / edit / renew

    get formTitle(): string {
        return this.form?.mode === 'edit' ? 'Edit compliance reference' : this.form?.mode === 'renew' ? 'Renew: ' + this.form.renewedFromTitle : 'Add compliance reference';
    }

    /** Active categories, plus the record's own category when editing a record in a category made inactive later. */
    get formCategories(): any[] {
        return this.categories().filter((c) => c.isActive || c.id === this.form?.categoryId);
    }

    get formCategory(): any {
        return this.categories().find((c) => c.id === this.form?.categoryId);
    }

    get formPresets(): any[] {
        return (this.formCategory?.presets ?? []).filter((p: any) => p.isActive || p.id === this.form?.presetChoice);
    }

    get requiresExpiry(): boolean {
        return !!this.formCategory?.requiresExpiryDate;
    }

    get dateError(): string {
        const f = this.form;
        if (!f) {
            return '';
        }
        if (f.issueDate && f.issueDate > this.today) {
            return 'The issue date cannot be in the future.';
        }
        if (!f.isPerpetual && f.issueDate && f.expiryDate && f.expiryDate < f.issueDate) {
            return 'The expiry date cannot be before the issue date.';
        }
        return '';
    }

    startCreate(presetId?: string): void {
        const preset = presetId ? this.findPreset(presetId) : null;
        const category = preset ? this.categories().find((c) => c.id === preset.categoryId) : null;
        this.form = {
            mode: 'create',
            categoryId: category?.id ?? null,
            presetChoice: null,
            title: '',
            documentNumber: '',
            issuingAgency: '',
            isPerpetual: false,
            issueDate: '',
            expiryDate: '',
            notes: '',
        };
        this.lastDefaultAgency = '';
        if (preset) {
            this.categoryChanged(preset.id);
        }
        this.opened();
    }

    startEdit(d: any): void {
        this.form = {
            mode: 'edit',
            id: d.id,
            categoryId: d.categoryId,
            presetChoice: d.presetId ?? CUSTOM,
            title: d.title,
            documentNumber: d.documentNumber,
            issuingAgency: d.issuingAgency ?? '',
            isPerpetual: d.isPerpetual,
            issueDate: d.issueDate ?? '',
            expiryDate: d.expiryDate ?? '',
            notes: d.notes ?? '',
        };
        this.lastDefaultAgency = this.findPreset(d.presetId)?.defaultIssuingAgency ?? '';
        this.opened();
    }

    /**
     * Permit numbers often carry the year they were issued, so a renewal starts with this year in place of the old one.
     * Only a year that matches the old permit's own issue year (else its expiry year) is replaced, and only when exactly one
     * part of the number matches; any other number is left as it was, because a block like 2001 is a serial, not a year.
     */
    private numberForThisYear(d: any): { no: string; changed: boolean } {
        const no: string = d.documentNumber ?? '';
        const year = this.today.slice(0, 4);
        for (const old of [d.issueDate, d.expiryDate].map((x: string) => (x ?? '').slice(0, 4))) {
            if (!/^(19|20)\d{2}$/.test(old) || old === year) {
                continue;
            }

            const parts = no.match(new RegExp(`(?<![0-9])${old}(?![0-9])`, 'g')) ?? [];
            if (parts.length === 1) {
                return { no: no.replace(new RegExp(`(?<![0-9])${old}(?![0-9])`), year), changed: true };
            }
        }

        return { no, changed: false };
    }

    startRenew(d: any): void {
        const renewed = this.numberForThisYear(d);
        this.form = {
            mode: 'renew',
            renewedFromId: d.id,
            renewedFromTitle: d.title,
            renewedFromNumber: d.documentNumber,
            categoryId: d.categoryId,
            presetChoice: d.presetId ?? CUSTOM,
            title: d.title,
            documentNumber: renewed.no,
            numberYearUpdated: renewed.changed,
            issuingAgency: d.issuingAgency ?? '',
            isPerpetual: false,
            issueDate: this.today,
            expiryDate: '',
            notes: d.notes ?? '',
        };
        // Suggest the next expiry from how long the previous permit was valid; the user confirms it against the new paper.
        const days = this.daysBetween(d.issueDate, d.expiryDate);
        if (days && days > 0) {
            this.form.expiryDate = this.addDays(this.today, days);
            this.form.suggestedExpiry = this.form.expiryDate;
            this.form.expiryHint = `Suggested from the last permit's validity (${days} days). Check it against the new document.`;
        }
        this.lastDefaultAgency = this.findPreset(d.presetId)?.defaultIssuingAgency ?? '';
        this.opened();
    }

    categoryChanged(presetId?: string): void {
        const presets = this.formPresets;
        // No silent default: with presets the user picks a title; with none the title is typed.
        this.form.presetChoice = presetId ?? (!this.form.categoryId ? null : presets.length ? null : CUSTOM);
        if (this.requiresExpiry) {
            this.form.isPerpetual = false;
        }
        this.presetChanged();
    }

    private lastDefaultAgency = '';

    /** Fills the agency from the preset's default unless the user typed their own. */
    presetChanged(): void {
        const preset = this.findPreset(this.form.presetChoice);
        const next = preset?.defaultIssuingAgency ?? '';
        if (!this.form.issuingAgency || this.form.issuingAgency === this.lastDefaultAgency) {
            this.form.issuingAgency = next;
        }
        this.lastDefaultAgency = next;
    }

    async saveForm(): Promise<void> {
        const f = this.form;
        const isCustom = f.presetChoice === CUSTOM;
        const body: any = {
            id: f.mode === 'edit' ? f.id : EMPTY_GUID,
            categoryId: f.categoryId,
            presetId: isCustom ? null : f.presetChoice,
            title: isCustom ? f.title : null,
            documentNumber: f.documentNumber,
            issuingAgency: f.issuingAgency || null,
            issueDate: f.issueDate || null,
            isPerpetual: !!f.isPerpetual,
            expiryDate: f.isPerpetual ? null : f.expiryDate || null,
            notes: f.notes || null,
        };
        let ok: boolean;
        if (f.mode === 'edit') {
            ok = await this.act(() => this.api.put('Compliance', 'UpdateDocument', body));
        } else if (f.mode === 'renew') {
            ok = await this.act(() => this.api.post('Compliance', 'RenewDocument', { ...body, renewedFromId: f.renewedFromId }));
        } else {
            ok = await this.act(() => this.api.post('Compliance', 'CreateDocument', body));
        }
        if (ok) {
            this.notifySaved(f.mode === 'renew' ? 'Renewal saved. The earlier record was archived.' : 'Compliance reference saved.');
            this.form = null;
            this.restoreFocus();
            this.refresh();
        }
    }

    // ------------------------------------------------------------ dialog behaviour

    private formSnapshot = '';
    private confirming = false;
    private returnFocus: HTMLElement | null = null;

    private opened(): void {
        this.formSnapshot = JSON.stringify(this.form);
        this.returnFocus = document.activeElement as HTMLElement | null;
        setTimeout(() => document.getElementById(this.form?.categoryId ? 'f-num' : 'f-cat')?.focus());
    }

    get formDirty(): boolean {
        return !!this.form && JSON.stringify(this.form) !== this.formSnapshot;
    }

    async closeForm(): Promise<void> {
        if (this.busy() || this.confirming) {
            return;
        }
        if (this.formDirty) {
            this.confirming = true;
            const discard = await this.confirm('Your changes have not been saved.', 'Discard changes?', { confirmText: 'Discard changes' });
            this.confirming = false;
            if (!discard) {
                return;
            }
        }
        this.form = null;
        this.restoreFocus();
    }

    closeView(): void {
        this.viewing.set(null);
    }

    private restoreFocus(): void {
        const el = this.returnFocus;
        this.returnFocus = null;
        setTimeout(() => el?.focus?.());
    }

    /** Escape closes whichever dialog is open: the form first, otherwise the viewer. */
    @HostListener('document:keydown.escape')
    onEscape(): void {
        if (this.form) {
            void this.closeForm();
        } else if (this.viewing()) {
            this.closeView();
        }
    }

    private daysBetween(from: string | null, to: string | null): number | null {
        if (!from || !to) {
            return null;
        }
        const ms = Date.parse(to + 'T00:00:00Z') - Date.parse(from + 'T00:00:00Z');
        return Number.isFinite(ms) ? Math.round(ms / 86400000) : null;
    }

    private addDays(date: string, days: number): string {
        const d = new Date(Date.parse(date + 'T00:00:00Z') + days * 86400000);
        return d.toISOString().slice(0, 10);
    }

    /** Archive or restore; easy to reverse, so it acts at once and offers Undo instead of asking first (DEC-116). */
    async archive(d: any, undoing = false): Promise<void> {
        const archiving = !d.isArchived;
        if (await this.act(() => this.api.post('Compliance', 'SetArchived', { id: d.id, isArchived: archiving }))) {
            if (!undoing) {
                this.notifySaved(
                    `${d.title} ${archiving ? 'archived' : 'restored'}.`,
                    () => this.archive({ ...d, isArchived: archiving }, true),
                    archiving ? 'Kept as history; no longer current and sends no reminders.' : undefined
                );
            }
            this.refresh();
        }
    }

    // ------------------------------------------------------------ configuration

    async saveCategory(c: any, isNew = false): Promise<void> {
        const body = { id: isNew ? EMPTY_GUID : c.id, name: c.name, requiresExpiryDate: c.requiresExpiryDate, isActive: c.isActive };
        if (await this.act(() => this.api.post('Compliance', 'SaveCategory', body))) {
            this.notifySaved('Category saved.');
            if (isNew) {
                this.newCategory = { name: '', requiresExpiryDate: false, isActive: true };
            }
            this.loadCategories();
            this.loadStatus();
        }
    }

    async savePreset(p: any, isNew = false): Promise<void> {
        const body = { ...p, id: isNew ? EMPTY_GUID : p.id };
        if (await this.act(() => this.api.post('Compliance', 'SavePreset', body))) {
            this.notifySaved('Preset saved.');
            if (isNew) {
                this.newPreset[p.categoryId] = this.blankPreset(p.categoryId);
            }
            this.loadCategories();
            this.loadStatus();
        }
    }

    private blankPreset(categoryId: string): any {
        return { categoryId, name: '', defaultIssuingAgency: '', isRequired: false, isActive: true };
    }

    private findPreset(id: string | null | undefined): any {
        if (!id || id === CUSTOM) {
            return null;
        }
        for (const c of this.categories()) {
            const p = (c.presets ?? []).find((x: any) => x.id === id);
            if (p) {
                return p;
            }
        }
        return null;
    }

    private refresh(): void {
        this.loadDocuments();
        this.loadStatus();
        this.loadCategories();
    }
}
