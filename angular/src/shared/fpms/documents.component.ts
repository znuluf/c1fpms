import { ChangeDetectionStrategy, Component, Input, OnChanges, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { FpmsApiService } from './api.service';
import { FeedbackService } from './feedback';
import { FPMS_PIPES } from './pipes';
import { DocumentKinds } from './labels';
import { EmptyStateComponent, LoadingComponent } from './ui';

/**
 * 1 fry delivery, 2 hatchery, 3 farm permit, 4 hatchery certificate (DEC-239), 5 a person's license or certificate (DEC-244):
 * the record kinds that keep documents (DEC-162).
 */
export type DocumentOwnerType = 1 | 2 | 3 | 4 | 5;

const MAX_BYTES = 5 * 1024 * 1024;
const ACCEPT = 'image/jpeg,image/png,image/webp,application/pdf';

/**
 * Documents kept with a hatchery or a fry delivery (DEC-162): photos or PDFs of the SFSC, BFAR accreditation, health or
 * lab certificates, permits, invoices or any other paper. One panel: the list, Open, Remove, and Add document. Whoever may
 * see the record sees its documents; the server decides who may add or remove them.
 */
@Component({
    selector: 'fpms-documents',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [FormsModule, ...FPMS_PIPES, EmptyStateComponent, LoadingComponent],
    template: `
        <section class="fpms-panel fpms-documents" [attr.aria-labelledby]="headingId">
            <div class="fpms-panel-head">
                <h2 class="fpms-panel-title" [id]="headingId">{{ heading }}</h2>
                @if (canChange() && !adding()) {
                    <button type="button" class="fpms-button fpms-button-outline fpms-button-compact" (click)="startAdd()"><i class="fas fa-paperclip fpms-icon-gap" aria-hidden="true"></i>Add document</button>
                }
            </div>
            @if (adding(); as a) {
                <form class="fpms-panel-body fpms-documents-add" (ngSubmit)="save()" novalidate>
                    <div class="fpms-grid-row">
                        <div class="fpms-field fpms-col-md-6">
                            <label [for]="headingId + '-k'">What it is <span class="fpms-danger">*</span></label>
                            <select [id]="headingId + '-k'" class="fpms-control" name="kind" [(ngModel)]="a.kind">
                                @for (k of kinds; track k) { <option [ngValue]="k">{{ kindLabel(k) }}</option> }
                            </select>
                        </div>
                        <div class="fpms-field fpms-col-md-6">
                            <label [for]="headingId + '-t'">Note</label>
                            <input [id]="headingId + '-t'" class="fpms-control" name="title" [(ngModel)]="a.title" maxlength="150" placeholder="optional, e.g. the certificate number" />
                        </div>
                    </div>
                    <div class="fpms-field">
                        <label [for]="headingId + '-f'">Photo or PDF <span class="fpms-danger">*</span></label>
                        <input [id]="headingId + '-f'" type="file" class="fpms-control" [accept]="accept" (change)="pick($event)" [attr.aria-describedby]="headingId + '-fh'" />
                        <small [id]="headingId + '-fh'" class="fpms-help" [class.fpms-danger]="!!error()" [class.fpms-muted]="!error()">{{ error() || 'A photo (JPEG, PNG or WebP) or a PDF, up to 5 MB. On a phone you can take the photo now.' }}</small>
                    </div>
                    <div class="fpms-flex fpms-gap-2">
                        <button type="submit" class="fpms-button fpms-button-primary fpms-button-compact" [disabled]="busy() || !a.base64">Save document</button>
                        <button type="button" class="fpms-button fpms-button-secondary fpms-button-compact" [disabled]="busy()" (click)="adding.set(null)">Cancel</button>
                    </div>
                </form>
            }
            <div class="fpms-panel-body">
                @if (list() === null && !loadError()) {
                    <fpms-loading></fpms-loading>
                } @else if (loadError()) {
                    <div class="fpms-alert fpms-alert-danger fpms-no-bottom" role="alert">
                        <span>The documents could not be loaded. Check your connection and try again.</span>
                        <button type="button" class="fpms-button fpms-button-compact fpms-button-danger fpms-space-top-2" (click)="load()">Try again</button>
                    </div>
                } @else {
                    @for (d of list(); track d.id) {
                        <div class="fpms-doc-row">
                            <span class="fpms-doc-icon" aria-hidden="true"><i class="fas" [class.fa-file-pdf]="d.contentType === 'application/pdf'" [class.fa-file-image]="d.contentType !== 'application/pdf'"></i></span>
                            <div class="fpms-doc-text">
                                <strong>{{ kindLabel(d.kind) }}</strong>@if (d.title) { <span> · {{ d.title }}</span> }
                                <div class="fpms-muted fpms-small fpms-break-anywhere">{{ d.fileName }} · {{ size(d.sizeBytes) }} · {{ d.uploadedAtUtc | farmDate }}{{ d.uploadedBy ? ' · ' + d.uploadedBy : '' }}</div>
                            </div>
                            <span class="fpms-doc-actions">
                                <button type="button" class="fpms-button fpms-button-compact fpms-button-secondary" [disabled]="busy()" (click)="open(d)" [attr.aria-label]="'Open ' + kindLabel(d.kind)">Open</button>
                                @if (canChange()) {
                                    <button type="button" class="fpms-button fpms-button-compact fpms-button-danger" [disabled]="busy()" (click)="remove(d)" [attr.aria-label]="'Remove ' + kindLabel(d.kind)">Remove</button>
                                }
                            </span>
                        </div>
                    } @empty {
                        <fpms-empty [text]="emptyText" icon="fas fa-paperclip"></fpms-empty>
                    }
                }
            </div>
        </section>
    `,
})
export class DocumentsComponent implements OnChanges {
    private readonly api = inject(FpmsApiService);
    private readonly feedback = inject(FeedbackService);

    @Input({ required: true }) ownerType!: DocumentOwnerType;
    @Input({ required: true }) ownerId!: string;
    /** The kinds offered, most likely first; the first is the default. */
    @Input() kinds: number[] = [6];
    /** The panel's title; a page that is itself a document names what is kept here, e.g. "Copy of the document". */
    @Input() heading = 'Documents';
    @Input() emptyText = 'No documents yet. Add photos or PDFs of the papers that came with it.';

    readonly accept = ACCEPT;
    readonly headingId = 'docs-' + Math.random().toString(36).slice(2, 8);
    readonly list = signal<any[] | null>(null);
    readonly loadError = signal(false);
    readonly canChange = signal(false);
    readonly busy = signal(false);
    readonly error = signal('');
    readonly adding = signal<{ kind: number; title: string; fileName: string; base64: string } | null>(null);

    ngOnChanges(): void {
        if (this.ownerId) {
            void this.load();
            void this.api.get<boolean>('Document', 'GetCanChange', { ownerType: this.ownerType }).then((ok) => this.canChange.set(!!ok)).catch(() => this.canChange.set(false));
        }
    }

    async load(): Promise<void> {
        this.loadError.set(false);
        try {
            this.list.set(await this.api.get<any[]>('Document', 'GetAll', { ownerType: this.ownerType, ownerId: this.ownerId }));
        } catch (e) {
            console.warn(e);
            this.loadError.set(true);
        }
    }

    kindLabel(kind: number): string {
        return (DocumentKinds as Record<number, string>)[kind] ?? 'Document';
    }

    size(bytes: number): string {
        return bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;
    }

    startAdd(): void {
        this.error.set('');
        this.adding.set({ kind: this.kinds[0] ?? 6, title: '', fileName: '', base64: '' });
    }

    /** Reads the chosen file in the browser; checked again on the server. */
    pick(event: Event): void {
        const input = event.target as HTMLInputElement;
        const file = input.files?.[0];
        const a = this.adding();
        this.error.set('');
        if (!file || !a) {
            return;
        }
        if (!ACCEPT.split(',').includes(file.type)) {
            this.error.set('Choose a photo (JPEG, PNG or WebP) or a PDF.');
            input.value = '';
            this.adding.set({ ...a, fileName: '', base64: '' });
            return;
        }
        if (file.size > MAX_BYTES) {
            this.error.set('The file is larger than 5 MB. Take the photo at a lower size, or scan it as a PDF.');
            input.value = '';
            this.adding.set({ ...a, fileName: '', base64: '' });
            return;
        }
        const reader = new FileReader();
        reader.onload = () => this.adding.set({ ...a, fileName: file.name, base64: String(reader.result ?? '') });
        reader.onerror = () => this.error.set('The file could not be read. Choose it again.');
        reader.readAsDataURL(file);
    }

    async save(): Promise<void> {
        const a = this.adding();
        if (!a?.base64 || this.busy()) {
            return;
        }
        this.busy.set(true);
        try {
            await this.api.post('Document', 'Upload', { ownerType: this.ownerType, ownerId: this.ownerId, kind: a.kind, title: a.title?.trim() || null, fileName: a.fileName, base64: a.base64 });
            this.adding.set(null);
            this.feedback.toast({ text: 'Document saved.' });
            await this.load();
        } catch (e) {
            console.warn(e);
        } finally {
            this.busy.set(false);
        }
    }

    /** Opens the file in a new tab (a PDF or a photo); where the browser blocks that, it is saved instead. */
    async open(d: any): Promise<void> {
        const win = window.open('', '_blank');
        this.busy.set(true);
        try {
            const f = await this.api.get<any>('Document', 'Get', { id: d.id });
            const bytes = Uint8Array.from(atob(f.base64), (c) => c.charCodeAt(0));
            const url = URL.createObjectURL(new Blob([bytes], { type: f.contentType }));
            if (win) {
                win.location.href = url;
            } else {
                const link = document.createElement('a');
                link.href = url;
                link.download = f.fileName;
                link.click();
            }
            setTimeout(() => URL.revokeObjectURL(url), 60_000);
        } catch (e) {
            console.warn(e);
            win?.close();
        } finally {
            this.busy.set(false);
        }
    }

    async remove(d: any): Promise<void> {
        const ok = await this.feedback.review({
            title: `Remove ${this.kindLabel(d.kind).toLowerCase()}?`,
            message: 'Use this for a wrong or duplicate file. The record itself is not changed.',
            confirmText: 'Remove',
            danger: true,
            cancelText: 'Cancel',
        });
        if (!ok) {
            return;
        }
        this.busy.set(true);
        try {
            await this.api.delete('Document', 'Delete', { id: d.id });
            this.feedback.toast({ text: 'Document removed.' });
            await this.load();
        } catch (e) {
            console.warn(e);
        } finally {
            this.busy.set(false);
        }
    }
}
