<div align="center">
  <h1>🎮 LootRadar</h1>
  <p><i>The ultimate, zero-build web dashboard for tracking free games and limited-time deals across the multiverse. Runs entirely in your browser!</i></p>
  
  <a href="https://gamelootradar.us.ci/">
    <img src="https://img.shields.io/badge/🔥_LIVE_APP-gamelootradar.us.ci-FF416C?style=for-the-badge&logo=cloudflare&logoColor=white" alt="Live View">
  </a>
  
  <br>
  
  <img src="https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white" alt="HTML5">
  <img src="https://img.shields.io/badge/Tailwind_CSS-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white" alt="Tailwind CSS">
  <img src="https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black" alt="Vanilla JS">
  <img src="https://img.shields.io/badge/Zero--Build-HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white" alt="Zero Build">
  
  <br>
  
  <img src="https://img.shields.io/badge/PWA-5A0FC8?style=for-the-badge&logo=pwa&logoColor=white" alt="PWA Ready">
  <img src="https://img.shields.io/badge/Cloudflare-F38020?style=for-the-badge&logo=cloudflare&logoColor=white" alt="Cloudflare">
  <img src="https://img.shields.io/badge/Workers-API-orange?style=for-the-badge&logo=cloudflare&logoColor=white" alt="Cloudflare Workers">
  <img src="https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css3&logoColor=white" alt="CSS3">
  <img src="https://img.shields.io/badge/License-PolyForm_NC_1.0.0-yellow.svg?style=for-the-badge" alt="License: PolyForm Noncommercial 1.0.0">
  <img src="https://img.shields.io/badge/version-2026.12.23.1-blue?style=for-the-badge" alt="Current version">

  <br><br>

  <img src="https://img.shields.io/github/last-commit/yikchun1234/loot-game-radar?style=for-the-badge" alt="Last Commit">
  <img src="https://img.shields.io/github/repo-size/yikchun1234/loot-game-radar?style=for-the-badge" alt="Repo Size">
  
</div>

---

