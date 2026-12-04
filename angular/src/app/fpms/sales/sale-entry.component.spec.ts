import { saleLineErrorFields } from './sale-entry.component';

describe('saleLineErrorFields', () => {
    it('accepts a complete line and reports every missing or invalid field', () => {
        expect(saleLineErrorFields({ harvestId: 'harvest-1', kg: 12.5, pricePerKg: 80 })).toEqual([]);
        expect(saleLineErrorFields({ harvestId: '', kg: 0, pricePerKg: -1 })).toEqual([
            'harvest',
            'kg',
            'price',
        ]);
    });

    it('rejects non-numeric and blank amounts instead of treating them as valid sale lines', () => {
        expect(saleLineErrorFields({ harvestId: 'harvest-1', kg: 'not a number', pricePerKg: '' })).toEqual([
            'kg',
            'price',
        ]);
    });
});
