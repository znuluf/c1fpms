import { ElementRef } from '@angular/core';
import { StrictNumberInputDirective } from './strict-number-input.directive';

describe('StrictNumberInputDirective', () => {
    function directiveFor(attributes: Record<string, string> = {}): StrictNumberInputDirective {
        const input = document.createElement('input');
        input.type = 'number';
        for (const [name, value] of Object.entries(attributes)) {
            input.setAttribute(name, value);
        }
        return new StrictNumberInputDirective(new ElementRef(input));
    }

    function keyEvent(key: string, modifiers: Partial<KeyboardEvent> = {}): KeyboardEvent {
        return new KeyboardEvent('keydown', { key, cancelable: true, ...modifiers });
    }

    function pasteEvent(value: string): ClipboardEvent {
        const event = new Event('paste', { cancelable: true }) as ClipboardEvent;
        Object.defineProperty(event, 'clipboardData', { value: { getData: () => value } });
        return event;
    }

    it('blocks letters and decimals in integer fields but allows keyboard shortcuts', () => {
        const directive = directiveFor({ min: '0', step: '1' });
        const letter = keyEvent('e');
        const decimal = keyEvent('.');
        const shortcut = keyEvent('a', { ctrlKey: true });

        directive.onKeydown(letter);
        directive.onKeydown(decimal);
        directive.onKeydown(shortcut);

        expect(letter.defaultPrevented).toBeTrue();
        expect(decimal.defaultPrevented).toBeTrue();
        expect(shortcut.defaultPrevented).toBeFalse();
    });

    it('allows decimals and rejects invalid pasted text', () => {
        const directive = directiveFor({ min: '0', step: '0.01' });
        const decimal = keyEvent('.');
        const invalidPaste = pasteEvent('12 kg');
        const validPaste = pasteEvent('12.34');

        directive.onKeydown(decimal);
        directive.onPaste(invalidPaste);
        directive.onPaste(validPaste);

        expect(decimal.defaultPrevented).toBeFalse();
        expect(invalidPaste.defaultPrevented).toBeTrue();
        expect(validPaste.defaultPrevented).toBeFalse();
    });

    it('blocks non-numeric beforeinput', () => {
        const directive = directiveFor({ min: '0', step: '1' });
        const event = new InputEvent('beforeinput', { data: 'e', inputType: 'insertText', cancelable: true });

        directive.onBeforeInput(event);

        expect(event.defaultPrevented).toBeTrue();
    });

    it('permits a negative sign and negative decimal values when the minimum is negative', () => {
        const directive = directiveFor({ min: '-90', step: 'any' });
        const sign = keyEvent('-');
        const validPaste = pasteEvent('-12.5');

        directive.onKeydown(sign);
        directive.onPaste(validPaste);

        expect(sign.defaultPrevented).toBeFalse();
        expect(validPaste.defaultPrevented).toBeFalse();
    });

    it('does not interfere with disabled or readonly fields', () => {
        const disabled = directiveFor({ disabled: '', step: '1' });
        const readonly = directiveFor({ readonly: '', step: '1' });
        const disabledLetter = keyEvent('e');
        const readonlyPaste = pasteEvent('not a number');

        disabled.onKeydown(disabledLetter);
        readonly.onPaste(readonlyPaste);

        expect(disabledLetter.defaultPrevented).toBeFalse();
        expect(readonlyPaste.defaultPrevented).toBeFalse();
    });
});
