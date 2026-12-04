/**
 * Sale pricing (DEC-80), the same arithmetic as the server's SaleLine helpers, so a form shows the price the server will
 * check. The server stays the authority: it recomputes and warns when the agreed price differs.
 *
 * 1 Fixed (typed) · 2 Base ABW (base price at a base ABW + step per gram). Pricing by count and price tables were
 * removed in DEC-208.
 */
export const PRICE_METHODS = [
    { value: 1, label: 'Fixed price' },
    { value: 2, label: 'Base ABW pricing' },
];

const money = (v: number) => Math.round(v * 100) / 100;

export function num(v: any): number | null {
    return v === '' || v == null || isNaN(Number(v)) ? null : Number(v);
}

export function baseAbwPrice(base: number, baseAbwG: number, stepPerG: number, abwG: number): number {
    return money(base + (Math.round(abwG * 100) / 100 - baseAbwG) * stepPerG);
}

/** True when Base ABW pricing is selected and the effective ABW is below the base ABW (C-09: Fixed price required below base). */
export function isBelowBaseAbw(t: any, abwG: number | null): boolean {
    if (Number(t?.priceMethod) !== 2) {
        return false;
    }
    const baseAbw = num(t.baseAbwG);
    return baseAbw != null && abwG != null && Math.round(abwG * 100) / 100 < baseAbw;
}

/** The price the terms give, or null while a term is missing (and for Fixed, or an ABW below the base ABW). */
export function referencePrice(t: any, abwG: number | null): number | null {
    if (t.priceMethod !== 2) {
        return null;
    }
    const base = num(t.basePricePerKg), baseAbw = num(t.baseAbwG), step = num(t.stepPerG);
    if (base == null || baseAbw == null || step == null || abwG == null || Math.round(abwG * 100) / 100 < baseAbw) {
        return null;
    }
    return baseAbwPrice(base, baseAbw, step, abwG);
}

/** The fields to send for a method; the others are sent empty. */
export function pricingBody(t: any): any {
    const isBaseAbw = Number(t.priceMethod ?? 1) === 2;
    return {
        priceMethod: isBaseAbw ? 2 : 1,
        basePricePerKg: isBaseAbw ? num(t.basePricePerKg) : null,
        baseAbwG: isBaseAbw ? num(t.baseAbwG) : null,
        stepPerG: isBaseAbw ? num(t.stepPerG) : null,
        priceAbwG: isBaseAbw ? num(t.priceAbwG) : null,
    };
}

/** The ABW a Base ABW price uses: typed on the line, else the harvest's sampled ABW; to 0.01 g. */
export function usedAbw(t: any, harvestAbwG: number | null): number | null {
    const v = num(t.priceAbwG) ?? harvestAbwG ?? null;
    return v == null ? null : Math.round(Number(v) * 100) / 100;
}

/** How the price was worked out, as shown under the terms (DEC-85). Empty for Fixed. */
export function priceWorking(t: any, abwG: number | null): string {
    const php = (v: any) => '₱' + Number(v).toFixed(2);
    return t.priceMethod === 2 ? `${php(t.basePricePerKg)} + (${Number(abwG).toFixed(2)} − ${Number(t.baseAbwG).toFixed(2)}) × ${php(t.stepPerG)}` : '';
}

/** True when the agreed price differs from the price the terms give by a centavo or more. */
export function priceOverridden(pricePerKg: any, reference: number | null): boolean {
    return reference !== null && pricePerKg !== null && pricePerKg !== '' && pricePerKg !== undefined && Math.abs(Number(pricePerKg) - reference) >= 0.01;
}
