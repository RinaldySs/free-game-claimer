import { stripHtml } from '../../shared/format';
import type { FreeGame, StoreFetchResult } from '../../types';
import { fetchFromGamerPower } from './gamerpower';

const PRIME_GAMING_HOME_URL = 'https://luna.amazon.com/claims/home';

interface PrimeOfferNode {
  id?: string;
  title?: string;
  description?: string;
  assets?: {
    cardImage?: { url?: string };
    heroImage?: { url?: string };
  };
  externalLink?: string;
  offerUrl?: string;
  endTime?: string;
}

export function parsePrimeGamingHtml(html: string, now = new Date()): FreeGame[] {
  if (!html) return [];

  const games: FreeGame[] = [];
  const seen = new Set<string>();

  // Extract embedded JSON-LD or initial state payloads when available
  const scriptRegex = /<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi;
  let scriptMatch: RegExpExecArray | null;
  while ((scriptMatch = scriptRegex.exec(html)) !== null) {
    try {
      const parsed = JSON.parse(scriptMatch[1]) as
        | { itemListElement?: Array<{ item?: PrimeOfferNode }> }
        | PrimeOfferNode[];
      const nodes: PrimeOfferNode[] = Array.isArray(parsed)
        ? parsed
        : (parsed.itemListElement ?? []).map((el) => el.item ?? {});

      for (const node of nodes) {
        if (!node.title) continue;
        const idKey = node.id ?? node.title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
        if (seen.has(idKey)) continue;
        seen.add(idKey);

        games.push({
          id: `prime:${idKey}`,
          store: 'prime',
          title: stripHtml(node.title),
          description: stripHtml(
            node.description ?? 'Included free with Amazon Prime Gaming membership.',
          ),
          imageUrl: node.assets?.cardImage?.url ?? node.assets?.heroImage?.url ?? '',
          storeUrl: node.offerUrl ?? node.externalLink ?? PRIME_GAMING_HOME_URL,
          freeUntil: node.endTime ?? null,
          status: 'available',
          discoveredAt: now.toISOString(),
        });
      }
    } catch {
      // Ignore non-matching JSON-LD blocks
    }
  }

  return games;
}

export async function fetchPrimeGames(): Promise<StoreFetchResult> {
  const fetchedAt = new Date().toISOString();
  try {
    const res = await fetch(PRIME_GAMING_HOME_URL, { cache: 'no-store' });
    if (res.ok) {
      const html = await res.text();
      const directGames = parsePrimeGamingHtml(html);
      if (directGames.length > 0) {
        return { store: 'prime', games: directGames, fetchedAt };
      }
    }
  } catch {
    // Fall through to GamerPower fallback
  }

  try {
    const fallbackGames = await fetchFromGamerPower('prime');
    return { store: 'prime', games: fallbackGames, fetchedAt };
  } catch (err) {
    return {
      store: 'prime',
      games: [],
      fetchedAt,
      error: err instanceof Error ? err.message : 'Failed to fetch Prime Gaming offers',
    };
  }
}