### ✨ Features
* 🌍 **Universal Tracking:** Automatically scrapes and aggregates free game deals from Steam, Epic Games, Prime Gaming, GOG, Ubisoft, iOS, Android, and Consoles. Powered by **Cloudflare Worker API** with multi-source data: **AppSales** (Android) + **CheapCharts** (iOS) + **NewMobileLife RSS** (iOS free apps) + **MR.MAD 瘋先生** (Apple-only iOS giveaways: RSS → article-level App Store ID extraction → official App Store name & artwork scraped from the store page; items without real artwork are hidden, and cross-source duplicates are absorbed by first-wins dedup, with a `?mrmad=false` kill switch server-side) + **Epic Games Store API** + **GamerPower** (PC). Features **URL normalization & ID-based deduplication** (converts full store URLs to short IDs like `gplay:com.example.app`, `ios:id123`, `epic:slug`, `gp:slug`) with persistent publish date tracking across data sources — plus **cross-source duplicate merging**: when the same Epic giveaway appears from both the Epic Store API and GamerPower, the entries are merged into one card automatically (feed, library, and re-claim protection included)! And when two **same-name** deals turn out to be verifiably **different apps** (different store IDs/URLs), a purple **IGNORE** option hides that name group from the legacy name-view — backed by a synced ignore registry (rides along in your OPFS snapshot, so it follows you across devices) with an undo-capable, collapsible IGNORED summary panel; apps sharing the same package ID can never be "ignored" apart, since they ARE the same app.
* 💰 **My Loot Library & Wallet:** Keep a permanent record of every game you claim. The app automatically calculates your **Total Lifetime Savings**. Manage your library with precision by removing expired, failed, or paywalled games (featuring custom visual UI states) to keep your financial stats 100% accurate, with full support to reclaim them later! Features **Grid/List View toggle**, **clickable cards** (link directly to store pages), **collapsible dropdowns** on mobile for space-saving, and smart sort options including **Date: Recently Claimed** (default), **Date: Oldest Claimed**, **Date: Newest/Oldest Deal**, **Price**, and **Name A-Z/Z-A**. Delete reasons include expired, failed, paywall, not interested, and duplicate — with **duplicate items** instantly removed without history tracking.
* 🎯 **Smart Feed Filter & Status Marking:** Filter the main feed by any combination of **six item statuses** — 🟡 Unclaimed, 🟢 Claimed, 🟠 Expired, 🔴 Failed, 🌸 Paywall, ⚪ Not Interested — with live per-status count chips, one-tap **Select All / None** pills, and an **Expiring Soon** toggle. Your filter selection can **persist across restarts** (opt-in "Remember filters" checkbox, default: everything open). Every card carries a ✏️ **mark-status button** that opens the same reason picker as the library: the card stays right on the feed wearing its new status and can always be filtered back. Two safety nets make sure **items can never get lost in your own filter**: claiming something your filter hides pops a glowing, no-timeout **confirm card** ("Keep it?" — Yes keeps, No changes status), and marking a status that's currently filtered off automatically unhides it.
* 🔎 **Instant Search (Feed + Library):** A dedicated **sticky search row** (frosted-glass seam, never overlaps the header) with a typewriter-animated placeholder cycling through a large random pool. Searches titles across the main feed and your library in real time, with **matched cards highlighted** so results pop visually.
* 📊 **Loot Analytics Dashboard:** A zero-dependency, 100% Vanilla JS and SVG-powered statistics dashboard. Features: interactive **Donut Charts** for platform breakdown & removal reasons, **scrollable Monthly Activity Bar Chart** with **tap-to-reveal animations**, **Monthly Savings Bar**, **Store Activity** monthly stacked bars (free-game releases per store, per month), **Keep Rate** stat card, **Claim Time & Removal Calendar Heatmaps** (GitHub-style), **Top 10 Most Valuable Claims**, **Price Distribution Histogram**, **Savings Forecast** line chart, stat cards (**Average Claim Value, Claim Reaction Time, Best Haul Day**), **Gamer Profile Radar**, **Claim Speed Distribution**, **Monthly Trend Comparison** (year-over-year or month-over-month, bucketed by claim date), and a Robinhood-style **Wealth Growth Line Chart** with an interactive date scrubber and a **draggable date-range bar** to zoom any period.
* 🌌 **Loot Globe (3D Collection Sky):** One layered constellation for your whole collection: a **glowing golden main core** (a luminous orb with a soft halo — a visual nod to living-neural-network dashboards) at the center wired to three **dimension hubs** — **Platform**, **Store**, **Month** — which branch into value hubs (Epic, Steam, October…) holding your game **stars**. Every star hangs from ALL three of its dimensions at once, so tapping a game lights up its whole relation chain — its month, store and platform hubs, the path up to the main core, plus every fellow star sharing any of those hubs — while the rest of the sky fades back **and the lit links glow champagne gold**. Tap a hub to light its entire branch; tap again to release. No mode switching, no dropdown — one sky has it all. A **time slider** replays your history: new stars **pop in** as you drag toward today and **fold away** when you drag back, **each link growing in and out together with the dots it connects** (no more bare constellation lines hanging around before their stars arrive), and a play button sweeps the growth from your very first claim; the bottom bar sits raised above the screen edge so swiping it never triggers the phone's home/close gesture. The panel shows an interactive mini preview; one tap opens the immersive fullscreen globe. The 3D engine (three.js + 3d-force-graph) is **lazy-loaded from pinned CDN builds** only when you actually open the globe — the feed and dashboard never pay the cost — and browsers without WebGL get a graceful text fallback instead of a broken canvas. (Retired: the Streak Flame panel and Claim Streak card — a leaderboard that scored you for skipping days read as pressure, not celebration; and the group-by dropdown — replaced by the always-visible layered sky.)
* 🎉 **Loot Wrapped (Seasonal Share Card):** A Spotify-Wrapped-style yearly recap rendered entirely on an HTML canvas (1080×1920, exact 9:16 story ratio) with a **5-card carousel** — **CLAIM HEATMAP → LOOT SOURCES → CLAIM RHYTHM → TOP 10 GAMES → Loot Wrapped numbers** — each with its own PNG filename and the same **built-in QR code** pointing to the live app. The cards cover games claimed, total saved, favorite store, fastest claim, midnight raids, best haul day, biggest haul, a 12-month activity strip, source breakdown, hour buckets, and a claim heatmap with longest streak and busiest claim day. Swipe or use arrows/keyboard to move between cards; a default-off Web Audio lo-fi toggle can be switched on. A year only unlocks when that year's Wrapped season opens on **Dec 14** — a January claim never unlocks the new year. When two or more years are unlocked the picker also offers **Lifetime**; when only one year is unlocked the picker disappears entirely in favor of one long **Generate My Card** button. Wrapped is **season-limited**: the panel appears from **Dec 14 to Jan 7**, with a live **"Share before close" countdown** rendered as a true airport split-flap board — each digit is sliced at a seam and its top half physically falls (revealing the new number underneath) as the deadline (**Jan 7, 23:59:59**) approaches — rarity is the feature. (Developers can preview it year-round via Hidden Developer Mode.)
* ⚙️ **Settings Panel:** Unified settings hub with **QR Code sharing** (scan to share app with friends), **Language selector**, **Theme toggle** (Light/Dark), **Device Sync** controls, and **platform enable toggles** — switch off any store platform you don't care about and its tab plus its cards in the All-view feed disappear instantly (tabs that are disabled while active fall back to All; disabled-but-still-visible rules keep you from ever staring at an empty feed). Features native Web Share API support on mobile for one-tap sharing.
* **Graphics Quality Settings:** Settings → Graphics offers **High / Medium / Low**, saved in `lootradar_graphics_quality` and applied instantly via `html[data-gfx]`. **High** keeps every animation, transition, blur and globe effect; **Medium** turns off dashboard-only motion (`#stats-modal`, globe/charts) and freezes decorative infinite loops (Wrapped orb drift + banner glow) while one-shot feedback motion — feed wave, cards, toasts, countdown flip — stays; **Low** turns off all animation/transition/blur, hides Wrapped orbs, stops the globe, and caps render DPR at 1 (Medium 1.5 / High 2.5). The first-run Field Guide teaches this control in the Feed step across all 10 languages.
* **Resilient Feed Loading:** The Worker call and the direct GamerPower fallback start in parallel. Every Worker upstream fetch is capped at 10s (CheapCharts 6s), and a timed-out source returns an empty array only — it never blocks the other sources or touches user data. The frontend uses a shared 10s abort gate, then waits for both paths with `Promise.allSettled` before a single merge, dedupe, sort and render. The loading UI stays up until merge is complete, so there is no partial feed render and no date/dedupe jump.
* **Minimal SEO:** canonical URL, `robots` index/follow, Open Graph and Twitter cards using the same-origin 512px icon, `robots.txt`, `sitemap.xml`, and one `WebApplication` JSON-LD block. Only the canonical host is submitted; there is no prerender or per-game static page.
* 🗜️ **OPFS-Primary Storage (plain JSON + native gzip):** The authoritative copy lives in the **Origin Private File System**, not localStorage. Six managed keys (`lootradar_claimed_v2`, `lootradar_publish_dates`, `lootradar_deleted_history`, `lootradar_feed_status_filter`, `lootradar_merged_xsrc_ids`, `lootradar_claimed`) live in `window.__DS` as **plain JSON strings** and persist to `lootradar_snapshot.bin`: a JSON envelope (`version: 2`) wrapped in **native gzip (`1f8b`)**. Values are never LZ-compressed per key. Every verified write rotates the previous main file into the one backup generation `lootradar_snapshot_v2_prev.bin`. The old v1 rescue files (`lootradar_snapshot_prev.bin`, `lootradar_snapshot_v1_keep.bin`) are **backup-only** and are deleted once, only after a healthy boot has hydrated DS from main or v2-prev; if both readable generations fail, they are left untouched. Settings and fallback data stay as plain JSON in localStorage. A Dev Mode Storage Analyzer shows three separate lines — **Data** (raw uncompressed JSON), **File** (verified main gzip snapshot), and **Browser used** (browser-reported origin usage / quota with percentage) — plus a footnote spelling out that Browser used = main gzip file + v2-prev backup + localStorage settings + PWA offline cache + browser overhead.
  * **Read-back verification** — every snapshot write is unpacked from native gzip and compared key-by-key, string-for-string; only a verified write counts as "in sync".
  * **OPFS-first boot** — boot order is `main → v2-prev → one-time localStorage migration → fresh start`. The first readable snapshot wins and is authoritative: if localStorage was wiped or rolled back, data is restored from OPFS. Only browsers without OPFS, or devices with no readable snapshot, use localStorage (then its plain values migrate forward into the new primary file). The retired v1 ladder is never a read source.
  * **Triple write triggers** — a debounced save hook, a 10-second fingerprint timer (djb2 content hash) that catches value changes with the same length, and a pagehide/visibility flush.
  * **Quota safety** — if localStorage is full, plain values survive in the `window.__opfsOverrides` in-memory map and are still included in the next OPFS snapshot.
  * **Transparent to the user** — Dev Mode shows a **STORAGE ENGINE** panel with a **DATA SOURCE** readout ("boot read: OPFS ✔ …"), sync badge, primary-file size/seq/key count/timestamp, `v2-prev` status, a one-time "v1 ladder retired" marker, persisted/quota status, `DS dirty`, and a manual Re-sync button.
