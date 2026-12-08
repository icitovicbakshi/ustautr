import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { defineConfig } from 'wxt';
import packageJson from './package.json' with { type: 'json' };

// ---- Versioning ---------------------------------------------------------
// package.json holds the release version (e.g. 0.1.0). Local builds add a fourth number that goes up on every
// build (0.1.0.1, 0.1.0.2, …) so it's obvious which build the browser has loaded. `npm run zip` makes the store
// package with the plain release version. Raising the version in package.json restarts the count (0.1.1.1, …).
// Chrome allows up to four numbers, each 0–65535, and orders 0.1.0 < 0.1.0.1 < 0.1.0.2 < 0.1.1.

const command = process.argv.slice(2).find((arg) => !arg.startsWith('-')) ?? 'dev';
const isRelease = command === 'zip';
/** Commands that produce a build. `wxt prepare` (run by npm install) only generates types: no new number. */
const isBuild = ['build', 'dev', 'zip'].includes(command);

/** Where the local build count is kept (gitignored, per machine). */
const BUILD_COUNTER_FILE = '.build-number.json';

/** The next local build number for this release version; restarts at 1 when the release version changes. */
function nextBuildNumber(version: string): number {
  let last = { version, build: 0 };
  try {
    if (existsSync(BUILD_COUNTER_FILE)) last = JSON.parse(readFileSync(BUILD_COUNTER_FILE, 'utf8'));
  } catch {
    // unreadable: start again from 1
  }
  const build = last.version === version ? last.build + 1 : 1;
  writeFileSync(BUILD_COUNTER_FILE, JSON.stringify({ version, build }) + '\n');
  return build;
}

/** Local build time, e.g. "Dec 7, 21:45". */
function buildStamp(): string {
  return new Date().toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false });
}

const releaseVersion = packageJson.version;
const localVersion = isBuild && !isRelease ? `${releaseVersion}.${nextBuildNumber(releaseVersion)}` : releaseVersion;

// Chrome and Edge share the same MV3 build; Edge loads the Chrome output as-is.
// See https://wxt.dev/api/reference/wxt/interfaces/inlineconfig.html
export default defineConfig({
  // One icon source (assets/icon.svg) for every size: extensions page, toolbar, and the panel's own mark.
  modules: ['@wxt-dev/auto-icons'],
  autoIcons: {
    baseIconPath: 'assets/icon.svg',
    sizes: [128, 96, 48, 32, 16],
    developmentIndicator: 'overlay',
  },
  manifest: {
    version: localVersion,
    // Local builds also show when they were built, on the extensions page and in diagnostics. The store package
    // shows just the version.
    ...(isRelease ? {} : { version_name: `${localVersion} (built ${buildStamp()})` }),
    name: 'USTA ⇄ UTR',
    description: 'Jump between a player\'s USTA and UTR profiles.',
    permissions: ['storage'],
    // UTR's player search and profile API, called without cookies, to find USTA players on UTR.
    // (USTA is searched from content scripts on USTA's own pages, which needs no extra permission.)
    host_permissions: ['https://api.utrsports.net/*'],
    // A toolbar entry, so the icon can be pinned next to the address bar.
    action: { default_title: 'USTA ⇄ UTR' },
  },
});
