import { Component, OnInit, computed, signal, inject } from '@angular/core';
import { FpmsPage } from '@shared/fpms/fpms-page';
import { SectionNav } from '@shared/layout/section-nav.service';
import { EMPTY_GUID } from '@shared/fpms/farm-time';
import { FPMS_IMPORTS } from '../shared-imports';

/**
 * Harvest containers (DEC-80, DEC-181): what the shrimp are weighed and packed in. Each container has a kind from the
 * farm's list (Crate and Box to start: the farm harvests into crates, a customer often repacks into boxes) and, when it is
 * a customer's, that customer. The usual kg prefills the crate tally; an empty weight (tare) means the container is on
 * the scale and is subtracted. One can be the default. The code keeps the name ContainerType.
 */
@Component({
    standalone: true,
    imports: FPMS_IMPORTS,
    template: `
        <fpms-page-header title="Harvest containers" subtitle="What the shrimp are weighed and packed in: the farm's crates, and the customers' crates and boxes."></fpms-page-header>
        <section class="fpms-page">
            <div class="fpms-page-inner">
                <!-- The kinds of container, preset with Crate and Box; the farm adds its own (DEC-181). -->
                <section class="fpms-panel" aria-labelledby="hc-kinds-h">
                    <div class="fpms-panel-head">
                        <div class="fpms-margin-auto-end">
                            <h2 id="hc-kinds-h" class="fpms-panel-title">Kinds of container</h2>
                            <p class="fpms-dt-meta">Crate and Box to start. Add the kinds this farm and its customers use.</p>
                        </div>
                    </div>
                    <div class="fpms-panel-body">
                        <div class="fpms-hc-kinds">
                            @for (k of kinds(); track k) {
                                <span class="fpms-hc-kind">
                                    {{ k }} <span class="fpms-muted">· {{ countOf(k) }}</span>
                                    @if (canManage && kinds().length > 1) {
                                        <button type="button" class="fpms-hc-kind-x" [disabled]="busy()" (click)="removeKind(k)" [attr.aria-label]="'Remove kind ' + k">&times;</button>
                                    }
                                </span>
                            }
                            @if (canManage) {
                                <form class="fpms-hc-kind-add" (ngSubmit)="addKind()" novalidate>
                                    <label class="fpms-filter">
                                        <span class="sr-only">New kind of container</span>
                                        <input name="newKind" [(ngModel)]="newKind" maxlength="30" placeholder="e.g. Styro box, Tub" />
                                    </label>
                                    <button type="submit" class="fpms-button fpms-button-outline" [disabled]="busy() || !newKind.trim()"><i class="fas fa-plus fpms-icon-gap" aria-hidden="true"></i>Add kind</button>
                                </form>
                            }
                        </div>
                    </div>
                </section>

                <div class="fpms-grid-row">
                    <div class="fpms-col-xl-8">
                        <div class="fpms-panel">
                            <div class="fpms-panel-body fpms-space-0 fpms-table-scroll">
                                @if (!types()) {
                                    <fpms-loading></fpms-loading>
                                } @else if (!current().length) {
                                    <fpms-empty text="No containers yet. Crates are recorded as &quot;Crate&quot;. Add one (e.g. &quot;Banyera 30 kg&quot;) so the crate tally can fill in its name and weight." icon="fas fa-box"></fpms-empty>
                                } @else {
                                    <table class="fpms-data-table fpms-no-bottom fpms-table-cards">
                                        <thead>
                                            <tr><th>Container</th><th>Whose</th><th class="fpms-align-end">Usual kg</th><th class="fpms-align-end" title="Empty weight of the container (tare)">Empty kg</th><th class="fpms-align-end"><span class="fpms-visually-hidden">Actions</span></th></tr>
                                        </thead>
                                        <tbody>
                                            @for (t of current(); track t.id) {
                                                <tr [class.fpms-row-selected]="draft.id === t.id">
                                                    <td>
                                                        <strong>{{ t.name }}</strong>
                                                        @if (t.isDefault) { <fpms-badge class="fpms-icon-gap" text="Default" tone="info"></fpms-badge> }
                                                        <div class="fpms-muted">{{ t.kind }}</div>
                                                    </td>
                                                    <td data-label="Whose">{{ t.buyerName || 'The farm' }}</td>
                                                    <td class="fpms-align-end" data-label="Usual kg">{{ t.nominalKg != null ? (t.nominalKg | num: 3) : '—' }}</td>
                                                    <td class="fpms-align-end" data-label="Empty kg">{{ t.tareKg != null ? (t.tareKg | num: 3) : '—' }}</td>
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
                                            <div class="fpms-dt-what fpms-muted"><strong>{{ t.name }}</strong> · {{ t.kind }}</div>
                                            @if (canManage) {
                                                <button type="button" class="fpms-button fpms-button-compact fpms-button-outline" [disabled]="busy()" (click)="setActive(t, true)">Restore</button>
                                            }
                                        </li>
                                    }
                                </ul>
                            </details>
                        }
                        <p class="fpms-small fpms-space-bottom-1"><strong>Naming:</strong> kind, usual capacity, then the customer when it is theirs, e.g. "Banyera 30 kg", "Box 10 kg – Mindanao Processing". Each customer's containers get their own entry, with their own empty weight.</p>
                        <p class="fpms-small fpms-muted fpms-space-bottom-1">Leave the empty weight blank when the shrimp are weighed without the container. When it is set, weights are read with the container on the scale, and the empty weight is subtracted. The harvest form offers the farm's containers and the chosen customer's.</p>
                    </div>
                    @if (canManage) {
                        <div class="fpms-col-xl-4">
                            <div class="fpms-panel">
                                <div class="fpms-panel-head"><h3 class="fpms-panel-title">{{ draft.id === empty ? 'Add a container' : 'Edit ' + editingName }}</h3></div>
                                <form class="fpms-panel-body" #f="ngForm" (ngSubmit)="save(draft, draft.id === empty)" fpmsReview="container" [fpmsReviewNew]="draft.id === empty" novalidate>
                                    <div class="fpms-grid-row">
                                        <div class="fpms-field fpms-col-6">
                                            <label for="ck">Kind <span class="fpms-danger">*</span></label>
                                            <select id="ck" class="fpms-control" name="kind" [(ngModel)]="draft.kind" required>
                                                @for (k of kindChoices(); track k) { <option [value]="k">{{ k }}</option> }
                                            </select>
                                        </div>
                                        <div class="fpms-field fpms-col-6">
                                            <label for="cb">Whose</label>
                                            <select id="cb" class="fpms-control" name="buyerId" [(ngModel)]="draft.buyerId">
                                                <option [ngValue]="null">The farm</option>
                                                @for (b of buyers(); track b.id) { <option [ngValue]="b.id">{{ b.name }}</option> }
                                            </select>
                                        </div>
                                    </div>
                                    <div class="fpms-field">
                                        <label for="cn">Name <span class="fpms-danger">*</span></label>
                                        <input id="cn" class="fpms-control" name="name" [(ngModel)]="draft.name" required maxlength="40" [placeholder]="'e.g. ' + (draft.kind === 'Box' ? 'Box 10 kg' : 'Banyera 30 kg')" />
                                        <small class="fpms-help fpms-muted">Kind, capacity, then the customer if it is theirs.</small>
                                    </div>
                                    <div class="fpms-grid-row">
                                        <div class="fpms-field fpms-col-6">
                                            <label for="cu">Usual shrimp (kg)</label>
                                            <input id="cu" type="number" min="0.001" step="0.001" class="fpms-control" name="nominalKg" [(ngModel)]="draft.nominalKg" placeholder="e.g. 30" />
                                        </div>
                                        <div class="fpms-field fpms-col-6">
                                            <label for="ct">Empty weight (kg)</label>
                                            <input id="ct" type="number" min="0.001" step="0.001" class="fpms-control" name="tareKg" [(ngModel)]="draft.tareKg" placeholder="none" />
                                        </div>
                                    </div>
                                    <label class="fpms-choice-row fpms-space-top-2 fpms-space-bottom-3">
                                        <input type="checkbox" name="isDefault" [(ngModel)]="draft.isDefault" />
                                        <span><strong>Default in the crate tally</strong><span class="fpms-block fpms-muted">Where a new tally starts.</span></span>
                                    </label>
                                    @if (draft.id !== empty) {
                                        <div class="fpms-field">
                                            <label for="co">Order in the list</label>
                                            <input id="co" type="number" min="0" max="999" class="fpms-control" name="sortOrder" [(ngModel)]="draft.sortOrder" />
                                        </div>
                                    }
                                    <button type="submit" class="fpms-button fpms-button-primary" [disabled]="busy() || !f.form.valid">{{ draft.id === empty ? 'Add container' : 'Save' }}</button>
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
    /** Keeps this list's count on the Settings tab bar in step with the list (DEC-85 step 7). */
    private sectionNav = inject(SectionNav);
    readonly empty = EMPTY_GUID;
    types = signal<any[] | null>(null);
    kinds = signal<string[]>(['Crate', 'Box']);
    buyers = signal<any[]>([]);
    current = computed(() => (this.types() ?? []).filter((t) => t.isActive));
    removed = computed(() => (this.types() ?? []).filter((t) => !t.isActive));
    draft: any = this.blank();
    editingName = '';
    newKind = '';

    get canManage(): boolean {
        return this.can('Farm.Harvests.EditAny');
    }

    blank(): any {
        return { id: EMPTY_GUID, name: '', kind: this.kinds?.()[0] ?? 'Crate', buyerId: null, nominalKg: null, tareKg: null, sortOrder: 0, isDefault: false, isActive: true };
    }

    /** The farm's kinds, plus the edited container's own kind when it has since left the list. */
    kindChoices(): string[] {
        const list = this.kinds();
        return this.draft?.kind && !list.includes(this.draft.kind) ? [...list, this.draft.kind] : list;
    }

    countOf(kind: string): number {
        return this.current().filter((t) => t.kind === kind).length;
    }

    ngOnInit(): void {
        void this.load();
    }

    async load(): Promise<void> {
        const [types, kinds, buyers] = await Promise.all([
            this.api.get<any[]>('ContainerType', 'GetAll'),
            this.api.get<string[]>('ContainerType', 'GetKinds').catch(() => null),
            this.api.get<any[]>('Buyer', 'GetLookup').catch(() => []),
        ]);
        this.types.set(types);
        if (kinds?.length) {
            this.kinds.set(kinds);
        }
        this.buyers.set((buyers ?? []).filter((b: any) => b.isActive));
        if (this.draft.id === EMPTY_GUID && !this.draft.name) {
            this.draft = this.blank();
        }
        this.sectionNav.setCount('/app/farm/settings/harvest-containers', (types ?? []).filter((t) => t.isActive).length);
    }

    startEdit(t: any): void {
        this.draft = { ...t, buyerId: t.buyerId ?? null };
        this.editingName = t.name;
    }

    async addKind(): Promise<void> {
        const name = this.newKind.trim();
        if (!name) {
            return;
        }
        if (this.kinds().some((k) => k.toLowerCase() === name.toLowerCase())) {
            this.newKind = '';
            return;
        }
        if (await this.saveKinds([...this.kinds(), name])) {
            this.newKind = '';
            this.notifySaved(`${name} added.`);
        }
    }

    /** Takes a kind off the list; containers of that kind keep it. Undo is offered. */
    async removeKind(kind: string): Promise<void> {
        const before = this.kinds();
        if (await this.saveKinds(before.filter((k) => k !== kind))) {
            this.notifySaved(`${kind} removed. Containers of that kind keep it.`, () => this.saveKinds(before));
        }
    }

    private async saveKinds(list: string[]): Promise<boolean> {
        let saved: string[] | null = null;
        const ok = await this.act(async () => {
            saved = await this.api.post<string[]>('ContainerType', 'SaveKinds', { kinds: list });
        });
        if (ok) {
            this.kinds.set(saved ?? list);
        }
        return ok;
    }

    /** Remove or restore (DEC-178): a removed container leaves the crate tally's list; containers already weighed keep it. */
    async setActive(t: any, active: boolean, undoing = false): Promise<void> {
        const body = { ...t, isActive: active, isDefault: active ? t.isDefault : false };
        if (await this.act(() => this.api.post('ContainerType', 'Save', body))) {
            if (!undoing) {
                this.notifySaved(active ? `${t.name} restored.` : `${t.name} removed. Containers already weighed keep it.`, () => this.setActive({ ...t, isActive: active }, !active, true));
            }
            if (this.draft.id === t.id) {
                this.draft = this.blank();
            }
            await this.load();
        }
    }

    async save(t: any, isNew = false): Promise<void> {
        const body = { ...t, nominalKg: t.nominalKg || null, tareKg: t.tareKg || null, buyerId: t.buyerId || null };
        if (await this.act(() => this.api.post('ContainerType', 'Save', body))) {
            this.notifySaved(isNew ? 'Container added.' : 'Container saved.');
            this.draft = this.blank();
            await this.load();
        }
    }
}
