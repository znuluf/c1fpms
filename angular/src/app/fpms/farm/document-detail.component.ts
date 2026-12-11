import { Component, OnInit, computed, signal } from '@angular/core';
import { FpmsPage } from '@shared/fpms/fpms-page';
import { DocumentsComponent as DocumentFilesComponent } from '@shared/fpms/documents.component';
import { FPMS_IMPORTS } from '../shared-imports';
import { DocumentFormDialogComponent, DocumentFormRequest } from './document-form-dialog.component';
import { DocumentRenewDialogComponent } from './document-renew-dialog.component';

/**
 * One farm document: a permit, license or certificate (Ref 2.2, AC-03), on its own page (DEC-239). Its status and dates,
 * the copy kept with it as a photo or PDF (DEC-162), every record in its renewal chain, and Edit, Renew and Archive.
 */
@Component({
    standalone: true,
    imports: [...FPMS_IMPORTS, DocumentFilesComponent, DocumentFormDialogComponent, DocumentRenewDialogComponent],
    template: `
        <fpms-page-header [title]="d()?.title ?? 'Document'" [subtitle]="subtitle()" backLink="/app/farm/documents" backLabel="Documents">
            @if (d(); as v) {
                @if (!v.isArchived) {
                    <button type="button" class="fpms-button fpms-button-outline" [disabled]="busy()" (click)="formRequest = { mode: 'edit', document: v }"><i class="fas fa-pen fpms-icon-gap" aria-hidden="true"></i>Edit</button>
                    @if (!v.isPerpetual) {
                        <button type="button" class="fpms-button" [class.fpms-button-primary]="v.expiryStatus >= 2" [class.fpms-button-outline]="v.expiryStatus < 2" [disabled]="busy()" (click)="renewing = v"><i class="fas fa-redo fpms-icon-gap" aria-hidden="true"></i>Renew</button>
                    }
                }
                <button type="button" class="fpms-button fpms-button-secondary" [disabled]="busy()" (click)="archive(v)">{{ v.isArchived ? 'Restore' : 'Archive' }}</button>
            }
        </fpms-page-header>
        <section class="fpms-page">
            <div class="fpms-page-inner">
                @if (formRequest) {
                    <fpms-document-form-dialog [request]="formRequest" (saved)="onSaved()" (closed)="formRequest = null"></fpms-document-form-dialog>
                }
                @if (renewing) {
                    <fpms-document-renew-dialog [record]="renewing" (saved)="onRenewed($event)" (closed)="renewing = null"></fpms-document-renew-dialog>
                }
                @if (loadError && !d()) {
                    <div class="fpms-alert fpms-alert-danger" role="alert">
                        <p>This document could not be loaded. Check your connection and try again, or go back to Documents.</p>
                        <button type="button" class="fpms-button fpms-button-compact fpms-button-danger" [disabled]="busy()" (click)="load()">Try again</button>
                    </div>
                } @else if (!d()) {
                    <fpms-loading></fpms-loading>
                } @else {
                    @let v = d();
                    @if (v.isArchived) {
                        <div class="fpms-alert fpms-alert-info" role="status">
                            <i class="fas fa-archive fpms-icon-gap" aria-hidden="true"></i>
                            @if (renewedBy(); as r) {
                                Archived: renewed by <a [routerLink]="['/app/farm/documents', r.id]">{{ r.documentNumber }}</a>{{ r.expiryDate ? ', valid until ' + (r.expiryDate | farmDate) : '' }}. It is kept as history and sends no reminders.
                            } @else {
                                Archived: kept as history and sends no reminders. Restore it to make it current again.
                            }
                        </div>
                    }
                    <div class="fpms-stat-strip" aria-label="Document summary">
                        <div class="fpms-stat-card">
                            <div class="fpms-stat-head">
                                <span class="fpms-stat-label">Status</span>
                                <span class="fpms-stat-icon" [class.is-green]="v.expiryStatus === 1" [class.is-amber]="v.expiryStatus === 2" [class.is-red]="v.expiryStatus === 3" [class.is-blue]="v.expiryStatus === 0"><i class="fas fa-file-contract" aria-hidden="true"></i></span>
                            </div>
                            <div class="fpms-stat-value">{{ v.isArchived ? 'Archived' : (v.expiryStatus | label: L.ExpiryStatuses) }}</div>
                            <div class="fpms-stat-sub">{{ v.isArchived ? (v.expiryStatus | label: L.ExpiryStatuses) + ' when archived' : statusHint(v) }}</div>
                        </div>
                        <div class="fpms-stat-card">
                            <div class="fpms-stat-head"><span class="fpms-stat-label">Expires</span><span class="fpms-stat-icon is-orange"><i class="fas fa-calendar-check" aria-hidden="true"></i></span></div>
                            <div class="fpms-stat-value">@if (v.isPerpetual) { Perpetual } @else { {{ v.expiryDate | farmDate }} }</div>
                            <div class="fpms-stat-sub">{{ v.isPerpetual ? 'No expiry date' : relative(v.daysToExpiry) }}</div>
                        </div>
                        <div class="fpms-stat-card">
                            <div class="fpms-stat-head"><span class="fpms-stat-label">Issued</span><span class="fpms-stat-icon is-blue"><i class="fas fa-stamp" aria-hidden="true"></i></span></div>
                            <div class="fpms-stat-value">@if (v.issueDate) { {{ v.issueDate | farmDate }} } @else { — }</div>
                            <div class="fpms-stat-sub">{{ v.issuingAgency || 'Issuing agency not given' }}</div>
                        </div>
                        <div class="fpms-stat-card">
                            <div class="fpms-stat-head"><span class="fpms-stat-label">Renewals</span><span class="fpms-stat-icon is-green"><i class="fas fa-redo" aria-hidden="true"></i></span></div>
                            <div class="fpms-stat-value">{{ history().length > 1 ? 'Record ' + position() + ' of ' + history().length : 'First record' }}</div>
                            <div class="fpms-stat-sub">{{ history().length > 1 ? 'Renewal history on this page' : 'Not renewed yet' }}</div>
                        </div>
                    </div>

                    <div class="fpms-detail-grid">
                        <div class="tw:flex tw:flex-col tw:gap-4">
                            <section class="fpms-panel" aria-labelledby="doc-details-h">
                                <div class="fpms-panel-head"><h2 id="doc-details-h" class="fpms-panel-title">Details</h2></div>
                                <div class="fpms-panel-body">
                                    <dl class="fpms-facts fpms-facts-panel">
                                        <div><dt>Category</dt><dd>{{ v.categoryName }}</dd></div>
                                        <div><dt>Reference no.</dt><dd class="fpms-break-anywhere"><strong>{{ v.documentNumber }}</strong></dd></div>
                                        <div><dt>Issuing agency</dt><dd>@if (v.issuingAgency) { {{ v.issuingAgency }} } @else { <span class="fpms-none">—</span> }</dd></div>
                                        <div><dt>Issue date</dt><dd>@if (v.issueDate) { {{ v.issueDate | farmDate }} } @else { <span class="fpms-none">—</span> }</dd></div>
                                        <div><dt>Expiry date</dt><dd>@if (v.isPerpetual) { Perpetual } @else { {{ v.expiryDate | farmDate }} }</dd></div>
                                        <div><dt>Notes or location</dt><dd class="tw:whitespace-pre-line">@if (v.notes) { {{ v.notes }} } @else { <span class="fpms-none">—</span> }</dd></div>
                                        <div><dt>Recorded</dt><dd>{{ v.creationTime | farmDateTime }}{{ v.recordedBy ? ' by ' + v.recordedBy : '' }}</dd></div>
                                        @if (v.lastModificationTime) {
                                            <div><dt>Last changed</dt><dd>{{ v.lastModificationTime | farmDateTime }}{{ v.lastModifiedBy ? ' by ' + v.lastModifiedBy : '' }}</dd></div>
                                        }
                                    </dl>
                                </div>
                            </section>
                            <!-- DEC-162: the paper itself, as a photo or PDF, so it can be shown at an inspection. -->
                            <fpms-documents heading="Copy of the document" [ownerType]="3" [ownerId]="v.id" [kinds]="[7, 5, 6]" emptyText="No copy yet. Add a photo or PDF of the document so it can be shown at an inspection."></fpms-documents>
                        </div>
                        <aside class="fpms-detail-side">
                            <section class="fpms-panel" aria-labelledby="doc-history-h">
                                <div class="fpms-panel-head"><h2 id="doc-history-h" class="fpms-panel-title">Renewal history</h2></div>
                                <div class="fpms-panel-body">
                                    @for (h of history(); track h.id) {
                                        <div class="fpms-cert-row">
                                            <div class="tw:min-w-0">
                                                @if (h.id === v.id) {
                                                    <strong class="fpms-break-anywhere">{{ h.documentNumber }}</strong>
                                                } @else {
                                                    <a class="fpms-break-anywhere" [routerLink]="['/app/farm/documents', h.id]">{{ h.documentNumber }}</a>
                                                }
                                                <div class="fpms-small fpms-muted">{{ h.id === v.id ? 'This record · ' : '' }}{{ h.issueDate ? 'Issued ' + (h.issueDate | farmDate) : 'Issue date not given' }} · {{ h.isPerpetual ? 'no expiry' : 'expires ' + (h.expiryDate | farmDate) }}</div>
                                            </div>
                                            <fpms-badge [text]="h.isArchived ? 'Archived' : (h.expiryStatus | label: L.ExpiryStatuses)" [tone]="h.isArchived ? 'secondary' : undefined"></fpms-badge>
                                        </div>
                                    }
                                    @if (history().length < 2) {
                                        <p class="fpms-small fpms-muted fpms-no-bottom fpms-space-top-2">When it is renewed, the new record is added here and this one is kept as history.</p>
                                    }
                                </div>
                            </section>
                        </aside>
                    </div>
                }
            </div>
        </section>
    `,
})
export class DocumentDetailComponent extends FpmsPage implements OnInit {
    d = signal<any>(null);
    loadError = false;
    formRequest: DocumentFormRequest | null = null;
    /** The record being renewed (DEC-240). */
    renewing: any = null;

