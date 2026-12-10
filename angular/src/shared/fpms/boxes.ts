/**
 * Boxes handed over on a sale (DEC-228): groups of boxes of one container, each with how many and the kg in them. The kg sold
 * comes from the sale lines; these helpers work the boxes out from it and say whether they hold the same kg.
 */
export interface BoxGroup {
    containerTypeId: string;
    count: number | null;
    kg: number | null;
    /** True while the kg is worked out by the form (count × the box's usual kg); typing a kg makes it the person's own. */
    auto?: boolean;
    /** True while the group is the form's own packing of the kg sold; it then follows the kg sold. Any edit clears it. */
    packed?: boolean;
}

/** The form's id for a plain box with no type set up: sent as no container, recorded as "Box" (no setup needed). */
export const PLAIN_BOX_ID = 'plain-box';

export interface BoxCheck {
    /** none: no complete group yet; match: the boxes hold the kg sold; short or over: they hold less or more. */
    state: 'none' | 'match' | 'short' | 'over';
    count: number;
    kg: number;
    /** Kg sold minus kg in boxes, positive when some is not in a box. */
    diffKg: number;
}

const round3 = (n: number): number => Math.round(n * 1000) / 1000;

/**
 * The groups for packing the kg sold into boxes of `perBoxKg`: the full boxes, then one part-full box for what is left.
 * 503 kg in 10 kg boxes gives 50 boxes of 500 kg and 1 box of 3 kg. Without a usual kg it is one group holding all of it,
 * with the count left to type.
 */
export function fillBoxes(soldKg: number, containerTypeId: string, perBoxKg: number | null | undefined): BoxGroup[] {
    const kg = round3(Number(soldKg) || 0);
    if (kg <= 0) {
        return [];
    }
    const each = Number(perBoxKg) || 0;
    if (each <= 0) {
        return [{ containerTypeId, count: null, kg, auto: true, packed: true }];
    }
    // A hair under a whole box (floating point) still counts as full: 30 kg in 10 kg boxes is 3 boxes, not 2 and 9.999.
    const full = Math.floor(kg / each + 1e-9);
    const rest = round3(kg - full * each);
    const groups: BoxGroup[] = [];
    if (full > 0) {
        groups.push({ containerTypeId, count: full, kg: round3(full * each), auto: true, packed: true });
    }
    if (rest > 0) {
        groups.push({ containerTypeId, count: 1, kg: rest, auto: true, packed: true });
    }
    return groups;
}

/** A group with a box, a whole count of at least one and a kg above zero. */
export function boxGroupComplete(g: BoxGroup): boolean {
    const count = Number(g.count);
    return !!g.containerTypeId && Number.isInteger(count) && count >= 1 && Number(g.kg) > 0;
}

/** The kg in the complete groups, to the gram: a sale in boxes sells this kg (DEC-234). */
export function boxesKg(groups: BoxGroup[] | null | undefined): number {
    return round3((groups ?? []).filter(boxGroupComplete).reduce((s, g) => s + Number(g.kg), 0));
}

/** How many boxes, the kg in them, and whether that is the kg sold (to the gram). */
export function checkBoxes(groups: BoxGroup[], soldKg: number): BoxCheck {
    const complete = (groups ?? []).filter(boxGroupComplete);
    const count = complete.reduce((s, g) => s + Number(g.count), 0);
    const kg = round3(complete.reduce((s, g) => s + Number(g.kg), 0));
    const diffKg = round3((Number(soldKg) || 0) - kg);
    if (!complete.length) {
        return { state: 'none', count, kg, diffKg };
    }
    return { state: Math.abs(diffKg) < 0.001 ? 'match' : diffKg > 0 ? 'short' : 'over', count, kg, diffKg };
}

/**
 * A sale's box groups as numbered boxes for the customer's box tally: 1, 2, 3 and so on in group order, each box its group's kg
 * shared out evenly to the gram, any rounding put on the group's last box so the group still adds up.
 */
export function numberBoxes(groups: { rowNo: number; containerName: string; count: number; kg: number }[] | null | undefined): { crateNo: number; kg: number; containerName: string }[] {
    const out: { crateNo: number; kg: number; containerName: string }[] = [];
    for (const g of [...(groups ?? [])].sort((a, b) => a.rowNo - b.rowNo)) {
        const count = Math.max(0, Math.floor(Number(g.count) || 0));
        if (!count) {
            continue;
        }
        const grams = Math.round(Number(g.kg) * 1000);
        const each = Math.floor(grams / count / 10) * 10; // whole hundredths of a kg, as the tally prints them
        for (let i = 0; i < count; i++) {
            const g10 = i === count - 1 ? grams - each * (count - 1) : each;
            out.push({ crateNo: out.length + 1, kg: g10 / 1000, containerName: g.containerName });
        }
    }
    return out;
}
