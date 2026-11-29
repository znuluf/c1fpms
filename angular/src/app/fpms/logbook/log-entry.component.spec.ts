import { waterQualityActionHistory } from './log-entry.component';

describe('waterQualityActionHistory', () => {
    it('retains the recorded action for a resolved alert', () => {
        const history = waterQualityActionHistory({
            alertStatus: 'Resolved',
            actionTakenAtUtc: '2026-11-30T00:00:00Z',
            actionTakenBy: 'Tomas Technician',
            actionNote: 'Increased aeration.',
        });

        expect(history).toEqual({
            actionTakenAtUtc: '2026-11-30T00:00:00Z',
            actionTakenBy: 'Tomas Technician',
            actionNote: 'Increased aeration.',
        });
    });

    it('returns no history when no action was recorded', () => {
        expect(waterQualityActionHistory({ alertStatus: 'Open' })).toBeNull();
    });
});
