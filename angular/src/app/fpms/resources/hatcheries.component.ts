import { PHONE_MESSAGE, tidyPhone } from '@shared/fpms/phone';
import { Component, OnInit, computed, signal } from '@angular/core';
import { FpmsPage } from '@shared/fpms/fpms-page';
import { EMPTY_GUID } from '@shared/fpms/farm-time';
import { FPMS_IMPORTS } from '../shared-imports';
import { ClientListFilter } from '@shared/fpms/client-list';

/** Hatchery Source Management (Ref 3.1, DEC-155): the list; each hatchery has its own page. Owners manage; Technicians read. */
@Component({
    standalone: true,
    imports: FPMS_IMPORTS,
    template: `
        <fpms-page-header title="Hatchery sources" subtitle="Hatcheries that supply your fry and PL, with their BFAR accreditation.">
            @if (canManage) {
                <button class="fpms-button fpms-button-primary" (click)="startEdit()" [disabled]="!!form"><i class="fas fa-plus fpms-icon-gap"></i>Add hatchery</button>
            }
        </fpms-page-header>
        <section class="fpms-page">
            <div class="fpms-page-inner">
                @if (form) {
                    <div class="fpms-dialog-backdrop"><div class="fpms-dialog" role="dialog" aria-modal="true" aria-labelledby="hatchery-dialog-title"><div class="fpms-dialog-body fpms-space-0">
                        <div class="fpms-panel fpms-panel-outline fpms-panel-primary">
                            <div class="fpms-panel-head"><h3 id="hatchery-dialog-title" class="fpms-panel-title">{{ form.id === empty ? 'New hatchery source' : 'Edit ' + form.name }}</h3></div>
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
                                    @if (!form.hasAccreditationHistory) {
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
                                    <button type="button" class="fpms-button fpms-button-secondary" (click)="form = null">Cancel</button>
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
                                                        <button class="fpms-button fpms-button-compact fpms-button-danger" [disabled]="busy()" (click)="removeCertificate(c)" [title]="'Remove ' + c.certificateNo + ', entered by mistake'">Remove</button>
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
                                                <button class="fpms-button fpms-button-compact fpms-button-danger" [disabled]="busy()" (click)="removeCertificate(c)">Remove</button>
                                            </li>
                                        }
                                    </ul>
                                </details>
                            }
                        }
                    </div></div></div>
                }
                @if (list(); as rows) {
                    <div class="fpms-stat-strip" aria-label="Hatchery summary">
                        <div class="fpms-stat-card">
                            <div class="fpms-stat-head"><span class="fpms-stat-label">Hatchery sources</span><span class="fpms-stat-icon is-blue"><i class="fas fa-warehouse" aria-hidden="true"></i></span></div>
                            <div class="fpms-stat-value">{{ rows.length | num: 0 }}</div>
                            <div class="fpms-stat-sub">Where the farm's PL come from</div>
                        </div>
                        <div class="fpms-stat-card">
                            <div class="fpms-stat-head"><span class="fpms-stat-label">BFAR accredited</span><span class="fpms-stat-icon is-green"><i class="fas fa-certificate" aria-hidden="true"></i></span></div>
                            <div class="fpms-stat-value">{{ summary().accredited | num: 0 }}</div>
                            <div class="fpms-stat-sub">Of {{ rows.length | num: 0 }} {{ rows.length === 1 ? 'source' : 'sources' }}</div>
                        </div>
                        <div class="fpms-stat-card">
                            <div class="fpms-stat-head"><span class="fpms-stat-label">Accreditation to renew</span><span class="fpms-stat-icon" [class.is-red]="summary().toRenew > 0"><i class="fas fa-certificate" aria-hidden="true"></i></span></div>
                            <div class="fpms-stat-value">{{ summary().toRenew | num: 0 }}</div>
                            <div class="fpms-stat-sub">Expired, or no number recorded</div>
                        </div>
                        <div class="fpms-stat-card">
                            <div class="fpms-stat-head"><span class="fpms-stat-label">Cycles supplied</span><span class="fpms-stat-icon is-orange"><i class="fas fa-seedling" aria-hidden="true"></i></span></div>
                            <div class="fpms-stat-value">{{ summary().cycles | num: 0 }}</div>
                            <div class="fpms-stat-sub">All hatcheries, all time</div>
                        </div>
                    </div>
                }
                <section class="fpms-panel fpms-table-card" aria-labelledby="hatcheries-h">
                    <div class="fpms-table-card-head">
                        <h2 id="hatcheries-h" class="fpms-table-card-title">All hatchery sources</h2>
                        <p class="fpms-table-card-sub">Select a hatchery to see its fry deliveries and accreditation history.</p>
                        <div class="fpms-table-card-tools">
                            <fpms-list-toolbar
                                placeholder="Search by name, contact or accreditation no."
                                [search]="f.search()"
                                [resultText]="f.resultText()"
                                [chips]="f.chips()"
                                [chip]="f.chip()"
                                (searchChange)="f.search.set($event)"
                                (chipChange)="f.chip.set($event)"></fpms-list-toolbar>
                        </div>
                    </div>
                    <div class="fpms-table-card-body">
                        @if (!list()) {
                            <fpms-loading></fpms-loading>
                        } @else if (f.noMatch()) {
                            <fpms-empty text="No hatchery sources match. Clear the search or the filter." icon="fas fa-egg"></fpms-empty>
                        } @else if (!list()!.length) {
                            <fpms-empty text="No hatchery sources yet. A production cycle needs one." icon="fas fa-egg"></fpms-empty>
                        } @else {
                            <div class="fpms-table-scroll">
                                <table class="fpms-data-table fpms-table-hover fpms-no-bottom fpms-table-cards">
                                    <thead>
                                        <tr><th scope="col">Hatchery · contact</th><th scope="col">BFAR accreditation</th><th scope="col">Used in</th>@if (canManage) {<th scope="col" class="fpms-align-end"><span class="fpms-visually-hidden">Actions</span></th>}</tr>
                                    </thead>
                                    <tbody>
                                        @for (h of f.visible(); track h.id) {
                                            <tr [fpmsRowNavigation]="['/app/resources/hatcheries', h.id]" [fpmsRowNavigationLabel]="'Open ' + h.name">
                                                <td>
                                                    <span class="fpms-pond-tag fpms-icon-gap" title="Short code, used in cycle codes">{{ h.shortCode }}</span><a [routerLink]="['/app/resources/hatcheries', h.id]"><strong>{{ h.name }}</strong></a>
                                                    <div class="fpms-muted">{{ h.address }}</div>
                                                    <div>{{ h.contactPerson ? h.contactPerson + ' · ' : '' }}<span class="fpms-nowrap">{{ h.phone || 'No phone' }}</span></div>
                                                </td>
                                                <td data-label="BFAR accreditation">
                                                    <span><fpms-badge [text]="h.accreditationStatus | label: L.AccreditationStatuses"></fpms-badge></span>
                                                    <span class="fpms-muted fpms-block fpms-break-anywhere">{{ h.bfarAccreditationNo || 'No accreditation no.' }}</span>
                                                    @if (h.accreditationExpiry) {
                                                        <span class="fpms-nowrap fpms-block" [class.fpms-danger]="h.isAccreditationExpired" [class.fpms-muted]="!h.isAccreditationExpired">
                                                            @if (h.isAccreditationExpired) { <i class="fas fa-exclamation-circle fpms-icon-gap" aria-hidden="true"></i> }
                                                            {{ h.isAccreditationExpired ? 'Expired' : 'Expires' }} {{ h.accreditationExpiry | farmDate }}
                                                        </span>
                                                    }
                                                </td>
                                                <td data-label="Used in">
                                                    <span class="fpms-muted fpms-nowrap">{{ h.cycleCount === 1 ? '1 cycle' : h.cycleCount + ' cycles' }}</span>
                                                </td>
                                                @if (canManage) {
                                                    <td class="fpms-align-end">
                                                        <div class="fpms-actions-stack">
                                                            <button class="fpms-button fpms-button-compact fpms-button-outline" (click)="startEdit(h)" [attr.aria-label]="'Edit ' + h.name">Edit</button>
                                                        </div>
                                                    </td>
                                                }
                                            </tr>
                                        }
                                    </tbody>
                                </table>
                            </div>
                        }
                    </div>
                </section>
            </div>
        </section>
    `,
})
export class HatcheriesComponent extends FpmsPage implements OnInit {
    readonly PHONE_MESSAGE = PHONE_MESSAGE;
    readonly empty = EMPTY_GUID;
    list = signal<any[] | null>(null);
    f = new ClientListFilter<any>(
        () => this.list(),
        (h) => [h.name, h.shortCode, h.contactPerson, h.phone, h.address, h.bfarAccreditationNo],
        () => null,
        [],
        'All sources',
        ['hatchery source', 'hatchery sources']
    );
    detail = signal<any | null>(null);
    form: any = null;
    cert: any = this.blankCertificate();

