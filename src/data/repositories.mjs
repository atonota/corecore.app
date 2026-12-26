// The public source code repositories shown in the "source code" section of the home page.
// The home page JSON-LD (SoftwareSourceCode) reads the same list, so the data repeats only what the page shows.
// Licences checked on 26 December 2026 in each repository (GitHub licence field, LICENSE files and the
// package metadata of the hosting control panel extension, which is AGPL-3.0-only).
import { BACKEND_REPO_URL, PANEL_REPO_URL, IDENTITY_REPO_URL } from '../site.config.mjs';

/** SPDX licence pages: stable, machine-readable licence addresses. */
export const LICENSE_URLS = {
  MIT: 'https://spdx.org/licenses/MIT.html',
  'AGPL-3.0-only': 'https://spdx.org/licenses/AGPL-3.0-only.html',
};

/** In the order of the home page section. `licenses` lists every licence that applies to parts of the code. */
export const REPOSITORIES = [
  { name: 'corecore', url: BACKEND_REPO_URL, licenses: ['MIT', 'AGPL-3.0-only'] },
  { name: 'corecore-web', url: PANEL_REPO_URL, licenses: ['MIT'] },
  { name: 'idpass', url: IDENTITY_REPO_URL, licenses: ['MIT'] },
];
