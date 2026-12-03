import { Component, OnInit, inject, signal } from '@angular/core';
import { FpmsPage } from '@shared/fpms/fpms-page';
import { SectionNav } from '@shared/layout/section-nav.service';
import { INVENTORY_CATEGORY_ORDER, InventoryCategories } from '@shared/fpms/labels';
import { FPMS_IMPORTS } from '../shared-imports';

interface ItemType {
    category: number;
    name: string;
}

/** Example types shown as a placeholder only; nothing but the feed types is filled in for the farm (DEC-179). */
const EXAMPLES: Record<number, string> = {
    1: 'e.g. Pre-starter',
    2: 'e.g. Vitamin, Mineral mix',
    3: 'e.g. Lime, Disinfectant',
    4: 'e.g. Probiotic, Molasses',
    5: 'e.g. Antibiotic',
};

/**
 * Item types (DEC-179): the types offered for an inventory item, by category, under Farm › Settings. Feed starts with
 * starter, grower and finisher; every other category starts empty and the farm adds its own. Removing a type takes it
 * off the suggestions; items that have it keep it.
 */
@Component({
    standalone: true,
    imports: FPMS_IMPORTS,
    template: `
        <fpms-page-header title="Item types" subtitle="The types suggested for an inventory item in each category. Feed starts with starter, grower and finisher; add the farm's own for the rest."></fpms-page-header>
        <section class="fpms-page">
            <div class="fpms-page-inner fpms-narrow">
                @if (!types()) {
                    <fpms-loading></fpms-loading>
                } @else {
                    @for (c of order; track c) {
                        <section class="fpms-panel fpms-dt-cat" [attr.aria-labelledby]="'it-' + c">
                            <div class="fpms-panel-head">
                                <div class="fpms-margin-auto-end">
                                    <h2 class="fpms-panel-title" [id]="'it-' + c">{{ categories[c] }}</h2>
                                    <p class="fpms-dt-meta">{{ of(c).length ? of(c).length + (of(c).length === 1 ? ' type' : ' types') : 'No types yet' }}</p>
                                </div>
                            </div>
                            <ul class="fpms-dt-list">
                                @for (t of of(c); track t.name) {
                                    <li>
                                        <div class="fpms-dt-what"><strong>{{ t.name }}</strong></div>
                                        @if (canManage) {
                                            <button type="button" class="fpms-button fpms-button-compact fpms-button-outline" [disabled]="busy()" (click)="remove(t)">Remove</button>
                                        }
                                    </li>
                                } @empty {
                                    <li class="fpms-muted">Items in this category have no type until you add one here, or type one on the item.</li>
                                }
                            </ul>
                            @if (canManage) {
                                <form class="fpms-it-add" (ngSubmit)="add(c)" novalidate>
                                    <label class="fpms-filter fpms-it-add-box">
                                        <span class="sr-only">New {{ categories[c].toLowerCase() }} type</span>
                                        <input [name]="'nt' + c" [(ngModel)]="draft[c]" maxlength="50" [placeholder]="examples[c]" />
                                    </label>
                                    <button type="submit" class="fpms-button fpms-button-outline" [disabled]="busy() || !draft[c].trim()"><i class="fas fa-plus fpms-icon-gap" aria-hidden="true"></i>Add type</button>
                                </form>
                            }
                        </section>
                    }
                }
                <p class="fpms-small fpms-muted fpms-space-top-3">
                    A type is suggested on the item form; you can still type another. Removing a type takes it off the suggestions; items that have it keep it.
                </p>
            </div>
        </section>
    `,
})
export class ItemTypesComponent extends FpmsPage implements OnInit {
    private sectionNav = inject(SectionNav);
    readonly order = INVENTORY_CATEGORY_ORDER;
    readonly categories = InventoryCategories as Record<number, string>;
    readonly examples = EXAMPLES;
    types = signal<ItemType[] | null>(null);
    draft: Record<number, string> = { 1: '', 2: '', 3: '', 4: '', 5: '' };

    get canManage(): boolean {
        return this.can('Farm.Inventory.Manage');
    }

    ngOnInit(): void {
        void this.load();
    }

    of(category: number): ItemType[] {
        return (this.types() ?? []).filter((t) => t.category === category);
    }

    async load(): Promise<void> {
        this.types.set((await this.api.get<ItemType[]>('Inventory', 'GetItemTypes')) ?? []);
        this.sectionNav.setCount('/app/farm/settings/item-types', (this.types() ?? []).length);
    }

    async add(category: number): Promise<void> {
        const name = (this.draft[category] ?? '').trim();
        if (!name) {
            return;
        }
        if (this.of(category).some((t) => t.name.toLowerCase() === name.toLowerCase())) {
            this.draft[category] = '';
            return;
        }
        if (await this.saveAll([...(this.types() ?? []), { category, name }])) {
            this.draft[category] = '';
            this.notifySaved(`${name} added to ${this.categories[category].toLowerCase()} types.`);
        }
    }

    /** Takes a type off the suggestions; easy to reverse, so it acts at once with Undo. */
    async remove(t: ItemType): Promise<void> {
        const before = this.types() ?? [];
        if (await this.saveAll(before.filter((x) => x !== t))) {
            this.notifySaved(`${t.name} removed. Items that have it keep it.`, () => this.saveAll(before));
        }
    }

    private async saveAll(list: ItemType[]): Promise<boolean> {
        let saved: ItemType[] | null = null;
        const ok = await this.act(async () => {
            saved = await this.api.post<ItemType[]>('Inventory', 'SaveItemTypes', { types: list });
        });
        if (ok) {
            this.types.set(saved ?? list);
            this.sectionNav.setCount('/app/farm/settings/item-types', (saved ?? list).length);
        }
        return ok;
    }
}