    /** Same rule as the API: initials of the name's words, at least two letters. */
    get suggestedCode(): string {
        const name: string = this.form?.name ?? '';
        let code = (name.match(/(^|[\s(\-/])[A-Za-z]/g) ?? []).map((m) => m.slice(-1).toUpperCase()).join('').slice(0, 6);
        if (code.length < 2) {
            code = (name.replace(/[^A-Za-z]/g, '').toUpperCase() + 'XX').slice(0, 2);
        }
        return name ? code : 'e.g. SHI';
    }

    blankCertificate(): any {
        return { certificateType: 3, certificateNo: '', issueDate: '', expiryDate: '' };
    }

    /** The hatchery's BFAR accreditation numbers, newest first (DEC-161). */
    accreditations = computed(() => ((this.detail()?.certificates as any[]) ?? []).filter((c) => c.certificateType === 3));

    /** Health and other certificates recorded before DEC-161, kept for the record. */
    olderCertificates = computed(() => ((this.detail()?.certificates as any[]) ?? []).filter((c) => c.certificateType !== 3));

    get canManage(): boolean {
        return this.can('Farm.Hatcheries.Manage');
    }

    summary = computed(() => {
        const rows = this.list() ?? [];
        return {
            accredited: rows.filter((h) => h.accreditationStatus === 1).length,
            toRenew: rows.filter((h) => !h.bfarAccreditationNo || h.isAccreditationExpired).length,
            cycles: rows.reduce((n, h) => n + (Number(h.cycleCount) || 0), 0),
        };
    });

    ngOnInit(): void {
        void this.load(this.query('edit'));
    }

    /** Loads the list; with an id (from a hatchery's page, Edit), opens that hatchery's form. */
    async load(editId?: string | null): Promise<void> {
        this.list.set(await this.api.get<any[]>('Hatchery', 'GetAll'));
        const h = editId && this.canManage ? this.list()?.find((x) => x.id === editId) : null;
        if (h) {
            void this.startEdit(h);
        }
    }

    async startEdit(h?: any): Promise<void> {
        this.cert = this.blankCertificate();
        this.detail.set(null);
        this.form = h
            ? { ...h, phone: tidyPhone(h.phone), accreditationExpiry: h.accreditationExpiry ?? '' }
            : { id: EMPTY_GUID, name: '', shortCode: '', accreditationStatus: 4, cycleCount: 0, bfarAccreditationNo: '', accreditationExpiry: '' };
        if (h) {
            this.detail.set(await this.api.get<any>('Hatchery', 'Get', { id: h.id }));
        }
    }

    private certificateBody(hatcheryId: string): any {
        return { ...this.cert, hatcheryId, issueDate: this.cert.issueDate || null, expiryDate: this.cert.expiryDate || null };
    }

    /** A new hatchery gets its name's initials as a starting short code, which the user can change. */
    suggestCode(): void {
        if (this.form?.id === EMPTY_GUID && !this.form.shortCode?.trim() && this.form.name?.trim()) {
            this.form.shortCode = this.suggestedCode;
        }
    }

    async save(): Promise<void> {
        let id: string;
        if (await this.act(async () => {
            id = await this.api.post<string>('Hatchery', 'Save', {
                ...this.form,
                shortCode: (this.form.shortCode ?? '').trim().toUpperCase(),
                bfarAccreditationNo: this.form.bfarAccreditationNo?.trim() || null,
                accreditationExpiry: (this.form.bfarAccreditationNo?.trim() && this.form.accreditationExpiry) || null,
            });
        })) {
            this.notifySaved('Hatchery source saved.');
            this.form = null;
            this.load();
        }
    }

    async addCertificate(): Promise<void> {
        if (await this.act(() => this.api.post('Hatchery', 'AddCertificate', this.certificateBody(this.form.id)))) {
            this.notifySaved('Renewal added.');
            this.cert = this.blankCertificate();
            this.detail.set(await this.api.get<any>('Hatchery', 'Get', { id: this.form.id }));
            this.load();
        }
    }

    async removeCertificate(c: any): Promise<void> {
        if (!(await this.confirm('Use this only for a number entered by mistake. A renewal is added as a new number; earlier ones stay.', `Remove ${c.certificateNo}?`, { confirmText: 'Remove' }))) {
            return;
        }
        if (await this.act(() => this.api.delete('Hatchery', 'DeleteCertificate', { id: c.id }))) {
            this.detail.set(await this.api.get<any>('Hatchery', 'Get', { id: this.form.id }));
            this.load();
        }
    }
}
