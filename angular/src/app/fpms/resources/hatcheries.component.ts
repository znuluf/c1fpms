import { Component, OnInit, computed, signal } from '@angular/core';
import { FpmsPage } from '@shared/fpms/fpms-page';
import { FPMS_IMPORTS } from '../shared-imports';
import { ClientListFilter } from '@shared/fpms/client-list';
import { HatcheryEditDialogComponent } from './hatchery-edit-dialog.component';

/** Hatchery Source Management (Ref 3.1, DEC-155): the list; each hatchery has its own page. Owners manage; Technicians read. */
@Component({
    standalone: true,
    imports: [...FPMS_IMPORTS, HatcheryEditDialogComponent],
    template: `
        <fpms-page-header title="Hatchery sources" subtitle="Hatcheries that supply your fry and PL, with their BFAR accreditation.">
            @if (canManage) {
                <button class="fpms-button fpms-button-primary" (click)="startEdit()" [disabled]="dialogOpen()"><i class="fas fa-plus fpms-icon-gap"></i>Add hatchery</button>
            }
        </fpms-page-header>
        <section class="fpms-page">
            <div class="fpms-page-inner">
                @if (dialogOpen()) {
                    <fpms-hatchery-edit-dialog [hatchery]="editingHatchery()" (closed)="closeEdit()" (saved)="load()"></fpms-hatchery-edit-dialog>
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
                                                    <div>{{ h.contactPerson ? h.contactPerson + ' · ' : '' }}<span class="fpms-nowrap">{{ h.phone || 'No phone' }}</span></div>@if (h.email) { <div class="fpms-break-anywhere">{{ h.email }}</div> }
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
    list = signal<any[] | null>(null);
    f = new ClientListFilter<any>(
        () => this.list(),
        (h) => [h.name, h.shortCode, h.contactPerson, h.phone, h.address, h.bfarAccreditationNo],
        () => null,
        [],
        'All sources',
        ['hatchery source', 'hatchery sources']
    );
    dialogOpen = signal(false);
    editingHatchery = signal<any | null>(null);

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

    async load(editId?: string | null): Promise<void> {
        this.list.set(await this.api.get<any[]>('Hatchery', 'GetAll'));
        const h = editId && this.canManage ? this.list()?.find((x) => x.id === editId) : null;
        if (h) {
            this.startEdit(h);
        }
    }

    startEdit(h?: any): void {
        this.editingHatchery.set(h ?? null);
        this.dialogOpen.set(true);
    }

    closeEdit(): void {
        this.dialogOpen.set(false);
        this.editingHatchery.set(null);
    }
}
