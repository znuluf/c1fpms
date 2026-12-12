// Enum values match the C# enums (Capstone-Planning.md Section 5 choice lists).
import { FarmTime } from './farm-time';

export interface Option {
    value: number;
    label: string;
}

function opts(map: Record<number, string>): Option[] {
    return Object.keys(map).map((k) => ({ value: Number(k), label: map[Number(k)] }));
}


export const ConstructionTypes = { 1: 'Earthen', 2: 'Concrete', 3: 'HDPE-lined' };
export const FarmingSystems = { 1: 'Extensive', 2: 'Semi-intensive', 3: 'Intensive', 4: 'Super-intensive' };
export const PondManualStatuses = { 1: 'Active', 2: 'Under maintenance', 3: 'Inactive' };
export const PondDisplayStatuses = { 1: 'Available', 2: 'Under preparation', 7: 'Prepared', 3: 'In production', 4: 'Post-harvest', 5: 'Under maintenance', 6: 'Inactive', 8: 'Archived' };
export const PondChangeTypes = { 1: 'Created', 2: 'Status change', 3: 'Infrastructure modification', 4: 'Preparation change', 5: 'Archived', 6: 'Restored' };
export const AccreditationStatuses = { 1: 'Accredited', 2: 'Pending', 3: 'Not accredited', 4: 'Unknown' };
/** What a kept document is (DEC-162). */
export const DocumentKinds = {
    1: 'Shrimp fry source certificate (SFSC)',
    2: 'BFAR accreditation',
    3: 'Health or lab certificate',
    4: 'Transport permit',
    5: 'Invoice or receipt',
    6: 'Other',
    7: 'Permit or license copy',
    8: 'Copy of the license or certificate',
};
/** The farm's sign-in roles. */
export const FARM_ROLES = [
    { value: 'FarmOwner', label: 'Farm Owner' },
    { value: 'FarmTechnician', label: 'Farm Technician' },
];
/** Personnel profiles (DEC-244). */
export const Sexes = { 1: 'Male', 2: 'Female', 3: 'Prefer not to say' };
export const PersonStatuses = { 1: 'Active', 2: 'Left' };
export const EducationLevels = {
    1: 'No formal schooling',
    2: 'Elementary',
    3: 'High school',
    4: 'Senior high school',
    5: 'Vocational (TESDA)',
    6: 'College',
    7: 'Post-graduate',
};
export const CertificateTypes = { 1: 'Health certificate', 2: 'Other', 3: 'BFAR accreditation' };
export const CustomerTypes = { 1: 'Individual', 2: 'Company' };
/** The two stocks (DEC-189): what the shrimp eat, and what goes into the pond. Anything finer is the item's type. */
export const InventoryCategories = { 1: 'Feed Stocks', 2: 'Pond Stocks' };
export const INVENTORY_CATEGORY_ORDER = [1, 2];
/** The category tabs on Inventory (DEC-189). */
export const InventoryCategoryGroups: Record<number, string> = { 1: 'Feed Stocks', 2: 'Pond Stocks' };
/** What belongs in each stock, shown when choosing one. */
export const InventoryCategoryHints: Record<number, string> = {
    1: 'Shrimp feed, used on the feeding sheet: starter, grower, finisher, medicated feeds.',
    2: 'Everything applied to the pond or water, used through Pond application: lime, probiotics, disinfectants, minerals, supplements, medicines.',
};
export const MovementTypes = { 1: 'Receipt', 2: 'Usage', 3: 'Adjustment' };
export const CycleStatuses = { 2: 'Active', 4: 'Closed' };
export const BatchStatuses = { 2: 'Stocked', 3: 'Harvested', 4: 'Harvested', 5: 'Closed' };
/** 2 (In transit) was removed: an order is received, rejected or cancelled (DEC-180). */
export const FryDeliveryStatuses = { 1: 'Ordered', 3: 'Received', 4: 'Rejected', 5: 'Cancelled' };
/** 1, 3 and 8 remain only on historical rows (pond preparation moved to the pond, feeding to numbered feeding sessions, post-production removed). */
export const LogTypes = {
    1: 'Pond preparation (historical)',
    2: 'Pre-stocking water quality',
    3: 'Feeding (historical)',
    4: 'Water quality',
    5: 'Growth sampling',
    6: 'Pond application',
    7: 'Mortality',
    8: 'Post-production (historical)',
    9: 'General note',
    10: 'Pond activity',
};
/**
 * The name of a log's time, by what was done (DEC-172). The stored field stays observedAt; the words follow the act:
 * a reading is tested, a sample is sampled, a product is applied, an activity is done, a loss or a note is observed.
 */
