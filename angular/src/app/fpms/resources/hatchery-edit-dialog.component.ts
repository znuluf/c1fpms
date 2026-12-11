import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges, computed, signal } from '@angular/core';
import { EMPTY_GUID } from '@shared/fpms/farm-time';
import { FpmsPage } from '@shared/fpms/fpms-page';
import { PHONE_MESSAGE, tidyPhone } from '@shared/fpms/phone';
import { FPMS_IMPORTS } from '../shared-imports';

/**
 * Shared modal form for creating or editing a hatchery source and keeping its BFAR accreditation history: renewals are
 * added and a number typed wrong is corrected; nothing in the history is removed (DEC-238).
 * Used in place on both the Hatcheries list and the Hatchery detail page so editing never redirects away.
 */
@Component({
    selector: 'fpms-hatchery-edit-dialog',
    standalone: true,
    imports: FPMS_IMPORTS,
    template: `
        <div class="fpms-dialog-backdrop">
            <div class="fpms-dialog" role="dialog" aria-modal="true" aria-labelledby="hatchery-dialog-title">
                <div class="fpms-dialog-body fpms-space-0">
                    <div class="fpms-panel fpms-panel-outline fpms-panel-primary">
                        <div class="fpms-panel-head">
                            <div class="tw:min-w-0">
                                <h3 id="hatchery-dialog-title" class="fpms-panel-title">{{ form.id === empty ? 'New hatchery source' : 'Edit hatchery' }}</h3>
                                @if (form.id !== empty && detail()?.name) {
                                    <p class="fpms-small fpms-muted fpms-no-bottom">{{ detail().name }} · {{ detail().shortCode }}</p>
                                }
                            </div>
                        </div>
                        <form #f="ngForm" (ngSubmit)="save()" fpmsReview="hatchery" [fpmsReviewNew]="form.id === empty" novalidate>
                            <div class="fpms-panel-body">
                                <div class="fpms-grid-row">
                                    <div class="fpms-field" [class.fpms-col-md-8]="!codeFixed" [class.fpms-col-md-12]="codeFixed">
                                        <label for="n">Hatchery name <span class="fpms-danger">*</span></label>
                                        <input id="n" class="fpms-control" name="name" [(ngModel)]="form.name" required maxlength="150" />
                                        @if (codeFixed) {
                                            <small class="fpms-help fpms-muted">Short code <strong>{{ form.shortCode }}</strong>, fixed because cycle codes use it.</small>
                                        }
                                    </div>
                                    @if (!codeFixed) {
                                        <div class="fpms-field fpms-col-md-4">
                                            <label for="sc">Short code <span class="fpms-danger">*</span></label>
                                            <input id="sc" class="fpms-control fpms-uppercase" name="shortCode" [(ngModel)]="form.shortCode" [required]="!suggestedCode" maxlength="6" pattern="[A-Za-z]{2,6}" [placeholder]="suggestedCode" aria-describedby="sc-h" />
                                            <!-- The suggestion is only a placeholder, so what the person types is never mixed with it; left empty, it is used on save. -->
                                            <small id="sc-h" class="fpms-help fpms-muted">2–6 letters, used in cycle codes.@if (suggestedCode && !form.shortCode?.trim()) { Left empty, {{ suggestedCode }} is used. }</small>
                                        </div>
                                    }
                                </div>
                                <div class="fpms-grid-row">
                                    <div class="fpms-field fpms-col-md-12">
                                        <label for="a">Address <span class="fpms-danger">*</span></label>
                                        <input id="a" class="fpms-control" name="address" [(ngModel)]="form.address" required maxlength="300" />
                                    </div>
                                </div>
                                <div class="fpms-grid-row">
                                    <div class="fpms-field fpms-col-md-6">
                                        <label for="cp">Contact person</label>
                                        <input id="cp" class="fpms-control" name="contactPerson" [(ngModel)]="form.contactPerson" maxlength="100" />
                                    </div>
                                    <div class="fpms-field fpms-col-md-6">
                                        <label for="ph">Phone <span class="fpms-danger">*</span></label>
                                        <input id="ph" fpmsPhone class="fpms-control" [class.is-invalid]="ph.invalid && ph.touched" name="phone" [(ngModel)]="form.phone" required #ph="ngModel" aria-describedby="phHelp" placeholder="0917 123 4567" />
                                        <small id="phHelp" class="fpms-help" [class.fpms-danger]="ph.invalid && ph.touched" [class.fpms-muted]="!(ph.invalid && ph.touched)">{{ ph.invalid && ph.touched ? PHONE_MESSAGE : 'Mobile or landline, e.g. (083) 552 1234.' }}</small>
                                    </div>
                                </div>
                                <div class="fpms-grid-row">
                                    <div class="fpms-field fpms-col-md-6">
                                        <label for="em">Email</label>
                                        <input id="em" type="email" email class="fpms-control" [class.is-invalid]="em.invalid && em.touched" name="email" [(ngModel)]="form.email" #em="ngModel" maxlength="256" autocomplete="off" aria-describedby="emHelp" />
                                        <small id="emHelp" class="fpms-help" [class.fpms-danger]="em.invalid && em.touched" [class.fpms-muted]="!(em.invalid && em.touched)">{{ em.invalid && em.touched ? 'Enter an email address like sales@hatchery.ph, or leave it empty.' : 'Optional, e.g. sales@hatchery.ph.' }}</small>
                                    </div>
                                </div>
                                <!-- DEC-161: the BFAR accreditation, as on BFAR's list of accredited hatcheries. The first number is typed
                                     here; after that it changes by a renewal or a correction in the history below (DEC-238). -->
                                @if (!hasAccreditationHistory()) {
                                    <div class="fpms-grid-row">
                                        <div class="fpms-field fpms-col-md-8">
                                            <label for="acc">BFAR accreditation no.</label>
                                            <input id="acc" class="fpms-control" name="bfarAccreditationNo" [(ngModel)]="form.bfarAccreditationNo" maxlength="100" placeholder="e.g. HA01-R12Sar-02092013-RNW101722" aria-describedby="acc-h" />
                                            <small id="acc-h" class="fpms-help fpms-muted">As on BFAR's list of accredited hatcheries. Leave empty if the hatchery is not accredited.</small>
                                        </div>
                                        <div class="fpms-field fpms-col-md-4">
                                            <label for="acx">Accreditation expires</label>
                                            <input id="acx" type="date" class="fpms-control" name="accreditationExpiry" [(ngModel)]="form.accreditationExpiry" [disabled]="!form.bfarAccreditationNo?.trim()" />
                                        </div>
                                    </div>
                                }
                            </div>
                            <div class="fpms-panel-foot fpms-flex fpms-wrap fpms-align-center-items tw:gap-2">
                                <button type="submit" class="fpms-button fpms-button-primary" [disabled]="busy() || !f.form.valid">Save</button>
                                <button type="button" class="fpms-button fpms-button-secondary" (click)="closed.emit()">Cancel</button>
                                <fpms-form-hint [form]="f"></fpms-form-hint>
                            </div>
                        </form>
                    </div>
                    @if (form.id !== empty && detail()) {
                        <div class="fpms-panel">
                            <div class="fpms-panel-head fpms-flex fpms-align-center-items tw:justify-between tw:gap-2">
                                <h3 class="fpms-panel-title">BFAR accreditation</h3>
                                @if (!renewing && !editing) {
                                    <button type="button" class="fpms-button fpms-button-secondary fpms-button-compact" [disabled]="busy()" (click)="startRenewal()">Add renewal</button>
                                }
                            </div>
                            <div class="fpms-panel-body">
                                <ul class="fpms-list-unstyled fpms-no-bottom">
                                    @for (c of accreditations(); track c.id) {
                                        <li class="fpms-cert-row">
                                            @if (editing?.id === c.id) {
                                                <form class="tw:w-full" #ef="ngForm" (ngSubmit)="saveCorrection()" novalidate>
                                                    <div class="fpms-grid-row">
                                                        <div class="fpms-field fpms-col-md-8">
                                                            <label for="en">Accreditation no. <span class="fpms-danger">*</span></label>
                                                            <input id="en" class="fpms-control" name="certificateNo" [(ngModel)]="editing.certificateNo" required maxlength="100" />
                                                        </div>
                                                        <div class="fpms-field fpms-col-md-4">
                                                            <label for="ee">Expires</label>
                                                            <input id="ee" type="date" class="fpms-control" name="expiryDate" [(ngModel)]="editing.expiryDate" />
                                                        </div>
                                                    </div>
                                                    <div class="fpms-flex fpms-wrap fpms-align-center-items tw:gap-2 tw:mt-2">
                                                        <button type="submit" class="fpms-button fpms-button-primary fpms-button-compact" [disabled]="busy() || !ef.form.valid">Save correction</button>
                                                        <button type="button" class="fpms-button fpms-button-secondary fpms-button-compact" (click)="editing = null">Cancel</button>
                                                        <span class="fpms-small fpms-muted">For a typing mistake. A renewed number is added with Add renewal.</span>
                                                    </div>
                                                </form>
                                            } @else {
                                                <div class="tw:min-w-0">
                                                    <div class="fpms-flex fpms-wrap fpms-align-center-items tw:gap-2">
                                                        <a class="fpms-break-anywhere fpms-weight-bold" [routerLink]="['/app/resources/hatcheries', form.id, 'accreditations', c.id]" (click)="closed.emit()" [title]="'Open the page for ' + c.certificateNo">{{ c.certificateNo }}</a>
                                                        @if (c.isCurrent && !c.isExpired) {
                                                            <fpms-badge text="Current" tone="success"></fpms-badge>
                                                        } @else if (c.isExpired) {
                                                            <fpms-badge text="Expired" tone="danger"></fpms-badge>
                                                        } @else {
                                                            <fpms-badge text="Earlier" tone="secondary"></fpms-badge>
                                                        }
                                                    </div>
                                                    <div class="fpms-small fpms-muted">
                                                        {{ c.expiryDate ? 'Expires ' + (c.expiryDate | farmDate) : 'No expiry recorded' }}{{ c.recordedBy ? ' · recorded by ' + c.recordedBy : '' }}
                                                    </div>
                                                </div>
                                                @if (!renewing && !editing) {
                                                    <button type="button" class="fpms-button fpms-button-secondary fpms-button-compact" [disabled]="busy()" (click)="startEdit(c)" [attr.aria-label]="'Edit ' + c.certificateNo">Edit</button>
                                                }
                                            }
                                        </li>
                                    } @empty {
                                        <li class="fpms-muted">No accreditation number yet.</li>
                                    }
                                </ul>
                            </div>
                            @if (renewing) {
                                <form class="fpms-panel-foot" #cf="ngForm" (ngSubmit)="addCertificate()" fpmsReview="certificate" [fpmsReviewNew]="true" novalidate>
                                    <div class="fpms-grid-row">
                                        <div class="fpms-field fpms-col-md-8">
                                            <label for="cn">New accreditation no. <span class="fpms-danger">*</span></label>
                                            <input id="cn" class="fpms-control" name="certificateNo" [(ngModel)]="cert.certificateNo" required maxlength="100" placeholder="the renewed number from BFAR's list" />
                                        </div>
                                        <div class="fpms-field fpms-col-md-4">
                                            <label for="ce">Expires</label>
                                            <input id="ce" type="date" class="fpms-control" name="expiryDate" [(ngModel)]="cert.expiryDate" [min]="today" />
                                        </div>
                                    </div>
                                    <div class="fpms-flex fpms-wrap fpms-align-center-items tw:gap-2 tw:mt-2">
                                        <button type="submit" class="fpms-button fpms-button-primary fpms-button-compact" [disabled]="busy() || !cf.form.valid">Add renewal</button>
                                        <button type="button" class="fpms-button fpms-button-secondary fpms-button-compact" (click)="renewing = false">Cancel</button>
                                        <span class="fpms-small fpms-muted">The new number becomes current; earlier ones stay in the history.</span>
                                    </div>
                                </form>
                            }
                        </div>
                        @if (olderCertificates().length) {
                            <details class="fpms-fold">
                                <summary>Older health certificates <span class="fpms-fold-hint">{{ olderCertificates().length }}, kept for the record</span></summary>
                                <ul class="fpms-list-unstyled fpms-no-bottom">
                                    @for (c of olderCertificates(); track c.id) {
                                        <li class="fpms-cert-row">
                                            <div><a class="fpms-break-anywhere fpms-weight-bold" [routerLink]="['/app/resources/hatcheries', form.id, 'accreditations', c.id]" (click)="closed.emit()">{{ c.certificateNo }}</a><div class="fpms-muted">{{ c.certificateType | label: L.CertificateTypes }}{{ c.expiryDate ? ' · to ' + (c.expiryDate | farmDate) : '' }}</div></div>
                                        </li>
                                    }
                                </ul>
                            </details>
                        }
                    }
                </div>
            </div>
        </div>
    `,
})
export class HatcheryEditDialogComponent extends FpmsPage implements OnChanges {
    @Input() hatchery: any | null = null;
    @Output() closed = new EventEmitter<void>();
    @Output() saved = new EventEmitter<void>();

