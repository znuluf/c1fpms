import { Directive, EventEmitter, HostBinding, HostListener, Input, Output } from '@angular/core';
import { Params, Router } from '@angular/router';

@Directive({
    selector: 'tr[fpmsRowNavigation], tr[fpmsRowNavigationLabel]',
    standalone: true,
})
export class RowNavigationDirective {
    @Input('fpmsRowNavigation') commands: readonly (string | number)[] | null = null;
    @Input() fpmsRowNavigationLabel = '';
    @Input() fpmsRowNavigationQueryParams: Params | null = null;
    @Output() fpmsRowActivate = new EventEmitter<void>();

    @HostBinding('attr.tabindex') get tabIndex(): number | null {
        return this.hasDestination ? 0 : null;
    }
    @HostBinding('attr.aria-label') get ariaLabel(): string | null {
        return this.hasDestination ? this.fpmsRowNavigationLabel || null : null;
    }
    @HostBinding('class.fpms-clickable-row') get clickable(): boolean {
        return this.hasDestination;
    }

    constructor(private readonly router: Router) {}

    @HostListener('click', ['$event'])
    onClick(event: MouseEvent): void {
        if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || this.isInteractive(event.target)) {
            return;
        }

        this.activate();
    }

    @HostListener('keydown', ['$event'])
    onKeydown(event: KeyboardEvent): void {
        if (this.isInteractive(event.target) || (event.key !== 'Enter' && event.key !== ' ')) {
            return;
        }

        event.preventDefault();
        this.activate();
    }

    private activate(): void {
        if (!this.hasDestination) {
            return;
        }

        if (this.commands) {
            void this.router.navigate([...this.commands], { queryParams: this.fpmsRowNavigationQueryParams ?? undefined });
        } else {
            this.fpmsRowActivate.emit();
        }
    }

    private get hasDestination(): boolean {
        return !!this.commands?.length || this.fpmsRowActivate.observed;
    }

    private isInteractive(target: EventTarget | null): boolean {
        return target instanceof Element && !!target.closest('a, button, input, select, textarea, summary, [contenteditable="true"], [role="button"], [role="link"]');
    }
}
