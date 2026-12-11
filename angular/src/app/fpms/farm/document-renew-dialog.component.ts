import { Component, EventEmitter, HostListener, Input, OnChanges, Output, SimpleChanges } from '@angular/core';
import { FpmsPage } from '@shared/fpms/fpms-page';
import { FPMS_IMPORTS } from '../shared-imports';

const EMPTY_GUID = '00000000-0000-0000-0000-000000000000';

/**
 * Renew a farm document (DEC-240): the next paper for the same permit. The category, title and issuing agency stay as
 * they are and are shown, not offered as fields; only the number, dates and notes are entered. A different document is
 * added with Add document, and a mistake on the record is fixed with Edit. Shared by the Documents list and each
 * document's page; emits the new record's id.
 */
@Component({
    selector: 'fpms-document-renew-dialog',
    standalone: true,
    imports: FPMS_IMPORTS,
    template: `
        @if (form && record) {
            <div class="fpms-dialog-backdrop">
                <div class="fpms-dialog fpms-dialog-sm" role="dialog" aria-modal="true" aria-labelledby="renewTitle">
                    <div class="fpms-dialog-head">
                        <h2 id="renewTitle" class="fpms-margin-auto-end">Renew {{ record.title }}</h2>
                        <button type="button" class="fpms-dialog-close" aria-label="Close" (click)="close()"><span aria-hidden="true">&times;</span></button>
                    </div>
                    <form #rf="ngForm" (ngSubmit)="save()" fpmsReview="document" [fpmsReviewNew]="true" novalidate autocomplete="off">
                        <div class="fpms-dialog-body">
                            <div class="tw:mb-4 tw:rounded-tile tw:border tw:border-line tw:bg-ground/60 tw:px-4 tw:py-3">
                                <p class="fpms-small fpms-muted tw:mb-2">Stays the same</p>
                                <dl class="fpms-facts fpms-facts-panel">
                                    <div><dt>Category</dt><dd>{{ record.categoryName }}</dd></div>
                                    <div><dt>Document</dt><dd>{{ record.title }}</dd></div>
                                    <div><dt>Issuing agency</dt><dd>@if (record.issuingAgency) { {{ record.issuingAgency }} } @else { <span class="fpms-none">—</span> }</dd></div>
                                    <div>
                                        <dt>Current record</dt>
                                        <dd class="fpms-break-anywhere">{{ record.documentNumber }}@if (record.expiryDate) {<span class="fpms-muted tw:font-normal">, expires {{ record.expiryDate | farmDate }}</span>}</dd>
                                    </div>
                                </dl>
                            </div>
                            <p class="fpms-small fpms-muted">
                                <i class="fas fa-info-circle fpms-icon-gap" aria-hidden="true"></i>The current record is archived when you save, so it stops sending expiry reminders. For a different document, use Add document.
                            </p>
                            <div class="fpms-field">
                                <label for="r-num">New reference number <span class="fpms-danger">*</span></label>
                                <input id="r-num" class="fpms-control" name="documentNumber" [(ngModel)]="form.documentNumber" required maxlength="100" autocomplete="off" />
                                @if (form.numberYearUpdated) {
                                    <small class="fpms-help fpms-muted">The year in the number is updated for you. Check it against the new paper and fix it if the agency gave a different number.</small>
                                } @else {
                                    <small class="fpms-help fpms-muted">Carried over from the current record. Change it if the agency issued a new number.</small>
                                }
                            </div>
                            <div class="fpms-grid-row">
                                <div class="fpms-field fpms-col-md-6">
                                    <label for="r-issue">Issue date</label>
                                    <input id="r-issue" type="date" class="fpms-control" name="issueDate" [(ngModel)]="form.issueDate" [max]="today" />
                                </div>
                                <div class="fpms-field fpms-col-md-6">
                                    <label for="r-exp">Expiry date <span class="fpms-danger">*</span></label>
                                    <input id="r-exp" type="date" class="fpms-control" name="expiryDate" [(ngModel)]="form.expiryDate" required [min]="form.issueDate || ''" />
                                </div>
                            </div>
                            @if (dateError) {
                                <p class="fpms-danger fpms-small" role="alert">{{ dateError }}</p>
                            } @else if (form.expiryHint && form.expiryDate === form.suggestedExpiry) {
                                <p class="fpms-help fpms-muted fpms-small">{{ form.expiryHint }}</p>
                            }
                            <div class="fpms-field fpms-no-bottom">
                                <label for="r-notes">Notes or location</label>
                                <textarea id="r-notes" rows="2" class="fpms-control" name="notes" [(ngModel)]="form.notes" maxlength="500" placeholder="e.g. hard copy in binder 2 at the farm office"></textarea>
                            </div>
                        </div>
                        <div class="fpms-dialog-foot">
                            <button type="submit" class="fpms-button fpms-button-primary" [disabled]="busy() || !rf.form.valid || !!dateError">
                                @if (busy()) {
                                    <i class="fas fa-spinner fa-spin fpms-icon-gap"></i>
                                }
                                Save renewal
                            </button>
                            <button type="button" class="fpms-button fpms-button-secondary" (click)="close()">Cancel</button>
                            <fpms-form-hint [form]="rf"></fpms-form-hint>
                        </div>
                    </form>
                </div>
            </div>
        }
    `,
})
export class DocumentRenewDialogComponent extends FpmsPage implements OnChanges {
    /** The record being renewed. */
    @Input() record: any = null;
    /** The new record's id. */
    @Output() saved = new EventEmitter<string>();
    @Output() closed = new EventEmitter<void>();

