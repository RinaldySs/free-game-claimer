import { describe, expect, it } from 'vitest';
import { parseEpicResponse } from '../background/fetchers/epic';
import { parseGamerPowerResponse } from '../background/fetchers/gamerpower';
import { parseGogCatalogResponse } from '../background/fetchers/gog';
import { parseIndieGalaHtml } from '../background/fetchers/indiegala';
import { parsePrimeGamingHtml } from '../background/fetchers/prime';
import { parseSteamSearchHtml } from '../background/fetchers/steam';
import { detectRegionCode, resolveRegionCode } from '../shared/region';

const NOW = new Date('2026-12-08T12:00:00.000Z');

describe('Store giveaway parsers', () => {
  it('parses active free games from Epic Games API and ignores paid/upcoming items', () => {
    const mockEpic = {
      data: {
        Catalog: {
          searchStore: {
            elements: [
              {
                id: 'gtav-1',
                title: 'Grand Theft Auto V',
                description: 'Three very different criminals, one city.',
                catalogNs: {
                  mappings: [{ pageSlug: 'grand-theft-auto-v', pageType: 'productHome' }],
                },
                keyImages: [{ type: 'OfferImageWide', url: 'https://cdn.epic.test/gtav.jpg' }],
                price: { totalPrice: { discountPrice: 0, originalPrice: 2999 } },
                promotions: {
                  promotionalOffers: [
                    {
                      promotionalOffers: [
                        {
                          startDate: '2026-12-03T16:00:00.000Z',
                          endDate: '2026-12-10T16:00:00.000Z',
                          discountSetting: { discountPercentage: 0 },
                        },
                      ],
                    },
                  ],
                },
              },
              {
                id: 'paid-game',
                title: 'Paid Game',
                price: { totalPrice: { discountPrice: 1999, originalPrice: 1999 } },
                promotions: null,
              },
            ],
          },
        },
      },
    };

    const games = parseEpicResponse(mockEpic, NOW);
    expect(games).toHaveLength(1);
    expect(games[0]).toMatchObject({
      id: 'epic:gtav-1',
      store: 'epic',
      title: 'Grand Theft Auto V',
      storeUrl: 'https://store.epicgames.com/en-US/p/grand-theft-auto-v',
      imageUrl: 'https://cdn.epic.test/gtav.jpg',
      freeUntil: '2026-12-10T16:00:00.000Z',
    });
  });

  it('parses 100% off Steam specials and ignores non-100% items', () => {
    const html = `
      <a class="search_result_row" href="https://store.steampowered.com/app/620/Portal_2/?snr=1" data-ds-appid="620">
        <img src="https://steam.test/620.jpg" />
        <span class="title">Portal 2</span>
        <div class="discount_pct">-100%</div>
      </a>
      <a class="search_result_row" href="https://store.steampowered.com/app/400/Portal/" data-ds-appid="400">
        <span class="title">Portal</span>
        <div class="discount_pct">-80%</div>
      </a>
    `;

    const games = parseSteamSearchHtml(html, NOW);
    expect(games).toHaveLength(1);
    expect(games[0]).toMatchObject({
      id: 'steam:620',
      store: 'steam',
      title: 'Portal 2',
      storeUrl: 'https://store.steampowered.com/app/620/Portal_2/',
    });
  });

  it('parses 100% discounted GOG catalog giveaways', () => {
    const games = parseGogCatalogResponse(
      {
        products: [
          {
            id: '12345',
            slug: 'fallout_3_goty',
            title: 'Fallout 3: Game of the Year Edition',
            coverHorizontal: 'https://gog.test/fo3.jpg',
            price: { finalMoney: { amount: '0.00' }, discount: '-100%' },
          },
          {
            id: '99999',
            slug: 'witcher_3',
            title: 'The Witcher 3',
            price: { finalMoney: { amount: '9.99' }, discount: '-75%' },
          },
        ],
      },
      NOW,
    );

    expect(games).toHaveLength(1);
    expect(games[0]).toMatchObject({
      id: 'gog:12345',
      store: 'gog',
      title: 'Fallout 3: Game of the Year Edition',
      storeUrl: 'https://www.gog.com/en/game/fallout_3_goty',
    });
  });

  it('parses IndieGala freebies cards from HTML', () => {
    const html = `
      <div class="products-col">
        <div>
          <a href="https://freebies.indiegala.com/pixel-dungeon-free" title="Pixel Dungeon Free">
            <img data-img-src="https://indiegala.test/pixel.jpg" />
          </a>
        </div>
      </div></div></div>
    `;

    const games = parseIndieGalaHtml(html, NOW);
    expect(games).toHaveLength(1);
    expect(games[0]).toMatchObject({
      id: 'indiegala:pixel-dungeon-free',
      store: 'indiegala',
      title: 'Pixel Dungeon Free',
      imageUrl: 'https://indiegala.test/pixel.jpg',
    });
  });

  it('parses Prime Gaming JSON-LD offers', () => {
    const html = `
      <script type="application/ld+json">
        {"itemListElement":[{"item":{"id":"prime-1","title":"Death Stranding","description":"Reconnect America","offerUrl":"https://gaming.amazon.com/death-stranding","endTime":"2026-12-10T00:00:00.000Z"}}]}
      </script>
    `;

    const games = parsePrimeGamingHtml(html, NOW);
    expect(games).toHaveLength(1);
    expect(games[0]).toMatchObject({
      id: 'prime:prime-1',
      store: 'prime',
      title: 'Death Stranding',
      freeUntil: '2026-12-10T00:00:00.000Z',
    });
  });

  it('parses GamerPower fallback responses and cleans giveaway title suffixes', () => {
    const games = parseGamerPowerResponse(
      [
        {
          id: 501,
          title: 'Skull and Bones Deluxe Edition (Epic Games) Giveaway',
          description: 'Sail the high seas.',
          image: 'https://gp.test/sb.jpg',
          open_giveaway_url: 'https://www.gamerpower.com/open/skull-and-bones',
          end_date: '2026-12-17 16:00:00',
          status: 'Active',
          platforms: 'PC, Epic Games Store',
          type: 'Game',
        },
        {
          id: 502,
          title: 'Expired Game Giveaway',
          status: 'Expired',
          platforms: 'PC, Epic Games Store',
          type: 'Game',
        },
      ],
      'epic',
      NOW,
    );

    expect(games).toHaveLength(1);
    expect(games[0]).toMatchObject({
      id: 'epic:gp-501',
      store: 'epic',
      title: 'Skull and Bones Deluxe Edition',
      freeUntil: '2026-12-17T16:00:00.000Z',
    });
  });

  it('filters out Epic games blacklisted in the selected region', () => {
    const mockEpic = {
      data: {
        Catalog: {
          searchStore: {
            elements: [
              {
                id: 'blocked-id',
                title: 'Courier of the Dead',
                countriesBlacklist: ['ID', 'SG'],
                price: { totalPrice: { discountPrice: 0, originalPrice: 1999 } },
                promotions: {
                  promotionalOffers: [
                    {
                      promotionalOffers: [
                        {
                          startDate: '2026-12-03T16:00:00.000Z',
                          endDate: '2026-12-10T16:00:00.000Z',
                          discountSetting: { discountPercentage: 0 },
                        },
                      ],
                    },
                  ],
                },
              },
            ],
          },
        },
      },
    };

    expect(parseEpicResponse(mockEpic, NOW, 'ID')).toHaveLength(0);
    expect(parseEpicResponse(mockEpic, NOW, 'US')).toHaveLength(1);
  });

  it('detects region from timezone and locale accurately', () => {
    expect(detectRegionCode('Asia/Jakarta', 'en-US')).toBe('ID');
    expect(detectRegionCode('Unknown/Zone', 'en-GB')).toBe('GB');
    expect(resolveRegionCode('id')).toBe('ID');
  });
});
