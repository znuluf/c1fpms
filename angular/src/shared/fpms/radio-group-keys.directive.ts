import { AfterViewInit, Directive, ElementRef, HostListener } from '@angular/core';

@Directive({
    selector: '[fpmsRadioGroupKeys]',
    standalone: true,
})
export class RadioGroupKeysDirective implements AfterViewInit {
    constructor(private readonly host: ElementRef<HTMLElement>) {}

    @HostListener('click', ['$event'])
    onClick(event: MouseEvent): void {
        const radio = this.radioFrom(event.target);
        if (radio) {
            radio.tabIndex = 0;
            this.syncTabStops(radio);
        }
    }

    @HostListener('keydown', ['$event'])
    onKeydown(event: KeyboardEvent): void {
        const radios = this.enabledRadios();
        const current = this.radioFrom(event.target);
        if (!current || !radios.length) {
            return;
        }

        let nextIndex: number;
        switch (event.key) {
            case 'ArrowRight':
            case 'ArrowDown':
                nextIndex = (radios.indexOf(current) + 1) % radios.length;
                break;
            case 'ArrowLeft':
            case 'ArrowUp':
                nextIndex = (radios.indexOf(current) - 1 + radios.length) % radios.length;
                break;
            case 'Home':
                nextIndex = 0;
                break;
            case 'End':
                nextIndex = radios.length - 1;
                break;
            default:
                return;
        }

        event.preventDefault();
        const next = radios[nextIndex];
        this.syncTabStops(next);
        next.focus();
        next.click();
    }

    ngAfterViewInit(): void {
        this.syncTabStops();
    }

    private enabledRadios(): HTMLElement[] {
        return Array.from(this.host.nativeElement.querySelectorAll<HTMLElement>('[role="radio"]')).filter(
            (radio) => !radio.matches(':disabled') && radio.getAttribute('aria-disabled') !== 'true'
        );
    }

    private radioFrom(target: EventTarget | null): HTMLElement | null {
        const element = target instanceof Element ? target.closest<HTMLElement>('[role="radio"]') : null;
        return element && this.host.nativeElement.contains(element) && this.enabledRadios().includes(element)
            ? element
            : null;
    }

    private syncTabStops(selected?: HTMLElement): void {
        const radios = this.enabledRadios();
        const active = selected ?? radios.find((radio) => radio.getAttribute('aria-checked') === 'true') ?? radios[0];
        for (const radio of Array.from(this.host.nativeElement.querySelectorAll<HTMLElement>('[role="radio"]'))) {
            radio.tabIndex = radio === active ? 0 : -1;
        }
    }
}
