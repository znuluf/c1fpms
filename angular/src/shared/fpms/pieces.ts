/**
 * DEC-140, DEC-191: the shrimp in a harvest estimated from its weight and ABW, as the server counts them
 * (IndicatorCalculator.HarvestedPieces): kg × 1,000 ÷ ABW. A real count is not applied here; the screen shows it
 * beside the estimate. Null until there is enough to work from.
 */
export function estimatedPieces(totalKg: number, abwG: number): number | null {
    const total = Number(totalKg) || 0;
    const abw = Number(abwG) || 0;
    if (total <= 0 || abw <= 0) {
        return null;
    }
    return Math.round((total * 1000) / abw);
}
