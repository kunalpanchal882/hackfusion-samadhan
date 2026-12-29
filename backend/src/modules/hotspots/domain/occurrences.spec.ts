import { checkRecurrence, type Report } from './occurrences.js';

let id = 0;
const report = (
  reported: string,
  repaired: string | null,
  extra: Partial<Report> = {},
): Report => ({
  id: `R${id++}`,
  source: 'past',
  category: 'Water Supply',
  categoryId: 'C003',
  reportedAt: new Date(reported),
  repairedAt: repaired ? new Date(repaired) : null,
  incidentId: null,
  ...extra,
});

describe('checkRecurrence', () => {
  it('treats many reports of one leak as one occurrence', () => {
    const result = checkRecurrence([
      report('2026-03-01', '2026-03-05'),
      report('2026-03-01', '2026-03-05'),
      report('2026-03-02', '2026-03-05'),
      report('2026-03-04', '2026-03-06'),
      report('2026-03-20', '2026-03-22'),
    ]);
    expect(result.recurring).toBe(false);
    expect(result.occurrences).toHaveLength(1);
    expect(result.reason).toMatch(/^All 5 reports describe one occurrence/);
  });

  it('recognizes separate leaks months apart', () => {
    const result = checkRecurrence([
      report('2026-09-01', null),
      report('2026-01-01', '2026-01-04'),
      report('2026-05-01', '2026-05-03'),
      report('2026-05-02', '2026-05-03'),
    ]);
    expect(result.recurring).toBe(true);
    expect(result.occurrences.map((o) => o.reports.length)).toEqual([1, 2, 1]);
  });

  it('does not count new reports while the problem is still open', () => {
    const result = checkRecurrence([
      report('2026-01-01', null),
      report('2026-05-01', '2026-05-03'),
      report('2026-09-01', '2026-09-03'),
    ]);
    expect(result.occurrences).toHaveLength(1);
  });

  it('keeps reports together that an officer grouped', () => {
    const result = checkRecurrence([
      report('2026-01-01', '2026-01-02', { incidentId: 'i' }),
      report('2026-04-01', '2026-04-02', { incidentId: 'i' }),
      report('2026-08-01', '2026-08-02'),
    ]);
    expect(result.occurrences).toHaveLength(2);
    expect(result.reason).toMatch(/3 are needed/);
  });

  it('handles nothing', () => {
    expect(checkRecurrence([])).toMatchObject({
      recurring: false,
      occurrences: [],
    });
  });
});
