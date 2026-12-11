import { Component, OnInit, signal } from '@angular/core';
import { FpmsPage } from '@shared/fpms/fpms-page';
import { FPMS_IMPORTS } from '../shared-imports';

/**
 * Licenses and certificates (DEC-244): the farm's own list of the names a person's license or certificate is chosen from.
 * It starts with the common ones; the farm adds, renames, orders and removes its own. A removed one is not offered for
 * new records; the people who have it keep it.
 */
@Component({
    standalone: true,
    imports: FPMS_IMPORTS,
    template: `
        <fpms-page-header
            title="Licenses and certificates"
            subtitle="The list a person's licenses and certificates are chosen from. Name them as the farm uses them.">
            @if (!adding && !editingId) {
                <button type="button" class="fpms-button fpms-button-primary" (click)="startAdd()">
                    <i class="fas fa-plus fpms-icon-gap" aria-hidden="true"></i>
                    Add to the list
                </button>
            }
        </fpms-page-header>
        <section class="fpms-page">
            <div class="fpms-page-inner fpms-narrow">
                @if (adding) {
                    <form
                        class="fpms-panel"
                        #af="ngForm"
                        (ngSubmit)="create()"
                        fpmsReview="list entry"
                        [fpmsReviewNew]="true"
                        novalidate>
                        <div class="fpms-panel-head"><h2 class="fpms-panel-title">Add to the list</h2></div>
                        <div class="fpms-panel-body">
                            <div class="fpms-field fpms-no-bottom">
                                <label for="ctn">
                                    Name
                                    <span class="fpms-danger">*</span>
                                </label>
                                <input
                                    id="ctn"
                                    class="fpms-control"
                                    name="name"
                                    [(ngModel)]="draft"
                                    required
                                    maxlength="120"
                                    placeholder="e.g. Water quality monitoring training"
                                    autocomplete="off" />
                            </div>
                        </div>
                        <div class="fpms-panel-foot fpms-flex fpms-wrap fpms-align-center-items tw:gap-2">
                            <button
                                type="submit"
                                class="fpms-button fpms-button-primary"
                                [disabled]="busy() || !af.form.valid">
                                Save
                            </button>
                            <button type="button" class="fpms-button fpms-button-secondary" (click)="adding = false">
                                Cancel
                            </button>
                            <fpms-form-hint [form]="af"></fpms-form-hint>
                        </div>
                    </form>
                }

                <div class="fpms-panel">
                    @if (loadError() && !types()) {
                        <div class="fpms-alert fpms-alert-danger fpms-no-bottom" role="alert">
                            <p>The list could not be loaded. Check your connection and try again.</p>
                            <button
                                type="button"
                                class="fpms-button fpms-button-compact fpms-button-danger"
                                [disabled]="busy()"
                                (click)="load()">
                                Try again
                            </button>
                        </div>
                    } @else if (!types()) {
                        <fpms-loading></fpms-loading>
                    } @else {
                        <ul class="fpms-prefix-list" aria-label="Licenses and certificates">
                            @for (x of active(); track x.id; let i = $index; let last = $last) {
                                <li>
                                    @if (editingId === x.id) {
                                        <form
                                            class="fpms-prefix-edit"
                                            #ef="ngForm"
                                            (ngSubmit)="saveEdit(x)"
                                            fpmsReview="list entry"
                                            novalidate>
                                            <div class="fpms-field fpms-space-bottom-2">
                                                <label [for]="'ce' + x.id">Name</label>
                                                <input
                                                    [id]="'ce' + x.id"
                                                    class="fpms-control"
                                                    name="name"
                                                    [(ngModel)]="editName"
                                                    required
                                                    maxlength="120" />
                                            </div>
                                            <p class="fpms-small fpms-muted fpms-space-bottom-2">
                                                Renaming changes the name on everyone who has it.
                                            </p>
                                            <button
                                                type="submit"
                                                class="fpms-button fpms-button-primary fpms-button-compact fpms-icon-gap"
                                                [disabled]="busy() || !ef.form.valid">
                                                Save
                                            </button>
                                            <button
                                                type="button"
                                                class="fpms-button fpms-button-secondary fpms-button-compact"
                                                (click)="editingId = null">
                                                Cancel
                                            </button>
                                        </form>
                                    } @else {
                                        <div class="fpms-prefix-main">
                                            <div class="fpms-prefix-name">{{ x.name }}</div>
                                            <div class="fpms-prefix-sub">
                                                {{
                                                    x.peopleCount === 0
                                                        ? 'No one working now has it'
                                                        : x.peopleCount === 1
                                                          ? '1 person working now has it'
                                                          : x.peopleCount + ' people working now have it'
                                                }}
                                            </div>
                                        </div>
                                        <div class="fpms-prefix-actions">
                                            <button
                                                type="button"
                                                class="fpms-button fpms-button-compact fpms-button-secondary"
                                                [disabled]="busy() || i === 0"
                                                (click)="move(i, -1)"
                                                [attr.aria-label]="'Move ' + x.name + ' up'"
                                                title="Move up">
                                                <i class="fas fa-arrow-up" aria-hidden="true"></i>
                                            </button>
                                            <button
                                                type="button"
                                                class="fpms-button fpms-button-compact fpms-button-secondary"
                                                [disabled]="busy() || last"
                                                (click)="move(i, 1)"
                                                [attr.aria-label]="'Move ' + x.name + ' down'"
                                                title="Move down">
                                                <i class="fas fa-arrow-down" aria-hidden="true"></i>
                                            </button>
                                            <button
                                                type="button"
                                                class="fpms-button fpms-button-compact fpms-button-outline"
                                                [disabled]="busy() || adding"
                                                (click)="startEdit(x)">
                                                Edit
                                            </button>
                                            <button
                                                type="button"
                                                class="fpms-button fpms-button-compact fpms-button-outline"
                                                [disabled]="busy() || adding"
                                                (click)="setActive(x, false)">
                                                Remove
                                            </button>
                                        </div>
                                    }
                                </li>
                            } @empty {
                                <li>
                                    <fpms-empty
                                        text="The list is empty. Add the licenses and certificates the farm keeps track of."
                                        icon="fas fa-id-card"></fpms-empty>
                                </li>
                            }
                        </ul>
                    }
                </div>
                @if (removed().length) {
                    <details class="fpms-dt-removed fpms-dt-removed-cats">
                        <summary>Removed ({{ removed().length }})</summary>
                        <ul class="fpms-dt-list">
                            @for (x of removed(); track x.id) {
                                <li>
                                    <div class="fpms-dt-what fpms-muted">
                                        <strong>{{ x.name }}</strong>
                                        @if (x.peopleCount) {
                                            ·
                                            {{
                                                x.peopleCount === 1
                                                    ? '1 person keeps it'
                                                    : x.peopleCount + ' people keep it'
                                            }}
                                        }
                                    </div>
                                    <button
                                        type="button"
                                        class="fpms-button fpms-button-compact fpms-button-outline"
                                        [disabled]="busy()"
                                        (click)="setActive(x, true)">
                                        Restore
                                    </button>
                                </li>
                            }
                        </ul>
                    </details>
                }
                <p class="fpms-small fpms-muted">
                    The order here is the order of the list when adding one to a person. A removed one is not offered
                    again; the people who have it keep it.
                </p>
            </div>
        </section>
    `,
})
export class CredentialTypesComponent extends FpmsPage implements OnInit {
    types = signal<any[] | null>(null);
    loadError = signal(false);
    adding = false;
    draft = '';
    editingId: string | null = null;
    editName = '';

