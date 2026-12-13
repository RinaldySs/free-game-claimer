import { stripHtml } from '../../shared/format';
import type { FreeGame, StoreFetchResult } from '../../types';
import { fetchFromGamerPower } from './gamerpower';

const INDIEGALA_FREEBIES_URL = 'https://freebies.indiegala.com/';

export function parseIndieGalaHtml(html: string, now = new Date()): FreeGame[] {
  if (!html) return [];

  const games: FreeGame[] = [];
  const seen = new Set<string>();

  // IndieGala freebie cards typically have class "products-col" or "product-row"
  const cardRegex =
    /<div[^>]*class="[^"]*products-col[^"]*"[^>]*>([\s\S]*?)<\/div>\s*<\/div>\s*<\/div>/gi;

  let match: RegExpExecArray | null;
  while ((match = cardRegex.exec(html)) !== null) {
    const block = match[1];
    const linkMatch = /href="(https:\/\/freebies\.indiegala\.com\/[^"]+)"/i.exec(block);
    if (!linkMatch) continue;

    const storeUrl = linkMatch[1];
    const slug = storeUrl.replace(/\/$/, '').split('/').pop() ?? storeUrl;
    if (seen.has(slug)) continue;
    seen.add(slug);

    const titleMatch =
      /title="([^"]+)"/i.exec(block) ??
      /<div[^>]*class="[^"]*product-title[^"]*"[^>]*>([\s\S]*?)<\/div>/i.exec(block);
    const title = titleMatch ? stripHtml(titleMatch[1]) : slug.replace(/-/g, ' ');

    const imgMatch =
      /data-img-src="([^"]+)"/i.exec(block) ?? /<img[^>]*src="([^"]+)"/i.exec(block);
    const imageUrl = imgMatch?.[1] ?? '';

    games.push({
      id: `indiegala:${slug}`,
      store: 'indiegala',
      title,
      description: 'DRM-free indie game giveaway available on IndieGala Freebies.',
      imageUrl,
      storeUrl,
      freeUntil: null,
      status: 'available',
      discoveredAt: now.toISOString(),
    });
  }

  return games;
}

export async function fetchIndieGalaGames(): Promise<StoreFetchResult> {
  const fetchedAt = new Date().toISOString();
  try {
    const res = await fetch(INDIEGALA_FREEBIES_URL, { cache: 'no-store' });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    const html = await res.text();
    const games = parseIndieGalaHtml(html);
    if (games.length > 0) {
      return { store: 'indiegala', games, fetchedAt };
    }
  } catch {
    // Fall through to GamerPower fallback
  }

  try {
    const fallbackGames = await fetchFromGamerPower('indiegala');
    return { store: 'indiegala', games: fallbackGames, fetchedAt };
  } catch (err) {
    return {
      store: 'indiegala',
      games: [],
      fetchedAt,
      error: err instanceof Error ? err.message : 'Failed to fetch IndieGala giveaways',
    };
  }
}
