#!/usr/bin/env node
/* Live security smoke test with an App Check token.
 *
 * Production enforces App Check for Authentication and the Realtime Database, so
 * tests/security-smoke-test.mjs needs a valid App Check token. Automated browsers
 * are rejected by attestation, so this script exchanges an owner-registered App
 * Check debug token for a short-lived App Check token. The debug token lives only
 * outside the repository (default ~/.config/avalon/app-check-debug-token, or the
 * file in AVALON_APPCHECK_DEBUG_TOKEN_FILE). Neither value is printed or saved.
 *
 * Usage (only in a session the owner authorised for live tests):
 *   node tests/live-security-smoke.mjs
 */
import {spawn} from 'node:child_process';
import {readFile} from 'node:fs/promises';
import {homedir} from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {readGameSource} from './helpers/site.mjs';

const source = readGameSource();
const config = name => source.match(new RegExp(name + ":'([^']+)'"))?.[1];
const apiKey = config('apiKey'), appId = config('appId');
if (!apiKey || !appId) throw new Error('Could not read the Firebase configuration.');
const project = appId.split(':')[1];
const referer = process.env.AVALON_REFERER || 'https://playavalonnow.com/';
const file = process.env.AVALON_APPCHECK_DEBUG_TOKEN_FILE || path.join(homedir(), '.config', 'avalon', 'app-check-debug-token');

const debugToken = (await readFile(file, 'utf8').catch(() => {
  throw new Error('No App Check debug token at ' + file + '. The owner registers one with the private operations tools.');
})).trim();

const response = await fetch(
  `https://firebaseappcheck.googleapis.com/v1/projects/${project}/apps/${appId}:exchangeDebugToken?key=${encodeURIComponent(apiKey)}`,
  {method: 'POST', headers: {'content-type': 'application/json', referer}, body: JSON.stringify({debugToken})}
);
if (!response.ok) throw new Error(`App Check debug-token exchange failed (${response.status}); the token may have been revoked.`);
const {token} = await response.json();
if (typeof token !== 'string' || token.length < 20) throw new Error('The exchange returned no App Check token.');
console.log('Obtained a short-lived App Check token (not shown).');

const smoke = fileURLToPath(new URL('./security-smoke-test.mjs', import.meta.url));
const run = spawn(process.execPath, [smoke], {stdio: 'inherit', env: {...process.env, AVALON_APPCHECK_TOKEN: token}});
run.on('exit', code => process.exit(code ?? 1));
