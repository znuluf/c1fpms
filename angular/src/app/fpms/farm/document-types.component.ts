import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FpmsPage } from '@shared/fpms/fpms-page';
import { SectionNav } from '@shared/layout/section-nav.service';
import { EMPTY_GUID } from '@shared/fpms/farm-time';
import { FPMS_IMPORTS } from '../shared-imports';

/**
 * Document types (DEC-177): the categories and document titles offered when adding a document, under Farm › Settings.
 * The list reads first; Edit opens one small form with one Save. Remove takes a type out of the Add document list
 * and keeps it for the documents already filed under it; Restore brings it back. The server's IsActive is that flag.
 */
@Component({
    standalone: true,
    imports: FPMS_IMPORTS,
    template: `
        <fpms-page-header title="Document types" subtitle="The categories and document titles offered when you add a document, and which ones the farm must keep.">
            <button type="button" class="fpms-button fpms-button-primary" (click)="editCategory(null)"><i class="fas fa-plus fpms-icon-gap" aria-hidden="true"></i>Add category</button>
        </fpms-page-header>
        <section class="fpms-page">
            <div class="fpms-page-inner fpms-narrow">
                @if (!categories()) {
                    <fpms-loading></fpms-loading>
                } @else if (!shown().length) {
                    <div class="fpms-panel"><div class="fpms-panel-body"><fpms-empty text="No document categories yet. Add one, such as Environmental or Business and Local Permits." icon="fas fa-folder-open"></fpms-empty></div></div>
                } @else {
                    @for (c of shown(); track c.id) {
                        <section class="fpms-panel fpms-dt-cat" [attr.aria-labelledby]="'dt-' + c.id">
                            <div class="fpms-panel-head">
                                <div class="fpms-margin-auto-end">
                                    <h2 class="fpms-panel-title" [id]="'dt-' + c.id">{{ c.name }}</h2>
                                    <p class="fpms-dt-meta">
                                        {{ c.requiresExpiryDate ? 'Expiry date required' : 'May have no expiry date' }} · {{ c.documentCount }} current {{ c.documentCount === 1 ? 'document' : 'documents' }}
                                    </p>
                                </div>
                                <button type="button" class="fpms-button fpms-button-compact fpms-button-secondary" (click)="editCategory(c)">Edit</button>
                                <button type="button" class="fpms-button fpms-button-compact fpms-button-outline" (click)="editType(null, c)"><i class="fas fa-plus fpms-icon-gap" aria-hidden="true"></i>Add document type</button>
                            </div>
                            <ul class="fpms-dt-list">
                                @for (p of activeTypes(c); track p.id) {
                                    <li>
                                        <div class="fpms-dt-what">
                                            <strong>{{ p.name }}</strong>
                                            @if (p.isRequired) { <fpms-badge text="Required" tone="info"></fpms-badge> }
                                            <!-- DEC-215: what prints, marked with words and an icon. -->
                                            @if (p.isFarmRegistration) {
                                                <span class="fpms-dt-prints"><i class="fas fa-print" aria-hidden="true"></i>Farm registration · prints on receipts and trace sheets</span>
                                            } @else if (p.showOnPrintouts) {
                                                <span class="fpms-dt-prints"><i class="fas fa-print" aria-hidden="true"></i>Prints on receipts and trace sheets</span>
                                            }
                                            @if (p.defaultIssuingAgency) { <div class="fpms-muted">{{ p.defaultIssuingAgency }}</div> }
                                        </div>
                                        <span class="fpms-actions-stack">
                                            <button type="button" class="fpms-button fpms-button-compact fpms-button-secondary" (click)="editType(p, c)">Edit</button>
                                            @if (!p.isFarmRegistration) {
                                                <button type="button" class="fpms-button fpms-button-compact fpms-button-outline" [disabled]="busy()" (click)="remove(p)">Remove</button>
                                            }
                                        </span>
                                    </li>
                                } @empty {
                                    <li class="fpms-muted">No document types in this category yet.</li>
                                }
                            </ul>
                            @if (removedTypes(c).length) {
                                <details class="fpms-dt-removed">
                                    <summary>Removed ({{ removedTypes(c).length }})</summary>
                                    <ul class="fpms-dt-list">
                                        @for (p of removedTypes(c); track p.id) {
                                            <li>
                                                <div class="fpms-dt-what fpms-muted"><strong>{{ p.name }}</strong></div>
                                                <button type="button" class="fpms-button fpms-button-compact fpms-button-outline" [disabled]="busy()" (click)="restore(p)">Restore</button>
                                            </li>
                                        }
                                    </ul>
                                </details>
                            }
                        </section>
                    }
                }
                @if (removedCategories().length) {
                    <details class="fpms-dt-removed fpms-dt-removed-cats">
                        <summary>Removed categories ({{ removedCategories().length }})</summary>
                        <ul class="fpms-dt-list">
                            @for (c of removedCategories(); track c.id) {
                                <li>
                                    <div class="fpms-dt-what fpms-muted"><strong>{{ c.name }}</strong> · {{ c.documentCount }} current</div>
                                    <button type="button" class="fpms-button fpms-button-compact fpms-button-outline" [disabled]="busy()" (click)="restoreCategory(c)">Restore</button>
                                </li>
                            }
                        </ul>
                    </details>
                }
                <p class="fpms-small fpms-muted fpms-space-top-3">
                    <strong>Required</strong> types show a reminder on Documents and the Overview when the farm has no current record of them; production is never blocked.
                    <strong>Remove</strong> takes a type out of the Add document list; documents already filed under it keep it. Changes are recorded in the activity log.
                    The farm registration's current number prints on every dispatch receipt and trace sheet, so that type cannot be removed; rename it if needed.
                </p>
            </div>
        </section>

        @if (typeForm; as t) {
            <div class="fpms-dialog-backdrop" fpmsDialog (fpmsDialogEscape)="typeForm = null">
                <div class="fpms-dialog fpms-dialog-sm" role="dialog" aria-modal="true" aria-labelledby="dt-type-h">
                    <div class="fpms-dialog-head">
                        <h2 id="dt-type-h">{{ t.id === empty ? 'Add document type' : 'Edit document type' }}</h2>
                        <button type="button" class="fpms-dialog-close" aria-label="Close" (click)="typeForm = null"><span aria-hidden="true">&times;</span></button>
                    </div>
                    <form #tf="ngForm" (ngSubmit)="saveType()" novalidate>
                        <div class="fpms-dialog-body">
                            <p class="fpms-muted fpms-space-bottom-3">In {{ t.categoryName }}</p>
                            <div class="fpms-field">
                                <label for="dt-name">Title <span class="fpms-danger">*</span></label>
                                <input id="dt-name" class="fpms-control" name="name" [(ngModel)]="t.name" required maxlength="200" placeholder="e.g. Water Permit" />
                            </div>
                            <div class="fpms-field">
                                <label for="dt-agency">Usual issuing agency</label>
                                <input id="dt-agency" class="fpms-control" name="agency" [(ngModel)]="t.defaultIssuingAgency" maxlength="200" placeholder="e.g. National Water Resources Board (NWRB)" />
                                <small class="fpms-help fpms-muted">Filled in when this type is chosen; it can still be changed on the document.</small>
                            </div>
                            <label class="fpms-choice-row">
                                <input type="checkbox" name="req" [(ngModel)]="t.isRequired" />
                                <span><strong>The farm must keep this document</strong><span class="fpms-block fpms-muted">Shows a reminder when there is no current record.</span></span>
                            </label>
                            @if (t.isFarmRegistration) {
                                <p class="fpms-help fpms-muted fpms-space-top-2"><i class="fas fa-print fpms-icon-gap" aria-hidden="true"></i>This is the farm's BFAR registration. Its current number always prints on dispatch receipts and trace sheets, whatever this type is called.</p>
                            } @else {
                                <label class="fpms-choice-row">
                                    <input type="checkbox" name="prints" [(ngModel)]="t.showOnPrintouts" />
                                    <span><strong>Show on printed receipts and trace sheets</strong><span class="fpms-block fpms-muted">The current record's number is listed under the farm's details, for customers who ask for it.</span></span>
                                </label>
                            }
                        </div>
                        <div class="fpms-dialog-foot">
                            <button type="submit" class="fpms-button fpms-button-primary" [disabled]="busy() || !tf.form.valid">Save</button>
                            <button type="button" class="fpms-button fpms-button-secondary" (click)="typeForm = null">Cancel</button>
                        </div>
                    </form>
                </div>
            </div>
        }

        @if (catForm; as c) {
            <div class="fpms-dialog-backdrop" fpmsDialog (fpmsDialogEscape)="catForm = null">
                <div class="fpms-dialog fpms-dialog-sm" role="dialog" aria-modal="true" aria-labelledby="dt-cat-h">
                    <div class="fpms-dialog-head">
                        <h2 id="dt-cat-h">{{ c.id === empty ? 'Add category' : 'Edit category' }}</h2>
                        <button type="button" class="fpms-dialog-close" aria-label="Close" (click)="catForm = null"><span aria-hidden="true">&times;</span></button>
                    </div>
                    <form #cf="ngForm" (ngSubmit)="saveCategory()" novalidate>
                        <div class="fpms-dialog-body">
                            <div class="fpms-field">
                                <label for="dt-cname">Name <span class="fpms-danger">*</span></label>
                                <input id="dt-cname" class="fpms-control" name="name" [(ngModel)]="c.name" required maxlength="100" placeholder="e.g. Environmental" />
                            </div>
                            <label class="fpms-choice-row">
                                <input type="checkbox" name="rx" [(ngModel)]="c.requiresExpiryDate" />
                                <span><strong>Every document here has an expiry date</strong><span class="fpms-block fpms-muted">Its documents cannot be marked as having no expiry.</span></span>
                            </label>
                        </div>
                        <div class="fpms-dialog-foot">
                            <button type="submit" class="fpms-button fpms-button-primary" [disabled]="busy() || !cf.form.valid">Save</button>
                            <button type="button" class="fpms-button fpms-button-secondary" (click)="catForm = null">Cancel</button>
                            <!-- DEC-215: the category holding the farm registration stays. -->
                            @if (c.id !== empty && !holdsRegistration(c)) {
                                <button type="button" class="fpms-button fpms-button-link fpms-danger fpms-margin-auto-start" [disabled]="busy()" (click)="removeCategory(c)">Remove category</button>
                            }
                        </div>
                    </form>
                </div>
            </div>
        }
    `,
})
export class DocumentTypesComponent extends FpmsPage implements OnInit {
    private sectionNav = inject(SectionNav);
    readonly empty = EMPTY_GUID;
    categories = signal<any[] | null>(null);
    shown = computed(() => (this.categories() ?? []).filter((c) => c.isActive));
    removedCategories = computed(() => (this.categories() ?? []).filter((c) => !c.isActive));
    typeForm: any = null;
    catForm: any = null;

