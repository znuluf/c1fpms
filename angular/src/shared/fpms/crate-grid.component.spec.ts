import { provideExperimentalZonelessChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CrateGridComponent } from './crate-grid.component';
import { summarizeContainers } from './crates';

describe('CrateGridComponent', () => {
    let fixture: ComponentFixture<CrateGridComponent>;

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [CrateGridComponent],
            providers: [provideExperimentalZonelessChangeDetection()],
        }).compileComponents();

        fixture = TestBed.createComponent(CrateGridComponent);
    });

    it('renders container cells vertically down each column and adapts labels to the selected container name', () => {
        fixture.componentInstance.crates = Array.from({ length: 12 }, (_, i) => ({
            crateNo: i + 1,
            kg: 10,
            tareKg: 1.5,
            containerName: 'Batya',
        }));
        fixture.detectChanges();

        const el: HTMLElement = fixture.nativeElement;
        const headers = Array.from(el.querySelectorAll('th.col-head')).map((th) => th.textContent?.trim());
        expect(headers).toEqual(['#1–10', '#11–12']);

        const firstRowNos = Array.from(el.querySelectorAll('tbody tr:first-child td.box .no')).map((n) => n.textContent?.trim());
        expect(firstRowNos).toEqual(['1', '11']);

        const secondRowNos = Array.from(el.querySelectorAll('tbody tr:nth-child(2) td.box .no')).map((n) => n.textContent?.trim());
        expect(secondRowNos).toEqual(['2', '12']);

        expect(el.querySelector('thead tr:first-child th')?.textContent?.trim()).toBe('Batya no. and net kg');
        expect(el.querySelector('tfoot')?.textContent).toContain('12 × Batya');
    });

    it('summarizes mixed container types clearly', () => {
        const summary = summarizeContainers([
            { containerName: 'Tub' },
            { containerName: 'Tub' },
            { containerName: 'Styro box' },
        ]);
        expect(summary.mixed).toBeTrue();
        expect(summary.heading).toBe('Containers');
        expect(summary.breakdownText).toBe('2 Tub · 1 Styro box');
    });
});
