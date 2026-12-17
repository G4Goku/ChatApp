// End-to-end test runner: for each test file, starts the compiled server against a fresh in-memory
// MongoDB, runs the file against it over real HTTP and WebSocket connections, then shuts both down.
// Usage: npm run test:e2e   (builds first; the first run downloads a MongoDB binary)
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { MongoMemoryServer } from 'mongodb-memory-server';

const here = path.dirname(fileURLToPath(import.meta.url));
const serverDir = path.resolve(here, '../..');
const PORT = process.env.E2E_PORT || '5055';
const SERVER_URL = `http://localhost:${PORT}`;
const TESTS = ['api.test.mjs', 'socket.test.mjs'];

const startServer = (mongoUrl) => new Promise((resolve, reject) => {
  const child = spawn(process.execPath, ['dist/server.js'], {
    cwd: serverDir,
    env: { ...process.env, PORT, MONGO_URL: mongoUrl, JWT_SECRET: 'e2e-test-secret', CLIENT_URL: 'http://localhost:3000' },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let log = '';
  const timer = setTimeout(() => reject(new Error(`Server did not start:\n${log}`)), 20000);
  const onData = (chunk) => {
    log += chunk;
    if (log.includes('App listening')) {
      clearTimeout(timer);
      resolve({ child, getLog: () => log });
    }
  };
  child.stdout.on('data', onData);
  child.stderr.on('data', onData);
  child.on('exit', (code) => reject(new Error(`Server exited with code ${code}:\n${log}`)));
});

const runFile = (file) => new Promise((resolve) => {
  const child = spawn(process.execPath, [path.join(here, file)], {
    env: { ...process.env, SERVER_URL },
    stdio: 'inherit',
  });
  child.on('exit', (code) => resolve(code === 0));
});

const mongo = await MongoMemoryServer.create();
const failed = [];
try {
  for (const file of TESTS) {
    console.log(`\n=== ${file}`);
    // A fresh database per file keeps the tests independent of each other.
    const server = await startServer(mongo.getUri(`chatapp_e2e_${path.basename(file, '.test.mjs')}`));
    const passed = await runFile(file);
    server.child.removeAllListeners('exit');
    server.child.kill();
    const errors = server.getLog().split('\n').filter((line) => /error|unhandled/i.test(line));
    if (errors.length) console.log(`Server logged errors:\n${errors.join('\n')}`);
    if (!passed || errors.length) failed.push(file);
  }
} finally {
  await mongo.stop();
}

console.log(failed.length ? `\nFailed: ${failed.join(', ')}` : '\nAll end-to-end tests passed');
process.exit(failed.length ? 1 : 0);
