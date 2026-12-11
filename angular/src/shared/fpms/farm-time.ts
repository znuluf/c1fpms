import moment from 'moment-timezone';

/** Farm time zone (D-10). Timestamps from the API are UTC; display and day boundaries use the farm zone. */
export class FarmTime {
    static zone = 'Asia/Manila';

    /** Display settings from the farm profile (spec Section 2, DEC-42): Month first (default) or Day first; 12- or 24-hour. */
    static dayFirst = false;
    static use24Hour = false;

    static setZone(zone?: string): void {
        if (zone && moment.tz.zone(zone)) {
            FarmTime.zone = zone;
        }
    }

    static setDisplay(dateOrder?: number, use24Hour?: boolean): void {
        FarmTime.dayFirst = dateOrder === 2;
        FarmTime.use24Hour = !!use24Hour;
    }

    /** Display format for a calendar date: "Oct 22, 2026" or "22 Oct 2026". */
    static get dateFormat(): string {
        return FarmTime.dayFirst ? 'D MMM YYYY' : 'MMM D, YYYY';
    }

    static get timeFormat(): string {
        return FarmTime.use24Hour ? 'HH:mm' : 'h:mm A';
    }

    /** UTC ISO string → farm-time date and time for display, e.g. "Oct 22, 2026 2:30 PM". */
    static dateTime(value?: string | Date): string {
        if (!value) {
            return '';
        }
        return moment.utc(value).tz(FarmTime.zone).format(`${FarmTime.dateFormat} ${FarmTime.timeFormat}`);
    }

    /**
     * A calendar date ("YYYY-MM-DD", from a DateOnly) is shown as it is, without shifting the day. An instant
     * (a UTC timestamp with a time part, such as observedAtUtc) is shown as its date in the farm zone, so an
     * entry made at 7:02 AM on Dec 1 in Manila (Nov 30, 23:02 UTC) reads Dec 1, matching its farm time.
     */
    static date(value?: string): string {
        if (!value) {
            return '';
        }
        const text = String(value);
        if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(text)) {
            return FarmTime.localDateOf(text);
        }
        const day = moment(text.substring(0, 10), 'YYYY-MM-DD', true);
        return day.isValid() ? day.format(FarmTime.dateFormat) : text;
    }

    /** The time of day of an instant in the farm zone, in the farm's 12- or 24-hour style. */
    static time(value?: string): string {
        if (!value) {
            return '';
        }
        return moment.utc(value).tz(FarmTime.zone).format(FarmTime.timeFormat);
    }

    /** The farm-zone calendar date of an instant as yyyy-MM-dd (for comparing and sorting, not for display). */
    static isoDateOf(value?: string): string {
        if (!value) {
            return '';
        }
        return moment.utc(value).tz(FarmTime.zone).format('YYYY-MM-DD');
    }

    static localDateOf(value?: string): string {
        if (!value) {
            return '';
        }
        return moment.utc(value).tz(FarmTime.zone).format(FarmTime.dateFormat);
    }

    /** Today's date in the farm zone, written out for the header: "Tuesday, Nov 3, 2026" (follows the farm's date order). */
    static longDateNow(): string {
        return moment().tz(FarmTime.zone).format(`dddd, ${FarmTime.dateFormat}`);
    }

    /** The time now in the farm zone, in the farm's 12- or 24-hour style. */
    static timeNow(): string {
        return moment().tz(FarmTime.zone).format(FarmTime.timeFormat);
    }

    /** The time now in the farm zone as 24-hour "HH:mm", for comparing with schedule times. */
    static timeNow24(): string {
        return moment().tz(FarmTime.zone).format('HH:mm');
    }

    static today(): string {
        return moment().tz(FarmTime.zone).format('YYYY-MM-DD');
    }

    /** Value for <input type="datetime-local"> from a UTC instant (farm time). */
    static toLocalInput(value?: string | Date): string {
        return moment.utc(value ?? new Date()).tz(FarmTime.zone).format('YYYY-MM-DDTHH:mm');
    }

    /** <input type="datetime-local"> value (farm time) → UTC ISO string for the API. */
    static fromLocalInput(value: string): string {
        return moment.tz(value, 'YYYY-MM-DDTHH:mm', FarmTime.zone).toISOString();
    }

    /** Current farm-local time for <input type="datetime-local">. */
    static nowInput(): string {
        return moment().tz(FarmTime.zone).format('YYYY-MM-DDTHH:mm');
    }

    static addMonths(date: string, months: number): string {
        return moment(date, 'YYYY-MM-DD').add(months, 'months').format('YYYY-MM-DD');
    }

    /** A datetime-local value moved by some hours (DEC-187: the earliest packed time before an arrival). */
    static addHoursInput(dateTime: string, hours: number): string {
        return moment(dateTime, 'YYYY-MM-DDTHH:mm').add(hours, 'hours').format('YYYY-MM-DDTHH:mm');
    }

    static addDays(date: string, days: number): string {
        return moment(date, 'YYYY-MM-DD').add(days, 'days').format('YYYY-MM-DD');
    }
}

export function newGuid(): string {
    const c = (globalThis as any).crypto;
    if (c?.randomUUID) {
        return c.randomUUID();
    }
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (ch) => {
        const r = (Math.random() * 16) | 0;
        return (ch === 'x' ? r : (r & 0x3) | 0x8).toString(16);
    });
}

export const EMPTY_GUID = '00000000-0000-0000-0000-000000000000';
