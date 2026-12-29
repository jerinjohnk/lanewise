// Lanewise API proxy. Run with: pnpm server
// Holds the Riot key (from server/.env), so the key never ships inside the app.
import { createServer } from 'node:http';

import { createHandler } from './app.mjs';
import { createRiotClient } from './riot.mjs';
import { createFixtureService, createLiveService } from './service.mjs';

const port = Number(process.env.PORT) || 8787;
// Loopback by default. Set HOST=0.0.0.0 to reach it from a phone on the same network.
const host = process.env.HOST || '127.0.0.1';
const apiKey = (process.env.RIOT_API_KEY ?? '').trim();

const service = apiKey ? createLiveService(createRiotClient({ apiKey })) : createFixtureService();

const quiet = process.env.LOG === 'off';
const handler = createHandler(service, {
  log: quiet ? () => {} : (line) => console.log(line),
  trustProxy: process.env.TRUST_PROXY === '1',
});

createServer((req, res) => {
  handler(req, res).catch(() => {
    if (!res.headersSent) res.writeHead(500, { 'content-type': 'application/json' });
    res.end('{"error":"internal"}');
  });
}).listen(port, host, () => {
  console.log(`lanewise api on http://${host}:${port} (${service.mode} data)`);
  if (!apiKey) console.log('RIOT_API_KEY is not set: serving sample data. See server/README.md.');
});
