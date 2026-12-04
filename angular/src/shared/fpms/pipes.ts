import { HarvestWeight } from './harvest-weight';
import { Pipe, PipeTransform } from '@angular/core';
import { FarmTime } from './farm-time';

@Pipe({ name: 'farmDateTime', standalone: true })
export class FarmDateTimePipe implements PipeTransform {
    /** An ISO string, a Date, or epoch milliseconds (the outbox stores when an entry was kept as a number). */
    transform(value?: string | number | Date | null): string {
        return FarmTime.dateTime(typeof value === 'number' ? new Date(value) : (value ?? undefined));
    }
}

@Pipe({ name: 'farmDate', standalone: true })
export class FarmDatePipe implements PipeTransform {
    transform(value?: string): string {
        return FarmTime.date(value);
    }
}

/** The time of day of a UTC instant, in farm time: {{ x.createdAtUtc | farmTime }} (DEC-122). */
@Pipe({ name: 'farmTime', standalone: true })
export class FarmTimePipe implements PipeTransform {
    transform(value?: string): string {
        return FarmTime.time(value);
    }
}

@Pipe({ name: 'farmDayOf', standalone: true })
export class FarmDayOfPipe implements PipeTransform {
    transform(value?: string): string {
        return FarmTime.localDateOf(value);
    }
}

/** Looks up an enum label: {{ status | label: BatchStatuses }} */
@Pipe({ name: 'label', standalone: true })
export class LabelPipe implements PipeTransform {
    transform(value: number | null | undefined, map: Record<number, string>): string {
        if (value === null || value === undefined) {
            return '';
        }
        return map[value] ?? String(value);
    }
}

/**
 * Number with fixed decimals and thousands separators; "—" when empty. With trim, trailing zeros are dropped
 * (24.500 reads 24.5): for a figure on its own, never in a column of figures, which keep one width.
 */
@Pipe({ name: 'num', standalone: true })
export class NumPipe implements PipeTransform {
    transform(value: number | null | undefined, decimals = 2, trim = false): string {
        if (value === null || value === undefined || isNaN(Number(value))) {
            return '—';
        }
        return Number(value).toLocaleString('en-PH', { minimumFractionDigits: trim ? 0 : decimals, maximumFractionDigits: decimals });
    }
}

@Pipe({ name: 'php', standalone: true })
export class PhpPipe implements PipeTransform {
    transform(value: number | null | undefined): string {
        if (value === null || value === undefined) {
            return '—';
        }
        return '₱' + Number(value).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    }
}

/** DEC-195: a harvest weight held in kg, shown in the farm's unit with the unit ("1.2 t" or "1,200 kg"). */
@Pipe({ name: 'harvestWeight', standalone: true })
export class HarvestWeightPipe implements PipeTransform {
    /** With bare, the number alone, at a fixed width for a column whose title names the unit. */
    transform(kg: number | null | undefined, bare = false): string {
        if (!bare) {
            return HarvestWeight.format(kg);
        }
        const v = HarvestWeight.from(kg);
        const decimals = HarvestWeight.unit === 't' ? 3 : 2;
        return v === null ? '—' : v.toLocaleString('en-PH', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
    }
}

export const FPMS_PIPES = [FarmDateTimePipe, FarmDatePipe, FarmTimePipe, FarmDayOfPipe, LabelPipe, NumPipe, PhpPipe, HarvestWeightPipe];