* ☁️ **Cloud Sync (PIN Transfer):** Securely migrate your claimed games library, deleted item history, publish dates, and total savings to another device in seconds using a 15-minute 5-digit PIN (Powered by Cloudflare Workers). Export compresses the plain-JSON payload with `CompressionStream('gzip')` into a self-describing **`GZ1:` + base64 envelope**; import accepts `GZ1:` only and rejects any other format. Received bulk keys go through the DS/OPFS primary store with a verified flush before reload.
* 📱 **Native App Experience & Fluid UI:** Fully installable as a PWA on iOS and Android. Installability uses a real same-origin `/manifest.webmanifest` (`id`, `start_url`, `scope`, `standalone`) plus local `/icon-192.png` and `/icon-512.png`; no service worker is registered. Features mobile-native interactions like **Pull-to-Refresh**, context-aware **Scroll-to-Top**, and desktop-optimized **Mouse Drag-to-Scroll** navigation. Wrapped in a slick glassmorphism UI with flawless Z-index sliding animations. **Every dropdown is custom-themed** — warm amber glass in light mode, neon glass in dark mode, with checkmarks, slide-in animation and keyboard navigation, replacing the browser-default pickers entirely. **Collapsible dropdown filters** on mobile save screen space while maintaining easy access. A built-in **new-version notifier** checks `version.txt` in the background and shows a tap-to-update toast, so installed PWA users always pick up fresh deploys.
* 🌐 **International Support (10 Languages):** Fully localized in English, 简体中文, 繁體中文, Español, Français, Deutsch, Русский, 日本語, 한국어, and Português (Including dynamic translations for all charts, analytics, and delete reasons).
* 🛡️ **Advanced Security:** Built-in Domain Lockdown and Anti-Debugger/Inspect Element blockers to prevent unauthorized scraping or cloning of the app.
* 🌓 **Dynamic Theming:** Seamless Light and Dark mode toggling.
* ⚡ **Lightning Fast Performance:** Highly optimized DOM rendering uses Document Fragments, **Pre-rendered Modals** (zero layout recalculation on open), **CSS Grid-based animations** with cubic-bezier easing, and decoupled CSS transitions to instantly load, filter, and render hundreds of games with zero layout thrashing or lag. **Loading spinners** during library setup provide smooth feedback.
* 🛠️ **Hidden Developer Mode:** Tap the header title, the wallet pill, or the "Loot Analytics" title 5 times to reveal 5 tabs of debugging tools with **collapsible sections** (chevron toggle, smooth CSS Grid animation): **Data Debugging** (Storage Analyzer with a **STORAGE ENGINE panel** — sync badge, **DATA SOURCE** boot readout showing whether your data came from OPFS or localStorage, snapshot size/seq/timestamps, Data / File / Browser used summary rows, backup generation status (`v2-prev` only, with a one-time "v1 ladder retired" marker), and per-key descriptions, plus a **real disk-level quota bar** from `navigator.storage.estimate()` (the old ~5 MB localStorage ceiling era is over); Data Health Report; Duplicates Detector with CONVERT/MERGE orphan handling; Current Feed Order + Deleted History diagnostics), **Performance** (Render Metrics, Network Log), **Testing** (Data Simulator, Manual Refresh), **Data Management** (Comprehensive Export/Import, Clear Selective Data with clear labels), and **Error Tracking** (Error Log with stack traces). Every data table is **click-to-sortable** on any column, and the **All Tracked Apps** table shows status, normalized ID, deal date, **track date**, and **claimed date** for every entry ever seen. Perfect for troubleshooting and monitoring data flow.

