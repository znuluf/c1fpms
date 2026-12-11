import { FarmTime } from './farm-time';

describe('FarmTime.date', () => {
    beforeEach(() => {
        FarmTime.zone = 'Asia/Manila';
        FarmTime.setDisplay(1, false);
    });

    it('shows an instant as its date in the farm zone', () => {
        // 7:02 AM on Dec 1 in Manila is 23:02 on Nov 30 in UTC.
        expect(FarmTime.date('2026-11-30T23:02:00Z')).toBe('Dec 1, 2026');
        expect(FarmTime.time('2026-11-30T23:02:00Z')).toBe('7:02 AM');
    });

    it('keeps a calendar date on its own day', () => {
        expect(FarmTime.date('2026-12-01')).toBe('Dec 1, 2026');
        expect(FarmTime.date('')).toBe('');
    });
});
