import { provideExperimentalZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { CrateGridComponent } from './crate-grid.component';
import { summarizeContainers } from './crates';

describe('CrateGridComponent (paper layout, DEC-228)', () => {
    function render(set: (c: CrateGridComponent) => void): HTMLElement {
        TestBed.configureTestingModule({ imports: [CrateGridComponent], providers: [provideExperimentalZonelessChangeDetection()] });
        const fixture = TestBed.createComponent(CrateGridComponent);
        set(fixture.componentInstance);
        fixture.detectChanges();
        return fixture.nativeElement as HTMLElement;
    }

    it('adapts the labels to the container name', () => {
        const el = render((c) => (c.crates = Array.from({ length: 12 }, (_, i) => ({ crateNo: i + 1, kg: 10, tareKg: 1.5, containerName: 'Batya' }))));
        expect(el.querySelector('thead th')?.textContent?.trim()).toBe('Batya no.');
        expect(el.querySelector('caption')?.textContent?.trim()).toBe('Batya tally, net kg');
        expect(el.querySelector('tfoot')?.textContent).toContain('12 × Batya');
    });

    it('lays 17 crates out as 7 pairs of 30 rows, numbered down each pair, with a total under each column', () => {
        const crates = [...Array(16).fill(30), 23].map((kg, i) => ({ crateNo: i + 1, kg }));
        const el = render((c) => (c.crates = crates));
        const tables = el.querySelectorAll('table');
        expect(tables.length).toBe(1);
        expect(el.querySelectorAll('thead th').length).toBe(14);
        expect(el.querySelector('thead th')?.textContent?.trim()).toBe('Crate no.');
        const rows = el.querySelectorAll('tbody tr:not(.col-totals)');
        expect(rows.length).toBe(30);
        const first = rows[0].querySelectorAll('td');
        expect(first[0].textContent?.trim()).toBe('1');
        expect(first[1].textContent?.trim()).toBe('30.00');
        expect(first[2].textContent?.trim()).toBe('31');
        expect(rows[16].querySelectorAll('td')[1].textContent?.trim()).toBe('23.00');
        const totals = el.querySelectorAll('tr.col-totals td');
        expect(totals[1].textContent?.trim()).toBe('503.00');
        expect(totals[3].textContent?.trim()).toBe('');
    });

    it('starts another page after 210 and leaves a receipt part of a tally unnumbered past its crates', () => {
        expect(render((c) => (c.blank = 420)).querySelectorAll('table').length).toBe(2);
        TestBed.resetTestingModule();
        const el = render((c) => (c.crates = [11, 12, 13].map((n) => ({ crateNo: n, kg: 30 }))));
        const rows = el.querySelectorAll('tbody tr:not(.col-totals)');
        expect(rows[0].querySelector('td')?.textContent?.trim()).toBe('11');
        expect(rows[3].querySelector('td')?.textContent?.trim()).toBe('');
    });

    it('summarizes mixed container types clearly', () => {
        const summary = summarizeContainers([{ containerName: 'Tub' }, { containerName: 'Tub' }, { containerName: 'Styro box' }]);
        expect(summary.mixed).toBeTrue();
        expect(summary.heading).toBe('Containers');
        expect(summary.breakdownText).toBe('2 Tub · 1 Styro box');
    });
});
