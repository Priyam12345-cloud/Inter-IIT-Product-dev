import { Role } from '../types/cricket';

// This file is intended for Node.js environment, not for browser.
// The fs and path modules are not available in the browser.
// If you are seeing this in a browser environment, it means it's being incorrectly bundled.

let seasonMap: Record<string, Record<string, Role>> = {};
let globalMap: Record<string, Role> = {};
let loaded = false;

function tryLoad() {
  // This function will not work in the browser.
  // The data should be pre-loaded or fetched via an API.
  console.warn("`tryLoad` in `roles.ts` was called in a browser environment. This is not supported.");
}

export function getRole(player_id: string, match_date?: string): Role | undefined {
  if (!player_id) return undefined;
  if (match_date) {
    const season = '' + new Date(match_date).getFullYear();
    if (seasonMap[season] && seasonMap[season][player_id]) return seasonMap[season][player_id];
  }
  if (globalMap[player_id]) return globalMap[player_id];
  return undefined;
}

export function loadRolesForTest(seasonCsv: string, globalCsv: string) {
  // helper to populate maps directly (tests)
  seasonMap = {};
  globalMap = {};
  const rowsS = parseCSV(seasonCsv);
  for (const r of rowsS) {
    const player_id = r['player_id'];
    const season = r['season'];
    const role = (r['role'] || '').toUpperCase() as Role;
    if (!seasonMap[season]) seasonMap[season] = {};
    seasonMap[season][player_id] = role;
  }
  const rowsG = parseCSV(globalCsv);
  for (const r of rowsG) {
    const player_id = r['player_id'];
    const role = (r['role'] || '').toUpperCase() as Role;
    globalMap[player_id] = role;
  }
  loaded = true;
}

function parseCSV(content: string) {
  const lines = content.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (lines.length === 0) return [];
  const header = lines[0].split(',').map(h => h.trim());
  const rows = lines.slice(1).map((l) => {
    const cols = l.split(',').map(c => c.trim());
    const obj: Record<string, string> = {};
    for (let i = 0; i < header.length; i++) obj[header[i]] = cols[i] || '';
    return obj;
  });
  return rows;
}
