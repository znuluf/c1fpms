import { boxesKg, checkBoxes, fillBoxes, numberBoxes } from './boxes';

describe('boxes (DEC-228)', () => {
    it('packs the kg sold into full boxes and one part-full box', () => {
        expect(fillBoxes(503, 'b', 10)).toEqual([
            { containerTypeId: 'b', count: 50, kg: 500, auto: true, packed: true },
            { containerTypeId: 'b', count: 1, kg: 3, auto: true, packed: true },
        ]);
    });

    it('has no part-full box when the kg divides evenly, even with decimals', () => {
        expect(fillBoxes(30, 'b', 10)).toEqual([{ containerTypeId: 'b', count: 3, kg: 30, auto: true, packed: true }]);
        expect(fillBoxes(0.3, 'b', 0.1)).toEqual([{ containerTypeId: 'b', count: 3, kg: 0.3, auto: true, packed: true }]);
    });

    it('leaves the count to type when the box has no usual kg', () => {
        expect(fillBoxes(503, 'b', null)).toEqual([{ containerTypeId: 'b', count: null, kg: 503, auto: true, packed: true }]);
        expect(fillBoxes(0, 'b', 10)).toEqual([]);
    });

    it('says whether the boxes hold the kg sold', () => {
        const groups = fillBoxes(503, 'b', 10);
        expect(checkBoxes(groups, 503)).toEqual({ state: 'match', count: 51, kg: 503, diffKg: 0 });
        expect(checkBoxes(groups.slice(0, 1), 503).state).toBe('short');
        expect(checkBoxes(groups.slice(0, 1), 503).diffKg).toBe(3);
        expect(checkBoxes(groups, 500).state).toBe('over');
        expect(checkBoxes([{ containerTypeId: 'b', count: null, kg: 5 }], 5).state).toBe('none');
    });

    it('numbers the boxes for the customer tally: full boxes, then the part-full one', () => {
        const boxes = numberBoxes([
            { rowNo: 2, containerName: 'Box', count: 1, kg: 3 },
            { rowNo: 1, containerName: 'Box', count: 50, kg: 500 },
        ]);
        expect(boxes.length).toBe(51);
        expect(boxes[0]).toEqual({ crateNo: 1, kg: 10, containerName: 'Box' });
        expect(boxes[50]).toEqual({ crateNo: 51, kg: 3, containerName: 'Box' });
    });

    it('keeps an uneven group adding up to its kg', () => {
        const boxes = numberBoxes([{ rowNo: 1, containerName: 'Box', count: 3, kg: 10 }]);
        expect(boxes.map((b) => b.kg)).toEqual([3.33, 3.33, 3.34]);
    });

    it('sells the kg in the complete box groups (DEC-234)', () => {
        const groups = [
            { containerTypeId: 'b', count: 49, kg: 490 },
            { containerTypeId: 'b', count: 1, kg: 2.0004 },
            { containerTypeId: 'b', count: null, kg: 5 },
        ];
        expect(boxesKg(groups)).toBe(492);
        expect(boxesKg(null)).toBe(0);
    });
});