    ngOnInit(): void {
        void this.load();
    }

    async load(): Promise<void> {
        const list = (await this.api.get<any[]>('Compliance', 'GetCategories')) ?? [];
        this.categories.set(list);
        this.sectionNav.setCount('/app/farm/settings/document-types', list.reduce((n, c) => n + (c.isActive ? (c.presets ?? []).filter((p: any) => p.isActive).length : 0), 0));
    }

    activeTypes(c: any): any[] {
        return (c.presets ?? []).filter((p: any) => p.isActive);
    }

    removedTypes(c: any): any[] {
        return (c.presets ?? []).filter((p: any) => !p.isActive);
    }

    editType(p: any | null, c: any): void {
        this.typeForm = p
            ? { ...p, categoryName: c.name }
            : { id: EMPTY_GUID, categoryId: c.id, categoryName: c.name, name: '', defaultIssuingAgency: '', isRequired: false, isActive: true, showOnPrintouts: false };
    }

    editCategory(c: any | null): void {
        this.catForm = c ? { ...c } : { id: EMPTY_GUID, name: '', requiresExpiryDate: true, isActive: true };
    }

    async saveType(): Promise<void> {
        const t = this.typeForm;
        const body = { id: t.id, categoryId: t.categoryId, name: t.name, defaultIssuingAgency: t.defaultIssuingAgency, isRequired: t.isRequired, isActive: t.isActive, showOnPrintouts: !!t.showOnPrintouts, sortOrder: t.sortOrder ?? 0 };
        if (await this.act(() => this.api.post('Compliance', 'SavePreset', body))) {
            this.notifySaved(t.id === EMPTY_GUID ? 'Document type added.' : 'Document type saved.');
            this.typeForm = null;
            await this.load();
        }
    }