---

### 🚀 Zero-Build Setup

No Node.js, Webpack, or Vite required! The entire application runs natively in a **single `index.html` file**.

1. Clone or download this repository.
2. Open `index.html` directly in any modern web browser.

> [!WARNING]
> **Domain Security Lock:** For security purposes, this application is domain-locked. If you wish to host it yourself, you must add your domain to the `allowedDomains` array at the very top of the `index.html` file, otherwise it will trigger a Security Alert and halt execution.

---

### 📱 Installing on your Phone (PWA)

You can install LootRadar to use exactly like a native mobile app!

* **iOS (Safari):** Tap the **Share** icon at the bottom of the screen and select **"Add to Home Screen"**.
* **Android (Chrome):** Tap the browser menu (three dots) and select **"Install App"** or **"Add to Home screen"**.

---

### 📖 How to Use

1. **Scan for Loot:** Open the app to trigger an automatic scan of current free games. Use the platform tabs, the **funnel filter** (any combination of statuses — Unclaimed, Claimed, Expired, Failed, Paywall, Not Interested — or **Expiring Soon**), and the **sticky search row** to instantly find a title across the feed and your library.
2. **Claim Games:** Tap the **Claim Now** button on any game card to be taken directly to the store page. If your current filter would hide the claimed card, a glowing **confirm card** asks you to keep it or change its status — so it can never get lost.
3. **Mark Status Anytime:** Tap the ✏️ button on any card to set a status (Expired, Failed, Paywall, Not Interested). The card stays on the feed wearing its new status — mark first, filter it back any time.
4. **Track Savings:** Once claimed, the game moves to your "Loot Library" and its original price is added to your total savings wallet.
5. **Settings & Sharing:** Tap the **Settings** icon (⚙️) to access language, theme, graphics quality (High / Medium / Low), device sync, and share the app with friends via QR code or native share.
6. **Device Sync:** In Settings, tap "Device Sync" to generate an Export PIN on your old device, and enter it on your new device to instantly transfer your library!
7. **Share Your Year:** Between **Dec 14 and Jan 7**, the Analytics dashboard shows a **Loot Wrapped** panel with a countdown. Generate your cards — the carousel opens on **CLAIM HEATMAP**, then **LOOT SOURCES**, **CLAIM RHYTHM**, **TOP 10 GAMES**, and the **Loot Wrapped numbers** card — and pick a year (or Lifetime) only when two or more years are unlocked, or just tap the long button when there is one. Download or share each PNG; recipients can scan the same QR on any card to join.

