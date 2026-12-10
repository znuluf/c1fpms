import { ChangeDetectionStrategy, Component, EventEmitter, Input, OnChanges, Output, SimpleChanges } from '@angular/core';
import { ControlContainer, NgForm } from '@angular/forms';
import { BoxCheck, BoxGroup, PLAIN_BOX_ID, checkBoxes, fillBoxes } from '@shared/fpms/boxes';
import { FPMS_IMPORTS } from '../shared-imports';

/**
 * Boxes handed over on a sale (DEC-228), in groups: how many boxes and the kg in them. Nothing is set up first (DEC-236): the
 * person types the kg per box and the form packs the kg sold (the full boxes, then one part-full box), or types the groups.
 * The groups follow the kg sold while they are the form's own packing, and the form says plainly whether the boxes hold the
 * kg sold, with a one-tap fix. It edits `groups` in place. An older sale's named box keeps its name.
 */
@Component({
    selector: 'fpms-sale-boxes',
    standalone: true,
    imports: FPMS_IMPORTS,
    changeDetection: ChangeDetectionStrategy.OnPush,
    viewProviders: [{ provide: ControlContainer, useExisting: NgForm }],
    template: `
        <div class="fpms-panel">
            <div class="fpms-panel-head"><h3 class="fpms-panel-title">Boxes for this customer</h3></div>
            <div class="fpms-panel-body">
                <p class="fpms-small fpms-muted">The boxes the shrimp was packed in for this customer. Type the kg per box and the form packs the kg sold: the full boxes, then one part-full box. Change a count or kg if it was packed another way.</p>
                @if (!groups.length) {
                    <div class="fpms-grid-row fpms-align-end-items">
                        <div class="fpms-field fpms-col-md-4 fpms-space-bottom-md-0">
                            <label for="bxper">Kg per box</label>
                            <input id="bxper" type="number" inputmode="decimal" min="0.001" step="0.001" class="fpms-control" [ngModelOptions]="{ standalone: true }" [(ngModel)]="perBoxKg" placeholder="e.g. 10" />
                        </div>
                        <div class="fpms-field fpms-col-md-8 fpms-no-bottom">
                            <button type="button" class="fpms-button fpms-button-secondary" (click)="pack()" [disabled]="soldKg <= 0">
                                <i class="fas fa-box fpms-icon-gap" aria-hidden="true"></i>Pack the {{ soldKg | num: 3 : true }} kg sold
                            </button>
                        </div>
                    </div>
                    <small class="fpms-help fpms-muted">
                        @if (soldKg <= 0) {
                            Enter the kg sold first.
                        } @else {
                            Without a kg per box, all of it goes in one group and you type how many boxes.
                        }
                    </small>
                } @else {
                    @for (g of groups; track $index; let i = $index) {
                        <div class="fpms-grid-row fpms-align-end-items">
                            <div class="fpms-field fpms-col-5 fpms-col-md-4">
                                <label [for]="'bxc' + i" [class.fpms-visually-hidden]="i > 0">Boxes</label>
                                <input [id]="'bxc' + i" [name]="'bxc' + i" type="number" inputmode="numeric" min="1" step="1" class="fpms-control fpms-align-end" [(ngModel)]="g.count" (ngModelChange)="edited()" required [attr.aria-label]="i > 0 ? 'Boxes in group ' + (i + 1) : null" />
                            </div>
                            <div class="fpms-field fpms-col-5 fpms-col-md-4">
                                <label [for]="'bxk' + i" [class.fpms-visually-hidden]="i > 0">Kg in these boxes</label>
                                <input [id]="'bxk' + i" [name]="'bxk' + i" type="number" inputmode="decimal" min="0.001" step="0.001" class="fpms-control fpms-align-end" [(ngModel)]="g.kg" (ngModelChange)="edited()" required [attr.aria-label]="i > 0 ? 'Kg in group ' + (i + 1) : null" />
                            </div>
                            <div class="fpms-field fpms-col-2 fpms-col-md-1">
                                <button type="button" class="fpms-button fpms-button-icon fpms-button-secondary" (click)="remove(i)" [attr.aria-label]="'Remove group ' + (i + 1)" title="Remove"><i class="fas fa-trash-alt" aria-hidden="true"></i></button>
                            </div>
                            @if (named(g); as name) {
                                <div class="fpms-col-12 fpms-col-md-3 fpms-small fpms-muted fpms-space-bottom-2">{{ name }}</div>
                            }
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
                                <button type="button" class="fpms-button fpms-button-compact fpms-button-secondary" (click)="pack()">Pack the kg sold again</button>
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
    /** The kg sold on the sale (its lines), which the boxes should hold. */
    @Input() soldKg = 0;
    /** An older sale's box names by container id, so a named box still shows its name. */
    @Input() names: Record<string, string> = {};
    @Output() changed = new EventEmitter<void>();

    /** The kg one full box holds, typed by the person; it packs the kg sold. */
    perBoxKg: number | null = null;

    ngOnChanges(changes: SimpleChanges): void {
        // While the groups are the form's own packing, they follow the kg sold as it changes.
        const sold = changes['soldKg'];
        if (sold && !sold.firstChange && this.groups?.length && this.groups.every((g) => g.packed)) {
            this.replace(fillBoxes(this.soldKg, PLAIN_BOX_ID, this.perBoxKg));
        }
    }

    check(): BoxCheck {
        return checkBoxes(this.groups, this.soldKg);
    }

    pack(): void {
        if (this.soldKg > 0) {
            this.replace(fillBoxes(this.soldKg, PLAIN_BOX_ID, this.perBoxKg));
        }
    }

    /** An older sale's box that was named (DEC-228) shows its name under the group. */
    named(g: BoxGroup): string | null {
        return g.containerTypeId && g.containerTypeId !== PLAIN_BOX_ID ? this.names[g.containerTypeId] ?? null : null;
    }

    /** The person changed the groups: they are kept as typed and no longer follow the kg sold. */
    edited(): void {
        this.groups.forEach((g) => {
            g.packed = false;
            g.auto = false;
        });
        this.changed.emit();
    }

    oneMoreBox(kg: number): void {
        this.groups.push({ containerTypeId: PLAIN_BOX_ID, count: 1, kg, auto: false });
        this.edited();
    }

    addGroup(): void {
        this.groups.push({ containerTypeId: PLAIN_BOX_ID, count: null, kg: null, auto: false });
        this.edited();
    }

    remove(index: number): void {
        this.groups.splice(index, 1);
        this.edited();
    }

    private replace(groups: BoxGroup[]): void {
        this.groups.splice(0, this.groups.length, ...groups);
        this.changed.emit();
    }
}
