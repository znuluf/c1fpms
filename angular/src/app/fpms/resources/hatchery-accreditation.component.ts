import { Component, HostListener, OnInit, computed, signal } from '@angular/core';
import { batchCycle } from '@shared/fpms/labels';
import { FpmsPage } from '@shared/fpms/fpms-page';
import { DocumentsComponent as DocumentFilesComponent } from '@shared/fpms/documents.component';
import { FPMS_IMPORTS } from '../shared-imports';

/**
 * One hatchery certificate on its own page (DEC-239), usually a BFAR accreditation number (DEC-161): its dates and note,
 * the ponds stocked under it, the certificate itself as a photo or PDF (DEC-162), and the hatchery's other numbers.
 * Edit corrects a typing mistake (DEC-238); Renew adds the next number and opens its page. Nothing here is removed.
 */
@Component({
    standalone: true,
    imports: [...FPMS_IMPORTS, DocumentFilesComponent],
    template: `
        <fpms-page-header [title]="c()?.certificateNo ?? 'Accreditation'" [subtitle]="subtitle()" [backLink]="backLink()" backLabel="Hatchery">
            @if (c(); as cert) {
                <!-- Health certificates recorded before DEC-161 are kept read-only, for the record. -->
                @if (can('Farm.Hatcheries.Manage') && cert.certificateType === 3) {
                    <button type="button" class="fpms-button fpms-button-outline" [disabled]="busy()" (click)="startEdit()"><i class="fas fa-pen fpms-icon-gap" aria-hidden="true"></i>Edit</button>
                    @if (isNewest()) {
                        <button type="button" class="fpms-button" [class.fpms-button-primary]="cert.isExpired || expiresSoon()" [class.fpms-button-outline]="!(cert.isExpired || expiresSoon())" [disabled]="busy()" (click)="startRenew()"><i class="fas fa-redo fpms-icon-gap" aria-hidden="true"></i>Renew</button>
                    }
                }
            }
        </fpms-page-header>
        <section class="fpms-page">
            <div class="fpms-page-inner">
                @if (loadError && !p()) {
                    <div class="fpms-alert fpms-alert-danger" role="alert">
                        <p>This accreditation could not be loaded. Check your connection and try again, or go back to the hatchery.</p>
                        <button type="button" class="fpms-button fpms-button-compact fpms-button-danger" [disabled]="busy()" (click)="load()">Try again</button>
                    </div>
                } @else if (!p()) {
                    <fpms-loading></fpms-loading>
                } @else {
                    @let cert = c();
                    @if (!isNewest() && newest(); as n) {
                        <div class="fpms-alert fpms-alert-info" role="status">
                            <i class="fas fa-info-circle fpms-icon-gap" aria-hidden="true"></i>An earlier number. The hatchery's latest is
                            <a [routerLink]="['/app/resources/hatcheries', p().hatcheryId, 'accreditations', n.id]">{{ n.certificateNo }}</a>{{ n.expiryDate ? ', valid until ' + (n.expiryDate | farmDate) : '' }}.
                        </div>
                    }
                    <div class="fpms-stat-strip" aria-label="Accreditation summary">
                        <div class="fpms-stat-card">
                            <div class="fpms-stat-head">
                                <span class="fpms-stat-label">Status</span>
                                <span class="fpms-stat-icon" [class.is-green]="cert.isCurrent && !cert.isExpired" [class.is-red]="cert.isExpired" [class.is-blue]="!cert.isCurrent && !cert.isExpired"><i class="fas fa-certificate" aria-hidden="true"></i></span>
                            </div>
                            <div class="fpms-stat-value">{{ statusText() }}</div>
                            <div class="fpms-stat-sub">{{ cert.isExpired ? (isNewest() ? 'Renew it with the new number from BFAR' : 'Replaced by a later number') : cert.isCurrent ? 'The number new stockings record' : 'Not the number in use' }}</div>
                        </div>
                        <div class="fpms-stat-card">
                            <div class="fpms-stat-head"><span class="fpms-stat-label">Expires</span><span class="fpms-stat-icon is-orange"><i class="fas fa-calendar-check" aria-hidden="true"></i></span></div>
                            <div class="fpms-stat-value">@if (cert.expiryDate) { {{ cert.expiryDate | farmDate }} } @else { — }</div>
                            <div class="fpms-stat-sub">{{ cert.expiryDate ? relative() : 'No expiry date recorded' }}</div>
                        </div>
                        <div class="fpms-stat-card">
                            <div class="fpms-stat-head"><span class="fpms-stat-label">Issued</span><span class="fpms-stat-icon is-blue"><i class="fas fa-stamp" aria-hidden="true"></i></span></div>
                            <div class="fpms-stat-value">@if (cert.issueDate) { {{ cert.issueDate | farmDate }} } @else { — }</div>
                            <div class="fpms-stat-sub">{{ cert.issueDate ? 'By BFAR' : 'Add it with Edit' }}</div>
                        </div>
                        <div class="fpms-stat-card">
                            <div class="fpms-stat-head"><span class="fpms-stat-label">Stockings under it</span><span class="fpms-stat-icon is-green"><i class="fas fa-seedling" aria-hidden="true"></i></span></div>
                            <div class="fpms-stat-value">{{ p().stockings.length | num: 0 }}</div>
                            <div class="fpms-stat-sub">{{ p().stockings.length ? 'Last on ' + (p().stockings[0].stockingDate | farmDate) : 'None yet' }}</div>
                        </div>
                    </div>

                    <div class="fpms-detail-grid">
                        <div>
                            <section class="fpms-panel fpms-table-card" aria-labelledby="stockings-h">
                                <div class="fpms-table-card-head">
                                    <h2 id="stockings-h" class="fpms-table-card-title">Stockings made under this accreditation</h2>
                                    <p class="fpms-table-card-sub">Each batch keeps the number that applied on its stocking day, for the trace report.</p>
                                </div>
                                <div class="fpms-table-card-body">
                                    @if (!p().stockings.length) {
                                        <fpms-empty text="No pond was stocked under this number yet." icon="fas fa-seedling"></fpms-empty>
                                    } @else {
                                        <div class="fpms-table-scroll">
                                            <table class="fpms-data-table fpms-table-compact fpms-table-hover fpms-no-bottom fpms-table-cards">
                                                <thead><tr><th scope="col">Stocked</th><th scope="col">Batch (pond · cycle)</th><th scope="col">Cycle</th><th scope="col" class="fpms-align-end">PL stocked</th></tr></thead>
                                                <tbody>
                                                    @for (s of p().stockings; track s.batchId) {
                                                        <tr [fpmsRowNavigation]="['/app/production/batches', s.batchId]" [fpmsRowNavigationLabel]="'Open batch ' + s.batchCode">
                                                            <td class="fpms-nowrap">@if (s.stockingDate) { {{ s.stockingDate | farmDate }} } @else { <span class="fpms-none">—</span> }</td>
                                                            <td data-label="Batch (pond · cycle)"><span class="fpms-pond-tag fpms-icon-gap">{{ s.pondCode }}</span><a [routerLink]="['/app/production/batches', s.batchId]">{{ batchCycle(s.batchCode) }}</a></td>
                                                            <td data-label="Cycle"><a [routerLink]="['/app/production/cycles', s.cycleId]">{{ s.cycleCode }}</a></td>
                                                            <td class="fpms-align-end" data-label="PL stocked">@if (s.plCountStocked) { {{ s.plCountStocked | num: 0 }} } @else { <span class="fpms-none">—</span> }</td>
                                                        </tr>
                                                    }
                                                </tbody>
                                            </table>
                                        </div>
                                    }
                                </div>
                            </section>
                            <!-- DEC-162: the certificate itself, kept with its number. -->
                            <fpms-documents class="fpms-block fpms-space-top-3" heading="Copy of the certificate" [ownerType]="4" [ownerId]="cert.id" [kinds]="[2, 6]" emptyText="No copy yet. Add a photo or PDF of the BFAR certificate so it can be shown to a buyer or an inspector."></fpms-documents>
                        </div>
                        <aside class="fpms-detail-side">
                            <section class="fpms-panel" aria-labelledby="acc-details-h">
                                <div class="fpms-panel-head"><h2 id="acc-details-h" class="fpms-panel-title">Details</h2></div>
                                <div class="fpms-panel-body">
                                    <dl class="fpms-facts fpms-facts-panel">
                                        <div><dt>Hatchery</dt><dd><a [routerLink]="backLink()">{{ p().hatcheryName }}</a></dd></div>
                                        <div><dt>{{ cert.certificateType === 3 ? 'Accreditation no.' : 'Certificate no.' }}</dt><dd class="fpms-break-anywhere"><strong>{{ cert.certificateNo }}</strong></dd></div>
                                        <div><dt>Issue date</dt><dd>@if (cert.issueDate) { {{ cert.issueDate | farmDate }} } @else { <span class="fpms-none">—</span> }</dd></div>
                                        <div><dt>Expiry date</dt><dd>@if (cert.expiryDate) { {{ cert.expiryDate | farmDate }} } @else { <span class="fpms-none">—</span> }</dd></div>
                                        <div><dt>Notes</dt><dd class="tw:whitespace-pre-line">@if (cert.notes) { {{ cert.notes }} } @else { <span class="fpms-none">—</span> }</dd></div>
                                        <div><dt>Recorded</dt><dd>{{ cert.creationTime | farmDateTime }}{{ cert.recordedBy ? ' by ' + cert.recordedBy : '' }}</dd></div>
                                        @if (cert.lastModificationTime) {
                                            <div><dt>Last changed</dt><dd>{{ cert.lastModificationTime | farmDateTime }}{{ cert.lastModifiedBy ? ' by ' + cert.lastModifiedBy : '' }}</dd></div>
                                        }
                                    </dl>
                                </div>
                            </section>
                            <section class="fpms-panel" aria-labelledby="acc-history-h">
                                <div class="fpms-panel-head"><h2 id="acc-history-h" class="fpms-panel-title">{{ cert.certificateType === 3 ? 'Accreditation history' : 'Certificate history' }}</h2></div>
                                <div class="fpms-panel-body">
                                    @for (h of p().history; track h.id) {
                                        <div class="fpms-cert-row">
                                            <div class="tw:min-w-0">
                                                @if (h.id === cert.id) {
                                                    <strong class="fpms-break-anywhere">{{ h.certificateNo }}</strong>
                                                } @else {
                                                    <a class="fpms-break-anywhere" [routerLink]="['/app/resources/hatcheries', p().hatcheryId, 'accreditations', h.id]">{{ h.certificateNo }}</a>
                                                }
                                                <div class="fpms-small fpms-muted">{{ h.id === cert.id ? 'This number · ' : '' }}{{ h.expiryDate ? (h.isExpired ? 'Expired ' : 'Expires ') + (h.expiryDate | farmDate) : 'No expiry date' }}</div>
                                            </div>
                                            <fpms-badge [text]="h.isExpired ? 'Expired' : h.isCurrent ? 'Current' : 'Earlier'" [tone]="h.isExpired ? 'danger' : h.isCurrent ? 'success' : 'secondary'"></fpms-badge>
                                        </div>
                                    }
                                </div>
                            </section>
                        </aside>
                    </div>
                }
            </div>
        </section>

        <!-- Edit (a correction) or Renew (the next number). Nothing in the history is removed (DEC-238). -->
        @if (form) {
            <div class="fpms-dialog-backdrop">
                <div class="fpms-dialog fpms-dialog-sm" role="dialog" aria-modal="true" aria-labelledby="acc-form-title">
                    <div class="fpms-dialog-head">
                        <h2 id="acc-form-title" class="fpms-margin-auto-end">{{ form.mode === 'renew' ? 'Renew accreditation' : 'Edit ' + c()?.certificateNo }}</h2>
                        <button type="button" class="fpms-dialog-close" aria-label="Close" (click)="form = null"><span aria-hidden="true">&times;</span></button>
                    </div>
                    <form #af="ngForm" (ngSubmit)="save()" novalidate autocomplete="off">
                        <div class="fpms-dialog-body">
                            @if (form.mode === 'renew') {
                                <p class="fpms-small fpms-muted">The new number becomes current; {{ c()?.certificateNo }} stays in the history, and stockings made under it keep it.</p>
                            } @else {
                                <p class="fpms-small fpms-muted">For a typing mistake. A renewed number is added with Renew, so the old one stays in the history.</p>
                            }
                            <div class="fpms-field">
                                <label for="an">{{ form.mode === 'renew' ? 'New accreditation no.' : 'Accreditation no.' }} <span class="fpms-danger">*</span></label>
                                <input id="an" class="fpms-control" name="certificateNo" [(ngModel)]="form.certificateNo" required maxlength="100" placeholder="as on BFAR's list" />
                            </div>
                            <div class="fpms-grid-row">
                                <div class="fpms-field fpms-col-md-6">
                                    <label for="ai">Issue date</label>
                                    <input id="ai" type="date" class="fpms-control" name="issueDate" [(ngModel)]="form.issueDate" [max]="today" />
                                </div>
                                <div class="fpms-field fpms-col-md-6">
                                    <label for="ae">Expiry date</label>
                                    <input id="ae" type="date" class="fpms-control" name="expiryDate" [(ngModel)]="form.expiryDate" [min]="form.issueDate || ''" />
                                </div>
                            </div>
                            @if (dateError()) {
                                <p class="fpms-danger fpms-small" role="alert">{{ dateError() }}</p>
                            }
                            <div class="fpms-field fpms-no-bottom">
                                <label for="ao">Notes</label>
                                <textarea id="ao" rows="2" class="fpms-control" name="notes" [(ngModel)]="form.notes" maxlength="500" placeholder="e.g. copy in the office binder"></textarea>
                            </div>
                        </div>
                        <div class="fpms-dialog-foot">
                            <button type="submit" class="fpms-button fpms-button-primary" [disabled]="busy() || !af.form.valid || !!dateError()">{{ form.mode === 'renew' ? 'Add renewal' : 'Save correction' }}</button>
                            <button type="button" class="fpms-button fpms-button-secondary" (click)="form = null">Cancel</button>
                        </div>
                    </form>
                </div>
            </div>
        }
    `,
})
export class HatcheryAccreditationComponent extends FpmsPage implements OnInit {
    readonly batchCycle = batchCycle;
    p = signal<any>(null);
    loadError = false;
    form: any = null;

