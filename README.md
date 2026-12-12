# Free Game Claimer — Browser Extension

A free, privacy-first Manifest V3 browser extension (Chrome, Edge, Brave, Arc) that automatically detects and claims limited-time free-to-keep PC game giveaways from **Epic Games Store**, **Prime Gaming**, **Steam**, **GOG**, and **IndieGala** on your preferred schedule.

For the full product specification, see [PRD.md](./PRD.md).

## Key Features
- **5 Supported Storefronts:** Epic Games Store, Prime Gaming (Amazon Luna), Steam, GOG, and IndieGala.
- **Customizable Check Frequency:** Choose between every 15 minutes, 30 minutes, 1 hour, 3 hours, 6 hours, 12 hours, 24 hours, or manual checks only.
- **Auto-Claim & Desktop Notifications:** Automatically claims newly discovered giveaways in the background using your existing browser sessions, or runs in notify-only mode.
- **Private & Safe by Design:** 100% client-side with zero telemetry or third-party servers. Never stores passwords and always hands off login prompts or security checks/CAPTCHAs to you in a visible tab.
- **Modern Dark Mode Popup UI:** Quick store filters, total claimed games counter, **Claim All** action, and full per-store settings.

## Installation (Load Unpacked)

1. Install dependencies and build the extension:
   ```bash
   npm install
   npm run build
   ```
2. Open Chrome, Edge, or Brave and navigate to `chrome://extensions`.
3. Enable **Developer mode** in the top-right corner.
4. Click **Load unpacked** and select the `dist/` directory inside this repository.

## Development Scripts
- `npm run typecheck` — Run TypeScript type checking (`tsc --noEmit`)
- `npm test` — Run all unit tests with Vitest
- `npm run build` — Build the production Manifest V3 bundle into `dist/`
- `npm run dev` — Preview the popup UI locally in the browser