---

### 🔧 Self-Hosting Guide

If you want to fork and host your own version of LootRadar, follow these steps:

#### 1. Deploy the Loot API Worker

The frontend requires a Cloudflare Worker to aggregate game data from multiple sources (Epic Games Store API, AppSales, CheapCharts, NewMobileLife, MR.MAD, GamerPower). The Worker exposes `/api/all-games` (all sources, with per-source switches like `?mrmad=false` / `?gamerpower=false`) plus per-source debug routes such as `/api/mrmad` and `/api/reddit-deals`.

```bash
# Clone your fork
git clone https://github.com/YOUR_USERNAME/loot-game-radar.git
cd loot-game-radar

# Deploy the Worker (you need Cloudflare account)
cd workers/loot-api
npx wrangler deploy
```

After deployment, note your Worker URL (e.g., `loot-api.YOUR_SUBDOMAIN.workers.dev`).

#### 2. Update Frontend Worker URL

Open `index.html` and find/replace the Worker URL:

```javascript
// Search for "/api/all-games" in index.html (line numbers drift between versions):
const res = await fetch('https://loot-api.yikchun1234.workers.dev/api/all-games', { signal: ctrl.signal });

// Replace the host with your Worker URL:
const res = await fetch('https://loot-api.YOUR_SUBDOMAIN.workers.dev/api/all-games', { signal: ctrl.signal });
```