    c = computed(() => this.p()?.certificate ?? null);

    /** The hatchery's latest number of this type: the first in the history (newest first). */
    newest = computed(() => this.p()?.history?.[0] ?? null);
    isNewest = computed(() => !!this.c() && this.newest()?.id === this.c().id);

    backLink = computed(() => '/app/resources/hatcheries/' + (this.p()?.hatcheryId ?? this.route.snapshot.paramMap.get('id')));

    subtitle = computed(() => {
        const p = this.p();
        if (!p) return '';
        return `${p.certificate.certificateType === 3 ? 'BFAR accreditation' : 'Certificate'} · ${p.hatcheryName} (${p.hatcheryShortCode})`;
    });

    statusText = computed(() => {
        const c = this.c();
        return !c ? '' : c.isExpired ? 'Expired' : c.isCurrent ? 'Current' : 'Earlier';
    });

    /** Within 90 days of expiry: Renew becomes the main button. */
    expiresSoon = computed(() => {
        const days = this.daysLeft();
        return days !== null && days >= 0 && days <= 90;
    });

    private daysLeft(): number | null {
        const e = this.c()?.expiryDate;
        if (!e) return null;
        return Math.round((Date.parse(e + 'T00:00:00Z') - Date.parse(this.today + 'T00:00:00Z')) / 86400000);
    }

