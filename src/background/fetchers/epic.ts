import { stripHtml } from '../../shared/format';
import type { FreeGame, StoreFetchResult } from '../../types';
import { fetchFromGamerPower } from './gamerpower';

function buildEpicUrls(region: string): string[] {
  const cc = encodeURIComponent(region.toUpperCase());
  return [
    `https://store-site-backend-static.ak.epicgames.com/freeGamesPromotions?locale=en-US&country=${cc}&allowCountries=${cc}`,
    `https://store-site-backend-static-ipv4.ak.epicgames.com/freeGamesPromotions?locale=en-US&country=${cc}&allowCountries=${cc}`,
  ];
}

interface EpicPromotionalOffer {
  startDate?: string;
  endDate?: string;
  discountSetting?: {
    discountType?: string;
    discountPercentage?: number;
  };
}

interface EpicElement {
  id: string;
  title: string;
  description?: string;
  productSlug?: string | null;
  urlSlug?: string | null;
  catalogNs?: {
    mappings?: Array<{ pageSlug?: string; pageType?: string }>;
  };
  offerMappings?: Array<{ pageSlug?: string; pageType?: string }>;
  keyImages?: Array<{ type?: string; url?: string }>;
  price?: {
    totalPrice?: {
      discountPrice?: number;
      originalPrice?: number;
    };
  };
  countriesBlacklist?: string[] | null;
  countriesWhitelist?: string[] | null;
  promotions?: {
    promotionalOffers?: Array<{
      promotionalOffers?: EpicPromotionalOffer[];
    }>;
  } | null;
}

interface EpicApiResponse {
  data?: {
    Catalog?: {
      searchStore?: {
        elements?: EpicElement[];
      };
    };
  };
}

function pickEpicImage(images?: Array<{ type?: string; url?: string }>): string {
  if (!images || images.length === 0) return '';
  const preferredTypes = [
    'OfferImageWide',
    'DieselStoreFrontWide',
    'Thumbnail',
    'VaultClosed',
  ];
  for (const type of preferredTypes) {
    const found = images.find((img) => img.type === type && img.url);
    if (found?.url) return found.url;
  }
  return images.find((img) => img.url)?.url ?? '';
}

function pickEpicSlug(el: EpicElement): string {
  const mappingSlug =
    el.catalogNs?.mappings?.find((m) => m.pageType === 'productHome')?.pageSlug ??
    el.offerMappings?.find((m) => m.pageType === 'productHome')?.pageSlug ??
    el.productSlug ??
    el.urlSlug ??
    '';
  return mappingSlug.replace(/\/home$/, '');
}

export function parseEpicResponse(
  data: EpicApiResponse,
  now = new Date(),
  region?: string,
): FreeGame[] {
  const elements = data?.data?.Catalog?.searchStore?.elements ?? [];
  const games: FreeGame[] = [];
  const upperRegion = region?.toUpperCase();

  for (const el of elements) {
    if (upperRegion) {
      if (el.countriesBlacklist?.some((c) => c.toUpperCase() === upperRegion)) {
        continue;
      }
      if (
        el.countriesWhitelist &&
        el.countriesWhitelist.length > 0 &&
        !el.countriesWhitelist.some((c) => c.toUpperCase() === upperRegion)
      ) {
        continue;
      }
    }
    const activePromoGroups = el.promotions?.promotionalOffers ?? [];
    let matchingOffer: EpicPromotionalOffer | null = null;

    for (const group of activePromoGroups) {
      for (const offer of group.promotionalOffers ?? []) {
        const isFreeDiscount =
          offer.discountSetting?.discountPercentage === 0 ||
          el.price?.totalPrice?.discountPrice === 0;
        if (!isFreeDiscount) continue;

        const start = offer.startDate ? new Date(offer.startDate) : null;
        const end = offer.endDate ? new Date(offer.endDate) : null;
        if (start && start > now) continue;
        if (end && end < now) continue;

        matchingOffer = offer;
        break;
      }
      if (matchingOffer) break;
    }

    if (!matchingOffer) continue;
    if ((el.price?.totalPrice?.discountPrice ?? 0) !== 0) continue;

    const slug = pickEpicSlug(el);
    const storeUrl = slug
      ? `https://store.epicgames.com/en-US/p/${slug}`
      : 'https://store.epicgames.com/en-US/free-games';

    games.push({
      id: `epic:${el.id}`,
      store: 'epic',
      title: el.title.trim(),
      description: stripHtml(el.description ?? 'Free limited-time giveaway on Epic Games Store.'),
      imageUrl: pickEpicImage(el.keyImages),
      storeUrl,
      freeUntil: matchingOffer.endDate ?? null,
      status: 'available',
      discoveredAt: now.toISOString(),
    });
  }

  return games;
}

export async function fetchEpicGames(region = 'US'): Promise<StoreFetchResult> {
  const fetchedAt = new Date().toISOString();
  let lastError = 'Failed to fetch Epic Games giveaways';

  for (const url of buildEpicUrls(region)) {
    try {
      const res = await fetch(url, { cache: 'no-store' });
      if (!res.ok) {
        lastError = `HTTP ${res.status}`;
        continue;
      }
      const json = (await res.json()) as EpicApiResponse;
      return {
        store: 'epic',
        games: parseEpicResponse(json, new Date(), region),
        fetchedAt,
      };
    } catch (err) {
      lastError = err instanceof Error ? err.message : lastError;
    }
  }

  // Fallback to GamerPower API if Epic CDN is unreachable or blocked
  try {
    const fallbackGames = await fetchFromGamerPower('epic');
    return {
      store: 'epic',
      games: fallbackGames,
      fetchedAt,
    };
  } catch (fallbackErr) {
    const fallbackMsg = fallbackErr instanceof Error ? fallbackErr.message : '';
    return {
      store: 'epic',
      games: [],
      fetchedAt,
      error: fallbackMsg ? `${lastError} (fallback: ${fallbackMsg})` : lastError,
    };
  }
}