    readonly PHONE_MESSAGE = PHONE_MESSAGE;
    readonly empty = EMPTY_GUID;

    form: any = this.blankForm();
    cert: any = this.blankCertificate();
    detail = signal<any | null>(null);
    /** The renewal form shows only after Add renewal, so an untouched form never reports empty fields. */
    renewing = false;
    /** The history row being corrected (DEC-238). */
    editing: any | null = null;
    private initializedId: string | null | undefined = undefined;

    /** The hatchery's BFAR accreditation numbers, newest first (DEC-161). */
    accreditations = computed(() => ((this.detail()?.certificates as any[]) ?? []).filter((c) => c.certificateType === 3));

    /** Health and other certificates recorded before DEC-161, kept for the record. */
    olderCertificates = computed(() => ((this.detail()?.certificates as any[]) ?? []).filter((c) => c.certificateType !== 3));

    hasAccreditationHistory = computed(() => !!this.form?.hasAccreditationHistory || this.accreditations().length > 0);

    /** The short code cannot change once a cycle uses the hatchery, so it is shown as text. */
    get codeFixed(): boolean {
        return this.form?.id !== EMPTY_GUID && this.form?.cycleCount > 0;
    }

    get suggestedCode(): string {
        const name: string = this.form?.name ?? '';
        let code = (name.match(/(^|[\s(\-/])[A-Za-z]/g) ?? []).map((m) => m.slice(-1).toUpperCase()).join('').slice(0, 6);
        if (code.length < 2) {
            code = (name.replace(/[^A-Za-z]/g, '').toUpperCase() + 'XX').slice(0, 2);
        }
        return name ? code : 'e.g. SHI';
    }

    ngOnChanges(changes: SimpleChanges): void {
        if ('hatchery' in changes) {
            const nextId = this.hatchery?.id ?? null;
            if (this.initializedId !== nextId) {
                this.initializedId = nextId;
                void this.initForm(this.hatchery);
            }
        }
    }

    private blankForm(): any {
        return { id: EMPTY_GUID, name: '', shortCode: '', accreditationStatus: 4, cycleCount: 0, bfarAccreditationNo: '', accreditationExpiry: '' };
    }

    private blankCertificate(): any {
        return { certificateType: 3, certificateNo: '', expiryDate: '' };
    }

    private async initForm(h: any | null): Promise<void> {
        this.cert = this.blankCertificate();
        this.renewing = false;
        this.editing = null;
        this.detail.set(null);
        if (!h) {
            this.form = this.blankForm();
            return;
        }
        const currentAcc = Array.isArray(h.certificates)
            ? (h.certificates.find((c: any) => c.certificateType === 3 && c.isCurrent) ?? h.certificates.find((c: any) => c.certificateType === 3))
            : null;
        this.form = {
            ...h,
            phone: tidyPhone(h.phone),
            accreditationExpiry: h.accreditationExpiry ?? currentAcc?.expiryDate ?? '',
            isAccreditationExpired: h.isAccreditationExpired ?? currentAcc?.isExpired ?? false,
            hasAccreditationHistory: h.hasAccreditationHistory ?? (Array.isArray(h.certificates) && h.certificates.some((c: any) => c.certificateType === 3)),
        };
        if (Array.isArray(h.certificates)) {
            this.detail.set(h);
        } else {
            this.detail.set(await this.api.get<any>('Hatchery', 'Get', { id: h.id }));
        }
    }

    async save(): Promise<void> {
        if (await this.act(async () => {
            await this.api.post<string>('Hatchery', 'Save', {
                ...this.form,
                shortCode: (this.form.shortCode?.trim() || this.suggestedCode || '').toUpperCase(),
                email: this.form.email?.trim() || null,
                bfarAccreditationNo: this.form.bfarAccreditationNo?.trim() || null,
                accreditationExpiry: (this.form.bfarAccreditationNo?.trim() && this.form.accreditationExpiry) || null,
            });
        })) {
            this.notifySaved('Hatchery source saved.');
            this.saved.emit();
            this.closed.emit();
        }
    }

    async addCertificate(): Promise<void> {
        const body = { ...this.cert, hatcheryId: this.form.id, expiryDate: this.cert.expiryDate || null };
        if (await this.act(() => this.api.post('Hatchery', 'AddCertificate', body))) {
            this.notifySaved('Renewal added.');
            this.cert = this.blankCertificate();
            this.renewing = false;
            await this.reloadDetail();
        }
    }

    startRenewal(): void {
        this.cert = this.blankCertificate();
        this.renewing = true;
        setTimeout(() => document.getElementById('cn')?.focus());
    }

    startEdit(c: any): void {
        // The issue date and note are carried through unchanged; they are edited on the accreditation's page (DEC-239).
        this.editing = { id: c.id, certificateType: c.certificateType, certificateNo: c.certificateNo, expiryDate: c.expiryDate ?? '', issueDate: c.issueDate ?? null, notes: c.notes ?? null };
        setTimeout(() => document.getElementById('en')?.focus());
    }

    /** DEC-238: a number in the history is corrected for a typing mistake, never removed. */
    async saveCorrection(): Promise<void> {
        const e = this.editing;
        if (!e) return;
        const body = { ...e, hatcheryId: this.form.id, certificateNo: (e.certificateNo ?? '').trim(), expiryDate: e.expiryDate || null };
        if (await this.act(() => this.api.post('Hatchery', 'UpdateCertificate', body))) {
            this.notifySaved('Correction saved.');
            this.editing = null;
            await this.reloadDetail();
        }
    }

    private async reloadDetail(): Promise<void> {
        const updated = await this.api.get<any>('Hatchery', 'Get', { id: this.form.id });
        this.detail.set(updated);
        this.syncAccreditationFromDetail(updated);
        this.saved.emit();
    }

    private syncAccreditationFromDetail(updated: any): void {
        if (!updated) return;
        const accs = ((updated.certificates as any[]) ?? []).filter((c) => c.certificateType === 3);
        const cur = accs.find((c) => c.isCurrent) ?? accs[0] ?? null;
        this.form.bfarAccreditationNo = updated.bfarAccreditationNo ?? cur?.certificateNo ?? '';
        this.form.accreditationExpiry = cur?.expiryDate ?? '';
        this.form.isAccreditationExpired = cur?.isExpired ?? false;
        this.form.hasAccreditationHistory = accs.length > 0;
    }
}
