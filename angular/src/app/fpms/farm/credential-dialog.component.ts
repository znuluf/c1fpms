import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges, signal } from '@angular/core';
import { FpmsPage } from '@shared/fpms/fpms-page';
import { DocumentsComponent } from '@shared/fpms/documents.component';
import { FPMS_IMPORTS } from '../shared-imports';

/**
 * Adds or edits one of a person's licenses or certificates (DEC-244). The name comes from the farm's own list
 * (Personnel › Licenses and certificates); the number and dates are optional. Once saved, a photo or PDF of it can be kept.
 */
@Component({
    selector: 'fpms-credential-dialog',
    standalone: true,
    imports: [...FPMS_IMPORTS, DocumentsComponent],
    template: `
        <div class="fpms-dialog-backdrop">
            <div
                class="fpms-dialog fpms-dialog-sm"
                role="dialog"
                aria-modal="true"
                aria-labelledby="credential-dialog-title">
                <div class="fpms-dialog-body fpms-space-0">
                    <form
                        class="fpms-panel fpms-panel-outline fpms-panel-primary"
                        #f="ngForm"
                        (ngSubmit)="save()"
                        fpmsReview="license or certificate"
                        [fpmsReviewNew]="!form.id"
                        novalidate>
                        <div class="fpms-panel-head">
                            <div class="tw:min-w-0">
                                <h3 id="credential-dialog-title" class="fpms-panel-title">
                                    {{ form.id ? 'Edit license or certificate' : 'Add a license or certificate' }}
                                </h3>
                                <p class="fpms-small fpms-muted fpms-no-bottom">{{ personName }}</p>
                            </div>
                        </div>
                        <div class="fpms-panel-body">
                            <div class="fpms-field">
                                <label for="ctype">
                                    License or certificate
                                    <span class="fpms-danger">*</span>
                                </label>
                                <fpms-select
                                    inputId="ctype"
                                    name="credentialTypeId"
                                    [(ngModel)]="form.credentialTypeId"
                                    required
                                    placeholder="Choose from the list"
                                    [options]="types() | options: 'name' : { when: offered }"
                                    aria-describedby="ctype-h" />
                                <small id="ctype-h" class="fpms-help fpms-muted">
                                    Not in the list?
                                    @if (can('Farm.Personnel')) {
                                        <a routerLink="/app/farm/licenses" (click)="closed.emit()">
                                            Add it under Licenses and certificates
                                        </a>
                                        .
                                    } @else {
                                        Ask the Farm Owner to add it.
                                    }
                                </small>
                            </div>
                            <div class="fpms-grid-row">
                                <div class="fpms-field fpms-col-md-6">
                                    <label for="cnum">Number</label>
                                    <input
                                        id="cnum"
                                        class="fpms-control"
                                        name="number"
                                        [(ngModel)]="form.number"
                                        maxlength="60"
                                        placeholder="Optional"
                                        autocomplete="off" />
                                </div>
                                <div class="fpms-field fpms-col-md-6">
                                    <label for="cby">Issued by</label>
                                    <input
                                        id="cby"
                                        class="fpms-control"
                                        name="issuedBy"
                                        [(ngModel)]="form.issuedBy"
                                        maxlength="120"
                                        placeholder="e.g. TESDA, BFAR, LTO" />
                                </div>
                            </div>
                            <div class="fpms-grid-row">
                                <div class="fpms-field fpms-col-md-6">
                                    <label for="cis">Issued on</label>
                                    <input
                                        id="cis"
                                        type="date"
                                        class="fpms-control"
                                        name="issueDate"
                                        [(ngModel)]="form.issueDate"
                                        [max]="today" />
                                </div>
                                <div class="fpms-field fpms-col-md-6">
                                    <label for="cex">Expires on</label>
                                    <input
                                        id="cex"
                                        type="date"
                                        class="fpms-control"
                                        name="expiryDate"
                                        [(ngModel)]="form.expiryDate"
                                        [min]="form.issueDate || null"
                                        aria-describedby="cex-h" />
                                    <small id="cex-h" class="fpms-help fpms-muted">
                                        Leave empty if it does not expire. The Farm Owner is told before it does.
                                    </small>
                                </div>
                            </div>
                            <div class="fpms-field">
                                <label for="cnt">Notes</label>
                                <textarea
                                    id="cnt"
                                    class="fpms-control"
                                    rows="2"
                                    name="notes"
                                    [(ngModel)]="form.notes"
                                    maxlength="500"></textarea>
                            </div>
                        </div>
                        <div class="fpms-panel-foot fpms-flex fpms-wrap fpms-align-center-items tw:gap-2">
                            <button
                                type="submit"
                                class="fpms-button fpms-button-primary"
                                [disabled]="busy() || !f.form.valid">
                                Save
                            </button>
                            <button type="button" class="fpms-button fpms-button-secondary" (click)="closed.emit()">
                                {{ form.id ? 'Close' : 'Cancel' }}
                            </button>
                            <fpms-form-hint [form]="f"></fpms-form-hint>
                        </div>
                    </form>
                    @if (form.id) {
                        <div class="tw:px-4 tw:pb-4">
                            <fpms-documents
                                [ownerType]="5"
                                [ownerId]="form.id"
                                [kinds]="[8, 6]"
                                emptyText="No copy yet. Add a photo or PDF of the license or certificate."></fpms-documents>
                        </div>
                    } @else {
                        <p class="fpms-small fpms-muted tw:px-4 tw:pb-4 fpms-no-bottom">
                            After saving, you can add a photo or PDF of it.
                        </p>
                    }
                </div>
            </div>
        </div>
    `,
})
export class CredentialDialogComponent extends FpmsPage implements OnChanges {
    @Input({ required: true }) personId!: string;
    @Input() personName = '';
    /** The credential to edit, or null to add one. */
    @Input() credential: any | null = null;
    @Output() closed = new EventEmitter<void>();
    @Output() saved = new EventEmitter<void>();

    form: any = {};
    types = signal<any[]>([]);

    /** Removed entries are not offered, except the one this record already has. */
    offered = (t: any): boolean => t.isActive || t.id === this.credential?.credentialTypeId;

    ngOnChanges(changes: SimpleChanges): void {
        if ('credential' in changes || 'personId' in changes) {
            const c = this.credential;
            this.form = c ? { ...c } : { id: null, personId: this.personId, credentialTypeId: null };
            void this.api.get<any[]>('Personnel', 'GetCredentialTypes').then((t) => this.types.set(t ?? []));
        }
    }

    async save(): Promise<void> {
        const f = this.form;
        const body = {
            ...f,
            id: f.id ?? undefined,
            personId: this.personId,
            issueDate: f.issueDate || null,
            expiryDate: f.expiryDate || null,
        };
        let id: string | null = null;
        if (await this.act(async () => (id = await this.api.post<string>('Personnel', 'SaveCredential', body)))) {
            this.saved.emit();
            if (f.id) {
                this.notifySaved('Saved.');
                this.closed.emit();
            } else {
                // Stay open so a copy can be added straight away.
                this.notifySaved('Added. You can add a photo or PDF of it now.');
                this.form = { ...f, id };
            }
        }
    }
}
