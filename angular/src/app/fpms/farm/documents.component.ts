import { Component, OnInit, signal } from '@angular/core';
import { FpmsPage } from '@shared/fpms/fpms-page';
import { FPMS_IMPORTS } from '../shared-imports';
import { DocumentFormDialogComponent, DocumentFormRequest } from './document-form-dialog.component';
import { DocumentRenewDialogComponent } from './document-renew-dialog.component';


/**
 * Compliance records, farm level (Ref 2.2, AC-03, decision D-30). Permits are tracked by category, reference number
 * and dates; a photo or PDF of each can be kept with it (DEC-162). Nothing needs approval. Owner only.
 */
@Component({
    standalone: true,
    imports: [...FPMS_IMPORTS, DocumentFormDialogComponent, DocumentRenewDialogComponent],
    template: `
        <fpms-page-header title="Documents" subtitle="The farm's permits, licenses and certificates, with their reference numbers and expiry dates, soonest-expiring first.">
            <button class="fpms-button fpms-button-primary fpms-icon-gap" (click)="startCreate()"><i class="fas fa-plus fpms-icon-gap"></i>Add document</button>
        </fpms-page-header>
        <section class="fpms-page">
            <div class="fpms-page-inner">
                @if (status(); as s) {
                    <div class="fpms-grid-row">
                        @for (t of tiles; track t.value) {
                            <div class="fpms-col-6 fpms-col-md-3">
                                <button type="button" class="fpms-status-tile t-{{ t.tone }}" [class.active]="filterStatus === t.value" [attr.aria-pressed]="filterStatus === t.value" (click)="toggleStatus(t.value)">
                                    <div class="v">{{ s[t.count] }}</div>
                                    <div class="l">{{ t.label }}</div>
                                </button>
                            </div>
                        }
                    </div>

                    <div class="fpms-panel">
                        <div class="fpms-panel-head"><h3 class="fpms-panel-title fpms-margin-auto-end">Required documents</h3><a class="fpms-button fpms-button-compact fpms-button-link" routerLink="/app/farm/settings/document-types">Manage document types</a></div>
                        <div class="fpms-panel-body fpms-space-y-2">
                            @if (!s.requiredPermits.length) {
                                <span class="fpms-muted fpms-small">No preset is marked "Required". Mark one under Categories &amp; presets to get reminders.</span>
                            }
                            <div class="fpms-flex fpms-wrap">
                                @for (r of s.requiredPermits; track r.presetId) {
                                    <div class="fpms-space-end-5 fpms-space-bottom-1">
                                        <i class="fas fpms-icon-gap" [class.fa-check-circle]="r.isSatisfied" [class.fpms-success]="r.isSatisfied" [class.fa-exclamation-circle]="!r.isSatisfied" [class.fpms-warning-text]="!r.isSatisfied" aria-hidden="true"></i>
                                        {{ r.name }}
                                        <span class="fpms-small fpms-muted">
                                            @if (r.isSatisfied) {
                                                {{ r.validUntil ? 'valid until ' + (r.validUntil | farmDate) : 'no expiry' }}
                                            } @else {
                                                no active record ·
                                                <a href="javascript:;" (click)="startCreate(r.presetId)">add</a>
                                            }
                                        </span>
                                    </div>
                                }
                            </div>
                            @if (s.missingPermits.length) {
                                <p class="fpms-small fpms-muted fpms-no-bottom fpms-space-top-1">
                                    <i class="fas fa-info-circle fpms-icon-gap"></i>Reminder only: production is never blocked. Stocking the first batch of a cycle repeats this reminder.
                                </p>
                            }
                        </div>
                    </div>
                }

                <!-- Filters on the page ground, the list in one panel; five columns so it fits 1,000 px (DEC-115). -->
                <div class="fpms-list-filters">
                        <div class="fpms-filter-bar">
                            <label class="fpms-lt-search">
                                <i class="fas fa-search" aria-hidden="true"></i>
                                <input type="search" placeholder="Search title, reference number or agency" aria-label="Search" [(ngModel)]="search" (ngModelChange)="searchChanged()" />
                            </label>
                            <label class="fpms-filter">
                                <span class="fpms-filter-name">Category</span>
                                <select [(ngModel)]="filterCategory" (ngModelChange)="loadDocuments()">
                                    <option [ngValue]="null">All categories</option>
                                    @for (c of categories(); track c.id) {
                                        <option [ngValue]="c.id">{{ c.name }}</option>
                                    }
                                </select>
                            </label>
                            <label class="fpms-filter">
                                <span class="fpms-filter-name">Status</span>
                                <select [(ngModel)]="filterStatus" (ngModelChange)="loadDocuments()">
                                    <option [ngValue]="null">All statuses</option>
                                    @for (t of tiles; track t.value) {
                                        <option [ngValue]="t.value">{{ t.label }}</option>
                                    }
                                </select>
                            </label>
                            <label class="fpms-filter-check">
                                <input type="checkbox" [(ngModel)]="includeArchived" (ngModelChange)="loadDocuments()" />
                                Show archived
                            </label>
                            @if (filtered) {
                                <button class="fpms-button fpms-button-compact fpms-button-link" (click)="clearFilters()">Clear filters</button>
                            }
                        </div>
                </div>
                <div class="fpms-panel">
                    <div class="fpms-panel-body fpms-space-0 fpms-table-scroll">
                        @if (!documents()) {
                            <fpms-loading></fpms-loading>
                        } @else if (!documents()!.length) {
                            @if (filtered) {
                                <fpms-empty text="No records match these filters." icon="fas fa-filter"></fpms-empty>
                            } @else {
                                <fpms-empty text="No documents recorded yet." icon="far fa-file-alt">
                                    <button class="fpms-button fpms-button-compact fpms-button-primary" (click)="startCreate()">Add the first document</button>
                                </fpms-empty>
                            }
                        } @else {
                            <table class="fpms-data-table fpms-table-hover fpms-no-bottom">
                                <thead>
                                    <tr><th>Document</th><th>Issued by</th><th>Status · expires</th><th class="fpms-align-end"><span class="fpms-visually-hidden">Actions</span></th></tr>
                                </thead>
                                <tbody>
                                    @for (d of documents(); track d.id) {
                                        <tr [class.fpms-muted]="d.isArchived" [fpmsRowNavigation]="['/app/farm/documents', d.id]" [fpmsRowNavigationLabel]="'Open ' + d.title">
                                            <td>
                                                <a class="fpms-weight-bold" [routerLink]="['/app/farm/documents', d.id]">{{ d.title }}</a>
                                                <div class="fpms-muted">{{ d.categoryName }} · <span class="fpms-nowrap">{{ d.documentNumber }}</span></div>
                                            </td>
                                            <td>
                                                {{ d.issuingAgency || '—' }}
                                                <div class="fpms-muted fpms-nowrap">{{ d.issueDate ? 'Issued ' + (d.issueDate | farmDate) : 'Issue date not given' }}</div>
                                            </td>
                                            <td>
                                                <div class="fpms-badge-stack">
                                                    <fpms-badge [text]="d.expiryStatus | label: L.ExpiryStatuses"></fpms-badge>
                                                    @if (d.isArchived) { <fpms-badge text="Archived" tone="secondary"></fpms-badge> }
                                                </div>
                                                @if (d.isPerpetual) {
                                                    <div class="fpms-muted">Perpetual</div>
                                                } @else {
                                                    <div class="fpms-nowrap">{{ d.expiryDate | farmDate }}</div>
                                                    <div class="fpms-muted fpms-nowrap">{{ relative(d.daysToExpiry) }}</div>
                                                }
                                            </td>
                                            <td class="fpms-align-end">
                                                <div class="fpms-actions-stack">
                                                    <a class="fpms-button fpms-button-compact fpms-button-outline" [routerLink]="['/app/farm/documents', d.id]" [attr.aria-label]="'Open ' + d.title">Open</a>
                                                    @if (!d.isArchived) {
                                                        <button class="fpms-button fpms-button-compact fpms-button-secondary" (click)="startEdit(d)" [attr.aria-label]="'Edit ' + d.title">Edit</button>
                                                        @if (!d.isPerpetual) {
                                                            <button class="fpms-button fpms-button-compact" [class.fpms-button-warning]="d.expiryStatus >= 2" [class.fpms-button-secondary]="d.expiryStatus < 2" (click)="startRenew(d)" [attr.aria-label]="'Renew ' + d.title">Renew</button>
                                                        }
                                                    }
                                                    <button class="fpms-button fpms-button-compact fpms-button-secondary" [disabled]="busy()" (click)="archive(d)" [attr.aria-label]="(d.isArchived ? 'Restore ' : 'Archive ') + d.title">{{ d.isArchived ? 'Restore' : 'Archive' }}</button>
                                                </div>
                                            </td>
                                        </tr>
                                    }
                                </tbody>
                            </table>
                        }
                    </div>
                </div>
            </div>
        </section>

        <!-- DEC-239: each record opens on its own page, which shares these dialogs. Renew has its own (DEC-240). -->
        @if (formRequest) {
            <fpms-document-form-dialog [request]="formRequest" (saved)="onSaved()" (closed)="formRequest = null"></fpms-document-form-dialog>
        }
        @if (renewing) {
            <fpms-document-renew-dialog [record]="renewing" (saved)="onRenewed($event)" (closed)="renewing = null"></fpms-document-renew-dialog>
        }
    `,
})
export class DocumentsComponent extends FpmsPage implements OnInit {
    readonly tiles = [
        { value: 1, label: 'Active', count: 'activeCount', tone: 'success' },
        { value: 2, label: 'Expiring soon', count: 'expiringSoonCount', tone: 'warning' },
        { value: 3, label: 'Expired', count: 'expiredCount', tone: 'danger' },
        { value: 0, label: 'No expiry', count: 'noExpiryCount', tone: 'info' },
    ];

