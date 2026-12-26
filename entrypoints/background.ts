export default defineBackground(() => {
  // Earlier versions remembered which player the user opened, which could save a wrong pairing.
  // Remembering is off until matches can be verified, so clear anything saved before.
  browser.runtime.onInstalled.addListener(() => void storage.removeItem('local:knownMatches'));

  // UTR lookups for the content scripts: this worker holds the host permission for UTR's API.
  serveLookups({
    'utr-search': (request) => searchUtrPlayers(request.query),
    'utr-player-name': (request) => fetchUtrPlayerName(request.id),
  });
});
