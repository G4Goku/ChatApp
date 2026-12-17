import { buildRows, dayLabel, formatListTime, initials, lastSeenText, typingText } from './format';

const now = new Date(2026, 11, 17, 15, 0); // 17 Dec 2026, 15:00 local time
const at = (day, hour, minute = 0) => new Date(2026, 11, day, hour, minute).toISOString();
const msg = (id, sender, createdAt) => ({ _id: id, sender: { _id: sender, userName: sender }, text: id, createdAt });

test('dayLabel names today and yesterday, then the full date', () => {
  expect(dayLabel(at(17, 9), now)).toBe('Today');
  expect(dayLabel(at(16, 23), now)).toBe('Yesterday');
  expect(dayLabel(at(10, 9), now)).toMatch(/10/);
});

test('formatListTime shortens older dates', () => {
  expect(formatListTime(at(16, 9), now)).toBe('Yesterday');
  expect(formatListTime(at(1, 9), now)).toMatch(/1/);
});

test('lastSeenText', () => {
  expect(lastSeenText(null, now)).toBe('Offline');
  expect(lastSeenText(new Date(now - 20 * 1000), now)).toBe('Last seen just now');
  expect(lastSeenText(new Date(now - 5 * 60 * 1000), now)).toBe('Last seen 5 min ago');
  expect(lastSeenText(at(16, 10), now)).toMatch(/^Last seen yesterday at /);
});

test('initials', () => {
  expect(initials('alice')).toBe('A');
  expect(initials('Mary Jane Watson')).toBe('MJ');
  expect(initials('  ')).toBe('?');
});

test('typingText', () => {
  expect(typingText([])).toBe('');
  expect(typingText(['Bob'])).toBe('Bob is typing…');
  expect(typingText(['Bob', 'Carol'])).toBe('Bob and Carol are typing…');
  expect(typingText(['A', 'B', 'C'])).toBe('3 people are typing…');
});

test('buildRows adds day separators and groups runs from the same sender', () => {
  const rows = buildRows([
    msg('m1', 'bob', at(16, 10, 0)),
    msg('m2', 'me', at(17, 10, 0)),
    msg('m3', 'me', at(17, 10, 2)),
    msg('m4', 'me', at(17, 10, 30)), // 28 min later: new group
    msg('m5', 'bob', at(17, 10, 31)),
  ], 'me', now);

  expect(rows.map((r) => (r.type === 'day' ? r.label : r.key))).toEqual(['Yesterday', 'm1', 'Today', 'm2', 'm3', 'm4', 'm5']);
  const byKey = Object.fromEntries(rows.filter((r) => r.type === 'message').map((r) => [r.key, r]));
  expect(byKey.m1.mine).toBe(false);
  expect(byKey.m2).toMatchObject({ mine: true, firstInGroup: true, lastInGroup: false });
  expect(byKey.m3).toMatchObject({ firstInGroup: false, lastInGroup: true });
  expect(byKey.m4).toMatchObject({ firstInGroup: true, lastInGroup: true });
  expect(byKey.m5).toMatchObject({ mine: false, firstInGroup: true });
});
