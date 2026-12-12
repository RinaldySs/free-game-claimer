# Product Requirements Document (PRD)
# Free Game Claimer — Browser Extension

**Version:** 1.0.0  
**Date:** December 13, 2026  
**Target Platforms:** Google Chrome, Microsoft Edge, Brave, Arc, and other Chromium-based browsers (Manifest V3)

---

## 1. Product Overview

**Free Game Claimer** is a free Manifest V3 browser extension that automatically detects and helps claim limited-time free-to-keep PC game giveaways across 5 major digital storefronts: **Steam**, **Epic Games Store**, **GOG**, **IndieGala**, and **Prime Gaming (Amazon Luna)**.

Players frequently miss free giveaways because each platform runs promotions on different schedules with short redemption windows. This extension solves the problem by running periodic background checks on a user-defined interval, displaying active free games in a clean dark-mode popup, and automating the claim flow using the user's existing browser sessions.

---

## 2. Goals & Non-Goals

### Core Goals
1. **Multi-Platform Automatic Detection:** Aggregate active free-to-keep giveaways from 5 storefronts (Epic Games, Prime Gaming, Steam, GOG, IndieGala) on a schedule.
2. **Safe & Automated Claiming:** Claim games automatically using existing browser sessions without storing passwords or sensitive credentials.
3. **Full User Control:** Provide flexible configuration for check frequency, per-store toggles, auto-claim vs. notify-only mode, and claim history management.
4. **Compact & Intuitive UI:** Deliver a dark-mode popup with **Free Games** and **Settings** tabs, quick store filter pills, and a total claimed games counter.

### Non-Goals
- Never bypass CAPTCHAs, anti-bot challenges, or 2FA checks. When a storefront requires sign-in or security verification, the extension pauses and notifies the user to complete it manually in the opened tab.
- Never store user passwords or rely on an external backend server that collects personal data.
- Do not list permanent free-to-play titles that are not limited-time giveaways.

---

## 3. Target Users

- **Casual & Enthusiast PC Gamers:** Own accounts across multiple storefronts (Steam, Epic, GOG, Prime Gaming, IndieGala) and want to build their library without manually checking each store every week.
- **Busy Professionals:** Don't have time to track giveaway announcements on social media and prefer background detection with automatic claiming or desktop alerts.

---

## 4. Functional Requirements

### 4.1. 5 Storefront Integrations (Store Fetchers)
Each storefront is implemented as an isolated fetcher module that normalizes giveaways into a unified `FreeGame` schema (`id`, `store`, `title`, `description`, `imageUrl`, `storeUrl`, `freeUntil`, `status`):

| Storefront | ID | Giveaway Data Source | Claim Flow |
|---|---|---|---|
| **Epic Games Store** | `epic` | Epic Store Free Games Promotions API (`freeGamesPromotions`) | Open product page -> click **Get** -> **Place Order** |
| **Steam** | `steam` | Steam Store Search (`maxprice=free&specials=1`) | Open app page -> click **Add to Account** |
| **GOG** | `gog` | GOG Catalog API (100% off discounted games) & Giveaway page | Open giveaway/product page -> click **Claim** / **Add to library** |
| **IndieGala** | `indiegala` | `freebies.indiegala.com` showcase | Open freebie page -> click **Add to Your Library** |
| **Prime Gaming** | `prime` | Amazon Luna / Prime Gaming claims page (`luna.amazon.com/claims/home`) | Open offer page -> click **Claim game** |

### 4.2. Configurable Check Schedule
- Powered by the `chrome.alarms` API to remain power-efficient under Manifest V3.
- Supported check intervals:
  - Every **15 minutes**
  - Every **30 minutes**
  - Every **1 hour** (default)
  - Every **3 hours**
  - Every **6 hours**
  - Every **12 hours**
  - Every **24 hours**
  - **Manual only** (disables scheduled checks)
- Includes a **Check** button in the header for on-demand scanning at any time.

### 4.3. Auto-Claim Engine
- Processes claims sequentially to avoid overwhelming browser tabs or triggering storefront rate limits.
- Uses a store-aware content script to locate and trigger the official claim button.
- **Login & CAPTCHA Handling:**
  - If the user is signed out, marks the game as `login_required`, focuses the opened tab, and sends a desktop notification so the user can sign in.
  - If a CAPTCHA or security check appears, marks the game as `captcha_required` and hands control to the user in the foreground tab.
- Persists claimed game IDs in `chrome.storage.local` to prevent duplicate claims.
- Supports two operating modes:
  - **Auto-Claim ON:** Automatically claims newly discovered giveaways during scheduled checks.
  - **Auto-Claim OFF (Notify Only):** Alerts the user and lets them click **Claim** or **Claim All** manually.

### 4.4. Popup UI
1. **Header:**
   - Purple gamepad brand icon.
   - Title: **Free Game Claimer**
   - Dynamic subtitle: `{N} games claimed`
   - Quick **Check** button with loading spinner.
2. **Navigation Tabs:**
   - **Settings**
   - **Free Games** (active by default with emerald green `#22c55e` bottom indicator)