    categories = signal<any[]>([]);
    documents = signal<any[] | null>(null);
    status = signal<any>(null);

    search = '';
    filterCategory: string | null = null;
    filterStatus: number | null = null;
    includeArchived = false;
    formRequest: DocumentFormRequest | null = null;
    /** The record being renewed (DEC-240). */
    renewing: any = null;
    private searchTimer: any;

    ngOnInit(): void {
        void this.init();
    }

    /** Loads the page; ?add=<required document> or ?renew=<document id> (from Needs attention, DEC-183) opens that form. */
    private async init(): Promise<void> {
        await Promise.all([this.loadCategories(), this.loadDocuments(), this.loadStatus()]);
        const add = this.query('add');
        const renew = this.query('renew');
        if (renew) {
            const d = (this.documents() ?? []).find((x) => x.id === renew);
            if (d && !d.isArchived) {
                this.startRenew(d);
            }
        } else if (add) {
            let presetId: string | undefined;
            for (const c of this.categories()) {
                const p = (c.presets ?? []).find((x: any) => x.isActive && String(x.name).toLowerCase() === add.toLowerCase());
                if (p) {
                    presetId = p.id;
                    break;
                }
            }
            this.startCreate(presetId);
        }
    }

    // ------------------------------------------------------------ loading and filters