export const LogTimeLabels: Record<number, string> = {
    1: 'Done at',
    2: 'Tested at',
    3: 'Fed at',
    4: 'Tested at',
    5: 'Sampled at',
    6: 'Applied at',
    7: 'Observed at',
    8: 'Done at',
    9: 'Observed at',
    10: 'Done at',
};
/** The time label for a log type; "Date and time" before a type is chosen. */
export function logTimeLabel(logType: number | null | undefined): string {
    return (logType && LogTimeLabels[logType]) || 'Date and time';
}
/** Log types that can be added from Operations (Ref 6.2–6.5). Feeding is recorded as numbered feeding sessions (DEC-61). */
export const NewLogTypes = [4, 5, 6, 7, 10, 9];
export const LogTypeNames: Record<string, number> = {
    PondPreparation: 1,
    PreStockingWaterQuality: 2,
    Feeding: 3,
    WaterQuality: 4,
    GrowthSampling: 5,
    ChemicalApplication: 6,
    Mortality: 7,
    PostProduction: 8,
    GeneralNote: 9,
    PondActivity: 10,
};
export const FeedingMethods = { 1: 'Broadcast', 2: 'Tray', 3: 'Auto-feeder', 4: 'Other' };
/** Feedings are numbered in the day's order (DEC-61); 1 and 2 were AM and PM before. */
export const FeedingSessions = { 1: 'Feeding 1', 2: 'Feeding 2', 3: 'Feeding 3', 4: 'Feeding 4', 5: 'Feeding 5', 6: 'Feeding 6', 7: 'Feeding 7', 8: 'Feeding 8' };
export const FeedingStatuses = { 1: 'Fed', 2: 'Not fed' };
/** The feeding's tray reading (DEC-184). Consumed (2) is only on older entries and means the same as Cleared. */
export const FeedingTrayStatuses: Record<number, string> = { 0: 'Not checked', 1: 'Cleared', 2: 'Cleared', 3: 'Feed left' };
export const DensityFlags = { 1: 'Within range', 2: 'Below range', 3: 'Above range' };
/** Why PL of a delivery were not stocked (DEC-63). Finish stocking records Not stocked with a typed reason (DEC-259); 1 to 4 are kept for older records. */
export const ShortfallReasons = { 1: 'Dead on arrival', 2: 'Discarded', 3: 'Returned', 4: 'Count difference', 5: 'Not stocked' };
export const CycleOutcomes = { 1: 'Completed', 2: 'Failed cycle' };
export const MortalityCauses = { 1: 'Disease', 4: 'Water quality', 7: 'Other' };
export const ReadingSides = { 1: 'Low', 2: 'High' };
export const PostProductionActivities = { 1: 'Black soil removal', 2: 'Sun drying', 3: 'Equipment maintenance', 4: 'Other' };
/** Work on the pond during culture (DEC-91), stored with the same activity numbers as post-production. */
export const PondActivities: Record<number, string> = { 5: 'Water exchange', 6: 'Aeration', 7: 'Pond cleaning', 4: 'Other' };
export const HarvestTypes = { 1: 'Partial', 2: 'Final', 3: 'Emergency' };
/** Why an Emergency harvest was made (DEC-140). */
export const EmergencyReasons = { 1: 'Disease concern', 2: 'Poor water conditions', 3: 'Weather', 4: 'Market opportunity', 5: 'Other' };
/** A harvest's sale status (DEC-85 step 5, DEC-158). */
export const HarvestSaleStatuses = { 1: 'Unsold', 2: 'Partly sold', 3: 'Sold' };
export const DisposalReasons = { 1: 'Staff or home use', 2: 'Given away', 3: 'Spoiled or lost', 4: 'Other' };
export const PaymentStatuses = { 1: 'Unpaid', 2: 'Partial', 3: 'Paid' };
export const ExpiryStatuses = { 0: 'No expiry', 1: 'Active', 2: 'Expiring soon', 3: 'Expired' };
export const NotificationTypes = { 1: 'Document expiring', 2: 'Document expired', 3: 'Water quality', 4: 'Low stock', 5: 'Negative stock', 6: 'High mortality' };
export const VerificationMethods = { 1: 'Second Farm Owner', 2: 'Pre-agreed security question' };

