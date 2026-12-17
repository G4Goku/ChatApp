const B = `${process.env.SERVER_URL}/api/chat`;
let failures = 0;

const call = async (method, path, { token, body } = {}) => {
  const res = await fetch(B + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
    body: body && JSON.stringify(body),
  });
  return { status: res.status, data: await res.json() };
};
const expect = (label, actual, expected, extra = '') => {
  const ok = actual === expected;
  if (!ok) failures++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}  (got ${actual}, want ${expected}) ${extra}`);
};

const register = async (userName) => {
  const r = await call('POST', '/user/register', { body: { userName, email: `${userName}@example.org`, password: 'password123' } });
  return { token: r.data.token, id: r.data.user._id };
};
const alice = await register('alice'), bob = await register('bob'), carol = await register('carol'), dave = await register('dave');

// --- user search
let r = await call('GET', '/user/search?q=bo', { token: alice.token });
expect('search by partial name', r.status, 200, JSON.stringify(r.data.users));
expect('search returns bob only', r.data.users.length === 1 && r.data.users[0].userName, 'bob');
expect('search hides email', r.data.users[0].email, undefined);
r = await call('GET', '/user/search?q=alice', { token: alice.token });
expect('search excludes self', r.data.users.length, 0);
r = await call('GET', '/user/search?q=carol@example.org', { token: alice.token });
expect('search by exact email', r.data.users[0]?.userName, 'carol');
r = await call('GET', '/user/search?q=example', { token: alice.token });
expect('partial email does not match', r.data.users.length, 0);
r = await call('GET', '/user/search?q=.*', { token: alice.token });
expect('regex chars are escaped', r.data.users.length, 0);
r = await call('GET', '/user/search', { token: alice.token });
expect('search without q -> 400', r.status, 400);

// --- direct conversations
r = await call('POST', '/conversation/direct', { token: alice.token, body: { userId: bob.id } });
expect('alice starts chat with bob', r.status, 200);
const direct = r.data.conversation;
expect('direct has 2 participants', direct.participants.length, 2);
expect('directKey not exposed', direct.directKey, undefined);
r = await call('POST', '/conversation/direct', { token: bob.token, body: { userId: alice.id } });
expect('bob -> alice returns same conversation', r.data.conversation._id, direct._id);
const parallel = await Promise.all([1, 2, 3].map(() => call('POST', '/conversation/direct', { token: carol.token, body: { userId: dave.id } })));
expect('parallel creates -> one conversation', new Set(parallel.map((p) => p.data.conversation._id)).size, 1);
r = await call('POST', '/conversation/direct', { token: alice.token, body: { userId: alice.id } });
expect('chat with self -> 400', r.status, 400);
r = await call('POST', '/conversation/direct', { token: alice.token, body: { userId: '0123456789abcdef01234567' } });
expect('chat with unknown user -> 404', r.status, 404);
r = await call('POST', '/conversation/direct', { token: alice.token, body: { userId: 'not-an-id' } });
expect('invalid id -> 400', r.status, 400, r.data.error);

// --- group conversations
r = await call('POST', '/conversation/group', { token: alice.token, body: { name: 'Team', memberIds: [bob.id, carol.id] } });
expect('create group', r.status, 201);
const group = r.data.conversation;
expect('group has 3 participants', group.participants.length, 3);
expect('group admin is creator', group.admin, alice.id);
r = await call('POST', '/conversation/group', { token: alice.token, body: { name: 'Tiny', memberIds: [bob.id] } });
expect('group with 1 other -> 400', r.status, 400);
r = await call('POST', '/conversation/group', { token: alice.token, body: { name: 'X', memberIds: [bob.id, '0123456789abcdef01234567'] } });
expect('group with unknown member -> 404', r.status, 404);

// --- messages
r = await call('POST', `/conversation/${direct._id}/messages`, { token: alice.token, body: { text: '  hi bob  ' } });
expect('send message', r.status, 201);
expect('text is trimmed', r.data.message.text, 'hi bob');
expect('sender populated', r.data.message.sender.userName, 'alice');
r = await call('POST', `/conversation/${direct._id}/messages`, { token: alice.token, body: { text: '   ' } });
expect('blank message -> 400', r.status, 400);
r = await call('POST', `/conversation/${direct._id}/messages`, { token: alice.token, body: { text: 'x'.repeat(2001) } });
expect('too long message -> 400', r.status, 400);
r = await call('POST', `/conversation/${direct._id}/messages`, { token: carol.token, body: { text: 'intruder' } });
expect('non-participant send -> 404', r.status, 404);
r = await call('GET', `/conversation/${direct._id}/messages`, { token: carol.token });
expect('non-participant read -> 404', r.status, 404);
r = await call('GET', `/conversation/${direct._id}`, { token: carol.token });
expect('non-participant get -> 404', r.status, 404);

for (let i = 1; i <= 5; i++) await call('POST', `/conversation/${direct._id}/messages`, { token: i % 2 ? bob.token : alice.token, body: { text: `msg ${i}` } });

r = await call('GET', `/conversation/${direct._id}/messages?limit=4`, { token: bob.token });
expect('page 1 size', r.data.messages.length, 4);
expect('page 1 hasMore', r.data.hasMore, true);
expect('page 1 is chronological, newest last', r.data.messages.map((m) => m.text).join('|'), 'msg 2|msg 3|msg 4|msg 5');
r = await call('GET', `/conversation/${direct._id}/messages?limit=4&before=${r.data.messages[0]._id}`, { token: bob.token });
expect('page 2 has the rest', r.data.messages.map((m) => m.text).join('|'), 'hi bob|msg 1');
expect('page 2 hasMore false', r.data.hasMore, false);
r = await call('GET', `/conversation/${direct._id}/messages?limit=500`, { token: bob.token });
expect('limit over max -> 400', r.status, 400);

// --- conversation list
await call('POST', `/conversation/${group._id}/messages`, { token: carol.token, body: { text: 'hello team' } });
r = await call('GET', '/conversation', { token: alice.token });
expect('alice has 2 conversations', r.data.conversations.length, 2);
expect('most recent first', r.data.conversations[0]._id, group._id);
expect('lastMessage populated', r.data.conversations[0].lastMessage?.text, 'hello team');
expect('participants hide email', r.data.conversations[0].participants[0].email, undefined);
r = await call('GET', '/conversation', { token: dave.token });
expect('dave sees only his chat', r.data.conversations.length, 1);
r = await call('GET', '/conversation');
expect('no token -> 401', r.status, 401);

console.log(failures ? `\n${failures} FAILED` : '\nALL PASSED');
process.exit(failures ? 1 : 0);