    async loadCategories(): Promise<void> {
        const list = await this.api.get<any[]>('Compliance', 'GetCategories');
        this.categories.set(list);
    }

    async loadDocuments(): Promise<void> {
        this.documents.set(
            await this.api.get<any[]>('Compliance', 'GetDocuments', {
                categoryId: this.filterCategory,
                status: this.filterStatus,
                includeArchived: this.includeArchived,
                search: this.search?.trim() || null,
            })
        );
    }

    async loadStatus(): Promise<void> {
        this.status.set(await this.api.get<any>('Compliance', 'GetStatus'));
    }

    get filtered(): boolean {
        return !!this.search?.trim() || this.filterCategory !== null || this.filterStatus !== null || this.includeArchived;
    }

    toggleStatus(value: number): void {
        this.filterStatus = this.filterStatus === value ? null : value;
        this.loadDocuments();
    }

    searchChanged(): void {
        clearTimeout(this.searchTimer);
        this.searchTimer = setTimeout(() => this.loadDocuments(), 300);
    }

    clearFilters(): void {
        this.search = '';
        this.filterCategory = null;
        this.filterStatus = null;
        this.includeArchived = false;
        this.loadDocuments();
    }

    relative(days: number | null): string {
        if (days === null || days === undefined) {
            return '';
        }
        if (days === 0) {
            return 'expires today';
        }
        return days > 0 ? `in ${days} day${days === 1 ? '' : 's'}` : `${-days} day${days === -1 ? '' : 's'} ago`;
    }

    // ------------------------------------------------------------ add / edit (DEC-239) and renew (DEC-240)

    startCreate(presetId?: string): void {
        this.formRequest = { mode: 'create', presetId };
    }

    startEdit(d: any): void {
        this.formRequest = { mode: 'edit', document: d };
    }

    startRenew(d: any): void {
        this.renewing = d;
    }

    onSaved(): void {
        this.formRequest = null;
        this.refresh();
    }

    /** A renewal opens the new record's page. */
    onRenewed(id: string): void {
        this.renewing = null;
        this.refresh();
        if (id) {
            void this.router.navigate(['/app/farm/documents', id]);
        }
    }

    /** Archive or restore; easy to reverse, so it acts at once and offers Undo instead of asking first (DEC-116). */
    async archive(d: any, undoing = false): Promise<void> {
        const archiving = !d.isArchived;
        if (await this.act(() => this.api.post('Compliance', 'SetArchived', { id: d.id, isArchived: archiving }))) {
            if (!undoing) {
                this.notifySaved(
                    `${d.title} ${archiving ? 'archived' : 'restored'}.`,
                    () => this.archive({ ...d, isArchived: archiving }, true),
                    archiving ? 'Kept as history; no longer current and sends no reminders.' : undefined
                );
            }
            this.refresh();
        }
    }

    private refresh(): void {
        this.loadDocuments();
        this.loadStatus();
        this.loadCategories();
    }
}