    relative(): string {
        const days = this.daysLeft();
        if (days === null) return '';
        if (days === 0) return 'Expires today';
        return days > 0 ? `In ${days} day${days === 1 ? '' : 's'}` : `${-days} day${days === -1 ? '' : 's'} ago`;
    }

    dateError(): string {
        const f = this.form;
        if (!f) return '';
        if (f.issueDate && f.issueDate > this.today) return 'The issue date cannot be in the future.';
        if (f.issueDate && f.expiryDate && f.expiryDate < f.issueDate) return 'The expiry date cannot be before the issue date.';
        return '';
    }

    ngOnInit(): void {
        this.route.paramMap.subscribe(() => void this.load());
    }

    async load(): Promise<void> {
        const id = this.route.snapshot.paramMap.get('certId');
        this.form = null;
        const ok = await this.act(async () => {
            const page = await this.api.get<any>('Hatchery', 'GetCertificate', { id });
            this.p.set(page);
            this.setPageTitle(page?.certificate?.certificateNo);
        });
        this.loadError = !ok;
    }

    startEdit(): void {
        const c = this.c();
        this.form = { mode: 'edit', certificateNo: c.certificateNo, issueDate: c.issueDate ?? '', expiryDate: c.expiryDate ?? '', notes: c.notes ?? '' };
        setTimeout(() => document.getElementById('an')?.focus());
    }

