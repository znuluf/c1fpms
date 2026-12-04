/**
 * DEC-195: the unit a farm enters and reads harvest weights in. Weights are always stored in kg;
 * this only changes what the person types and sees. Container weights and prices per kg stay in kg.
 */
export type WeightUnit = 'kg' | 't';

export class HarvestWeight {
    /** The farm's unit, from the session (1 = kg, 2 = tonnes). */
    static unit: WeightUnit = 'kg';

    static setUnit(value?: number): void {
        HarvestWeight.unit = value === 2 ? 't' : 'kg';
    }

    /** Kg to the given unit. */
    static from(kg: number | null | undefined, unit: WeightUnit = HarvestWeight.unit): number | null {
        if (kg === null || kg === undefined || isNaN(Number(kg))) {
            return null;
        }
        return unit === 't' ? Number(kg) / 1000 : Number(kg);
    }

    /** A value in the given unit to kg, rounded to grams. */
    static toKg(value: number | null | undefined, unit: WeightUnit = HarvestWeight.unit): number | null {
        if (value === null || value === undefined || (value as any) === '' || isNaN(Number(value))) {
            return null;
        }
        const kg = unit === 't' ? Number(value) * 1000 : Number(value);
        return Math.round(kg * 1000) / 1000;
    }

    /** "1,234.5 kg" or "1.235 t". */
    static format(kg: number | null | undefined, unit: WeightUnit = HarvestWeight.unit): string {
        const v = HarvestWeight.from(kg, unit);
        if (v === null) {
            return '—';
        }
        const decimals = unit === 't' ? 3 : 1;
        return v.toLocaleString('en-PH', { minimumFractionDigits: 0, maximumFractionDigits: decimals }) + ' ' + unit;
    }
}
