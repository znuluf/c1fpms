import { ChangeDetectionStrategy, Component, EventEmitter, Input, OnChanges, Output, SimpleChanges } from '@angular/core';
import { ControlContainer, NgForm } from '@angular/forms';
import { BoxCheck, BoxGroup, checkBoxes, fillBoxes } from '@shared/fpms/boxes';
import { OptionsSpec } from '@shared/fpms/search-select.component';
import { FPMS_IMPORTS } from '../shared-imports';

/** A container the form offers for boxes: the farm's or the chosen customer's (Sale/GetBoxOptions). */
export interface BoxOption {
    id: string;
    name: string;
    nominalKg?: number | null;
    customerId?: string | null;
}

/**
 * Boxes handed over on a sale (DEC-228), in groups: how many boxes of one container and the kg in them. The form packs the kg
 * sold for the person (the full boxes, then one part-full box), keeps the groups in step while the kg sold changes, and says
 * plainly whether the boxes hold the kg sold, with a one-tap fix. It edits `groups` in place.
 */
@Component({
    selector: 'fpms-sale-boxes',
    standalone: true,
    imports: FPMS_IMPORTS,
    changeDetection: ChangeDetectionStrategy.OnPush,
    viewProviders: [{ provide: ControlContainer, useExisting: NgForm }],
    template: `
        <div class="fpms-panel">
            <div class="fpms-panel-head"><h3 class="fpms-panel-title">Boxes for this customer (optional)</h3></div>
            <div class="fpms-panel-body">
                <p class="fpms-small fpms-muted">The boxes the shrimp was packed in for this customer. Choose the box and the form packs the kg sold: the full boxes, then one part-full box. Change a count or kg if it was packed another way.</p>
                @if (!options.length) {
                    <p class="fpms-small fpms-no-bottom">No boxes to choose from. Add the farm's or this customer's boxes under <a routerLink="/app/farm/settings/harvest-containers">Harvest containers</a>, with the kind Box.</p>
                } @else if (!groups.length) {
                    <div class="fpms-grid-row fpms-align-end-items">
                        <div class="fpms-field fpms-col-md-8 fpms-space-bottom-md-0">
                            <label for="bxpick">Box</label>
                            <fpms-select inputId="bxpick" [ngModelOptions]="{ standalone: true }" [(ngModel)]="pick" [options]="options | options: 'name' : spec" placeholder="Choose a box" />
                        </div>
                        <div class="fpms-field fpms-col-md-4 fpms-no-bottom">
                            <button type="button" class="fpms-button fpms-button-secondary" (click)="pack(pick)" [disabled]="!pick || soldKg <= 0">
                                <i class="fas fa-box fpms-icon-gap" aria-hidden="true"></i>Pack the {{ soldKg | num: 3 : true }} kg sold
                            </button>
                        </div>
                    </div>
                    @if (soldKg <= 0) {
                        <small class="fpms-help fpms-muted">Enter the kg sold first.</small>
                    }
                } @else {
                    @for (g of groups; track $index; let i = $index) {
                        <div class="fpms-grid-row fpms-align-end-items">
                            <div class="fpms-field fpms-col-md-6">
                                <label [for]="'bxt' + i" [class.fpms-visually-hidden]="i > 0">Box</label>
                                <fpms-select [inputId]="'bxt' + i" [name]="'bxt' + i" [(ngModel)]="g.containerTypeId" (ngModelChange)="onBox(g)" required placeholder="Choose a box" [options]="options | options: 'name' : spec" />
                            </div>
                            <div class="fpms-field fpms-col-6 fpms-col-md-2">
                                <label [for]="'bxc' + i" [class.fpms-visually-hidden]="i > 0">Boxes</label>
                                <input [id]="'bxc' + i" [name]="'bxc' + i" type="number" inputmode="numeric" min="1" step="1" class="fpms-control fpms-align-end" [(ngModel)]="g.count" (ngModelChange)="onCount(g)" required [attr.aria-label]="i > 0 ? 'Boxes in group ' + (i + 1) : null" />
                            </div>
                            <div class="fpms-field fpms-col-6 fpms-col-md-3">
                                <label [for]="'bxk' + i" [class.fpms-visually-hidden]="i > 0">Kg in these boxes</label>
                                <input [id]="'bxk' + i" [name]="'bxk' + i" type="number" inputmode="decimal" min="0.001" step="0.001" class="fpms-control fpms-align-end" [(ngModel)]="g.kg" (ngModelChange)="g.auto = false; edited()" required [attr.aria-label]="i > 0 ? 'Kg in group ' + (i + 1) : null" />
                            </div>
                            <div class="fpms-field fpms-col-md-1">
                                <button type="button" class="fpms-button fpms-button-icon fpms-button-secondary" (click)="remove(i)" [attr.aria-label]="'Remove group ' + (i + 1)" title="Remove"><i class="fas fa-times" aria-hidden="true"></i></button>
                            </div>
                        </div>
                    }
                    <button type="button" class="fpms-button fpms-button-compact fpms-button-secondary" (click)="addGroup()"><i class="fas fa-plus fpms-icon-gap" aria-hidden="true"></i>Another group</button>

                    @let c = check();
                    @switch (c.state) {
                        @case ('match') {
                            <div class="fpms-alert fpms-alert-success fpms-space-top-3" role="status">
                                <i class="fas fa-check-circle fpms-icon-gap" aria-hidden="true"></i>{{ c.count }} {{ c.count === 1 ? 'box holds' : 'boxes hold' }} {{ c.kg | num: 3 : true }} kg, the same as the kg sold.
                            </div>
                        }
                        @case ('short') {
                            <div class="fpms-alert fpms-alert-warning fpms-space-top-3" role="status">
                                <p class="fpms-space-bottom-1"><i class="fas fa-exclamation-triangle fpms-icon-gap" aria-hidden="true"></i>{{ c.count }} {{ c.count === 1 ? 'box holds' : 'boxes hold' }} {{ c.kg | num: 3 : true }} kg. {{ c.diffKg | num: 3 : true }} kg of the {{ soldKg | num: 3 : true }} kg sold is not in a box.</p>
                                <button type="button" class="fpms-button fpms-button-compact fpms-button-secondary" (click)="oneMoreBox(c.diffKg)">Put the {{ c.diffKg | num: 3 : true }} kg in one more box</button>
                                <p class="fpms-small fpms-no-bottom fpms-space-top-1">You can still save; the sale is marked Check this entry until the boxes hold the kg sold.</p>
                            </div>
                        }
                        @case ('over') {
                            <div class="fpms-alert fpms-alert-warning fpms-space-top-3" role="status">
                                <p class="fpms-space-bottom-1"><i class="fas fa-exclamation-triangle fpms-icon-gap" aria-hidden="true"></i>The boxes hold {{ c.kg | num: 3 : true }} kg, {{ -c.diffKg | num: 3 : true }} kg more than the {{ soldKg | num: 3 : true }} kg sold. Check the counts and kg.</p>
                                <button type="button" class="fpms-button fpms-button-compact fpms-button-secondary" (click)="pack(groups[0].containerTypeId)" [disabled]="!groups[0].containerTypeId">Pack the kg sold again</button>
                                <p class="fpms-small fpms-no-bottom fpms-space-top-1">You can still save; the sale is marked Check this entry until the boxes hold the kg sold.</p>
                            </div>
                        }
                    }
                }
            </div>
        </div>
    `,
})
export class SaleBoxesComponent implements OnChanges {
    /** The sale's box groups, edited in place. */
    @Input() groups: BoxGroup[] = [];
    @Input() options: BoxOption[] = [];
    /** The kg sold on the sale (its lines), which the boxes should hold. */
    @Input() soldKg = 0;
    @Output() changed = new EventEmitter<void>();