    active(): any[] {
        return (this.types() ?? [])
            .filter((x) => x.isActive)
            .sort((a, b) => a.sortOrder - b.sortOrder || String(a.name).localeCompare(String(b.name)));
    }

    removed(): any[] {
        return (this.types() ?? [])
            .filter((x) => !x.isActive)
            .sort((a, b) => String(a.name).localeCompare(String(b.name)));
    }

    ngOnInit(): void {
        void this.load();
    }

    async load(): Promise<void> {
        const ok = await this.act(async () =>
            this.types.set(await this.api.get<any[]>('Personnel', 'GetCredentialTypes'))
        );
        this.loadError.set(!ok);
    }

    startAdd(): void {
        this.draft = '';
        this.adding = true;
        this.editingId = null;
        setTimeout(() => document.getElementById('ctn')?.focus());
    }

    async create(): Promise<void> {
        if (await this.act(() => this.api.post('Personnel', 'CreateCredentialType', { name: this.draft }))) {
            this.notifySaved(`${this.draft.trim()} added to the list.`);
            this.adding = false;
            await this.load();
        }
    }

    startEdit(x: any): void {
        this.editName = x.name;
        this.editingId = x.id;
    }

    async saveEdit(x: any): Promise<void> {
        if (await this.act(() => this.api.put('Personnel', 'UpdateCredentialType', { ...x, name: this.editName }))) {
            this.notifySaved('Saved.');
            this.editingId = null;
            await this.load();
        }
    }

    /** Remove or restore an entry; easy to reverse, so it acts at once with Undo (as pond name prefixes, DEC-178). */
    async setActive(x: any, active: boolean, undoing = false): Promise<void> {
        if (await this.act(() => this.api.put('Personnel', 'UpdateCredentialType', { ...x, isActive: active }))) {
            if (!undoing) {
                this.notifySaved(
                    active ? `${x.name} restored.` : `${x.name} removed. The people who have it keep it.`,
                    () => this.setActive({ ...x, isActive: active }, !active, true)
                );
            }
            await this.load();
        }
    }

    /** Moves an entry one place up or down; the list is renumbered 10, 20, 30… */
    async move(index: number, step: number): Promise<void> {
        const list = this.active();
        const target = index + step;
        if (target < 0 || target >= list.length) {
            return;
        }
        [list[index], list[target]] = [list[target], list[index]];
        const changed = list
            .map((x, i) => ({ x, order: (i + 1) * 10 }))
            .filter(({ x, order }) => x.sortOrder !== order);
        if (
            await this.act(async () => {
                for (const { x, order } of changed) {
                    await this.api.put('Personnel', 'UpdateCredentialType', { ...x, sortOrder: order });
                }
            })
        ) {
            await this.load();
        }
    }
}
