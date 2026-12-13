import { stripHtml } from '../../shared/format';
import type { FreeGame, StoreId } from '../../types';

export interface GamerPowerItem {
  id: number;
  title?: string;
  thumbnail?: string;
  image?: string;
  description?: string;
  open_giveaway_url?: string;
  gamerpower_url?: string;
  end_date?: string;
  status?: string;
  platforms?: string;
  type?: string;
}

const GAMERPOWER_PLATFORM_QUERY: Partial<Record<StoreId, string>> = {
  epic: 'epic-games-store',
  steam: 'steam',
  gog: 'gog',
};

function matchesStore(item: GamerPowerItem, store: StoreId): boolean {
  const haystack = `${item.platforms ?? ''} ${item.title ?? ''} ${item.open_giveaway_url ?? ''}`.toLowerCase();
  switch (store) {
    case 'epic':
      return haystack.includes('epic');
    case 'steam':
      return haystack.includes('steam');
    case 'gog':
      return haystack.includes('gog');
    case 'indiegala':
      return haystack.includes('indiegala');
    case 'prime':
      return haystack.includes('prime') || haystack.includes('amazon') || haystack.includes('luna');
  }
}

function cleanGiveawayTitle(rawTitle: string): string {
  return stripHtml(rawTitle)
    .replace(/\s*\([^)]*\)\s*giveaway$/i, '')
    .replace(/\s*giveaway$/i, '')
    .trim();
}

function parseEndDate(raw?: string): string | null {
  if (!raw || raw.toUpperCase() === 'N/A') return null;
  const isoCandidate = raw.includes('T') ? raw : raw.replace(' ', 'T') + 'Z';
  const parsed = new Date(isoCandidate);
  return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString();
}

export function parseGamerPowerResponse(
  items: GamerPowerItem[],
  store: StoreId,
  now = new Date(),
): FreeGame[] {
  if (!Array.isArray(items)) return [];

  const games: FreeGame[] = [];
  for (const item of items) {
    if (!item.title) continue;
    if (item.status && item.status.toLowerCase() !== 'active') continue;
    if (item.type && item.type.toLowerCase() !== 'game') continue;
    if (!matchesStore(item, store)) continue;

    games.push({
      id: `${store}:gp-${item.id}`,
      store,
      title: cleanGiveawayTitle(item.title),
      description: stripHtml(item.description ?? 'Limited-time free PC game giveaway.'),
      imageUrl: item.image ?? item.thumbnail ?? '',
      storeUrl: item.open_giveaway_url ?? item.gamerpower_url ?? '',
      freeUntil: parseEndDate(item.end_date),
      status: 'available',
      discoveredAt: now.toISOString(),
    });
  }

  return games;
}

export async function fetchFromGamerPower(store: StoreId): Promise<FreeGame[]> {
  const platformParam = GAMERPOWER_PLATFORM_QUERY[store];
  const url = platformParam
    ? `https://www.gamerpower.com/api/giveaways?platform=${platformParam}&type=game`
    : 'https://www.gamerpower.com/api/giveaways?type=game';

  const res = await fetch(url, { cache: 'no-store' });
  if (res.status === 201) {
    // GamerPower returns HTTP 201 when there are currently 0 active giveaways
    return [];
  }
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }
  const data = (await res.json()) as GamerPowerItem[] | { status?: number };
  if (!Array.isArray(data)) return [];
  return parseGamerPowerResponse(data, store);
}
