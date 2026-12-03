import { Component, OnInit, computed, signal, inject } from '@angular/core';
import { FpmsPage } from '@shared/fpms/fpms-page';
import { SectionNav } from '@shared/layout/section-nav.service';
import { EMPTY_GUID } from '@shared/fpms/farm-time';
import { FPMS_IMPORTS } from '../shared-imports';

/**
 * The farm's crate types (DEC-80). "Crate" is the standard word; a type names it (banyera, tub, box) for the crate tally's
 * quick add. The usual kg prefills the quick add; an empty weight (tare) means the crate is on the scale and is subtracted.
 * One can be the default. The code keeps the name ContainerType.
 */
@Component({
    standalone: true,
    imports: FPMS_IMPORTS,
    template: `
        <fpms-page-header title="Crate types" subtitle="Name the crates you weigh with (banyera, tub, box). A crate with no type is just called a crate."></fpms-page-header>
        <section class="fpms-page">
            <div class="fpms-page-inner">
                <div class="fpms-grid-row">
                    <div class="fpms-col-xl-8">
                        <div class="fpms-panel">
                            <div class="fpms-panel-body fpms-space-0 fpms-table-scroll">
                                @if (!types()) {
                                    <fpms-loading></fpms-loading>
                                } @else if (!current().length) {
                                    <fpms-empty text="No crate types yet. Crates are recorded as &quot;Crate&quot;. Add a type (e.g. &quot;Banyera 30 kg&quot;) so the crate tally can fill in its name and weight." icon="fas fa-box"></fpms-empty>
                                } @else {
                                    <table class="fpms-data-table fpms-no-bottom fpms-table-cards">
                                        <thead>
                                            <tr><th>Name</th><th class="fpms-align-end">Usual shrimp per crate (kg)</th><th class="fpms-align-end" title="Empty weight of the crate (tare)">Empty kg</th><th class="fpms-align-end">Order</th><th class="fpms-align-end"><span class="fpms-visually-hidden">Actions</span></th></tr>
                                        </thead>
                                        <tbody>
                                            <!-- DEC-178: rows read first; Edit loads the side form, Remove takes the type out of the crate tally's list. -->
                                            @for (t of current(); track t.id) {
                                                <tr [class.fpms-row-selected]="draft.id === t.id">
                                                    <td><strong>{{ t.name }}</strong></td>
                                                    <td class="fpms-align-end" data-label="Usual kg">{{ t.nominalKg != null ? (t.nominalKg | num: 3) : '—' }}</td>
                                                    <td class="fpms-align-end" data-label="Empty kg">{{ t.tareKg != null ? (t.tareKg | num: 3) : '—' }}</td>
                                                    <td class="fpms-align-end" data-label="Order">{{ t.sortOrder }}</td>
                                                    <td class="fpms-align-end fpms-nowrap">
                                                        @if (canManage) {
                                                            <span class="fpms-actions-stack">
                                                                <button type="button" class="fpms-button fpms-button-compact fpms-button-secondary" (click)="startEdit(t)">Edit</button>
                                                                <button type="button" class="fpms-button fpms-button-compact fpms-button-outline" [disabled]="busy()" (click)="setActive(t, false)">Remove</button>
                                                            </span>
                                                        }
                                                    </td>
                                                </tr>
                                            }
                                        </tbody>
                                    </table>
                                }
                            </div>
                        </div>
                        @if (removed().length) {
                            <details class="fpms-dt-removed fpms-dt-removed-cats fpms-space-bottom-3">
                                <summary>Removed ({{ removed().length }})</summary>
                                <ul class="fpms-dt-list">
                                    @for (t of removed(); track t.id) {
                                        <li>
                                            <div class="fpms-dt-what fpms-muted"><strong>{{ t.name }}</strong></div>
                                            @if (canManage) {
                                                <button type="button" class="fpms-button fpms-button-compact fpms-button-outline" [disabled]="busy()" (click)="setActive(t, true)">Restore</button>
                                            }
                                        </li>
                                    }
                                </ul>
                            </details>
                        }
                        <p class="fpms-small fpms-space-bottom-1"><strong>Naming:</strong> kind, usual capacity, then the owner when the crates are not the farm's, e.g. "Banyera 30 kg", "Tub 10 kg", "Tub 25 kg – Mindanao Processing". A customer's crates get their own type, with their own empty weight.</p>
                        <p class="fpms-small fpms-muted fpms-space-bottom-1">Leave the empty weight blank when the shrimp are weighed without the crate. When it is set, weights for that crate type are read with the crate on the scale, and the empty weight is subtracted.</p>
                    </div>
                    @if (canManage) {
                        <div class="fpms-col-xl-4">
                            <div class="fpms-panel">
                                <div class="fpms-panel-head"><h3 class="fpms-panel-title">{{ draft.id === empty ? 'Add a crate type' : 'Edit ' + editingName }}</h3></div>
                                <form class="fpms-panel-body" #f="ngForm" (ngSubmit)="save(draft, draft.id === empty)" fpmsReview="crate type" [fpmsReviewNew]="draft.id === empty" novalidate>
                                    <div class="fpms-field">
                                        <label for="cn">Name <span class="fpms-danger">*</span></label>
                                        <input id="cn" class="fpms-control" name="name" [(ngModel)]="draft.name" required maxlength="40" placeholder="e.g. Banyera 30 kg" />
                                        <small class="fpms-help fpms-muted">Kind, capacity, then the owner if not the farm's.</small>
                                    </div>
                                    <div class="fpms-grid-row">
                                        <div class="fpms-field fpms-col-6">
                                            <label for="cu">Usual shrimp per crate (kg)</label>
                                            <input id="cu" type="number" min="0.001" step="0.001" class="fpms-control" name="nominalKg" [(ngModel)]="draft.nominalKg" placeholder="e.g. 30" />
                                        </div>
                                        <div class="fpms-field fpms-col-6">
                                            <label for="ct">Empty weight (kg)</label>
                                            <input id="ct" type="number" min="0.001" step="0.001" class="fpms-control" name="tareKg" [(ngModel)]="draft.tareKg" placeholder="none" />
                                        </div>
                                    </div>
                                    @if (draft.id !== empty) {
                                        <div class="fpms-field">
                                            <label for="co">Order in the list</label>
                                            <input id="co" type="number" min="0" max="999" class="fpms-control" name="sortOrder" [(ngModel)]="draft.sortOrder" />
                                        </div>
                                    }
                                    <button type="submit" class="fpms-button fpms-button-primary" [disabled]="busy() || !f.form.valid">{{ draft.id === empty ? 'Add crate type' : 'Save' }}</button>
                                    @if (draft.id !== empty) {
                                        <button type="button" class="fpms-button fpms-button-secondary fpms-space-start-2" (click)="draft = blank()">Cancel</button>
                                    }
                                    <fpms-form-hint [form]="f"></fpms-form-hint>
                                </form>
                            </div>
                        </div>
                    }
                </div>
            </div>
        </section>
    `,
})
export class ContainerTypesComponent extends FpmsPage implements OnInit {
    /** Keeps this list's count on the Setup tab bar in step with the list (DEC-85 step 7). */
    private sectionNav = inject(SectionNav);
    readonly empty = EMPTY_GUID;
    types = signal<any[] | null>(null);
    current = computed(() => (this.types() ?? []).filter((t) => t.isActive));
    removed = computed(() => (this.types() ?? []).filter((t) => !t.isActive));
    draft: any = this.blank();
    editingName = '';