    async saveCategory(): Promise<void> {
        const c = this.catForm;
        const body = { id: c.id, name: c.name, requiresExpiryDate: c.requiresExpiryDate, isActive: c.isActive };
        if (await this.act(() => this.api.post('Compliance', 'SaveCategory', body))) {
            this.notifySaved(c.id === EMPTY_GUID ? 'Category added.' : 'Category saved.');
            this.catForm = null;
            await this.load();
        }
    }

    holdsRegistration(c: any): boolean {
        return (c.presets ?? []).some((p: any) => p.isFarmRegistration);
    }

    /** Takes a type out of the Add document list; documents filed under it keep it. */
    async remove(p: any): Promise<void> {
        if (await this.setType(p, false)) {
            this.notifySaved(`${p.name} removed. Documents already filed under it keep it.`);
        }
    }

    async restore(p: any): Promise<void> {
        if (await this.setType(p, true)) {
            this.notifySaved(`${p.name} restored.`);
        }
    }

    async removeCategory(c: any): Promise<void> {
        const ok = await this.confirm(
            'Its document types leave the Add document list. Documents already filed under it keep it, and you can restore it later.',
            `Remove ${c.name}?`,
            { confirmText: 'Remove category', danger: true }
        );
        if (!ok) {
            return;
        }
        if (await this.act(() => this.api.post('Compliance', 'SaveCategory', { id: c.id, name: c.name, requiresExpiryDate: c.requiresExpiryDate, isActive: false }))) {
            this.notifySaved(`${c.name} removed.`);
            this.catForm = null;
            await this.load();
        }
    }

    async restoreCategory(c: any): Promise<void> {
        if (await this.act(() => this.api.post('Compliance', 'SaveCategory', { id: c.id, name: c.name, requiresExpiryDate: c.requiresExpiryDate, isActive: true }))) {
            this.notifySaved(`${c.name} restored.`);
            await this.load();
        }
    }

    private async setType(p: any, active: boolean): Promise<boolean> {
        const body = { id: p.id, categoryId: p.categoryId, name: p.name, defaultIssuingAgency: p.defaultIssuingAgency, isRequired: p.isRequired, isActive: active, showOnPrintouts: !!p.showOnPrintouts, sortOrder: p.sortOrder ?? 0 };
        const ok = await this.act(() => this.api.post('Compliance', 'SavePreset', body));
        if (ok) {
            await this.load();
        }
        return !!ok;
    }
}