export const Options = {

    construction: opts(ConstructionTypes),
    farmingSystem: opts(FarmingSystems),
    pondManualStatus: opts(PondManualStatuses),
    pondChangeType: opts(PondChangeTypes),
    accreditation: opts(AccreditationStatuses),
    certificateType: opts(CertificateTypes),
    customerType: opts(CustomerTypes),
    inventoryCategory: [1, 2].map((v) => ({ value: v, label: (InventoryCategories as Record<number, string>)[v] })),
    cycleStatus: opts(CycleStatuses),
    // 4 (legacy Failed) is shown as Harvested and filtered with it, so it is not a choice of its own.
    batchStatus: opts(BatchStatuses).filter((o) => o.value !== 4),
    fryDeliveryStatus: opts(FryDeliveryStatuses),
    logType: opts(LogTypes),
    newLogType: opts(LogTypes).filter((o) => NewLogTypes.includes(o.value)),
    feedingSession: opts(FeedingSessions),
    feedingTrayStatus: opts(FeedingTrayStatuses),
    mortalityCause: opts(MortalityCauses),
    harvestType: opts(HarvestTypes),
    emergencyReason: opts(EmergencyReasons),
    disposalReason: opts(DisposalReasons),
    shortfallReason: opts(ShortfallReasons),
    cycleOutcome: opts(CycleOutcomes),
    paymentStatus: opts(PaymentStatuses),
    verification: opts(VerificationMethods),
    sex: opts(Sexes),
    educationLevel: [2, 3, 4, 5, 6, 7, 1].map((v) => ({ value: v, label: (EducationLevels as Record<number, string>)[v] })),
};

export const InventoryUnits = ['kg', 'g', 'L', 'mL', 'pcs'];

/** Badge tone for a status label: text and color together (UI brief: never color alone). */
export function toneFor(label: string): string {
    switch (label) {
        case 'Available':
        case 'Active':
        case 'Approved':
        case 'Valid':
        case 'Paid':
        case 'Accredited':
        case 'Income':
            return 'success';
        // Normal steps of a crop (under preparation, post-harvest, harvested) are info, not warnings: gold is kept for what needs a look.
        case 'Stocked':
        case 'In production':
        case 'Prepared':
        case 'Received':
        case 'No expiry':
        case 'Under preparation':
        case 'Post-harvest':
        case 'Harvested':
            return 'info';
        case 'Planned':
        case 'Ordered':
        case 'Pending':
        case 'Partial':
        case 'Expiring soon':
        case 'Low':
        case 'Reconcile':
        case 'Under maintenance':
            return 'warning';
        case 'Failed':
        case 'Expired':
        case 'Rejected':
        case 'Unpaid':
        case 'Negative':
        case 'Not accredited':
        case 'Expense':
            return 'danger';
        default:
            return 'secondary';
    }
}

