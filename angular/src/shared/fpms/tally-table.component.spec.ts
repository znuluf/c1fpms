import { TallyTableComponent } from './tally-table.component';

describe('TallyTableComponent (DEC-235)', () => {
    it('totals the harvest kg and the customer kg, the customer kg falling back to the harvest kg', () => {
        const t = new TallyTableComponent();
        t.rows = [
            { crateNo: 1, kg: 20 },
            { crateNo: 2, kg: 19.6, customerKg: 19 },
            { crateNo: 3, kg: 12.4, customerKg: null },
        ];
        expect(t.total(false)).toBe(52);
        expect(t.total(true)).toBe(51.4);
    });

    it('shows a difference only where the customer kg differs from the harvest kg', () => {
        const t = new TallyTableComponent();
        expect(t.differs({ crateNo: 1, kg: 20, customerKg: 20 })).toBe(0);
        expect(t.differs({ crateNo: 1, kg: 20, customerKg: null })).toBe(0);
        expect(t.differs({ crateNo: 1, kg: 19.6, customerKg: 19 })).toBe(-0.6);
        expect(t.differs({ crateNo: 1, kg: 12, customerKg: 12.25 })).toBe(0.25);
    });

    it('counts the containers on a sale', () => {
        const t = new TallyTableComponent();
        t.rows = [{ crateNo: 1, kg: 20, saleId: 's1' }, { crateNo: 2, kg: 20 }];
        expect(t.onSale()).toBe(1);
    });

    it('names the number column after one kind of container and adds a Container column when kinds are mixed (DEC-278)', () => {
        const t = new TallyTableComponent();
        t.rows = [{ crateNo: 1, kg: 20 }, { crateNo: 2, kg: 20 }];
        expect(t.numberHeading()).toBe('Container no.');
        expect(t.named()).toBeFalse();

        t.rows = [{ crateNo: 1, kg: 20, containerName: 'Tub' }, { crateNo: 2, kg: 20, containerName: 'Tub' }];
        expect(t.numberHeading()).toBe('Tub no.');
        expect(t.named()).toBeFalse();

        t.rows = [{ crateNo: 1, kg: 20, containerName: 'Banyera' }, { crateNo: 2, kg: 8, containerName: 'Tub' }];
        expect(t.numberHeading()).toBe('Container no.');
        expect(t.named()).toBeTrue();
    });
});