    form: any = null;

    ngOnChanges(changes: SimpleChanges): void {
        if ('record' in changes && this.record) {
            this.start(this.record);
        }
    }

    get dateError(): string {
        const f = this.form;
        if (!f) {
            return '';
        }
        if (f.issueDate && f.issueDate > this.today) {
            return 'The issue date cannot be in the future.';
        }
        if (f.issueDate && f.expiryDate && f.expiryDate < f.issueDate) {
            return 'The expiry date cannot be before the issue date.';
        }
        return '';
    }

    private start(d: any): void {
        const renewed = this.numberForThisYear(d);
        this.form = {
            documentNumber: renewed.no,
            numberYearUpdated: renewed.changed,
            issueDate: this.today,
            expiryDate: '',
            notes: d.notes ?? '',
        };
        // Suggest the next expiry from how long the previous paper was valid; the user confirms it against the new one.
        const days = this.daysBetween(d.issueDate, d.expiryDate);
        if (days && days > 0) {
            this.form.expiryDate = this.addDays(this.today, days);
            this.form.suggestedExpiry = this.form.expiryDate;
            this.form.expiryHint = `Suggested from the last document's validity (${days} days). Check it against the new document.`;
        }
        this.snapshot = JSON.stringify(this.form);
        this.returnFocus = window.document.activeElement as HTMLElement | null;
        setTimeout(() => window.document.getElementById('r-num')?.focus());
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

    async save(): Promise<void> {
        const d = this.record;
        const f = this.form;
        // The server keeps the category, type, title and agency of the earlier record whatever is sent (DEC-240).
        const body = {
            id: EMPTY_GUID,
            renewedFromId: d.id,
            categoryId: d.categoryId,
            presetId: d.presetId ?? null,
            title: d.title,
            issuingAgency: d.issuingAgency ?? null,
            isPerpetual: false,
            documentNumber: f.documentNumber,
            issueDate: f.issueDate || null,
            expiryDate: f.expiryDate || null,
            notes: f.notes || null,
        };
        let id = '';
        const ok = await this.act(async () => {
            id = await this.api.post<string>('Compliance', 'RenewDocument', body);
        });
        if (ok) {
            this.notifySaved('Renewal saved. The earlier record was archived.');
            this.form = null;
            this.restoreFocus();
            this.saved.emit(id);
        }
    }

    // ------------------------------------------------------------ dialog behaviour

    private snapshot = '';
    private confirming = false;
    private returnFocus: HTMLElement | null = null;

    async close(): Promise<void> {
        if (this.busy() || this.confirming || !this.form) {
            return;
        }
        if (JSON.stringify(this.form) !== this.snapshot) {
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
            void this.close();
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
}