The frontend also fetches GamerPower directly as a parallel fallback. Worker upstreams are capped at 10s (CheapCharts 6s) and the frontend aborts either path at 10s, so a dead upstream only yields an empty list instead of stalling the feed.

#### 3. Update Allowed Domains

At the very top of `index.html`, add your domain to `allowedDomains`:

```javascript
const allowedDomains = [
    "gamelootradar.pages.dev",
    "gamelootradar.us.ci",
    "YOUR_DOMAIN.com",        // ← Add your domain here
    "localhost",
    "127.0.0.1",
    ""
];
```

#### 4. Update SEO URLs (optional but recommended)

`index.html`, `robots.txt`, and `sitemap.xml` hardcode the canonical host. For a fork, replace every `https://gamelootradar.us.ci/` with your own canonical origin. Keep the same host in the `<link rel="canonical">`, `og:url`, JSON-LD `url`, the `Sitemap:` line in `robots.txt`, and the `<loc>` in `sitemap.xml`. If you host on a different domain, leaving the original canonical in place sends all SEO signals back to the original app.

#### 5. Update the Version Notifier (or remove it)

The app checks `version.txt` on GitHub to notify installed PWA users of new releases. The URL points to the original repo:

```javascript
// Search for VERSION_URL in index.html:
const VERSION_URL = 'https://raw.githubusercontent.com/yikchun1234/loot-game-radar/main/version.txt';

// Point it at your own fork (and keep version.txt in sync with window.BUILD_VERSION on every deploy):
const VERSION_URL = 'https://raw.githubusercontent.com/YOUR_USERNAME/loot-game-radar/main/version.txt';
```

#### 6. (Optional) Cloud Sync - Remove if Not Needed

The Cloud Sync feature uses a separate Worker (`cloud-sync-api.yikchun1234.workers.dev`). If you don't need device-to-device sync:

**Option A: Just leave it** - The sync button won't work (points to original author's Worker), but won't break anything.

**Option B: Remove Cloud Sync completely** - Search and delete in `index.html`:

```
// Search and delete these sections:

1. Remove "Device Sync" button from disclaimer modal
   - Search for: syncExportBtn, syncImportBtn
   - Delete the whole sync button section

2. Remove Sync Modal HTML
   - Search for: id="sync-modal"
   - Delete the entire <div id="sync-modal">...</div> block

3. Remove Sync JavaScript functions
   - Search for: toggleSyncModal, handleExportData, handleImportData
   - Delete these functions
```

