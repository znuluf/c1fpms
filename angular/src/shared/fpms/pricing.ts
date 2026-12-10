/**
 * Sale pricing (DEC-80), the same arithmetic as the server's SaleLine helpers, so a form shows the price the server will
 * check. The server stays the authority: it recomputes and warns when the agreed price differs.
 *
 * 1 Fixed (typed) · 2 Base-[grams] (DEC-210: the price at the base grams + the amount per gram above). Pricing by count and price tables were
 * removed in DEC-208.
 */
export const PRICE_METHODS = [
    { value: 1, label: 'Fixed price' },
    { value: 2, label: 'Base-[grams] price' },
];

const money = (v: number) => Math.round(v * 100) / 100;

export function num(v: any): number | null {
    return v === '' || v == null || isNaN(Number(v)) ? null : Number(v);
}

export function baseGramsPrice(base: number, baseGrams: number, stepPerG: number, abwG: number): number {
    return money(base + (Math.round(abwG * 100) / 100 - baseGrams) * stepPerG);
}

/** True when Base-[grams] pricing is selected and the ABW is below the base grams, which does not happen with real harvests (DEC-210). */
export function isBelowBaseGrams(t: any, abwG: number | null): boolean {
    if (Number(t?.priceMethod) !== 2) {
        return false;
    }
    const baseGrams = num(t.baseGrams);
    return baseGrams != null && abwG != null && Math.round(abwG * 100) / 100 < baseGrams;
}

/** The price the terms give, or null while a term is missing (and for Fixed, or an ABW below the base grams). */
export function referencePrice(t: any, abwG: number | null): number | null {
    if (t.priceMethod !== 2) {
        return null;
    }
    const base = num(t.basePricePerKg), baseGrams = num(t.baseGrams), step = num(t.stepPerG);
    if (base == null || baseGrams == null || step == null || abwG == null || Math.round(abwG * 100) / 100 < baseGrams) {
        return null;
    }
    return baseGramsPrice(base, baseGrams, step, abwG);
}

/** The fields to send for a method; the others are sent empty. */
export function pricingBody(t: any): any {
    const isBaseGrams = Number(t.priceMethod ?? 1) === 2;
    return {
        priceMethod: isBaseGrams ? 2 : 1,
        basePricePerKg: isBaseGrams ? num(t.basePricePerKg) : null,
        baseGrams: isBaseGrams ? num(t.baseGrams) : null,
        stepPerG: isBaseGrams ? num(t.stepPerG) : null,
        priceAbwG: isBaseGrams ? num(t.priceAbwG) : null,
    };
}

/** The ABW a Base-[grams] price uses: typed on the line, else the harvest's sampled ABW; to 0.01 g. */
export function usedAbw(t: any, harvestAbwG: number | null): number | null {
    const v = num(t.priceAbwG) ?? harvestAbwG ?? null;
    return v == null ? null : Math.round(Number(v) * 100) / 100;
}

/** How the price was worked out, as shown under the terms (DEC-85). Empty for Fixed. */
export function priceWorking(t: any, abwG: number | null): string {
    const php = (v: any) => '₱' + Number(v).toFixed(2);
    return t.priceMethod === 2 ? `${php(t.basePricePerKg)} + (${Number(abwG).toFixed(2)} − ${Number(t.baseGrams).toFixed(2)}) × ${php(t.stepPerG)}` : '';
}

/** True when the agreed price differs from the price the terms give by a centavo or more. */
export function priceOverridden(pricePerKg: any, reference: number | null): boolean {
    return reference !== null && pricePerKg !== null && pricePerKg !== '' && pricePerKg !== undefined && Math.abs(Number(pricePerKg) - reference) >= 0.01;
}

/**
 * The agreed base-gram terms of sale lines, once each (DEC-80, DEC-231), as printed on the dispatch receipt and the customer's
 * tally sheet: "₱380.00/kg at 20 g, + ₱5.00 per g above".
 */
export function agreedTerms(lines: { priceMethod?: number; basePricePerKg?: number | null; baseGrams?: number | null; stepPerG?: number | null }[] | null | undefined): string[] {
    const php = (n: number | null | undefined) => '₱' + Number(n ?? 0).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    const terms = (lines ?? [])
        .filter((l) => l.priceMethod === 2 && l.basePricePerKg != null)
        .map((l) => `${php(l.basePricePerKg)}/kg at ${Number(l.baseGrams)} g, + ${php(l.stepPerG)} per g above`);
    return Array.from(new Set(terms));
}
