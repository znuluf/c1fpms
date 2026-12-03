import { ChangeDetectionStrategy, Component, EventEmitter, Input, OnChanges, Output, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { FpmsApiService } from '@shared/fpms/api.service';
import { FPMS_PIPES } from '@shared/fpms/pipes';
import { AttentionService } from './attention.service';

/** The kinds of entry a flag can be on (EntryFlagRecord on the server). */
export const FLAG_RECORD = { log: 1, feeding: 2, harvest: 3, sale: 4 } as const;

/**
 * Check this entry (DEC-188): a save that found a possible mistake keeps it on the entry until it is answered. The
 * same three answers everywhere: Correct it (the page opens the entry to edit; saving checks it again), It's right
 * (with a reason, kept for audits) and Void it (the page's own void, with its reason). Answered checks stay listed.
 */
@Component({
    selector: 'fpms-entry-check',
    standalone: true,
    imports: [FormsModule, ...FPMS_PIPES],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        @for (f of open(); track f.id) {
            <div class="fpms-flag" role="status" [attr.aria-labelledby]="'ck-' + f.id">
                <div class="fpms-flag-head" [id]="'ck-' + f.id">
                    <i class="fas fa-search" aria-hidden="true"></i>
                    <strong>Check this entry</strong>
                    @if (f.flaggedBy) {
                        <span class="fpms-flag-by">Saved by {{ f.flaggedBy }}, {{ f.flaggedAtUtc | farmDateTime }}</span>
                    }
                </div>
                <p class="fpms-flag-msg">{{ f.message }}</p>
                @if (confirming() === f.id) {
                    <form class="fpms-flag-why" (ngSubmit)="confirm(f)" novalidate>
                        <label [for]="'cw-' + f.id">Why is it right? <span class="fpms-danger">*</span></label>
                        <textarea
                            [id]="'cw-' + f.id"
                            class="fpms-control"
                            name="reason"
                            rows="2"
                            maxlength="300"
                            [(ngModel)]="reason"
                            placeholder="e.g. Recounted after the storm: 1,200 dead"></textarea>
                        <div class="fpms-flag-actions">
                            <button type="submit" class="fpms-button fpms-button-primary fpms-button-compact" [disabled]="busy() || !reason.trim()">Confirm</button>
                            <button type="button" class="fpms-button fpms-button-secondary fpms-button-compact" [disabled]="busy()" (click)="confirming.set(null)">Cancel</button>
                        </div>
                    </form>
                } @else {
                    <div class="fpms-flag-actions">
                        @if (canCorrect) {
                            <button type="button" class="fpms-button fpms-button-primary fpms-button-compact" (click)="correct.emit()">
                                <i class="fas fa-pen fpms-icon-gap" aria-hidden="true"></i>Correct it
                            </button>
                        }
                        @if (f.canConfirm) {
                            <button type="button" class="fpms-button fpms-button-outline fpms-button-compact" (click)="startConfirm(f)">
                                <i class="fas fa-check fpms-icon-gap" aria-hidden="true"></i>It's right
                            </button>
                        }
                        @if (canVoid) {
                            <button type="button" class="fpms-button fpms-button-danger fpms-button-compact" (click)="voidIt.emit()">
                                <i class="fas fa-ban fpms-icon-gap" aria-hidden="true"></i>Void it
                            </button>
                        }
                    </div>
                    @if (!canCorrect && !f.canConfirm && !canVoid) {
                        <p class="fpms-flag-note">The person who saved it, or the farm owner, can answer this check.</p>
                    }
                }
            </div>
        }
        @if (answered().length && !compact) {
            <details class="fpms-fold fpms-flag-done">
                <summary>Checks on this entry ({{ answered().length }})</summary>
                <ul>
                    @for (f of answered(); track f.id) {
                        <li>
                            <span class="fpms-flag-state">
                                <i class="fas" [class.fa-check]="f.status === 3" [class.fa-pen]="f.status === 2" [class.fa-ban]="f.status === 4" aria-hidden="true"></i>
                                {{ statusText[f.status] }}
                            </span>
                            {{ f.message }}
                            @if (f.reason) {
                                <span class="fpms-flag-reason">“{{ f.reason }}”</span>
                            }
                            <span class="fpms-flag-by">{{ f.resolvedBy || 'Someone' }}, {{ f.resolvedAtUtc | farmDateTime }}</span>
                        </li>
                    }
                </ul>
            </details>
        }
    `,
})
export class EntryCheckComponent implements OnChanges {
    private readonly api = inject(FpmsApiService);
    private readonly attention = inject(AttentionService);

    /** FLAG_RECORD value of the entry. */
    @Input({ required: true }) record!: number;
    @Input() recordId: string | null | undefined;
    /** Whether the person can edit the entry (Correct it). */
    @Input() canCorrect = false;
    /** Whether the person can void the entry (Void it). */
    @Input() canVoid = false;
    /** In a list row: open checks only, without the answered history. */
    @Input() compact = false;
    /** Saved flags handed in by a list that already loaded them; the component loads its own when not given. */
    @Input() flags: any[] | null = null;
    /** Bumped by the page after it saves the entry, so the checks load again. */
    @Input() version = 0;

    @Output() correct = new EventEmitter<void>();
    @Output() voidIt = new EventEmitter<void>();
    /** After It's right: the open count changed. */
    @Output() changed = new EventEmitter<void>();

    readonly all = signal<any[]>([]);
    readonly open = computed(() => this.all().filter((f) => f.status === 1));
    readonly answered = computed(() => this.all().filter((f) => f.status !== 1));
    readonly confirming = signal<string | null>(null);
    readonly busy = signal(false);
    reason = '';

    readonly statusText: Record<number, string> = { 2: 'Corrected', 3: 'Confirmed right', 4: 'Voided' };

    ngOnChanges(): void {
        if (this.flags) {
            this.all.set(this.flags.filter((f) => f.recordId === this.recordId));
        } else {
            void this.load();
        }
    }

    async load(): Promise<void> {
        if (!this.recordId) {
            this.all.set([]);
            return;
        }
        try {
            this.all.set((await this.api.get<any[]>('EntryFlag', 'GetForRecord', { record: this.record, recordId: this.recordId })) ?? []);
        } catch {
            this.all.set([]);
        }
    }

    startConfirm(f: any): void {
        this.reason = '';
        this.confirming.set(f.id);
    }

    async confirm(f: any): Promise<void> {
        const reason = this.reason.trim();
        if (!reason || this.busy()) {
            return;
        }
        this.busy.set(true);
        try {
            const saved = await this.api.post<any>('EntryFlag', 'Confirm', { id: f.id, reason });
            this.all.update((list) => list.map((x) => (x.id === f.id ? saved : x)));
            this.confirming.set(null);
            this.changed.emit();
            void this.attention.loadFlags();
        } catch {
            /* the message is shown by the API layer; the form stays open to try again */
        } finally {
            this.busy.set(false);
        }
    }
}
