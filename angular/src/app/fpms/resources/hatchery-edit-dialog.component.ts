import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges, computed, signal } from '@angular/core';
import { EMPTY_GUID } from '@shared/fpms/farm-time';
import { FpmsPage } from '@shared/fpms/fpms-page';
import { PHONE_MESSAGE, tidyPhone } from '@shared/fpms/phone';
import { FPMS_IMPORTS } from '../shared-imports';

/**
 * Shared modal form for creating or editing a hatchery source and managing its BFAR accreditation history.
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
                            <h3 id="hatchery-dialog-title" class="fpms-panel-title">{{ form.id === empty ? 'New hatchery source' : 'Edit ' + form.name }}</h3>
                        </div>
                        <form #f="ngForm" (ngSubmit)="save()" fpmsReview="hatchery" [fpmsReviewNew]="form.id === empty" novalidate>
                            <div class="fpms-panel-body">
                                <div class="fpms-grid-row">
                                    <div class="fpms-field fpms-col-md-8">
                                        <label for="n">Hatchery name <span class="fpms-danger">*</span></label>
                                        <input id="n" class="fpms-control" name="name" [(ngModel)]="form.name" (blur)="suggestCode()" required maxlength="150" />
                                    </div>
                                    <div class="fpms-field fpms-col-md-4">
                                        <label for="sc">Short code <span class="fpms-danger">*</span></label>
                                        <input id="sc" class="fpms-control fpms-uppercase" name="shortCode" [(ngModel)]="form.shortCode" required maxlength="6" pattern="[A-Za-z]{2,6}" [placeholder]="suggestedCode" [disabled]="form.cycleCount > 0" />
                                        <small class="fpms-help fpms-muted">{{ form.cycleCount > 0 ? 'Fixed: used in cycle codes.' : '2–6 letters, used in cycle codes.' }}</small>
                                    </div>
                                </div>
                                <div class="fpms-grid-row">
                                    <div class="fpms-field fpms-col-md-12">
                                        <label for="a">Address <span class="fpms-danger">*</span></label>
                                        <input id="a" class="fpms-control" name="address" [(ngModel)]="form.address" required maxlength="300" />
                                    </div>
                                </div>
                                <div class="fpms-grid-row">
                                    <div class="fpms-field fpms-col-md-4">
                                        <label for="cp">Contact person</label>
                                        <input id="cp" class="fpms-control" name="contactPerson" [(ngModel)]="form.contactPerson" maxlength="100" />
                                    </div>
                                    <div class="fpms-field fpms-col-md-4">
                                        <label for="ph">Phone <span class="fpms-danger">*</span></label>
                                        <input id="ph" fpmsPhone class="fpms-control" [class.is-invalid]="ph.invalid && ph.touched" name="phone" [(ngModel)]="form.phone" required #ph="ngModel" aria-describedby="phHelp" />
                                        <small id="phHelp" class="fpms-help" [class.fpms-danger]="ph.invalid && ph.touched" [class.fpms-muted]="!(ph.invalid && ph.touched)">{{ ph.invalid && ph.touched ? PHONE_MESSAGE : 'Mobile 0917 123 4567 or landline (083) 552 1234.' }}</small>
                                    </div>
                                </div>
                                <!-- DEC-161: the BFAR accreditation, as on BFAR's list of accredited hatcheries. The first number is typed
                                     here; after that it changes only by a renewal, below, so each number stays in the history. -->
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
                                } @else {
                                    <p class="fpms-small fpms-muted fpms-no-bottom">
                                        BFAR accreditation no. <strong>{{ form.bfarAccreditationNo }}</strong>{{ form.accreditationExpiry ? (form.isAccreditationExpired ? ', expired ' : ', expires ') + (form.accreditationExpiry | farmDate) : '' }}. A renewal adds the new number below.
                                    </p>
                                }
                            </div>
                            <div class="fpms-panel-foot">
                                <button type="submit" class="fpms-button fpms-button-primary fpms-icon-gap" [disabled]="busy() || !f.form.valid">Save</button>
                                <button type="button" class="fpms-button fpms-button-secondary" (click)="closed.emit()">Cancel</button>
                                <fpms-form-hint [form]="f"></fpms-form-hint>
                            </div>
                        </form>
                    </div>
                    @if (form.id !== empty && detail()) {
                        <div class="fpms-panel">
                            <div class="fpms-panel-head"><h3 class="fpms-panel-title">BFAR accreditation history</h3></div>
                            <div class="fpms-panel-body fpms-space-0 fpms-table-scroll">
                                <table class="fpms-data-table fpms-table-compact fpms-no-bottom">
                                    <thead><tr><th scope="col">Accreditation no.</th><th scope="col">Expires</th><th scope="col">Status</th><th scope="col">Recorded by</th><th scope="col" class="fpms-align-end"><span class="fpms-visually-hidden">Actions</span></th></tr></thead>
                                    <tbody>
                                        @for (c of accreditations(); track c.id) {
                                            <tr>
                                                <td class="fpms-break-anywhere">{{ c.certificateNo }}</td>
                                                <td class="fpms-nowrap">@if (c.expiryDate) { {{ c.expiryDate | farmDate }} } @else { <span class="fpms-none">—</span> }</td>
                                                <td>
                                                    @if (c.isCurrent && !c.isExpired) {
                                                        <fpms-badge text="Current" tone="success"></fpms-badge>
                                                    } @else if (c.isExpired) {
                                                        <fpms-badge text="Expired" tone="danger"></fpms-badge>
                                                    } @else {
                                                        <span class="fpms-muted">Earlier</span>
                                                    }
                                                </td>
                                                <td>{{ c.recordedBy }}</td>
                                                <td class="fpms-align-end">
                                                    <button type="button" class="fpms-button fpms-button-compact fpms-button-danger" [disabled]="busy()" (click)="removeCertificate(c)" [title]="'Remove ' + c.certificateNo + ', entered by mistake'">Remove</button>
                                                </td>
                                            </tr>
                                        } @empty {
                                            <tr><td colspan="5" class="fpms-muted fpms-align-center fpms-space-y-2">No accreditation number yet.</td></tr>
                                        }
                                    </tbody>
                                </table>
                            </div>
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
                                <div class="fpms-flex fpms-wrap fpms-align-center-items">
                                    <button type="submit" class="fpms-button fpms-button-primary fpms-space-end-3" [disabled]="busy() || !cf.form.valid">Add renewal</button>
                                    <span class="fpms-muted fpms-space-end-3">The new number becomes current; earlier ones stay in the history.</span>
                                    <fpms-form-hint [form]="cf"></fpms-form-hint>
                                </div>
                            </form>
                        </div>
                        @if (olderCertificates().length) {
                            <details class="fpms-fold">
                                <summary>Older health certificates <span class="fpms-fold-hint">{{ olderCertificates().length }}, kept for the record</span></summary>
                                <ul class="fpms-list-unstyled fpms-no-bottom">
                                    @for (c of olderCertificates(); track c.id) {
                                        <li class="fpms-cert-row">
                                            <div><strong>{{ c.certificateNo }}</strong><div class="fpms-muted">{{ c.certificateType | label: L.CertificateTypes }}{{ c.expiryDate ? ' · to ' + (c.expiryDate | farmDate) : '' }}</div></div>
                                            <button type="button" class="fpms-button fpms-button-compact fpms-button-danger" [disabled]="busy()" (click)="removeCertificate(c)">Remove</button>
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
    private initializedId: string | null | undefined = undefined;

    /** The hatchery's BFAR accreditation numbers, newest first (DEC-161). */
    accreditations = computed(() => ((this.detail()?.certificates as any[]) ?? []).filter((c) => c.certificateType === 3));

    /** Health and other certificates recorded before DEC-161, kept for the record. */
    olderCertificates = computed(() => ((this.detail()?.certificates as any[]) ?? []).filter((c) => c.certificateType !== 3));

    hasAccreditationHistory = computed(() => !!this.form?.hasAccreditationHistory || this.accreditations().length > 0);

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

    suggestCode(): void {
        if (this.form?.id === EMPTY_GUID && !this.form.shortCode?.trim() && this.form.name?.trim()) {
            this.form.shortCode = this.suggestedCode;
        }
    }

    async save(): Promise<void> {
        if (await this.act(async () => {
            await this.api.post<string>('Hatchery', 'Save', {
                ...this.form,
                shortCode: (this.form.shortCode ?? '').trim().toUpperCase(),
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
            const updated = await this.api.get<any>('Hatchery', 'Get', { id: this.form.id });
            this.detail.set(updated);
            this.syncAccreditationFromDetail(updated);
            this.saved.emit();
        }
    }

    async removeCertificate(c: any): Promise<void> {
        if (!(await this.confirm('Use this only for a number entered by mistake. A renewal is added as a new number; earlier ones stay.', `Remove ${c.certificateNo}?`, { confirmText: 'Remove' }))) {
            return;
        }
        if (await this.act(() => this.api.delete('Hatchery', 'DeleteCertificate', { id: c.id }))) {
            const updated = await this.api.get<any>('Hatchery', 'Get', { id: this.form.id });
            this.detail.set(updated);
            this.syncAccreditationFromDetail(updated);
            this.saved.emit();
        }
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
