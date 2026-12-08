import { defineConfig } from 'wxt';
import packageJson from './package.json' with { type: 'json' };

/** Local build time, e.g. "Dec 7 21:45". */
function buildStamp(): string {
  return new Date().toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false });
}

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
    // Shown on the extensions page and in diagnostics instead of the bare version, so it's easy to confirm
    // the browser loaded the latest build. `version` stays as in package.json (the stores read that one).
    version_name: `${packageJson.version} (built ${buildStamp()})`,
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