    /** Every record in the renewal chain, newest first, this one included. */
    history = computed<any[]>(() => this.d()?.history ?? []);

    /** This record's place in the chain, counting the first record as 1. */
    position = computed(() => {
        const list = this.history();
        const i = list.findIndex((h) => h.id === this.d()?.id);
        return i < 0 ? 1 : list.length - i;
    });

    renewedBy = computed(() => {
        const v = this.d();
        return v?.renewedById ? (this.history().find((h) => h.id === v.renewedById) ?? null) : null;
    });

    subtitle = computed(() => {
        const v = this.d();
        return v ? [v.categoryName, v.documentNumber].filter(Boolean).join(' · ') : '';
    });

    ngOnInit(): void {
        this.route.paramMap.subscribe(() => void this.load());
    }

    async load(): Promise<void> {
        const id = this.route.snapshot.paramMap.get('id');
        this.formRequest = null;
        this.renewing = null;
        const ok = await this.act(async () => {
            const v = await this.api.get<any>('Compliance', 'GetDocument', { id });
            this.d.set(v);
            this.setPageTitle(v?.title);
        });
        this.loadError = !ok;
    }

    statusHint(v: any): string {
        switch (v.expiryStatus) {
            case 3:
                return 'Renew it, or archive it if no longer needed';
            case 2:
                return 'Renew it before it expires';
            case 0:
                return 'No reminders: it does not expire';
            default:
                return 'Reminders come before it expires';
        }
    }

    relative(days: number | null): string {
        if (days === null || days === undefined) {
            return '';
        }
        if (days === 0) {
            return 'Expires today';
        }
        return days > 0 ? `In ${days} day${days === 1 ? '' : 's'}` : `${-days} day${days === -1 ? '' : 's'} ago`;
    }

    onSaved(): void {
        this.formRequest = null;
        void this.load();
    }

    /** A renewal opens the new record's page. */
    onRenewed(id: string): void {
        this.renewing = null;
        if (id) {
            void this.router.navigate(['/app/farm/documents', id]);
        } else {
            void this.load();
        }
    }

    /** Archive or restore; easy to reverse, so it acts at once and offers Undo, as on the list (DEC-116). */
    async archive(v: any, undoing = false): Promise<void> {
        const archiving = !v.isArchived;
        if (await this.act(() => this.api.post('Compliance', 'SetArchived', { id: v.id, isArchived: archiving }))) {
            if (!undoing) {
                this.notifySaved(
                    `${v.title} ${archiving ? 'archived' : 'restored'}.`,
                    () => this.archive({ ...v, isArchived: archiving }, true),
                    archiving ? 'Kept as history; no longer current and sends no reminders.' : undefined
                );
            }
            await this.load();
        }
    }
}
