import { stripHtml } from '../../shared/format';
import type { FreeGame, StoreFetchResult } from '../../types';
import { fetchFromGamerPower } from './gamerpower';

const STEAM_FREE_SPECIALS_URL =
  'https://store.steampowered.com/search/results/?query&maxprice=free&specials=1&infinite=1';

interface SteamSearchResponse {
  success?: number;
  results_html?: string;
}

export function parseSteamSearchHtml(html: string, now = new Date()): FreeGame[] {
  if (!html) return [];

  const games: FreeGame[] = [];
  const seen = new Set<string>();

  // Match each search_result_row anchor block
  const rowRegex =
    /<a[^>]*class="[^"]*search_result_row[^"]*"[^>]*href="([^"]+)"[^>]*data-ds-appid="(\d+)"[^>]*>([\s\S]*?)<\/a>/gi;

  let match: RegExpExecArray | null;
  while ((match = rowRegex.exec(html)) !== null) {
    const [, rawUrl, appId, innerHtml] = match;
    if (seen.has(appId)) continue;

    // Only keep 100% off free-to-keep specials
    const is100Off =
      /discount_pct[^>]*>\s*-100%\s*</i.test(innerHtml) ||
      /data-price-final="0"/i.test(innerHtml);
    if (!is100Off) continue;

    const titleMatch = /<span[^>]*class="title"[^>]*>([\s\S]*?)<\/span>/i.exec(innerHtml);
    const title = titleMatch ? stripHtml(titleMatch[1]) : `Steam App ${appId}`;

    const imgMatch = /<img[^>]*src="([^"]+)"/i.exec(innerHtml);
    const imageUrl =
      imgMatch?.[1] ??
      `https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/${appId}/header.jpg`;

    const cleanUrl = rawUrl.split('?')[0];
    seen.add(appId);

    games.push({
      id: `steam:${appId}`,
      store: 'steam',
      title,
      description: '100% off limited-time free-to-keep promotion on Steam.',
      imageUrl,
      storeUrl: cleanUrl || `https://store.steampowered.com/app/${appId}/`,
      freeUntil: null,
      status: 'available',
      discoveredAt: now.toISOString(),
    });
  }

  return games;
}

export async function fetchSteamGames(region = 'US'): Promise<StoreFetchResult> {
  const fetchedAt = new Date().toISOString();
  const url = `${STEAM_FREE_SPECIALS_URL}&cc=${encodeURIComponent(region.toUpperCase())}`;
  try {
    const res = await fetch(url, { cache: 'no-store' });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    const json = (await res.json()) as SteamSearchResponse;
    return {
      store: 'steam',
      games: parseSteamSearchHtml(json.results_html ?? ''),
      fetchedAt,
    };
  } catch (err) {
    try {
      const fallbackGames = await fetchFromGamerPower('steam');
      return { store: 'steam', games: fallbackGames, fetchedAt };
    } catch {
      return {
        store: 'steam',
        games: [],
        fetchedAt,
        error: err instanceof Error ? err.message : 'Failed to fetch Steam giveaways',
      };
    }
  }
}
