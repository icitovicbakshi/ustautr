// The toolbar popup: find a player on USTA and UTR from any page. Wires the logic (popup-lookup) to the view
// (popup-view) and to the two ways each site can be searched from here.

import { extensionVersion } from '~/utils/diagnostics';
import { requestUstaSearchInActiveTab } from '~/utils/lookup-messages';
import { createPopupLookup } from '~/utils/popup-lookup';
import { createPopupView } from '~/utils/popup-view';
import { searchUtrPlayers } from '~/utils/utr-api';

const lookup = createPopupLookup({
  search: {
    // The popup is an extension page with the host permission for UTR's API, so it calls UTR directly (signed out).
    utr: searchUtrPlayers,
    // USTA refuses its search API from the extension itself; it answers on USTA's own pages. So when the current tab
    // is a USTA page, the search runs there. Elsewhere the popup offers to open USTA and finish the lookup there.
    usta: requestUstaSearchInActiveTab,
  },
  onChange: (model) => view.render(model),
});

const view = createPopupView(document.getElementById('app')!, {
  version: extensionVersion(),
  actions: {
    onQueryInput: (query) => lookup.setQuery(query),
    onSearch: () => void lookup.search(),
  },
});
