import { stripHtml } from '../../shared/format';
import type { FreeGame, StoreFetchResult } from '../../types';
import { fetchFromGamerPower } from './gamerpower';

const GOG_CATALOG_FREE_URL =
  'https://catalog.gog.com/v1/catalog?limit=20&price=between:0,0&discounted=eq:true&productType=in:game,pack&order=desc:trending';

interface GogCatalogProduct {
  id: string;
  slug?: string;
  title: string;
  coverHorizontal?: string;
  coverVertical?: string;
  price?: {
    finalMoney?: { amount?: string };
    discount?: string | null;
  };
  storeLink?: string;
}

interface GogCatalogResponse {
  products?: GogCatalogProduct[];
}

export function parseGogCatalogResponse(data: GogCatalogResponse, now = new Date()): FreeGame[] {
  const products = data?.products ?? [];
  const games: FreeGame[] = [];

  for (const product of products) {
    const finalAmount = Number(product.price?.finalMoney?.amount ?? '1');
    const isDiscountedFree = finalAmount === 0 && product.price?.discount === '-100%';
    if (!isDiscountedFree) continue;

    const storeUrl =
      product.storeLink ??
      (product.slug ? `https://www.gog.com/en/game/${product.slug}` : 'https://www.gog.com/giveaway');

    games.push({
      id: `gog:${product.id}`,
      store: 'gog',
      title: stripHtml(product.title),
      description: 'DRM-free limited-time 100% off giveaway on GOG.',
      imageUrl: product.coverHorizontal ?? product.coverVertical ?? '',
      storeUrl,
      freeUntil: null,
      status: 'available',
      discoveredAt: now.toISOString(),
    });
  }

  return games;
}

export async function fetchGogGames(region = 'US'): Promise<StoreFetchResult> {
  const fetchedAt = new Date().toISOString();
  const url = `${GOG_CATALOG_FREE_URL}&countryCode=${encodeURIComponent(region.toUpperCase())}`;
  try {
    const res = await fetch(url, { cache: 'no-store' });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    const json = (await res.json()) as GogCatalogResponse;
    return {
      store: 'gog',
      games: parseGogCatalogResponse(json),
      fetchedAt,
    };
  } catch (err) {
    try {
      const fallbackGames = await fetchFromGamerPower('gog');
      return { store: 'gog', games: fallbackGames, fetchedAt };
    } catch {
      return {
        store: 'gog',
        games: [],
        fetchedAt,
        error: err instanceof Error ? err.message : 'Failed to fetch GOG giveaways',
      };
    }
  }
}
