import { Component, provideExperimentalZonelessChangeDetection, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormsModule, NgForm } from '@angular/forms';
import { FpmsOption, OptionsPipe, SearchSelectComponent, filterOptions } from './search-select.component';

const PONDS: FpmsOption[] = Array.from({ length: 10 }, (_, i) => ({
    value: `p${i + 1}`,
    label: `EP-${String(i + 1).padStart(2, '0')}`,
    hint: i === 2 ? 'Batch C' : undefined,
}));

@Component({
    standalone: true,
    imports: [FormsModule, SearchSelectComponent],
    template: `
        <form #f="ngForm">
            <fpms-select
                inputId="pond"
                name="pond"
                [(ngModel)]="value"
                (ngModelChange)="changes = changes + 1"
                required
                [options]="options()"
                placeholder="Choose a pond" />
        </form>
    `,
})
class HostComponent {
    value: string | null = null;
    changes = 0;
    readonly options = signal<FpmsOption[]>(PONDS);
}

describe('SearchSelectComponent', () => {
    let fixture: ComponentFixture<HostComponent>;
    let el: HTMLElement;

    const trigger = () => el.querySelector<HTMLButtonElement>('.fpms-select-trigger')!;
    const shownLabels = () => Array.from(el.querySelectorAll('.fpms-select-option')).map((o) => o.textContent?.trim());
    const key = (target: Element, k: string) =>
        target.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true }));
    const settle = async () => {
        fixture.detectChanges();
        await fixture.whenStable();
        fixture.detectChanges();
    };

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [HostComponent],
            providers: [provideExperimentalZonelessChangeDetection()],
        }).compileComponents();
        fixture = TestBed.createComponent(HostComponent);
        el = fixture.nativeElement;
        document.body.appendChild(el);
        await settle();
    });

    afterEach(() => el.remove());

    it('filters by every word typed, ignoring case and accents, and matches hints', () => {
        const opts: FpmsOption[] = [
            { value: 1, label: 'Las Piñas' },
            { value: 2, label: 'General Santos', hint: 'GenSan' },
            { value: 3, label: 'Polomolok' },
        ];
        expect(filterOptions(opts, 'pinas').map((o) => o.value)).toEqual([1]);
        expect(filterOptions(opts, 'GENSAN').map((o) => o.value)).toEqual([2]);
        expect(filterOptions(opts, 'gen santos').map((o) => o.value)).toEqual([2]);
        expect(filterOptions(opts, '').length).toBe(3);
    });

    it('shows the placeholder and is invalid while required and empty', async () => {
        const form = fixture.debugElement.children[0].injector.get(NgForm);
        expect(trigger().textContent).toContain('Choose a pond');
        expect(form.invalid).toBeTrue();
        fixture.componentInstance.value = 'p2';
        fixture.changeDetectorRef.markForCheck();
        await settle();
        expect(trigger().textContent).toContain('EP-02');
        expect(form.valid).toBeTrue();
    });

    it('opens with a search field and narrows the list as the person types', async () => {
        trigger().click();
        await settle();
        const search = el.querySelector<HTMLInputElement>('.fpms-select-search')!;
        expect(search).not.toBeNull();
        expect(shownLabels().length).toBe(10);
        search.value = 'batch c';
        search.dispatchEvent(new Event('input'));
        await settle();
        expect(shownLabels()).toEqual(['EP-03']);
        search.value = 'zzz';
        search.dispatchEvent(new Event('input'));
        await settle();
        expect(el.querySelector('.fpms-select-none')?.textContent).toContain('No match for');
    });

    it('has no search field below eight options', async () => {
        fixture.componentInstance.options.set(PONDS.slice(0, 7));
        await settle();
        trigger().click();
        await settle();
        expect(el.querySelector('.fpms-select-search')).toBeNull();
        expect(shownLabels().length).toBe(7);
    });

    it('picks with the keyboard, skipping options that cannot be chosen', async () => {
        fixture.componentInstance.options.set([
            { value: 'a', label: 'A' },
            { value: 'b', label: 'B', disabled: true },
            { value: 'c', label: 'C' },
        ]);
        await settle();
        key(trigger(), 'ArrowDown');
        await settle();
        key(trigger(), 'ArrowDown');
        await settle();
        key(trigger(), 'Enter');
        await settle();
        expect(fixture.componentInstance.value).toBe('c');
        expect(fixture.componentInstance.changes).toBe(1);
        expect(el.querySelector('.fpms-select-pop')).toBeNull();
    });

    it('does not choose a disabled option on click, and closes on Escape', async () => {
        fixture.componentInstance.options.set([
            { value: 'a', label: 'A', disabled: true },
            { value: 'b', label: 'B' },
        ]);
        await settle();
        trigger().click();
        await settle();
        (el.querySelector('.fpms-select-option') as HTMLElement).click();
        await settle();
        expect(fixture.componentInstance.value).toBeNull();
        key(trigger(), 'Escape');
        await settle();
        expect(el.querySelector('.fpms-select-pop')).toBeNull();
    });

    it('lists grouped options under their group heading', async () => {
        fixture.componentInstance.options.set([
            { value: 'l1', label: 'Lot 1', group: 'Lime' },
            { value: 'l2', label: 'Lot 2', group: 'Probiotic' },
            { value: 'l3', label: 'Lot 3', group: 'Lime' },
        ]);
        await settle();
        trigger().click();
        await settle();
        const order = Array.from(el.querySelectorAll('.fpms-select-group, .fpms-select-option')).map((n) =>
            n.textContent?.trim()
        );
        expect(order).toEqual(['Lime', 'Lot 1', 'Lot 3', 'Probiotic', 'Lot 2']);
    });

    it('turns records into choices with the options pipe', () => {
        const pipe = new OptionsPipe();
        const out = pipe.transform([{ id: 'x', name: 'Rosa', isActive: false }], 'name', {
            lead: [{ value: null, label: 'All' }],
            disabled: (r: any) => !r.isActive,
        });
        expect(out).toEqual([
            { value: null, label: 'All' },
            { value: 'x', label: 'Rosa', hint: undefined, group: undefined, disabled: true },
        ]);
        expect(pipe.transform(['C-2026-01'], '.').map((o) => [o.value, o.label])).toEqual([['C-2026-01', 'C-2026-01']]);
    });

    it('lists the tail last and leaves out records the when test refuses (DEC-241)', () => {
        const pipe = new OptionsPipe();
        const rows = [
            { id: 'a', name: 'Ana', isActive: true },
            { id: 'b', name: 'Ben', isActive: false },
        ];
        const out = pipe.transform(rows, 'name', {
            lead: [{ value: null, label: 'Everyone' }],
            tail: [{ value: '-', label: 'No one named' }],
            when: (r: any) => r.isActive,
        });
        expect(out.map((o) => o.label)).toEqual(['Everyone', 'Ana', 'No one named']);
    });
});
