import { Component, OnInit, computed, signal } from '@angular/core';
import { FpmsPage } from '@shared/fpms/fpms-page';
import { FPMS_IMPORTS } from '../shared-imports';

/**
 * One hatchery (Ref 3.1, DEC-155): its papers, the fry deliveries it supplied and its certificates. Editing and
 * certificates stay in the one form on the Hatcheries list; Edit here opens it there.
 */
@Component({
    standalone: true,
    imports: FPMS_IMPORTS,
    template: `
        <fpms-page-header [title]="d()?.name ?? 'Hatchery'" [subtitle]="subtitle()" backLink="/app/resources/hatcheries" backLabel="Hatcheries">
            @if (d(); as h) {
                @if (can('Farm.Hatcheries.Manage')) {
                    <a class="fpms-button fpms-button-outline" [routerLink]="['/app/resources/hatcheries']" [queryParams]="{ edit: h.id }"><i class="fas fa-pen fpms-icon-gap" aria-hidden="true"></i>Edit</a>
                }
            }
        </fpms-page-header>
        <section class="fpms-page">
            <div class="fpms-page-inner">
                @if (loadError && !d()) {
                    <div class="fpms-alert fpms-alert-danger" role="alert">
                        <p>This hatchery could not be loaded. Check your connection and try again.</p>
                        <button type="button" class="fpms-button fpms-button-compact fpms-button-danger" [disabled]="busy()" (click)="load()">Try again</button>
                    </div>
                } @else if (!d()) {
                    <fpms-loading></fpms-loading>
                } @else {
                    @let h = d();
                    @let cert = currentCert();
                    <div class="fpms-stat-strip" aria-label="Hatchery summary">
                        <div class="fpms-stat-card">
                            <div class="fpms-stat-head"><span class="fpms-stat-label">BFAR accreditation</span><span class="fpms-stat-icon" [class.is-green]="h.accreditationStatus === 1"><i class="fas fa-certificate" aria-hidden="true"></i></span></div>
                            <div class="fpms-stat-value">{{ h.accreditationStatus | label: L.AccreditationStatuses }}</div>
                            <div class="fpms-stat-sub">{{ h.bfarAccreditationNo || 'No BFAR no. recorded' }}</div>
                        </div>
                        <div class="fpms-stat-card">
                            <div class="fpms-stat-head"><span class="fpms-stat-label">Health certificate</span><span class="fpms-stat-icon" [class.is-red]="!cert || cert.isExpired" [class.is-green]="cert && !cert.isExpired"><i class="fas fa-file-medical" aria-hidden="true"></i></span></div>
                            <div class="fpms-stat-value">{{ !cert ? 'None' : cert.isExpired ? 'Expired' : 'Valid' }}</div>
                            <div class="fpms-stat-sub">@if (cert) { {{ cert.certificateNo }}{{ cert.expiryDate ? ' · ' + (cert.isExpired ? 'expired ' : 'expires ') + (cert.expiryDate | farmDate) : '' }} } @else { Add one before the next delivery }</div>
                        </div>
                        <div class="fpms-stat-card">
                            <div class="fpms-stat-head"><span class="fpms-stat-label">Fry deliveries</span><span class="fpms-stat-icon is-blue"><i class="fas fa-truck" aria-hidden="true"></i></span></div>
                            <div class="fpms-stat-value">{{ deliveries()?.totalCount ?? '–' }}</div>
                            <div class="fpms-stat-sub">{{ deliveries()?.items?.length ? 'Last on ' + (deliveries()!.items[0].deliveryDate | farmDate) : 'None yet' }}</div>
                        </div>
                        <div class="fpms-stat-card">
                            <div class="fpms-stat-head"><span class="fpms-stat-label">Cycles supplied</span><span class="fpms-stat-icon is-orange"><i class="fas fa-seedling" aria-hidden="true"></i></span></div>
                            <div class="fpms-stat-value">{{ h.cycleCount ?? 0 | num: 0 }}</div>
                            <div class="fpms-stat-sub">Short code {{ h.shortCode }} in their codes</div>
                        </div>
                    </div>

                    <div class="fpms-detail-grid">
                        <section class="fpms-panel fpms-table-card" aria-labelledby="deliveries-h">
                            <div class="fpms-table-card-head">
                                <h2 id="deliveries-h" class="fpms-table-card-title">Fry deliveries</h2>
                                <p class="fpms-table-card-sub">Newest first. Select a delivery to open it.</p>
                            </div>
                            <div class="fpms-table-card-body">
                                @if (!deliveries()) {
                                    <fpms-loading></fpms-loading>
                                } @else if (!deliveries()!.items.length) {
                                    <fpms-empty text="No fry deliveries from this hatchery yet." icon="fas fa-truck"></fpms-empty>
                                } @else {
                                    <div class="fpms-table-scroll">
                                        <table class="fpms-data-table fpms-table-compact fpms-table-hover fpms-no-bottom fpms-table-cards">
                                            <thead><tr><th scope="col">Delivery</th><th scope="col" class="fpms-align-end">PL</th><th scope="col">Status</th><th scope="col">Cycle</th></tr></thead>
                                            <tbody>
                                                @for (x of deliveries()!.items; track x.id) {
                                                    <tr [fpmsRowNavigation]="['/app/resources/fry-deliveries', x.id]" [fpmsRowNavigationLabel]="'Open fry delivery ' + (x.hatcheryBatchNumber || '')">
                                                        <td class="fpms-nowrap"><a [routerLink]="['/app/resources/fry-deliveries', x.id]">{{ x.deliveryDate | farmDate }}</a><div class="fpms-muted">{{ x.hatcheryBatchNumber || 'No hatchery batch no.' }}</div></td>
                                                        <td class="fpms-align-end" data-label="PL">
                                                            <span>{{ (x.plReceived ?? x.plOrdered) | num: 0 }}</span>
                                                            <span class="fpms-muted fpms-block">{{ x.plReceived !== null && x.plReceived !== undefined ? 'counted' : 'ordered' }}</span>
                                                        </td>
                                                        <td data-label="Status"><fpms-badge [text]="x.status | label: L.FryDeliveryStatuses"></fpms-badge></td>
                                                        <td data-label="Cycle">@if (x.cycleId) { <a [routerLink]="['/app/production/cycles', x.cycleId]">{{ x.cycleCode }}</a> } @else { <span class="fpms-muted">Not stocked</span> }</td>
                                                    </tr>
                                                }
                                            </tbody>
                                        </table>
                                    </div>
                                    @if (deliveries()!.totalCount > deliveries()!.items.length) {
                                        <p class="fpms-small fpms-muted">The latest {{ deliveries()!.items.length }} of {{ deliveries()!.totalCount | num: 0 }} deliveries. <a routerLink="/app/resources/fry-deliveries">Open Fry deliveries</a> for the rest.</p>
                                    }
                                }
                            </div>
                        </section>

                        <aside class="fpms-detail-side">
                            <section class="fpms-panel" aria-labelledby="details-h">
                                <div class="fpms-panel-head"><h2 id="details-h" class="fpms-panel-title">Details</h2></div>
                                <div class="fpms-panel-body">
                                    <dl class="fpms-dl row">
                                        <dt>Short code</dt><dd><span class="fpms-pond-tag">{{ h.shortCode }}</span></dd>
                                        <dt>Address</dt><dd>@if (h.address) { {{ h.address }} } @else { <span class="fpms-none">—</span> }</dd>
                                        <dt>Contact person</dt><dd>@if (h.contactPerson) { {{ h.contactPerson }} } @else { <span class="fpms-none">—</span> }</dd>
                                        <dt>Phone</dt><dd>@if (h.phone) { {{ h.phone }} } @else { <span class="fpms-none">—</span> }</dd>
                                    </dl>
                                </div>
                            </section>
                            <section class="fpms-panel" aria-labelledby="certs-h">
                                <div class="fpms-panel-head"><h2 id="certs-h" class="fpms-panel-title">Certificates</h2></div>
                                <div class="fpms-panel-body">
                                    @for (c of h.certificates; track c.id) {
                                        <div class="fpms-cert-row">
                                            <div>
                                                <strong>{{ c.certificateNo }}</strong>
                                                <div class="fpms-muted">{{ c.certificateType | label: L.CertificateTypes }}{{ c.issueDate ? ' · issued ' + (c.issueDate | farmDate) : '' }}</div>
                                            </div>
                                            <fpms-badge [text]="c.isExpired ? 'Expired' : c.isCurrent ? 'Current' : 'Older'" [tone]="c.isExpired ? 'danger' : c.isCurrent ? 'success' : 'secondary'"></fpms-badge>
                                        </div>
                                    } @empty {
                                        <p class="fpms-muted fpms-no-bottom">No certificates recorded.</p>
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
export class HatcheryDetailComponent extends FpmsPage implements OnInit {
    d = signal<any>(null);
    deliveries = signal<{ items: any[]; totalCount: number } | null>(null);
    loadError = false;

    /** The current health certificate: the one the server marks current, else the newest health certificate. */
    currentCert = computed(() => {
        const certs = ((this.d()?.certificates as any[]) ?? []).filter((c) => c.certificateType === 1);
        return certs.find((c) => c.isCurrent) ?? certs[0] ?? null;
    });

    subtitle = computed(() => {
        const h = this.d();
        return h ? [h.address, h.contactPerson, h.phone].filter(Boolean).join(' · ') : '';
    });

    ngOnInit(): void {
        void this.load();
    }

    async load(): Promise<void> {
        const id = this.route.snapshot.paramMap.get('id');
        const ok = await this.act(async () => {
            const [h, deliveries] = await Promise.all([
                this.api.get<any>('Hatchery', 'Get', { id }),
                this.api.get<any>('FryDelivery', 'GetAll', { hatcheryId: id, maxResultCount: 10, skipCount: 0, sorting: 'deliveryDate desc' }),
            ]);
            this.d.set(h);
            this.deliveries.set({ items: deliveries?.items ?? [], totalCount: deliveries?.totalCount ?? 0 });
        });
        this.loadError = !ok;
    }
}
