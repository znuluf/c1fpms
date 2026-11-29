import { Directive, ElementRef, HostListener } from '@angular/core';

const localeDecimal = new Intl.NumberFormat().formatToParts(1.1).find((part) => part.type === 'decimal')?.value ?? '.';
const decimalSeparators = [...new Set(['.', localeDecimal])].map((separator) => separator.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
const DECIMAL_PATTERN = `(?:${decimalSeparators.join('|')})`;

@Directive({
    selector: 'input[type="number"]',
    standalone: true,
})
export class StrictNumberInputDirective {
    constructor(private readonly elementRef: ElementRef<HTMLInputElement>) {}

    @HostListener('keydown', ['$event'])
    onKeydown(event: KeyboardEvent): void {
        if (!this.isEditable() || event.isComposing || event.ctrlKey || event.metaKey || event.altKey || event.key.length !== 1) {
            return;
        }

        if (!this.isPartialNumber(this.insertedValue(event.key))) {
            event.preventDefault();
        }
    }

    @HostListener('beforeinput', ['$event'])
    onBeforeInput(event: InputEvent): void {
        if (!this.isEditable() || !event.cancelable || event.isComposing || !event.inputType.startsWith('insert') || event.data === null) {
            return;
        }

        if (!this.isPartialNumber(this.insertedValue(event.data))) {
            event.preventDefault();
        }
    }

    @HostListener('paste', ['$event'])
    onPaste(event: ClipboardEvent): void {
        if (!this.isEditable()) {
            return;
        }

        const pasted = event.clipboardData?.getData('text');
        if (pasted == null || pasted.trim() === '') {
            return;
        }

        if (!this.isCompleteNumber(pasted.trim())) {
            event.preventDefault();
        }
    }

    private get input(): HTMLInputElement {
        return this.elementRef.nativeElement;
    }

    private isEditable(): boolean {
        return !this.input.disabled && !this.input.readOnly;
    }

    private insertedValue(text: string): string {
        const input = this.input;
        const start = input.selectionStart;
        const end = input.selectionEnd;

        if (start === null || end === null) {
            return text;
        }

        return input.value.slice(0, start) + text + input.value.slice(end);
    }

    private isPartialNumber(value: string): boolean {
        const sign = this.allowsNegative() ? '-?' : '';
        const decimal = this.allowsDecimal() ? `(?:\\d*(?:${DECIMAL_PATTERN}\\d*)?)` : '\\d*';
        return new RegExp(`^${sign}${decimal}$`).test(value);
    }

    private isCompleteNumber(value: string): boolean {
        const sign = this.allowsNegative() ? '-?' : '';
        const number = this.allowsDecimal()
            ? `(?:\\d+(?:${DECIMAL_PATTERN}\\d*)?|${DECIMAL_PATTERN}\\d+)`
            : '\\d+';
        return new RegExp(`^${sign}${number}$`).test(value);
    }

    private allowsNegative(): boolean {
        const min = this.input.min;
        return min === '' || !Number.isFinite(Number(min)) || Number(min) < 0;
    }

    private allowsDecimal(): boolean {
        const input = this.input;
        const step = input.getAttribute('step');
        if (step === 'any' || input.inputMode === 'decimal') {
            return true;
        }

        const isFractional = (value: string | null): boolean =>
            value !== null && Number.isFinite(Number(value)) && !Number.isInteger(Number(value));

        return isFractional(step) || isFractional(input.getAttribute('min'));
    }
}
