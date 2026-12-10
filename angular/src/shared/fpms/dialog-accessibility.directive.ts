import { AfterViewInit, Directive, ElementRef, EventEmitter, HostListener, OnDestroy, Output } from '@angular/core';

@Directive({
    selector: '[fpmsDialog]',
    standalone: true,
})
export class DialogAccessibilityDirective implements AfterViewInit, OnDestroy {
    @Output() fpmsDialogEscape = new EventEmitter<void>();

    private readonly dialog: HTMLElement;
    private previousFocus: HTMLElement | null = null;
    private destroyed = false;

    constructor(private readonly host: ElementRef<HTMLElement>) {
        this.dialog = host.nativeElement.querySelector<HTMLElement>('[role="dialog"]') ?? host.nativeElement;
    }

    @HostListener('document:keydown', ['$event'])
    onDocumentKeydown(event: KeyboardEvent): void {
        if (event.key === 'Escape') {
            event.preventDefault();
            event.stopPropagation();
            this.fpmsDialogEscape.emit();
            return;
        }
        if (event.key !== 'Tab') {
            return;
        }

        const focusable = this.focusableElements();
        if (!focusable.length) {
            event.preventDefault();
            this.dialog.tabIndex = -1;
            this.dialog.focus();
            return;
        }

        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        const active = document.activeElement;
        if (!this.dialog.contains(active)) {
            event.preventDefault();
            (event.shiftKey ? last : first).focus();
        } else if (event.shiftKey && active === first) {
            event.preventDefault();
            last.focus();
        } else if (!event.shiftKey && active === last) {
            event.preventDefault();
            first.focus();
        }
    }

    @HostListener('click', ['$event'])
    onBackdropClick(event: MouseEvent): void {
        if (event.target === this.host.nativeElement) {
            event.stopPropagation();
        }
    }

    ngAfterViewInit(): void {
        this.previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
        queueMicrotask(() => {
            if (!this.destroyed) {
                this.initialFocus()?.focus();
            }
        });
    }

    ngOnDestroy(): void {
        this.destroyed = true;
        if (this.previousFocus?.isConnected) {
            this.previousFocus.focus();
        }
    }

    private initialFocus(): HTMLElement | null {
        const target =
            this.dialog.querySelector<HTMLElement>(
                'input:not([type="hidden"]):not([disabled]):not([tabindex="-1"]), select:not([disabled]):not([tabindex="-1"]), textarea:not([disabled]):not([tabindex="-1"]), .fpms-select-trigger:not([disabled])'
            ) ??
            this.focusableElements()[0] ??
            this.dialog;
        if (target === this.dialog && !target.hasAttribute('tabindex')) {
            target.tabIndex = -1;
        }
        return target;
    }

    private focusableElements(): HTMLElement[] {
        const selector =
            'a[href]:not([tabindex="-1"]), button:not([disabled]):not([tabindex="-1"]), input:not([type="hidden"]):not([disabled]):not([tabindex="-1"]), select:not([disabled]):not([tabindex="-1"]), textarea:not([disabled]):not([tabindex="-1"]), [tabindex]:not([tabindex="-1"])';
        return Array.from(this.dialog.querySelectorAll<HTMLElement>(selector)).filter(
            (element) => !element.matches(':disabled') && element.getClientRects().length > 0
        );
    }
}
