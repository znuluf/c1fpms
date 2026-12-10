import { Component, EventEmitter, HostListener, Input, OnChanges, Output, SimpleChanges, signal } from '@angular/core';
import { FpmsPage } from '@shared/fpms/fpms-page';
import { FPMS_IMPORTS } from '../shared-imports';

const EMPTY_GUID = '00000000-0000-0000-0000-000000000000';
/** Value of the "Other – type a title" choice in the preset list. */
const CUSTOM = 'custom';

/** What the dialog is opened for: a new record (optionally from a required preset), an edit, or a renewal of a record. */
export interface DocumentFormRequest {
    mode: 'create' | 'edit' | 'renew';
    document?: any;
    presetId?: string;
}

/**
 * Add, edit or renew a farm document (Ref 2.2, AC-03). Shared by the Documents list and each document's page (DEC-239).
 * Clicking outside does not close it, so a half-typed record is not lost by accident; Escape or Cancel asks first when
 * something was changed. Emits the saved record's id: for a renewal, the new record.
 */
@Component({
    selector: 'fpms-document-form-dialog',
    standalone: true,
    imports: FPMS_IMPORTS,
    template: `
        @if (form) {
            <div class="fpms-dialog-backdrop">
                <div class="fpms-dialog" role="dialog" aria-modal="true" aria-labelledby="formTitle">
                    <div class="fpms-dialog-head">
                        <h2 id="formTitle" class="fpms-margin-auto-end">{{ formTitle }}</h2>
                        <button type="button" class="fpms-dialog-close" aria-label="Close" (click)="closeForm()"><span aria-hidden="true">&times;</span></button>
                    </div>
                    <form #df="ngForm" (ngSubmit)="saveForm()" fpmsReview="document" [fpmsReviewNew]="form.mode !== 'edit'" novalidate autocomplete="off">
                        <div class="fpms-dialog-body">
                            @if (form.mode === 'renew') {
                                <div class="fpms-alert fpms-alert-info fpms-space-y-2 fpms-small">
                                    <i class="fas fa-info-circle fpms-icon-gap"></i>Enter the renewed document's details. The current record ({{ form.renewedFromNumber }}) will be archived when you save, so it stops sending expiry reminders.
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
export class DocumentFormDialogComponent extends FpmsPage implements OnChanges {
    @Input() request: DocumentFormRequest | null = null;
    /** The saved record's id; for a renewal, the new record's. */
    @Output() saved = new EventEmitter<string>();
    @Output() closed = new EventEmitter<void>();

    readonly CUSTOM = CUSTOM;
    categories = signal<any[]>([]);
    form: any = null;
    private lastDefaultAgency = '';

    ngOnChanges(changes: SimpleChanges): void {
        if ('request' in changes && this.request) {
            void this.start(this.request);
        }
    }

    private async start(r: DocumentFormRequest): Promise<void> {
        if (!this.categories().length) {
            this.categories.set((await this.api.get<any[]>('Compliance', 'GetCategories')) ?? []);
        }
        if (r.mode === 'edit' && r.document) {
            this.startEdit(r.document);
        } else if (r.mode === 'renew' && r.document) {
            this.startRenew(r.document);
        } else {
            this.startCreate(r.presetId);
        }
    }

    get formTitle(): string {
        return this.form?.mode === 'edit' ? 'Edit document' : this.form?.mode === 'renew' ? 'Renew: ' + this.form.renewedFromTitle : 'Add document';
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

    private startCreate(presetId?: string): void {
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

    private startEdit(d: any): void {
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

    private startRenew(d: any): void {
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
            this.form.expiryHint = `Suggested from the last document's validity (${days} days). Check it against the new document.`;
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
        let id: string = f.id;
        const ok = await this.act(async () => {
            if (f.mode === 'edit') {
                await this.api.put('Compliance', 'UpdateDocument', body);
            } else if (f.mode === 'renew') {
                id = await this.api.post<string>('Compliance', 'RenewDocument', { ...body, renewedFromId: f.renewedFromId });
            } else {
                id = await this.api.post<string>('Compliance', 'CreateDocument', body);
            }
        });
        if (ok) {
            this.notifySaved(f.mode === 'renew' ? 'Renewal saved. The earlier record was archived.' : 'Document saved.');
            this.form = null;
            this.restoreFocus();
            this.saved.emit(id);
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
        this.closed.emit();
    }

    private restoreFocus(): void {
        const el = this.returnFocus;
        this.returnFocus = null;
        setTimeout(() => el?.focus?.());
    }

    @HostListener('document:keydown.escape')
    onEscape(): void {
        if (this.form) {
            void this.closeForm();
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
}
