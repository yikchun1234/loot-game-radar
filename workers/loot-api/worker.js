/**
 * Loot API Worker - Game Data Aggregator
 *
 * Endpoints:
 * GET  /api/reddit-deals    - Proxy Reddit free game deals
 * GET  /api/epic-free       - Fetch Epic Games free titles
 * GET  /api/all-games       - Aggregate all sources (GamerPower + Reddit + Epic)
 *
 * Deploy to: loot-api.yikchun1234.workers.dev
 */

// CORS headers for browser requests
const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

// 2026.12.16.3: one stalled upstream must never stall the whole feed.
const UPSTREAM_TIMEOUT_MS = 10000;
const CHEAPCHARTS_TIMEOUT_MS = 6000;
function fetchWithTimeout(url, init, ms = UPSTREAM_TIMEOUT_MS) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), ms);
  return fetch(url, { ...init, signal: ctrl.signal }).finally(() => clearTimeout(timer));
}

/**
 * Normalize URL to extract app ID for deduplication
 * Converts full URLs to short normalized IDs
 */
function normalizeUrl(url) {
  if (!url) return url;

  // Google Play: extract ?id=com.xxx.yyy
  const playMatch = url.match(/play\.google\.com\/store\/apps\/details\?id=([^&"'#\s]+)/);
  if (playMatch) return 'gplay:' + playMatch[1];

  // App Store: extract /id123456789. 2026.11.13.2: ALSO Apple offer-code REDEEM
  // links (apps.apple.com/redeem?...&id=NNN&code=XXX) and itunes lookup?id=NNN —
  // same numeric app-id space; branch 1 stays byte-identical for old matches.
  const appleMatch = url.match(/apple\.com.*\/id(\d+)/i) || url.match(/apple\.com\/[^\s"']*[?&]id=(\d{4,})/i);
  if (appleMatch) return 'ios:id' + appleMatch[1];

  // Steam: extract /app/12345
  const steamMatch = url.match(/steampowered\.com\/app\/(\d+)/i);
  if (steamMatch) return 'steam:' + steamMatch[1];

  // Epic Games: extract /product/xxx or /p/xxx
  const epicMatch = url.match(/epicgames\.com\/(?:product|p)\/([^/?"'#\s]+)/i);
  if (epicMatch) return 'epic:' + epicMatch[1];

  // GOG: extract /game/xxx
  const gogMatch = url.match(/gog\.com\/game\/([^/?"'#\s]+)/i);
  if (gogMatch) return 'gog:' + gogMatch[1];

  // GamerPower: extract /open/xxx
  const gpMatch = url.match(/gamerpower\.com\/open\/([^/?"'#\s]+)/i);
  if (gpMatch) return 'gp:' + gpMatch[1];

  // Return original URL if no pattern matches
  return url;
}

// Handle OPTIONS preflight
function handleOptions() {
  return new Response(null, { headers: CORS_HEADERS });
}

// Error response
function errorResponse(message, status = 500) {
  return new Response(JSON.stringify({ error: message }), {
    status,
    headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
  });
}

/**
 * Fetch Reddit deals from multiple subreddits
 * GET /api/reddit-deals
 */
async function fetchRedditDeals() {
  const subreddits = ['googleplaydeals', 'FreeGamesOnAndroid', 'AppHookup'];
  const allPosts = [];

  for (const sub of subreddits) {
    try {
      const res = await fetchWithTimeout(`https://www.reddit.com/r/${sub}/new.json?limit=30`, {
        headers: {
          'User-Agent': 'LootRadar/1.0 (Personal Project)',
        },
        cf: { cacheTtl: 86400, cacheEverything: true }, // Cache for 24 hours (Reddit rate limits aggressively)
      });

      if (!res.ok) continue;

      const data = await res.json();
      const posts = data?.data?.children || [];

      for (const post of posts) {
        const title = post.data?.title || '';
        // Filter for free games
        if (!/free|100%|giveaway/i.test(title)) continue;
        // Skip if it's a self-post with no external link
        if (post.data?.is_self) continue;

        // Extract price if present
        const priceMatch = title.match(/(?:\$|€|£)\s?([0-9.]+)/);
        const worth = priceMatch ? `$${priceMatch[1]}` : 'Free';

        // Get image
        let image = 'https://images.unsplash.com/photo-1556438064-2d7646166914?w=400&h=200&fit=crop';
        if (post.data?.preview?.images?.[0]?.source?.url) {
          image = post.data.preview.images[0].source.url.split('?')[0] + '?w=400&h=200&fit=crop';
        } else if (post.data?.thumbnail?.startsWith('http')) {
          image = post.data.thumbnail + '?w=400&h=200&fit=crop';
        }

        // Determine platform
        let platforms = 'Android';
        if (sub === 'AppHookup') platforms = 'iOS/Android';
        if (sub === 'FreeGamesOnAndroid') platforms = 'Android';

        allPosts.push({
          title: title.replace(/\[.*?\]\s*/g, '').trim(), // Remove [Android] tags
          image,
          worth,
          platforms,
          open_giveaway: `https://reddit.com${post.data?.permalink || ''}`,
          published_date: new Date((post.data?.created_utc || 0) * 1000).toISOString(),
          source: `r/${sub}`,
        });
      }
    } catch (err) {
      // Skip failed subreddit
      continue;
    }
  }

  return allPosts;
}

/**
 * Fetch Reddit deals via RSS (more stable than JSON API)
 * GET /api/reddit-rss
 */
async function fetchRedditRSS() {
  const subreddits = [
    { name: 'googleplaydeals', platform: 'Android', domain: 'play.google.com' },
    { name: 'FreeGamesOnAndroid', platform: 'Android', domain: 'play.google.com' },
    { name: 'AppHookup', platform: 'iOS', domain: 'apps.apple.com' }
  ];
  const allPosts = [];

  for (const sub of subreddits) {
    try {
      const res = await fetchWithTimeout(`https://www.reddit.com/r/${sub.name}/.rss?limit=50`, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        },
        cf: { cacheTtl: 86400, cacheEverything: true }, // Cache for 24 hours (Reddit rate limits aggressively)
      });

      if (!res.ok) continue;

      const xml = await res.text();

      // Parse XML entries
      const entryRegex = /<entry>([\s\S]*?)<\/entry>/g;
      let entryMatch;

      while ((entryMatch = entryRegex.exec(xml)) !== null) {
        const entry = entryMatch[1];

        // Extract title
        const titleMatch = entry.match(/<title[^>]*>(.*?)<\/title>/);
        const title = titleMatch ? titleMatch[1].trim() : '';

        // Filter for free games
        if (!/free|100%|giveaway/i.test(title)) continue;

        // Extract Google Play / App Store link from content (not Reddit link)
        const contentMatch = entry.match(/<content[^>]*>([\s\S]*?)<\/content>/);
        let storeLink = '';

        if (contentMatch) {
          const content = contentMatch[1];
          // Extract play.google.com or apps.apple.com link
          const playMatch = content.match(/href="(https:\/\/play\.google\.com\/store\/apps\/details\?id=[^"&]+)/);
          const appleMatch = content.match(/href="(https:\/\/apps\.apple\.com\/[^"&]+)/);

          if (playMatch && sub.domain === 'play.google.com') {
            storeLink = playMatch[1];
          } else if (appleMatch && sub.domain === 'apps.apple.com') {
            storeLink = appleMatch[1];
          }
        }

        // Skip if no valid store link found
        if (!storeLink) continue;

        // Extract published date
        const dateMatch = entry.match(/<published>(.*?)<\/published>/);
        const published = dateMatch ? dateMatch[1] : new Date().toISOString();

        // Extract image (from media:thumbnail or first image in content)
        let image = 'https://images.unsplash.com/photo-1556438064-2d7646166914?w=400&h=200&fit=crop';
        const thumbMatch = entry.match(/<media:thumbnail[^>]+url="([^"]+)"/);
        if (thumbMatch) {
          image = thumbMatch[1];
        } else if (contentMatch) {
          const imgMatch = contentMatch[1].match(/src="([^"]+\.(?:jpg|png|gif)[^"]*)"/);
          if (imgMatch) image = imgMatch[1];
        }

        // Extract price
        const priceMatch = title.match(/(?:\$|€|£)\s?([0-9.]+)/);
        const worth = priceMatch ? `$${priceMatch[1]}` : 'Free';

        allPosts.push({
          title: title.replace(/\[.*?\]\s*/g, '').trim(),
          image,
          worth,
          platforms: sub.platform,
          open_giveaway: storeLink,  // Use the actual store link, not Reddit link
          published_date: published,
          source: `r/${sub.name}`,
        });
      }
    } catch (err) {
      continue;
    }
  }

  return allPosts;
}

/**
 * Fetch Epic Games free titles
 * GET /api/epic-free
 */
async function fetchEpicFreeGames() {
  try {
    const res = await fetchWithTimeout(
      'https://store-site-backend-static.ak.epicgames.com/freeGamesPromotions',
      {
        headers: {
          'Content-Type': 'application/json',
          'User-Agent': 'LootRadar/1.0',
        },
        cf: { cacheTtl: 1800, cacheEverything: true }, // Cache for 30 min
      }
    );

    if (!res.ok) return [];

    const data = await res.json();
    const elements = data?.data?.Catalog?.searchStore?.elements || [];

    return elements
      .filter((e) => {
        const promotions = e.promotions?.promotionalOffers || [];
        return promotions.some((p) =>
          p.promotionalOffers?.some((o) => {
            const endDate = new Date(o.endDate);
            return endDate > new Date();
          })
        );
      })
      // Need a usable store slug — skip entries that have none (would build
      // broken links like store.epicgames.com/product/undefined)
      .filter((e) => e.productSlug || e.slug || e.offerMappings?.[0]?.pageSlug)
      .map((e) => {
        const activePromo = e.promotions.promotionalOffers
          .flatMap((p) => p.promotionalOffers)
          .find((o) => new Date(o.endDate) > new Date());

        const startDate = activePromo?.startDate || '';
        const endDate = activePromo?.endDate || '';
        const storeSlug = e.productSlug || e.slug || e.offerMappings[0].pageSlug;

        return {
          title: e.title,
          image: e.keyImages?.find((k) => k.type === 'OfferImageWide')?.url ||
                 e.keyImages?.[0]?.url || '',
          worth: 'Free',
          platforms: 'PC',
          open_giveaway: `https://store.epicgames.com/product/${storeSlug}`,
          published_date: new Date(startDate).toISOString(),
          endDate: new Date(endDate).toISOString(),
          source: 'Epic Games',
        };
      });
  } catch (err) {
    return [];
  }
}

/**
 * Aggregate all game sources
 * GET /api/all-games?reddit=true&epic=true&gamerpower=true&android=true&ios=true
 *
 * Priority:
 * 1. Reddit RSS (Android + iOS)
 * 2. AppSales (Android fallback if Reddit fails)
 * 3. CheapCharts (iOS fallback if Reddit fails)
 * 4. GamerPower (PC)
 */
async function fetchAllGames(params) {
  // Reddit RSS disabled as of 2026-08-14 — using direct sources instead
  // const includeReddit = params.get('reddit') !== 'false';
  const includeEpic = params.get('epic') !== 'false';
  const includeGamerPower = params.get('gamerpower') !== 'false';
  const includeAndroid = params.get('android') !== 'false';
  const includeIOS = params.get('ios') !== 'false';
  const includeMrMad = params.get('mrmad') !== 'false';

  // Fetch all sources in parallel (Reddit disabled)
  const results = await Promise.allSettled([
    // Android: AppSales
    includeAndroid ? fetchAndroidFreeApps() : Promise.resolve([]),
    // iOS: CheapCharts
    includeIOS ? fetchIOSFreeApps() : Promise.resolve([]),
    // iOS: NewMobileLife RSS
    includeIOS ? fetchNewMobileLife() : Promise.resolve([]),
    includeEpic ? fetchEpicFreeGames() : Promise.resolve([]),
    includeGamerPower ? fetchGamerPowerGames() : Promise.resolve([]),
    // iOS: MR.MAD 瘋先生 (Apple-only; LAST in the array on purpose — the
    // uniqueMap dedup below is first-wins, so when the same ios:id app also
    // comes from CheapCharts/NewMobileLife their cleaner entries keep the
    // card and the mrmad copy is silently absorbed)
    includeMrMad ? fetchMrMadFreeApps() : Promise.resolve([]),
  ]);

  const allGames = [];

  for (const result of results) {
    if (result.status === 'fulfilled') {
      allGames.push(...result.value);
    }
  }

  // Deduplicate by normalized URL (app ID)
  // Keep original URL in open_giveaway, add normalizedId for frontend dedup
  const uniqueMap = new Map();
  allGames.forEach((g) => {
    const key = normalizeUrl(g.open_giveaway);
    if (key && !uniqueMap.has(key)) {
      uniqueMap.set(key, { ...g, normalizedId: key });
    }
  });

  // Cross-source merge: the Epic store API and GamerPower often list the SAME
  // Epic giveaway, but their URLs differ (epic:slug vs gp:slug), so URL-based
  // dedup above can't merge them and users would see two cards per game.
  // Match by cleaned title; keep the Epic-direct entry (clean title + direct
  // store link) and enrich it with GamerPower's real price (Epic says "Free").
  const cleanTitle = (t) =>
    (t || '')
      .toLowerCase()
      .replace(/\(epic games?\)/g, '')
      .replace(/giveaway/g, '')
      .replace(/[^a-z0-9]+/g, ' ')
      .trim();

  const deduped = Array.from(uniqueMap.values());
  const epicDirectByTitle = new Map(); // cleanTitle -> entry from Epic store API
  deduped.forEach((g) => {
    if (g.source === 'Epic Games') epicDirectByTitle.set(cleanTitle(g.title), g);
  });

  const sameGame = (a, b) => {
    if (!a || !b) return false;
    const short = a.length <= b.length ? a : b;
    const long = a.length <= b.length ? b : a;
    return short.length >= 4 && long.includes(short);
  };

  const merged = deduped.filter((g) => {
    const isGpEpicGiveaway =
      (g.open_giveaway || '').includes('gamerpower.com') &&
      (g.platforms || '').includes('Epic Games Store');
    if (!isGpEpicGiveaway) return true;

    const gTitle = cleanTitle(g.title);
    const base = Array.from(epicDirectByTitle.entries()).find(([t]) =>
      sameGame(t, gTitle)
    )?.[1];
    if (!base) return true; // no Epic-direct counterpart — keep GamerPower entry

    // Same game already present from the Epic store API: enrich worth, drop this one
    const baseValue = parseFloat(String(base.worth || '').replace(/[^0-9.]/g, ''));
    const gpValue = parseFloat(String(g.worth || '').replace(/[^0-9.]/g, ''));
    if ((!baseValue || isNaN(baseValue)) && gpValue > 0) base.worth = g.worth;
    return false;
  });

  // No sorting here - let frontend handle sorting
  return merged;
}

/**
 * Fetch GamerPower games (proxy to avoid CORS)
 */
async function fetchGamerPowerGames() {
  try {
    const res = await fetchWithTimeout('https://gamerpower.com/api/giveaways', {
      headers: { 'User-Agent': 'LootRadar/1.0' },
      cf: { cacheTtl: 600, cacheEverything: true }, // Cache for 10 min
    });

    if (!res.ok) return [];

    return await res.json();
  } catch (err) {
    return [];
  }
}

/**
 * Scrape app-sales.net for free Android apps
 * GET /api/android-free
 */
async function fetchAndroidFreeApps() {
  try {
    const res = await fetchWithTimeout('https://www.app-sales.net/nowfree/', {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      },
      cf: { cacheTtl: 7200, cacheEverything: true }, // Cache for 2 hours
    });

    if (!res.ok) return [];

    const html = await res.text();

    // Parse HTML to extract app data
    const apps = [];

    // Match each sale-list-item block
    // Pattern: <div class="card-panel sale-list-item ">...</div>
    const itemRegex = /<div class="card-panel sale-list-item[^"]*">([\s\S]*?)<\/div>\s*<\/div>\s*<\/div>/g;
    let match;

    while ((match = itemRegex.exec(html)) !== null) {
      const block = match[1];

      // Extract title from app-name
      const titleMatch = block.match(/<p class="app-name">\s*([^<]+)</);
      const title = titleMatch ? titleMatch[1].trim() : '';

      // Extract price from price-old
      const priceMatch = block.match(/<div class="price-old">([^<]+)</);
      const worth = priceMatch ? priceMatch[1].trim() : 'N/A';

      // Extract Google Play link
      const linkMatch = block.match(/href="(https:\/\/play\.google\.com\/store\/apps\/details\?id=[^"]+)"/);
      const open_giveaway = linkMatch ? linkMatch[1] : '';

      // Extract icon
      const iconMatch = block.match(/<div class="app-icon"><img src="([^"]+)"/);
      const image = iconMatch ? iconMatch[1] : 'https://images.unsplash.com/photo-1607252654015-f84f1b578d51?w=400&h=200&fit=crop';

      if (title && open_giveaway) {
        apps.push({
          id: 'android_' + title.slice(0, 30),
          title,
          image,
          worth,
          platforms: 'Android',
          open_giveaway,
          published_date: new Date().toISOString(),
          source: 'AppSales',
        });
      }
    }

    return apps;
  } catch (err) {
    return [];
  }
}

/**
 * Fetch iOS free apps from CheapCharts API
 * GET /api/ios-free
 */
async function fetchIOSFreeApps() {
  try {
    const res = await fetchWithTimeout(
      'https://buster.cheapcharts.de/v1/OfferList.php?store=itunes&listType=nowfree&country=us&itemType=apps&genreIds=0&quality=hd&sort=latestPricechange&offset=0&limit=50&releaseYear=1900-2026&offers=all&plattform=1&paid=1&priceRange=all',
      {
        headers: { 'User-Agent': 'LootRadar/1.0' },
        cf: { cacheTtl: 7200, cacheEverything: true }, // Cache for 2 hours
      },
      CHEAPCHARTS_TIMEOUT_MS
    );

    if (!res.ok) return [];

    const data = await res.json();
    const apps = data?.results?.apps || [];

    return apps.map(a => ({
      id: 'ios_' + (a.itunesItemId || a.title || '').slice(0, 30),
      title: a.title || '',
      image: a.imageMediumUrl || 'https://images.unsplash.com/photo-1591337676887-a21bfc42dd5b?w=400&h=200&fit=crop',
      worth: a.priceBefore ? `$${a.priceBefore}` : 'N/A',
      platforms: 'iOS',
      open_giveaway: a.iTunesUrl || '',
      published_date: a.priceLastChangeDate ? new Date(a.priceLastChangeDate).toISOString() : new Date().toISOString(),
      source: 'CheapCharts',
    }));
  } catch (err) {
    return [];
  }
}

/**
 * Fetch free iOS apps from NewMobileLife (流動日報) RSS feed
 * Only includes items categorized as "iPhone Apps"
 * GET /api/newmobilelife
 */
async function fetchNewMobileLife() {
  try {
    const res = await fetchWithTimeout(
      'https://www.newmobilelife.com/category/apps-%e6%83%85%e5%a0%b1/%e9%99%90%e6%99%82%e5%85%8d%e8%b2%bb%e6%83%85%e5%a0%b1/feed/',
      {
        headers: { 'User-Agent': 'LootRadar/1.0 (Personal Project)' },
        cf: { cacheTtl: 7200, cacheEverything: true }, // Cache for 2 hours
      }
    );

    if (!res.ok) return [];

    const xml = await res.text();

    // Parse each <item> block
    const itemRegex = /<item>([\s\S]*?)<\/item>/g;
    const apps = [];
    let match;

    while ((match = itemRegex.exec(xml)) !== null) {
      const item = match[1];

      // Only include items with "iPhone Apps" category
      if (!item.includes('<category><![CDATA[iPhone Apps]]></category>')) continue;

      // Extract title (headline from RSS)
      const titleMatch = item.match(/<title>(.*?)<\/title>/);
      const title = titleMatch ? titleMatch[1].trim() : '';

      // Extract pubDate
      const pubDateMatch = item.match(/<pubDate>(.*?)<\/pubDate>/);
      const pubDate = pubDateMatch ? pubDateMatch[1] : new Date().toISOString();

      // Get content:encoded (full article content)
      const contentMatch = item.match(/<content:encoded><!\[CDATA\[([\s\S]*?)\]\]><\/content:encoded>/);
      const content = contentMatch ? contentMatch[1] : '';

      // If no content:encoded, fall back to description
      const descMatch = item.match(/<description><!\[CDATA\[([\s\S]*?)\]\]><\/description>/);
      const description = descMatch ? descMatch[1] : '';
      const fullContent = content || description;

      // Extract App Store link
      const storeLinkMatch = fullContent.match(/href="(https?:\/\/[^"]*apps\.apple\.com[^"]*)"/);
      const storeLink = storeLinkMatch ? storeLinkMatch[1] : '';

      // Skip if no valid App Store link
      if (!storeLink) continue;

      // Extract app name from "應用名稱：" or "应用名称："
      const appNameMatch = fullContent.match(/應?用名?稱[：:]\s*([^<\n]+)/);
      const appName = appNameMatch ? appNameMatch[1].trim() : '';

      // Use app name as title if available, otherwise extract from RSS title
      // RSS title format: "描述 原價 US $XX.XX《AppName》限時免費"
      let finalTitle = appName || title;
      const titleAppNameMatch = title.match(/《(.*?)》/);
      if (!appName && titleAppNameMatch) {
        finalTitle = titleAppNameMatch[1];
      }

      // Extract image (first <img src="..."> in content)
      const imgMatch = fullContent.match(/<img[^>]+src="([^"]+)"/);
      const image = imgMatch ? imgMatch[1] : '';

      // Extract original price from description/title
      // Format: "原價 US $19.99" → worth = "$19.99"
      // Frontend shows: "Worth $19.99" (strikethrough) + "Free" (green below)
      const priceMatch = (description + ' ' + title).match(/原價\s*(?:US\s*)?\$\s*([0-9.]+)/);
      const worth = priceMatch ? `$${priceMatch[1]}` : 'Free';

      apps.push({
        title: finalTitle,
        image: image || 'https://images.unsplash.com/photo-1591337676887-a21bfc42dd5b?w=400&h=200&fit=crop',
        worth,
        platforms: 'iOS',
        open_giveaway: storeLink,
        published_date: pubDate,
        source: 'NewMobileLife',
      });
    }

    return apps;
  } catch (err) {
    return [];
  }
}

/**
 * Fetch free iOS apps from MR.MAD (瘋先生, mrmad.com.tw) — Apple-only edition.
 * User verdict 2026-11-30: 「我完全直拿apps.apple.com的游戏，就是如果不是苹果的
 * 都不拿」+ 「要怎样确定这个app不会出现两次」. Uniqueness answer: every item is
 * emitted with the CANONICAL https://apps.apple.com/app/id<NNN> open_giveaway,
 * so normalizeUrl() yields the same ios:id<NNN> identity CheapCharts /
 * NewMobileLife already use — the shared uniqueMap dedup in fetchAllGames
 * absorbs cross-source duplicates (first-wins; mrmad is polled LAST in the
 * results array, so the cleaner existing entries keep the card).
 *
 * Pipeline — mrmad feeds ship EXCERPT-only RSS (no content:encoded, verified
 * 2026-11-30), unlike NewMobileLife, so the store link comes from the article
 * page itself:
 *   1. parse BOTH feeds (category 限時免費 + tag 限免), dedupe by article link;
 *   2. category gate: keep only items whose RSS <category> set mentions
 *      ios/iphone (mrmad tags inconsistently as iphone / ios / iOS遊戲 —
 *      per user 「我看到 <category>iphone</category> 这个可以识别到」). Pure
 *      Android/PC giveaways carry no Apple category and are skipped cheaply;
 *   3. fetch each candidate article (CF-cached 24h — WP article markup is
 *      immutable) and take the FIRST apps.apple.com .../id<NNN> link. No link
 *      → item DROPPED (never pollute the feed with untrackable entries; e.g.
 *      DearMob installer / Ubisoft launcher giveaways stay out by design);
 *   4. fetch the canonical apps.apple.com store page and take og:title +
 *      largest square mzstatic icon (official name/artwork — fixes the
 *      「名字很乱」news-headline problem at the source; 2026-11-30: iTunes
 *      lookup REMOVED, blocked from both CF egress and the user network).
 *      NO real artwork (delisted 404 / region-blocked / page unreachable)
 *      → item DROPPED entirely per user rule 「如果mr.mad没有照片的话，
 *      都不要display吧」 — no placeholder images ever enter the feed.
 * Price (2026-11-30, part 2): parsed from headline AND article body — explicit
 * US$ (or trailing 美元/美金) wins; NT$ / 原價…元 (TW site convention) is
 * converted at a static TWD-per-USD rate so the wallet total never mixes raw
 * currencies; vague text (近千元/數百元, no digits) stays "Free".
 * GET /api/mrmad
 */
async function fetchMrMadFreeApps() {
  const MR_MAD_TWD_PER_USD = 31.5; // static approximation — revisit quarterly
  try {
    const feedUrls = [
      'https://mrmad.com.tw/category/3c-information/free-app/feed',
      'https://mrmad.com.tw/tag/' + encodeURIComponent('限免') + '/feed',
    ];
    const feedTexts = await Promise.allSettled(
      feedUrls.map((u) =>
        fetchWithTimeout(u, {
          headers: { 'User-Agent': 'LootRadar/1.0 (Personal Project)' },
          cf: { cacheTtl: 7200, cacheEverything: true },
        }).then((r) => (r.ok ? r.text() : ''))
      )
    );

    // Step 1+2: collect Apple-categorized candidate articles, deduped by link
    const byLink = new Map();
    for (const ft of feedTexts) {
      if (ft.status !== 'fulfilled' || !ft.value) continue;
      const itemRegex = /<item>([\s\S]*?)<\/item>/g;
      let match;
      while ((match = itemRegex.exec(ft.value)) !== null) {
        const item = match[1];
        const linkMatch = item.match(/<link>(.*?)<\/link>/);
        const link = linkMatch ? linkMatch[1].trim() : '';
        if (!link || byLink.has(link)) continue;
        const cats = item.match(/<category>(?:<!\[CDATA\[)?(.*?)(?:\]\]>)?<\/category>/g) || [];
        if (!cats.some((c) => /ios|iphone/i.test(c))) continue; // Apple-only gate
        const titleMatch = item.match(/<title>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/title>/);
        const pubMatch = item.match(/<pubDate>(.*?)<\/pubDate>/);
        byLink.set(link, {
          link,
          title: titleMatch ? titleMatch[1].trim() : '',
          pubDate: pubMatch ? pubMatch[1] : '',
        });
      }
    }

    // newest first; hard cap keeps one worker run's fan-out bounded
    const candidates = Array.from(byLink.values())
      .sort((a, b) => new Date(b.pubDate || 0) - new Date(a.pubDate || 0))
      .slice(0, 10);

    // Step 3: article HTML → first apps.apple.com numeric app id
    const fetched = await Promise.allSettled(
      candidates.map(async (c) => {
        const res = await fetchWithTimeout(c.link, {
          headers: { 'User-Agent': 'LootRadar/1.0 (Personal Project)' },
          cf: { cacheTtl: 86400, cacheEverything: true },
        });
        if (!res.ok) return null;
        const html = await res.text();
        const idMatch = html.match(/apps\.apple\.com\/[^"'\s<>]*?id(\d{4,})/i);
        if (!idMatch) return null;
        // Visible text for 原價 extraction (2026-11-30: prices live in the BODY,
        // not the headline — title-only parsing left most items at "Free").
        const bodyText = html
          .replace(/<script[\s\S]*?<\/script>/gi, ' ')
          .replace(/<style[\s\S]*?<\/style>/gi, ' ')
          .replace(/<[^>]+>/g, ' ')
          .slice(0, 40000);
        return { ...c, appId: idMatch[1], priceText: c.title + ' ' + bodyText };
      })
    );

    // mrmad-internal dedup: same app reported in two articles → newest wins
    // (candidates are already newest-first, so first insert wins)
    const byId = new Map();
    for (const f of fetched) {
      if (f.status === 'fulfilled' && f.value && !byId.has(f.value.appId)) {
        byId.set(f.value.appId, f.value);
      }
    }

    // Step 4: official name + artwork scraped from the App Store page itself.
    // 2026-11-30 FIX: itunes.apple.com/lookup proved UNREACHABLE both from
    // Cloudflare egress and from the user's own network (every prod item
    // silently fell back to headlines). apps.apple.com pages answer 200 with
    // og:title + mzstatic icon thumbs, so scrape those directly — user's own
    // suggestion 「为什么不能直接用apps.apple.com里面拿名字和照片」.
    const apps = [];
    for (const a of byId.values()) {
      const storeUrl = 'https://apps.apple.com/app/id' + a.appId;
      let title = '';
      let image = '';
      try {
        const pres = await fetchWithTimeout(storeUrl, {
          headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' },
          cf: { cacheTtl: 86400, cacheEverything: true },
        });
        if (pres.ok) {
          const phtml = await pres.text();
          const ogT = phtml.match(/<meta[^>]*property=["']og:title["'][^>]*content=["']([^"']+)["']/i);
          if (ogT) title = ogT[1].replace(/\s[-–—]\s*App Store.*$/i, '').trim();
          // App icon = the LARGEST SQUARE mzstatic thumb on the page. Real URL
          // shapes (verified live 2026-11-30): host isN-ssl, size token glued to
          // the file stem with varying modifiers (.mill stems, bb/wa/png/webp),
          // screenshots are NON-square (1200x630wa) — the \1x backreference
          // equality rejects them by construction. Use the URL as-is (no
          // rewriting CDN addresses and praying).
          let best = '';
          let bestN = 0;
          const thumbs = phtml.matchAll(/https:\/\/[^\s"'<>]*mzstatic\.com[^\s"'<>]*?(\d{3,4})x\1\w*\.(?:jpg|png|webp)/gi);
          for (const mt of thumbs) {
            if (+mt[1] > bestN) { best = mt[0]; bestN = +mt[1]; }
          }
          image = best;
        }
      } catch (e) {
        /* store page unreachable / delisted 404 → headline fallback below */
      }
      // User rule 2026-11-30: 「如果mr.mad没有照片的话，都不要display吧」 —
      // no real artwork means delisted / region-blocked / unreachable: hide it
      // instead of showing an unsplash placeholder + headline card.
      if (!image) continue;
      if (!title) {
        const book = a.title.match(/《(.*?)》/);
        title = book ? book[1] : a.title;
      }
      // 原價 from headline + body. Explicit US$ (before OR after the number)
      // wins; NT$ and bare 原價…元 (TW site = New NT$) are converted at the
      // static rate so client sort/wallet math stay single-currency USD.
      // matchAll + first POSITIVE value: mrmad tutorials litter the body with
      // 「NT$0」 checkpoint instructions (live-verified on the Pixie article) —
      // a first-match regex would latch onto 0 and lose the real price.
      let usdVal = 0;
      const pt = a.priceText || a.title;
      const pnum = (s) => parseFloat(String(s).replace(/,/g, ''));
      const usCands = [...pt.matchAll(/(?:US\s*\$|USD\s*\$?)\s*([0-9][0-9,.]*)/gi), ...pt.matchAll(/([0-9][0-9,.]*)\s*(?:美元|美金)/g)];
      for (const m of usCands) { const v = pnum(m[1]); if (v > 0) { usdVal = v; break; } }
      if (!usdVal) {
        const twCands = [...pt.matchAll(/NT\s?\$\s*([0-9][0-9,.]*)/gi), ...pt.matchAll(/原[價价]\s*([0-9][0-9,.]*)\s*元/g)];
        for (const m of twCands) { const v = pnum(m[1]); if (v > 0) { usdVal = v / MR_MAD_TWD_PER_USD; break; } }
      }
      apps.push({
        title,
        image,
        worth: usdVal ? '$' + usdVal.toFixed(2) : 'Free',
        platforms: 'iOS',
        open_giveaway: storeUrl,
        published_date: a.pubDate ? new Date(a.pubDate).toISOString() : new Date().toISOString(),
        source: 'MR.MAD',
      });
    }
    return apps;
  } catch (err) {
    return [];
  }
}

// Main request handler
export default {
  async fetch(request) {
    const url = new URL(request.url);
    const pathname = url.pathname;

    // Handle CORS preflight
    if (request.method === 'OPTIONS') {
      return handleOptions();
    }

    // Route: GET /api/reddit-deals
    if (pathname === '/api/reddit-deals') {
      try {
        const deals = await fetchRedditDeals();
        return new Response(JSON.stringify(deals), {
          headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
        });
      } catch (err) {
        return errorResponse('Failed to fetch Reddit deals: ' + err.message);
      }
    }

    // Route: GET /api/reddit-rss (more stable)
    if (pathname === '/api/reddit-rss') {
      try {
        const deals = await fetchRedditRSS();
        return new Response(JSON.stringify(deals), {
          headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
        });
      } catch (err) {
        return errorResponse('Failed to fetch Reddit RSS: ' + err.message);
      }
    }

    // Route: GET /api/epic-free
    if (pathname === '/api/epic-free') {
      try {
        const games = await fetchEpicFreeGames();
        return new Response(JSON.stringify(games), {
          headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
        });
      } catch (err) {
        return errorResponse('Failed to fetch Epic games: ' + err.message);
      }
    }

    // Route: GET /api/android-free
    if (pathname === '/api/android-free') {
      try {
        const apps = await fetchAndroidFreeApps();
        return new Response(JSON.stringify(apps), {
          headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
        });
      } catch (err) {
        return errorResponse('Failed to fetch Android apps: ' + err.message);
      }
    }

    // Route: GET /api/ios-free
    if (pathname === '/api/ios-free') {
      try {
        const apps = await fetchIOSFreeApps();
        return new Response(JSON.stringify(apps), {
          headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
        });
      } catch (err) {
        return errorResponse('Failed to fetch iOS apps: ' + err.message);
      }
    }

    // Route: GET /api/newmobilelife (iOS free apps from 流動日報)
    if (pathname === '/api/newmobilelife') {
      try {
        const apps = await fetchNewMobileLife();
        return new Response(JSON.stringify(apps), {
          headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
        });
      } catch (err) {
        return errorResponse('Failed to fetch NewMobileLife apps: ' + err.message);
      }
    }

    // Route: GET /api/mrmad (iOS free apps from MR.MAD 瘋先生)
    if (pathname === '/api/mrmad') {
      try {
        const apps = await fetchMrMadFreeApps();
        return new Response(JSON.stringify(apps), {
          headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
        });
      } catch (err) {
        return errorResponse('Failed to fetch MR.MAD apps: ' + err.message);
      }
    }

    // Route: GET /api/all-games
    if (pathname === '/api/all-games') {
      try {
        const games = await fetchAllGames(url.searchParams);
        return new Response(JSON.stringify(games), {
          headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
        });
      } catch (err) {
        return errorResponse('Failed to fetch all games: ' + err.message);
      }
    }

    // Root path - show API info
    if (pathname === '/') {
      return new Response(
        JSON.stringify({
          name: 'Loot API',
          version: '1.1',
          endpoints: {
            'GET /api/reddit-deals': 'Fetch free game deals from Reddit',
            'GET /api/epic-free': 'Fetch Epic Games free titles',
            'GET /api/android-free': 'Scrape free Android apps from AppSales',
            'GET /api/newmobilelife': 'Fetch free iOS apps from NewMobileLife (流動日報)',
            'GET /api/mrmad': 'Fetch free iOS apps from MR.MAD (瘋先生) — Apple-only, store id keyed',
            'GET /api/all-games': 'Aggregate all sources (gamerpower + reddit + epic + android + newmobilelife + mrmad)',
          },
          params: {
            reddit: 'true|false (default: true)',
            epic: 'true|false (default: true)',
            gamerpower: 'true|false (default: true)',
            android: 'true|false (default: true)',
          },
        }),
        { headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } }
      );
    }

    // 404
    return new Response('Not Found', { status: 404 });
  },
};
