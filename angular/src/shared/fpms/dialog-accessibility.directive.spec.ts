import { ElementRef } from '@angular/core';
import { DialogAccessibilityDirective } from './dialog-accessibility.directive';

describe('DialogAccessibilityDirective', () => {
    let backdrop: HTMLElement;
    let outside: HTMLButtonElement;
    let input: HTMLInputElement;
    let last: HTMLButtonElement;
    let directive: DialogAccessibilityDirective;

    beforeEach(() => {
        backdrop = document.createElement('div');
        const dialog = document.createElement('div');
        dialog.setAttribute('role', 'dialog');
        input = document.createElement('input');
        last = document.createElement('button');
        dialog.append(input, last);
        backdrop.append(dialog);
        outside = document.createElement('button');
        document.body.append(outside, backdrop);
        outside.focus();
        directive = new DialogAccessibilityDirective(new ElementRef(backdrop));
    });

    afterEach(() => {
        directive.ngOnDestroy();
        outside.remove();
        backdrop.remove();
    });

    it('moves focus into the dialog and restores it when destroyed', async () => {
        directive.ngAfterViewInit();
        await Promise.resolve();

        expect(document.activeElement).toBe(input);
        directive.ngOnDestroy();
        expect(document.activeElement).toBe(outside);
    });

    it('wraps Tab focus and emits Escape without dismissing on backdrop click', async () => {
        directive.ngAfterViewInit();
        await Promise.resolve();
        last.focus();
        const tab = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true });
        directive.onDocumentKeydown(tab);
        expect(document.activeElement).toBe(input);
        expect(tab.defaultPrevented).toBeTrue();

        const escape = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
        const escaped = jasmine.createSpy('escaped');
        directive.fpmsDialogEscape.subscribe(escaped);
        directive.onDocumentKeydown(escape);
        expect(escaped).toHaveBeenCalled();
        expect(escape.defaultPrevented).toBeTrue();

        backdrop.addEventListener('click', (event) => directive.onBackdropClick(event as MouseEvent));
        backdrop.dispatchEvent(new MouseEvent('click', { bubbles: true }));
        expect(escaped).toHaveBeenCalledTimes(1);
    });
});