    get canManage(): boolean {
        return this.can('Farm.Harvests.EditAny');
    }

    blank(): any {
        return { id: EMPTY_GUID, name: '', nominalKg: null, tareKg: null, sortOrder: 0, isDefault: false, isActive: true };
    }

    ngOnInit(): void {
        this.load();
    }

    async load(): Promise<void> {
        this.types.set(await this.api.get<any[]>('ContainerType', 'GetAll'));
        this.sectionNav.setCount('/app/farm/settings/crate-types', (this.types() ?? []).filter((t) => t.isActive).length);
    }

    startEdit(t: any): void {
        this.draft = { ...t };
        this.editingName = t.name;
    }

    /** Remove or restore (DEC-178): a removed crate type leaves the crate tally's list; crates already weighed keep it. */
    async setActive(t: any, active: boolean, undoing = false): Promise<void> {
        const body = { ...t, isActive: active, isDefault: active ? t.isDefault : false };
        if (await this.act(() => this.api.post('ContainerType', 'Save', body))) {
            if (!undoing) {
                this.notifySaved(active ? `${t.name} restored.` : `${t.name} removed. Crates already weighed keep it.`, () => this.setActive({ ...t, isActive: active }, !active, true));
            }
            if (this.draft.id === t.id) {
                this.draft = this.blank();
            }
            await this.load();
        }
    }

    async save(t: any, isNew = false): Promise<void> {
        const body = { ...t, nominalKg: t.nominalKg || null, tareKg: t.tareKg || null };
        if (await this.act(() => this.api.post('ContainerType', 'Save', body))) {
            this.notifySaved(isNew ? 'Crate type added.' : 'Crate type saved.');
            this.draft = this.blank();
            await this.load();
        }
    }
}