    startRenew(): void {
        this.form = { mode: 'renew', certificateNo: '', issueDate: this.today, expiryDate: '', notes: '' };
        setTimeout(() => document.getElementById('an')?.focus());
    }

    async save(): Promise<void> {
        const f = this.form;
        const c = this.c();
        const body = {
            hatcheryId: this.p().hatcheryId,
            certificateType: c.certificateType,
            certificateNo: (f.certificateNo ?? '').trim(),
            issueDate: f.issueDate || null,
            expiryDate: f.expiryDate || null,
            notes: f.notes?.trim() || null,
        };
        let newId = '';
        const ok = await this.act(async () => {
            if (f.mode === 'renew') {
                newId = await this.api.post<string>('Hatchery', 'AddCertificate', body);
            } else {
                await this.api.post('Hatchery', 'UpdateCertificate', { ...body, id: c.id });
            }
        });
        if (!ok) return;
        this.form = null;
        if (f.mode === 'renew' && newId) {
            this.notifySaved('Renewal added. The new number is current.');
            void this.router.navigate(['/app/resources/hatcheries', this.p().hatcheryId, 'accreditations', newId]);
        } else {
            this.notifySaved('Correction saved.');
            await this.load();
        }
    }

    @HostListener('document:keydown.escape')
    onEscape(): void {
        this.form = null;
    }
}
