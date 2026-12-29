import {
  badMasters,
  policyFiles,
  v1,
} from '../../../../test/policy-fixtures.js';
import { hashPolicy, parsePolicy } from './policy-files.js';
import {
  dueAt,
  findUnanswered,
  indiaDate,
  PolicyRules,
} from './policy-rules.js';

const rulesFor = (version: 'V2' | 'V3' | 'V4') =>
  new PolicyRules(version, parsePolicy(policyFiles(version)).policy);

describe('policy files', () => {
  it('accepts every supplied version', () => {
    expect(parsePolicy(v1).problems).toEqual([]);
    const sizes = (['V2', 'V3', 'V4'] as const).map((version) => {
      const { policy, problems } = parsePolicy(policyFiles(version));
      expect(problems).toEqual([]);
      return [
        policy.departments.length,
        policy.categories.length,
        policy.localRules.length,
        policy.fields.length,
      ];
    });
    expect(sizes).toEqual([
      [28, 40, 160, 4],
      [28, 50, 200, 6],
      [28, 60, 240, 8],
    ]);
  });

  it.each([
    ['duplicate_id', 'C001', 52, 'category_id', /already defined on line 2/],
    ['unknown_department', 'C008', 9, 'responsible_department_id', /D999/],
    ['unknown_field', 'C007', 8, 'required_fields', /floor_number/],
    ['unsafe_closure', 'C017', 18, 'auto_resolution_allowed', /closure/],
  ] as const)('explains %s', (name, id, row, column, message) => {
    const { problems } = parsePolicy(policyFiles('V3', badMasters[name]));
    expect(problems).toEqual([
      {
        file: 'grievance_category_master.csv',
        id,
        row,
        column,
        message: expect.stringMatching(message) as string,
      },
    ]);
  });

  it('rejects bad values, missing columns and broken local rules', () => {
    const files = policyFiles('V4');
    files['local_rules.csv'] =
      'category_id,taluka,department_id,sla_days,require_review\nC001,Nanded,D001,0,yes\nC999,Pune,D001,2,True';
    files['fields.csv'] = 'field_id,prompt\nlandmark,Where?';
    const messages = parsePolicy(files).problems.map((p) => p.message);
    expect(messages).toContain('Use a positive whole number');
    expect(messages).toContain('Use one of: True, False');
    expect(messages).toContain('Category "C999" does not exist');
    expect(messages).toContain('No department covers taluka "Pune"');
    expect(messages).toContain('Missing columns: type, constraint');
  });

  it('reports an unreadable file once, not once per reference to it', () => {
    const files = policyFiles('V3', () => 'category_id,category\nC001,Roads');
    const { problems } = parsePolicy(files);
    expect(problems).toHaveLength(1);
    expect(problems[0].message).toMatch(/^Missing columns: /);
  });

  it('hashes content, not line endings or the byte order mark', () => {
    const files = policyFiles('V2');
    const same = { ...files };
    same['fields.csv'] = files['fields.csv']
      .replace(/^\uFEFF/, '')
      .replace(/\r?\n/g, '\r\n');
    expect(hashPolicy('V2', same)).toBe(hashPolicy('V2', files));
    expect(hashPolicy('V3', files)).not.toBe(hashPolicy('V2', files));
  });
});

describe('policy rules', () => {
  it('uses a local rule for its taluka and the master elsewhere', () => {
    const rules = rulesFor('V2');
    expect(rules.find('C001', 'Nanded')).toMatchObject({
      departmentId: 'D021',
      slaDays: 4,
      usedLocalRule: false,
      reviewRequired: false,
    });
    expect(rules.find('C001', 'Hadgaon')).toMatchObject({
      departmentId: 'D001',
      slaDays: 3,
      usedLocalRule: true,
      reviewRequired: true,
    });
    expect(rules.find('C999', 'Nanded')).toBeNull();
  });

  it('keeps master protection when a local rule says no review', () => {
    const { policy } = parsePolicy(policyFiles('V4'));
    const rules = new PolicyRules('V4', policy);
    const open = policy.localRules.filter((rule) => !rule.requireReview);
    const guarded = open
      .map((rule) => rules.find(rule.categoryId, rule.taluka)!)
      .filter((found) => found.identityProtected);
    expect(guarded.length).toBeGreaterThan(0);
    expect(guarded.every((found) => found.reviewRequired)).toBe(true);
  });

  it('defaults escalation hours until V4 sets them', () => {
    const hours = (version: 'V3' | 'V4') => {
      const { category } = rulesFor(version).find('C001', null)!;
      return [category.supervisorHours, category.seniorOfficerHours];
    };
    expect(hours('V3')).toEqual([24, 12]);
    expect(hours('V4')).toEqual([12, 6]);
  });

  it('asks again only for missing or invalid answers', () => {
    const { questions } = rulesFor('V4').find('C001', 'Nanded')!;
    const ask = (answers: Record<string, unknown>) =>
      findUnanswered(questions, answers);
    expect(ask({})).toEqual(['landmark', 'access_blocked', 'days_seen']);
    expect(
      ask({ landmark: 'Bus stand', access_blocked: false, days_seen: 365 }),
    ).toEqual([]);
    expect(
      ask({ landmark: '  ', access_blocked: 'false', days_seen: 366 }),
    ).toEqual(['landmark', 'access_blocked', 'days_seen']);
    expect(
      ask({ landmark: 'X', access_blocked: true, days_seen: 1.5 }),
    ).toEqual(['days_seen']);
  });

  it('counts calendar days in India from the submission date', () => {
    // 20:00 UTC on the 28th is already the 29th in India.
    const submitted = new Date('2026-12-28T20:00:00Z');
    expect(indiaDate(submitted)).toBe('2026-12-29');
    expect(dueAt(submitted, 4).toISOString()).toBe('2027-01-02T18:29:59.999Z');
  });
});