/**
 * Farming system vs construction (pond type), same rule as PondSystemRules on the server (DEC-65).
 * Unusual combinations are flagged, never rejected. Construction: 1 Earthen, 2 Concrete, 3 HDPE-lined.
 * Farming system: 1 Extensive, 2 Semi-intensive, 3 Intensive.
 */
export function pondSystemWarning(construction: number, system: number): string | null {
    if (system === 1 && (construction === 2 || construction === 3)) {
        return 'Extensive culture relies on natural food from an earthen pond bottom; a concrete or HDPE-lined pond is unusual for this system.';
    }
    return null;
}

/**
 * The cycle a batch belongs to, from its code ("2026-09-SNA-01" from "2026-09-SNA-01-B"). A batch is shown as its pond and
 * cycle (DEC-252), "EP-01 · 2026-09-SNA-01", not "Batch B"; a code from before the cycle codes is shown whole.
 */
export function batchCycle(code: string | null | undefined): string {
    const m = /^(.+)-[A-Z]{1,2}$/.exec(code ?? '');
    return m ? m[1] : (code ?? '');
}

/** "EP-01 · 2026-09-SNA-01": a batch as people say it, its pond and cycle (DEC-252). */
export function batchName(pondCode: string | null | undefined, cycleOrBatchCode: string | null | undefined): string {
    return [pondCode, batchCycle(cycleOrBatchCode)].filter((x) => !!x).join(' · ');
}

/** Names as one phrase (DEC-127): "Tomas", "Tomas and Jun", "Tomas, Jun and Ana"; empty for none. */
export function joinNames(names: string[]): string {
    const list = names.filter((n) => !!n);
    return list.length < 2 ? (list[0] ?? '') : `${list.slice(0, -1).join(', ')} and ${list[list.length - 1]}`;
}

/** Kg in a sentence or a message: thousands grouped, up to 3 decimals, no trailing zeros ("2,846.5"). Columns use the num pipe. */
export function kgText(kg: number | string | null | undefined): string {
    const n = Number(kg);
    return kg === null || kg === undefined || kg === '' || isNaN(n) ? '—' : n.toLocaleString('en-PH', { maximumFractionDigits: 3 });
}

/** A Base-[grams] price as one line (DEC-210): "Base-15 · ₱280.00/kg · +₱10.00/g · Processor". */
export function priceTermsLabel(t: any): string {
    if (!t || t.baseGrams == null || t.baseGrams === '') {
        return 'Base price';
    }
    const php = (v: any) => '₱' + Number(v ?? 0).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    return `Base-${Number(t.baseGrams)} · ${php(t.basePricePerKg)}/kg · +${php(t.stepPerG)}/g${t.name ? ' · ' + t.name : ''}`;
}

/**
 * DEC-271: a fry delivery as one line where it is picked or mentioned, after its farm reference (shown as a chip):
 * "Sep 13, 2026 5:30 AM · receipt SNA-DR-0912". The reference already starts with the hatchery's code; a delivery without
 * one (an order, or an older record) starts with the code instead. The hatchery's full name stays on the delivery's own page.
 */
export function fryDeliveryText(d: {
    reference?: string | null;
    hatcheryShortCode?: string | null;
    receivedAtUtc?: string | null;
    deliveryDate?: string | null;
    fryReceiptNo?: string | null;
}): string {
    return fryDeliveryParts(d).join(' · ');
}

/** The parts of {@link fryDeliveryText}, for a template that keeps each one on a line of its own when the text wraps. */
export function fryDeliveryParts(d: {
    reference?: string | null;
    hatcheryShortCode?: string | null;
    receivedAtUtc?: string | null;
    deliveryDate?: string | null;
    fryReceiptNo?: string | null;
}): string[] {
    const when = d.receivedAtUtc ? FarmTime.dateTime(d.receivedAtUtc) : d.deliveryDate ? FarmTime.date(d.deliveryDate) : '';
    return [d.reference ? '' : d.hatcheryShortCode, when, d.fryReceiptNo ? 'receipt ' + d.fryReceiptNo : ''].filter((x): x is string => !!x);
}

