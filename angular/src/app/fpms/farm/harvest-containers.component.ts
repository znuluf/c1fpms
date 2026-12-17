import { Component, OnInit, signal } from '@angular/core';
import { FpmsPage } from '@shared/fpms/fpms-page';
import { FPMS_IMPORTS } from '../shared-imports';

/**
 * Harvest containers (DEC-278): the kinds of container the farm weighs harvests in, offered on the harvest form's Container
 * field. Only the name is kept. A name typed on a harvest joins this list; here the Farm Owner tidies it. Removing a name
 * takes it off the harvest form; harvests that have it keep it.
 */
@Component({
    standalone: true,
    imports: FPMS_IMPORTS,
    template: `
        <fpms-page-header title="Harvest containers" subtitle="The kinds of container harvests are weighed in, offered on the harvest form. A container typed on a harvest is added here."></fpms-page-header>
        <section class="fpms-page">
            <div class="fpms-page-inner fpms-narrow">
                @if (failed()) {
                    <div class="fpms-alert fpms-alert-danger" role="alert">
                        The harvest containers could not be loaded. Check the connection, then
                        <button type="button" class="fpms-button-link" (click)="load()">try again</button>.
                    </div>
                } @else if (!names()) {
                    <fpms-loading></fpms-loading>
                } @else {
                    <section class="fpms-panel fpms-dt-cat" aria-labelledby="hc-title">
                        <div class="fpms-panel-head">
                            <div class="fpms-margin-auto-end">
                                <h2 class="fpms-panel-title" id="hc-title">Containers</h2>
                                <p class="fpms-dt-meta">{{ names()!.length }} {{ names()!.length === 1 ? 'container' : 'containers' }} · e.g. banyera, tub, styro box</p>
                            </div>
                        </div>
                        <ul class="fpms-dt-list">
                            @for (n of names(); track n) {
                                <li>
                                    <div class="fpms-dt-what"><strong>{{ n }}</strong></div>
                                    @if (canManage) {
                                        <button type="button" class="fpms-button fpms-button-compact fpms-button-outline" [disabled]="busy()" [attr.aria-label]="'Remove ' + n" (click)="remove(n)">Remove</button>
                                    }
                                </li>
                            } @empty {
                                <li class="fpms-muted">No containers yet. Add one here, or type one on a harvest.</li>
                            }
                        </ul>
                        @if (canManage) {
                            <form class="fpms-it-add" (ngSubmit)="add()" novalidate>
                                <label class="fpms-filter fpms-it-add-box">
                                    <span class="sr-only">New harvest container</span>
                                    <input name="newContainer" [(ngModel)]="draft" (ngModelChange)="taken = ''" maxlength="40" placeholder="e.g. Ice chest" [attr.aria-describedby]="taken ? 'hc-taken' : null" />
                                </label>
                                <button type="submit" class="fpms-button fpms-button-outline" [disabled]="busy() || !draft.trim()"><i class="fas fa-plus fpms-icon-gap" aria-hidden="true"></i>Add container</button>
                            </form>
                            @if (taken) {
                                <p id="hc-taken" class="fpms-help fpms-danger" role="alert"><i class="fas fa-exclamation-circle fpms-icon-gap" aria-hidden="true"></i>{{ taken }} is already on the list.</p>
                            }
                        }
                    </section>
                    <p class="fpms-small fpms-muted fpms-space-top-3">
                        Only the name is kept: the tally is the kg of shrimp in each container, as on the paper sheet. Removing a container takes it off the harvest form; harvests that have it keep it.
                    </p>
                }
            </div>
        </section>
    `,
})
export class HarvestContainersComponent extends FpmsPage implements OnInit {
    names = signal<string[] | null>(null);
    failed = signal(false);
    draft = '';
    /** The name just typed when it is already on the list. */
    taken = '';

    get canManage(): boolean {
        return this.can('Farm.Harvests.EditAny');
    }

    ngOnInit(): void {
        void this.load();
    }

    async load(): Promise<void> {
        this.failed.set(false);
        this.names.set(null);
        try {
            this.names.set((await this.api.get<string[]>('Harvest', 'GetContainerNames')) ?? []);
        } catch {
            this.failed.set(true);
        }
    }

    async add(): Promise<void> {
        const name = this.draft.trim().replace(/\s+/g, ' ');
        if (!name) {
            return;
        }
        const existing = (this.names() ?? []).find((n) => n.toLowerCase() === name.toLowerCase());
        if (existing) {
            this.taken = existing;
            return;
        }
        if (await this.save([...(this.names() ?? []), name])) {
            this.draft = '';
            this.notifySaved(`${name.charAt(0).toUpperCase() + name.slice(1)} added to harvest containers.`);
        }
    }

    /** Takes a container off the harvest form; harvests that have it keep it. Undo puts it back. */
    async remove(name: string): Promise<void> {
        const before = this.names() ?? [];
        if (await this.save(before.filter((n) => n !== name))) {
            this.notifySaved(`${name} removed. Harvests that have it keep it.`, () => this.save(before));
        }
    }

    private async save(list: string[]): Promise<boolean> {
        let saved: string[] | null = null;
        const ok = await this.act(async () => {
            saved = await this.api.post<string[]>('Harvest', 'SaveContainerNames', { names: list });
        });
        if (ok) {
            this.names.set(saved ?? list);
        }
        return ok;
    }
}