3. **Free Games Tab:**
   - Horizontal store filter pills: `Epic`, `Prime`, `Steam`, `GOG`, `IndieGala`.
   - Summary bar with active game count, last checked time, and **Claim All** button.
   - Game cards featuring:
     - 16:9 thumbnail with clean fallback placeholder.
     - Bold game title (clickable to open the storefront page).
     - Metadata line: `{Store Name} · Free until {Month Day}` (e.g. `Epic Games · Free until Dec 10`).
     - 2-line clamped description.
     - Status badge / action controls (`Claim`, `Claiming...`, `✓ Claimed`, `Sign in needed`, `Verify in tab`, `Retry`).
4. **Settings Tab:**
   - **Check Frequency** selector.
   - **Auto-Claim Free Games** toggle.
   - **Desktop Notifications** toggle.
   - **Claim in Background Tabs** toggle.
   - Per-store enable/disable toggles (**Epic Games**, **Prime Gaming**, **Steam**, **GOG**, **IndieGala**).
   - Claim history summary with **Clear Claim History** and **Reset Defaults** actions.

### 4.5. Notifications & Extension Badge
- Extension toolbar badge displays the number of currently unclaimed giveaways.
- Desktop notifications (`chrome.notifications`) fire when:
  - New free games are discovered.
  - A game is successfully claimed.
  - Manual user action is required (sign-in or security verification).

---

## 5. Non-Functional Requirements

- **Privacy & Security:** 100% client-side execution. No telemetry and no external servers. All settings, cache, and claim history remain in `chrome.storage.local`.
- **Performance:** Popup opens in `< 150ms` from local cache; the MV3 service worker wakes only on alarm triggers or user interaction.
- **Resilience:** Store fetchers run independently; if one storefront fails or changes markup, the other 4 stores continue working normally and previously cached entries are preserved.
- **Usability:** Fixed `390px` popup width with responsive vertical scrolling up to `560px` height and high-contrast dark-mode typography.

---

## 6. Technical Architecture

### Tech Stack
- **Extension Platform:** Chrome Extension Manifest V3
- **Language:** TypeScript (strict mode)
- **UI Framework:** React 19 + modern CSS custom properties
- **Bundler:** Vite (popup bundle) + esbuild (self-contained ESM service worker and IIFE content script)
- **Testing:** Vitest (unit tests for all 5 store parsers and formatting utilities)

### Directory Structure
```text
free-game-claimer/
├── PRD.md
├── README.md
├── package.json
├── tsconfig.json
├── vite.config.ts
├── popup.html
├── scripts/
│   ├── build-scripts.mjs         # Bundles background.js (ESM) & content/claimer.js (IIFE)
│   └── generate-icons.mjs        # Generates PNG extension icons (16, 32, 48, 128)
├── public/
│   ├── manifest.json
│   └── icons/
└── src/
    ├── types/index.ts            # FreeGame, StoreId, UserSettings, RuntimeMessage types
    ├── shared/
    │   ├── constants.ts          # Default settings, store metadata, interval options
    │   ├── storage.ts            # chrome.storage.local helpers
    │   └── format.ts             # Date, HTML stripping, and truncation utilities
    ├── background/
    │   ├── index.ts              # Service worker entry point
    │   ├── scheduler.ts          # chrome.alarms scheduler
    │   ├── claimer.ts            # Tab-based claim orchestrator
    │   ├── notifications.ts      # Desktop notifications & badge updates
    │   └── fetchers/
    │       ├── index.ts
    │       ├── epic.ts
    │       ├── steam.ts
    │       ├── gog.ts
    │       ├── indiegala.ts
    │       └── prime.ts
    ├── content/
    │   └── claimer.ts            # Storefront claim automation content script
    ├── popup/
    │   ├── main.tsx
    │   ├── App.tsx
    │   ├── runtime.ts
    │   ├── styles.css
    │   └── components/
    └── __tests__/
        ├── fetchers.test.ts
        └── format.test.ts
```

---

## 7. Permissions (Manifest V3)

| Permission | Purpose |
|---|---|
| `storage` | Persist user settings, cached giveaways, and claim history locally. |
| `alarms` | Schedule periodic giveaway checks on the user's selected interval. |
| `notifications` | Alert the user about new giveaways, completed claims, or required login/verification. |
| `tabs` | Open storefront pages to claim games and close background tabs upon completion. |
| `host_permissions` | Fetch public giveaway listings and run the claim content script on official domains for Epic Games, Steam, GOG, IndieGala, and Prime Gaming (`gaming.amazon.com` & `luna.amazon.com`). |

---

## 8. Verification & Testing Plan

1. **Unit Testing (Vitest):**
   - Verify JSON/HTML parsers for all 5 storefronts, including non-free exclusions and missing metadata edge cases.
   - Verify date and text formatting utilities.
2. **Type-Checking & Production Build:**
   - `npm run typecheck` (`tsc --noEmit`) passes with zero errors.
   - `npm run build` produces a ready-to-load `dist/` folder for `chrome://extensions` (**Load unpacked**).
3. **Runtime Verification:**
   - Confirm zero CORS/manifest errors in Chrome Extensions DevTools and verify UI tabs, filters, and settings persistence.
