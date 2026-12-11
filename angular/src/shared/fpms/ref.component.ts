import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';

/**
 * DEC-266: a record's reference (a lot code, receipt or DR number, cycle or batch code, a fry delivery's farm reference,
 * the Farm ID) as a reference chip: monospace, on one line, with the normal hyphens it is typed and searched with, and a
 * link to the record's page when there is one. `<fpms-ref [text]="c.cycleCode" [link]="['/app/production/cycles', c.id]" />`
 */
@Component({
    selector: 'fpms-ref',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [RouterLink],
    template: `
        @if (!text()) {
            <span class="fpms-muted">—</span>
        } @else if (link()) {
            <a class="fpms-ref" [routerLink]="link()" [queryParams]="queryParams()" [attr.title]="title() || null">{{ text() }}</a>
        } @else {
            <span class="fpms-ref" [attr.title]="title() || null">{{ text() }}</span>
        }
    `,
})
export class RefComponent {
    /** The reference as stored, e.g. "SNA-260913" or "DR-2026-0012". Empty shows a dash. */
    readonly text = input<string | null | undefined>('');
    /** The record's page; left out, the chip is not a link. */
    readonly link = input<string | any[] | null | undefined>(null);
    readonly queryParams = input<Record<string, any> | null | undefined>(null);
    /** What the reference is, for a tooltip: "Fry delivery, receipt SNA-DR-0912". */
    readonly title = input<string | null | undefined>(null);
}
