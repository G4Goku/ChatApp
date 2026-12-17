import { io } from 'socket.io-client';

const URL = process.env.SERVER_URL;
const B = URL + '/api/chat';
let failures = 0;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const check = (label, ok, detail = '') => {
  if (!ok) failures++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}${detail ? '  ' + detail : ''}`);
};

const call = async (method, path, { token, body } = {}) => {
  const res = await fetch(B + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
    body: body && JSON.stringify(body),
  });
  return { status: res.status, data: await res.json() };
};
const register = async (userName) => {
  const r = await call('POST', '/user/register', { body: { userName, email: `${userName}@example.org`, password: 'password123' } });
  return { token: r.data.token, id: r.data.user._id, name: userName };
};

// A socket that records every event it receives.
const client = (token) => {
  const s = io(URL, { auth: token ? { token } : undefined, transports: ['websocket'], forceNew: true, reconnection: false });
  s.log = [];
  s.onAny((event, payload) => s.log.push({ event, payload }));
  return s;
};
const connect = (token) => new Promise((resolve, reject) => {
  const s = client(token);
  s.on('connect', () => resolve(s));
  s.on('connect_error', reject);
});
const waitFor = (s, event, pred = () => true, ms = 2000) => new Promise((resolve) => {
  const hit = s.log.find((x) => x.event === event && pred(x.payload));
  if (hit) return resolve(hit.payload);
  const timer = setTimeout(() => { s.offAny(h); resolve(undefined); }, ms);
  const h = (e, p) => { if (e === event && pred(p)) { clearTimeout(timer); s.offAny(h); resolve(p); } };
  s.onAny(h);
});
const received = (s, event, pred = () => true) => s.log.some((x) => x.event === event && pred(x.payload));
const clear = (...sockets) => sockets.forEach((s) => { s.log.length = 0; });
const ack = (s, event, payload) => s.timeout(2000).emitWithAck(event, payload);

// --- authentication
const connectError = (token) => new Promise((resolve) => {
  const s = client(token);
  s.on('connect', () => { s.close(); resolve('connected'); });
  s.on('connect_error', (e) => { s.close(); resolve(e.message); });
});
check('no token is rejected', (await connectError()) === 'Authentication required');
check('bad token is rejected', (await connectError('abc.def.ghi')) === 'Invalid or expired token');

const alice = await register('alice'), bob = await register('bob'), carol = await register('carol'), dave = await register('dave');
const direct = (await call('POST', '/conversation/direct', { token: alice.token, body: { userId: bob.id } })).data.conversation;

// --- presence on connect
const aliceA = await connect(alice.token);
let p = await waitFor(aliceA, 'presence:init');
check('alice presence:init: nobody online yet', p && p.online.length === 0, JSON.stringify(p));

const bobS = await connect(bob.token);
p = await waitFor(aliceA, 'presence', (x) => x.userId === bob.id && x.online);
check('alice is told bob came online', !!p);
p = await waitFor(bobS, 'presence:init');
check('bob presence:init lists alice', p && p.online.includes(alice.id), JSON.stringify(p));

clear(aliceA, bobS);
const daveS = await connect(dave.token);
await sleep(400);
check('user with no contacts: nobody else is told', !received(aliceA, 'presence') && !received(bobS, 'presence'));

// --- messages over the socket
clear(aliceA, bobS);
let res = await ack(bobS, 'message:send', { conversationId: direct._id, text: '  hello from socket  ' });
check('message:send ack ok', res.ok === true && res.message.text === 'hello from socket', JSON.stringify(res));
let m = await waitFor(aliceA, 'message:new', (x) => x.message._id === res.message._id);
check('recipient gets message:new', !!m);
check('message:new has populated sender', m?.message.sender.userName === 'bob');
check('sender also gets message:new (multi-tab sync)', !!(await waitFor(bobS, 'message:new', (x) => x.message._id === res.message._id)));
check('daveS (outsider) gets nothing', !received(daveS, 'message:new'));

// --- messages over REST are pushed too
clear(bobS);
await call('POST', `/conversation/${direct._id}/messages`, { token: alice.token, body: { text: 'hi via REST' } });
check('REST message is pushed to bob', !!(await waitFor(bobS, 'message:new', (x) => x.message.text === 'hi via REST')));

// --- typing
clear(aliceA, bobS);
aliceA.emit('typing:start', { conversationId: direct._id });
p = await waitFor(bobS, 'typing', (x) => x.isTyping);
check('bob sees alice typing', p && p.userId === alice.id && p.userName === 'alice' && p.conversationId === direct._id, JSON.stringify(p));
await sleep(200);
check('alice does not get her own typing event', !received(aliceA, 'typing'));
clear(bobS);
await ack(aliceA, 'message:send', { conversationId: direct._id, text: 'done typing' });
check('sending clears typing', !!(await waitFor(bobS, 'typing', (x) => !x.isTyping && x.userId === alice.id)));

// --- outsiders and bad input
const carolS = await connect(carol.token);
clear(bobS, aliceA);
carolS.emit('typing:start', { conversationId: direct._id });
res = await ack(carolS, 'message:send', { conversationId: direct._id, text: 'intruder' });
check('outsider message:send -> Conversation not found', res.ok === false && res.error === 'Conversation not found', JSON.stringify(res));
await sleep(300);
check('outsider typing/message reaches nobody', !received(bobS, 'typing') && !received(bobS, 'message:new') && !received(aliceA, 'message:new'));
res = await ack(carolS, 'message:send', { conversationId: 'nope', text: '' });
check('invalid payload -> validation error', res.ok === false && /valid id/.test(res.error), JSON.stringify(res));
res = await ack(carolS, 'message:send', null);
check('null payload -> validation error', res.ok === false, JSON.stringify(res));
carolS.emit('message:send', { conversationId: direct._id, text: 'no ack given' }); // must not crash the server
carolS.emit('typing:start', null);

// --- new conversations are pushed
clear(aliceA, bobS, carolS);
const carolAlice = (await call('POST', '/conversation/direct', { token: carol.token, body: { userId: alice.id } })).data.conversation;
p = await waitFor(aliceA, 'conversation:new');
check('alice is told carol started a chat', p?.conversation._id === carolAlice._id);
check('conversation:new hides directKey', p && p.conversation.directKey === undefined);
await sleep(200);
check('creator and outsiders are not told', !received(carolS, 'conversation:new') && !received(bobS, 'conversation:new'));
clear(aliceA);
await call('POST', '/conversation/direct', { token: carol.token, body: { userId: alice.id } });
await sleep(300);
check('re-opening an existing chat sends nothing', !received(aliceA, 'conversation:new'));

clear(aliceA, daveS, bobS);
const group = (await call('POST', '/conversation/group', { token: carol.token, body: { name: 'Team', memberIds: [alice.id, dave.id] } })).data.conversation;
check('group members are told', !!(await waitFor(aliceA, 'conversation:new', (x) => x.conversation._id === group._id))
  && !!(await waitFor(daveS, 'conversation:new', (x) => x.conversation._id === group._id)));
check('non-member not told about group', !received(bobS, 'conversation:new'));

// --- presence query: only contacts are reported
res = await ack(carolS, 'presence:query', { userIds: [alice.id, bob.id, dave.id] });
check('presence:query returns online contacts only', res.ok && res.online.sort().join() === [alice.id, dave.id].sort().join(), JSON.stringify(res));
res = await ack(carolS, 'presence:query', { userIds: 'nope' });
check('presence:query validates input', res.ok === false);

// --- multiple tabs, typing cleanup, offline + lastSeen
clear(bobS);
const aliceB = await connect(alice.token);
await sleep(300);
check('second tab does not re-announce online', !received(bobS, 'presence'));
clear(aliceA, aliceB);
await ack(bobS, 'message:send', { conversationId: direct._id, text: 'to both tabs' });
check('both of alice\'s tabs get the message',
  !!(await waitFor(aliceA, 'message:new', (x) => x.message.text === 'to both tabs'))
  && !!(await waitFor(aliceB, 'message:new', (x) => x.message.text === 'to both tabs')));

clear(bobS);
aliceA.close();
await sleep(400);
check('closing one tab: still online', !received(bobS, 'presence'));

aliceB.emit('typing:start', { conversationId: direct._id });
await waitFor(bobS, 'typing', (x) => x.isTyping);
clear(bobS);
aliceB.close();
check('disconnect clears typing', !!(await waitFor(bobS, 'typing', (x) => !x.isTyping && x.userId === alice.id)));
p = await waitFor(bobS, 'presence', (x) => x.userId === alice.id && !x.online);
check('closing last tab: bob is told alice went offline', !!p && !!p.lastSeen, JSON.stringify(p));

const list = (await call('GET', '/conversation', { token: bob.token })).data.conversations;
const aliceInList = list.flatMap((c) => c.participants).find((u) => u._id === alice.id);
check('lastSeen is saved and returned by REST', !!aliceInList?.lastSeen, JSON.stringify(aliceInList));

[bobS, carolS, daveS].forEach((s) => s.close());
console.log(failures ? `\n${failures} FAILED` : '\nALL PASSED');
process.exit(failures ? 1 : 0);
