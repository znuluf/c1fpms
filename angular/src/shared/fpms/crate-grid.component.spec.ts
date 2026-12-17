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

    it('heads the number column Container no. and has no caption for one kind of container', () => {
        const el = render((c) => (c.crates = Array.from({ length: 12 }, (_, i) => ({ crateNo: i + 1, kg: 10, tareKg: 1.5, containerName: 'Batya' }))));
        expect(el.querySelector('thead th:not(.gap)')?.textContent?.trim()).toBe('Container no.');
        expect(el.querySelector('caption')).toBeNull();
        expect(el.querySelector('tfoot')?.textContent).toContain('12 containers (Batya)');
        expect(el.querySelector('tfoot')?.textContent).toContain('kg of container weight taken off');
    });

    it('says the tally mixes containers, and names each one in its box', () => {
        const el = render((c) => (c.crates = [{ crateNo: 1, kg: 20, containerName: 'Crate 20 kg' }, { crateNo: 2, kg: 25, containerName: 'Tub' }]));
        expect(el.querySelector('caption')?.textContent?.trim()).toBe('Container tally, net kg');
        expect(el.querySelectorAll('.ctype').length).toBe(2);
    });

    it('tallies boxes as boxes, with a short count', () => {
        const el = render((c) => {
            c.kind = 'box';
            c.crates = Array.from({ length: 51 }, (_, i) => ({ crateNo: i + 1, kg: i === 50 ? 3 : 10, containerName: 'Box 10 kg – Calumpang Processing' }));
        });
        expect(el.querySelector('thead th:not(.gap)')?.textContent?.trim()).toBe('Box no.');
        const foot = el.querySelector('tfoot')?.textContent ?? '';
        expect(foot).toContain('51 boxes');
        expect(foot).not.toContain('Calumpang');
    });

    it('shows only the filled cells of a tally, spread across the pairs and numbered down each pair', () => {
        const crates = [...Array(16).fill(30), 23].map((kg, i) => ({ crateNo: i + 1, kg }));
        const el = render((c) => (c.crates = crates));
        expect(el.querySelectorAll('table').length).toBe(1);
        expect(el.querySelectorAll('thead th:not(.gap)').length).toBe(12); // 6 pairs
        const rows = el.querySelectorAll('tbody tr:not(.col-totals)');
        expect(rows.length).toBe(3);
        const first = rows[0].querySelectorAll('td:not(.gap)');
        expect(first[0].textContent?.trim()).toBe('1');
        expect(first[1].textContent?.trim()).toBe('30.00');
        expect(first[2].textContent?.trim()).toBe('4');
        expect(rows[1].querySelectorAll('td:not(.gap)')[10].textContent?.trim()).toBe('17');
        expect(rows[1].querySelectorAll('td:not(.gap)')[11].textContent?.trim()).toBe('23.00');
        expect(rows[2].querySelectorAll('td:not(.gap)')[10].textContent?.trim()).toBe('');
        const totals = el.querySelectorAll('tr.col-totals td:not(.gap)');
        expect(totals[1].textContent?.trim()).toBe('90.00');
        expect(totals[11].textContent?.trim()).toBe('53.00');
    });

    it('keeps the blank sheet at 30 rows by 7 pairs a page, and a receipt keeps its own crate numbers', () => {
        const blank = render((c) => (c.blank = 420));
        expect(blank.querySelectorAll('table').length).toBe(2);
        expect(blank.querySelectorAll('table')[0].querySelectorAll('tbody tr:not(.col-totals)').length).toBe(30);
        expect(blank.querySelectorAll('table')[0].querySelectorAll('thead th:not(.gap)').length).toBe(14);
        TestBed.resetTestingModule();
        const el = render((c) => (c.crates = [11, 12, 13].map((n) => ({ crateNo: n, kg: 30 }))));
        const cells = el.querySelectorAll('tbody tr:first-child td:not(.gap)');
        expect(cells[0].textContent?.trim()).toBe('11');
        expect(cells[2].textContent?.trim()).toBe('12');
    });

    it('summarizes mixed container types clearly', () => {
        const summary = summarizeContainers([{ containerName: 'Tub' }, { containerName: 'Tub' }, { containerName: 'Styro box' }]);
        expect(summary.mixed).toBeTrue();
        expect(summary.heading).toBe('Containers');
        expect(summary.breakdownText).toBe('2 Tub · 1 Styro box');
    });
});
