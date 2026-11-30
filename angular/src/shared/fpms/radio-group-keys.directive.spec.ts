import { ElementRef } from '@angular/core';
import { RadioGroupKeysDirective } from './radio-group-keys.directive';

describe('RadioGroupKeysDirective', () => {
    it('uses one Tab stop and moves selection across enabled radios with arrow keys', () => {
        const group = document.createElement('div');
        const first = document.createElement('button');
        const disabled = document.createElement('button');
        const last = document.createElement('button');
        for (const radio of [first, disabled, last]) {
            radio.setAttribute('role', 'radio');
            group.append(radio);
        }
        first.setAttribute('aria-checked', 'true');
        disabled.disabled = true;
        document.body.append(group);
        const directive = new RadioGroupKeysDirective(new ElementRef(group));
        group.addEventListener('keydown', (event) => directive.onKeydown(event as KeyboardEvent));

        directive.ngAfterViewInit();
        expect(first.tabIndex).toBe(0);
        expect(disabled.tabIndex).toBe(-1);
        expect(last.tabIndex).toBe(-1);

        const event = new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true });
        first.focus();
        first.dispatchEvent(event);
        expect(event.defaultPrevented).toBeTrue();
        expect(document.activeElement).toBe(last);
        expect(first.tabIndex).toBe(-1);
        expect(last.tabIndex).toBe(0);

        group.remove();
    });
});