    pick: string | null = null;

    readonly spec: OptionsSpec<BoxOption> = {
        hint: (o) => [o.nominalKg ? `${o.nominalKg} kg each` : null, o.customerId ? "customer's" : "farm's"].filter((x) => !!x).join(' · '),
    };

    ngOnChanges(changes: SimpleChanges): void {
        // One box to choose from (usually the customer's own): it is already chosen, so Pack the kg sold is one tap.
        if (changes['options'] && this.options?.length === 1 && !this.pick) {
            this.pick = this.options[0].id;
        }
        // While the groups are the form's own packing, they follow the kg sold as it changes.
        const sold = changes['soldKg'];
        if (sold && !sold.firstChange && this.groups?.length && this.groups.every((g) => g.packed)) {
            const box = this.groups[0].containerTypeId;
            if (box && this.groups.every((g) => g.containerTypeId === box)) {
                this.replace(fillBoxes(this.soldKg, box, this.perBox(box)));
            }
        }
    }

    check(): BoxCheck {
        return checkBoxes(this.groups, this.soldKg);
    }

    pack(containerTypeId: string | null): void {
        if (containerTypeId) {
            this.replace(fillBoxes(this.soldKg, containerTypeId, this.perBox(containerTypeId)));
        }
    }

    onCount(g: BoxGroup): void {
        this.workOutKg(g);
        this.edited();
    }

    onBox(g: BoxGroup): void {
        this.workOutKg(g);
        this.edited();
    }

    /** The person changed the groups: they are kept as typed and no longer follow the kg sold. */
    edited(): void {
        this.groups.forEach((g) => (g.packed = false));
        this.changed.emit();
    }

    oneMoreBox(kg: number): void {
        const last = this.groups[this.groups.length - 1];
        this.groups.push({ containerTypeId: last?.containerTypeId ?? '', count: 1, kg, auto: false });
        this.edited();
    }

    addGroup(): void {
        const last = this.groups[this.groups.length - 1];
        this.groups.push({ containerTypeId: last?.containerTypeId ?? '', count: null, kg: null, auto: true });
        this.edited();
    }

    remove(index: number): void {
        this.groups.splice(index, 1);
        this.edited();
    }

    private perBox(id: string): number | null {
        return this.options.find((o) => o.id === id)?.nominalKg ?? null;
    }

    /** A worked-out kg (count × the box's usual kg) follows the count and the box; a typed kg is kept. */
    private workOutKg(g: BoxGroup): void {
        const each = this.perBox(g.containerTypeId);
        const count = Number(g.count);
        if (g.auto && each && Number.isInteger(count) && count > 0) {
            g.kg = Math.round(count * each * 1000) / 1000;
        }
    }

    private replace(groups: BoxGroup[]): void {
        this.groups.splice(0, this.groups.length, ...groups);
        this.changed.emit();
    }
}
