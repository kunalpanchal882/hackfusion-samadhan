import { type AreaCase, summarizeAreas } from './areas.js';
import { measure, type MeasuredCase } from './performance.js';

describe('summarizeAreas', () => {
  const item = (id: string, extra: Partial<AreaCase> = {}): AreaCase => ({
    id,
    incidentId: null,
    taluka: 'Nanded',
    locality: 'Shivaji Nagar',
    category: 'Water Supply',
    submittedAt: new Date('2026-12-01'),
    open: true,
    overdue: false,
    ...extra,
  });
  const pipe = ['a', 'b', 'c'].map((id) => item(id, { incidentId: 'pipe' }));

  it('shows one repair that affects three reporters', () => {
    const areas = summarizeAreas(
      [...pipe, item('d', { locality: 'shivaji-nagar', overdue: true })],
      { isPublic: false },
    );
    expect(areas).toHaveLength(1);
    expect(areas[0]).toMatchObject({
      reports: 4,
      incidents: 2,
      openIncidents: 2,
      overdueIncidents: 1,
      latitude: 19.166,
      atVillage: true,
    });
  });

  it('puts an unknown village in the middle of its taluka, and says so', () => {
    const [area] = summarizeAreas([item('v', { locality: 'Old mill' })], {
      isPublic: false,
    });
    expect(area).toMatchObject({ latitude: 19.159, atVillage: false });
  });

  it('gives the public no locality and no small numbers', () => {
    const others = ['x', 'y', 'z'].map((id) => item(id, { taluka: 'Loha' }));
    const areas = summarizeAreas([...pipe, ...others], { isPublic: true });
    expect(areas).toMatchObject([
      {
        taluka: 'Loha',
        locality: null,
        incidents: 3,
        overdueIncidents: null,
        atVillage: false,
      },
    ]);
  });

  it('keeps unknown places in their own group', () => {
    const [area] = summarizeAreas(
      [item('u', { taluka: null, locality: null })],
      {
        isPublic: false,
      },
    );
    expect(area).toMatchObject({ taluka: null, latitude: null });
  });
});

describe('measure', () => {
  const base: MeasuredCase = {
    status: 'IN_PROGRESS',
    submittedAt: new Date('2026-12-01T00:00:00Z'),
    dueAt: new Date('2026-12-05T00:00:00Z'),
    escalationLevel: 'OFFICER',
    resolutions: [],
  };
  const fix = (day: number, response: string | null) => ({
    resolvedAt: new Date(Date.UTC(2026, 11, day)),
    response,
  });
  const now = new Date('2026-12-10T00:00:00Z');

  it('counts a disputed quick fix by the later one that held', () => {
    expect(
      measure(
        [
          { ...base, status: 'CLOSED', resolutions: [fix(3, 'CONFIRM')] },
          {
            ...base,
            status: 'CLOSED',
            escalationLevel: 'SUPERVISOR',
            resolutions: [fix(2, 'DISPUTE'), fix(9, 'CONFIRM')],
          },
          base,
          { ...base, dueAt: new Date('2026-12-20') },
        ],
        now,
      ),
    ).toEqual({
      submitted: 4,
      open: 2,
      overdue: 1,
      finished: 2,
      escalated: 1,
      disputed: 1,
      onTimeShare: 1 / 3,
      medianHoursToFix: 120,
    });
  });

  it('has no share or time without cases', () => {
    expect(measure([], now)).toMatchObject({
      onTimeShare: null,
      medianHoursToFix: null,
    });
  });
});
