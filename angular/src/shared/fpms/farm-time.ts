import moment from 'moment-timezone';
import { appLocale } from './locale-format';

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
        const local = moment.utc(value).tz(FarmTime.zone);
        if (!local.isValid()) {
            return local.format(`${FarmTime.dateFormat} ${FarmTime.timeFormat}`);
        }
        const date = local.toDate();
        const formattedDate = FarmTime.formatIntlDate(date, FarmTime.zone, true);
        const time = FarmTime.formatIntlTime(date, FarmTime.zone);
        return `${formattedDate} ${time}`;
    }

    /** Date-only value ("YYYY-MM-DD" or ISO) → display date, without shifting the day. */
    static date(value?: string): string {
        if (!value) {
            return '';
        }
        const day = moment(String(value).substring(0, 10), 'YYYY-MM-DD', true);
        return day.isValid()
            ? FarmTime.formatIntlDate(new Date(Date.UTC(day.year(), day.month(), day.date())), 'UTC', true)
            : String(value);
    }

    /** Short, locale-aware date for calendar labels, respecting the farm's date-order setting. */
    static shortDate(value?: string): string {
        if (!value) {
            return '';
        }
        const raw = String(value).substring(0, 10);
        const day = moment(raw, 'YYYY-MM-DD', true);
        if (!day.isValid()) {
            return String(value);
        }
        const date = new Date(Date.UTC(day.year(), day.month(), day.date()));
        return FarmTime.formatIntlDate(date, 'UTC', false);
    }

    /** Locale-aware narrow weekday for compact calendar headers. */
    static weekdayNarrow(value: string): string {
        const day = moment(String(value).substring(0, 10), 'YYYY-MM-DD', true);
        if (!day.isValid()) {
            return '';
        }
        return new Intl.DateTimeFormat(appLocale(), { weekday: 'narrow', timeZone: 'UTC' }).format(
            new Date(Date.UTC(day.year(), day.month(), day.date()))
        );
    }

    /** Locale-aware short weekday for compact log descriptions. */
    static weekdayShort(value: string): string {
        const day = moment(String(value).substring(0, 10), 'YYYY-MM-DD', true);
        if (!day.isValid()) {
            return '';
        }
        return new Intl.DateTimeFormat(appLocale(), { weekday: 'short', timeZone: 'UTC' }).format(
            new Date(Date.UTC(day.year(), day.month(), day.date()))
        );
    }

    /** The time of day of an instant in the farm zone, in the farm's 12- or 24-hour style. */
    static time(value?: string): string {
        if (!value) {
            return '';
        }
        const local = moment.utc(value).tz(FarmTime.zone);
        return local.isValid() ? FarmTime.formatIntlTime(local.toDate(), FarmTime.zone) : local.format(FarmTime.timeFormat);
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
        const local = moment.utc(value).tz(FarmTime.zone);
        return local.isValid() ? FarmTime.formatIntlDate(local.toDate(), FarmTime.zone, true) : local.format(FarmTime.dateFormat);
    }

    /** Today's date in the farm zone, written out for the header: "Tuesday, Nov 3, 2026" (follows the farm's date order). */
    static longDateNow(): string {
        const now = moment().tz(FarmTime.zone);
        const date = now.toDate();
        const weekday = new Intl.DateTimeFormat(appLocale(), { weekday: 'long', timeZone: FarmTime.zone }).format(date);
        return `${weekday}, ${FarmTime.formatIntlDate(date, FarmTime.zone, true)}`;
    }

    /** The time now in the farm zone, in the farm's 12- or 24-hour style. */
    static timeNow(): string {
        const now = moment().tz(FarmTime.zone);
        return FarmTime.formatIntlTime(now.toDate(), FarmTime.zone);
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

    static addDays(date: string, days: number): string {
        return moment(date, 'YYYY-MM-DD').add(days, 'days').format('YYYY-MM-DD');
    }

    private static formatIntlDate(date: Date, timeZone: string, includeYear: boolean): string {
        const parts = new Intl.DateTimeFormat(appLocale(), {
            day: 'numeric',
            month: 'short',
            ...(includeYear ? { year: 'numeric' as const } : {}),
            timeZone,
        }).formatToParts(date);
        const value = (type: Intl.DateTimeFormatPartTypes) => parts.find((part) => part.type === type)?.value ?? '';
        const day = value('day');
        const month = value('month');
        const year = value('year');
        const datePart = FarmTime.dayFirst ? `${day} ${month}` : `${month} ${day}`;
        return includeYear ? (FarmTime.dayFirst ? `${datePart} ${year}` : `${datePart}, ${year}`) : datePart;
    }

    private static formatIntlTime(date: Date, timeZone: string): string {
        return new Intl.DateTimeFormat(appLocale(), {
            hour: FarmTime.use24Hour ? '2-digit' : 'numeric',
            minute: '2-digit',
            hour12: !FarmTime.use24Hour,
            timeZone,
        }).format(date);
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