If you want to implement your own Cloud Sync, you'll need a key-value store (Cloudflare KV, Redis, etc.) to store the PIN data temporarily. The current client wire format is `GZ1:` (native gzip + base64); PIN payloads from older pre-gzip builds are intentionally rejected.

#### 7. Deploy Frontend

You can host `index.html` on:
- **GitHub Pages** (free)
- **Cloudflare Pages** (free)
- **Netlify** (free)
- Any static hosting service

---

### 📄 License & Usage

* **Non-Commercial Use Only:** This project is licensed under the [PolyForm Noncommercial License 1.0.0](LICENSE). Commercial use is not permitted.
* **Forks & Attribution:** You may fork and modify this code for permitted non-commercial purposes. Keep the license terms and the `Required Notice` in any copy; credit to the original author (Amos) with a direct link back to this repository is appreciated.

---

### 🏗️ Architecture

```mermaid
flowchart LR
    subgraph Worker["☁️ Cloudflare Worker API"]
        direction TB
        A["📱 AppSales"]
        C["🍎 CheapCharts"]
        E["🎯 Epic Store API"]
        G["🎮 GamerPower"]
        N["📰 NewMobileLife"]
        M["🃏 MR.MAD<br/>(Apple-only, canonical ios:id)"]
    end

    subgraph Frontend["🖥️ Frontend (index.html)"]
        direction TB
        D["🔄 ID Dedup + Cross-Source Merge"]
        S["📊 Sort: Date → Price"]
        D --> S
    end

    subgraph DS["🧠 window.__DS (managed keys, plain JSON strings)"]
        direction TB
        MK["claimed_v2 / publish_dates / deleted_history<br/>feed_status_filter / merged_xsrc_ids / claimed"]
    end

    subgraph OPFS["💾 OPFS PRIMARY (native gzip v2 envelope)"]
        direction TB
        SN["lootradar_snapshot.bin<br/>verified main, plain JSON inside gzip 1f8b"]
        GEN["lootradar_snapshot_v2_prev.bin<br/>only rotated backup generation"]
        SN --- GEN
    end

    subgraph LS["🗄️ localStorage (settings + fallback, plain JSON)"]
        direction TB
        SET["theme / language / saved_money / sync metadata"]
        FB["managed keys only on no-OPFS or pre-migration devices"]
    end

    Worker -->|"parallel JSON + 10s timeout gate"| Frontend
    Frontend -->|"debounced save + 10s fingerprint + pagehide flush"| DS
    DS -->|"verified gzip snapshot + v2-prev rotation"| OPFS
    OPFS -.->|"boot: main → v2-prev → migrate newer localStorage"| DS
    OPFS -.->|"Cloud Sync PIN: GZ1 native gzip"| Worker
    LS -.->|"one-time migration / no-OPFS fallback"| DS

    style Worker fill:#f38020,color:#fff,stroke:#333
    style Frontend fill:#38bdf8,color:#fff,stroke:#333
    style DS fill:#0ea5e9,color:#fff,stroke:#333
    style LS fill:#22c55e,color:#fff,stroke:#333
    style OPFS fill:#8b5cf6,color:#fff,stroke:#333
```

---

### ⚖️ Disclaimer

Games are fetched via third-party APIs and community web scraping (Epic Games Store API, AppSales.net, CheapCharts, NewMobileLife, MR.MAD / mrmad.com.tw, GamerPower). Offers are time-limited. Always verify that the final price on the store page is "Free" or "0.00" before confirming any purchase. LootRadar is an independent tracker and is not affiliated with Steam, Epic Games, Apple, Google, or other listed platforms.

---

<div align="center">
  <b>Designed and Developed by Amos</b>
  <br>
  <sub><i>Tracking freebies so you don't have to.</i></sub>
</div>
