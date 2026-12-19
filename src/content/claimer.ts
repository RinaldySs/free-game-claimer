import type { ContentClaimResponse, FreeGame, RuntimeMessage } from '../types';

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function hasCaptchaPresent(): boolean {
  const captchaSelectors = [
    'iframe[src*="hcaptcha"]',
    'iframe[src*="recaptcha"]',
    'iframe[src*="arkoselabs"]',
    'iframe[src*="challenges.cloudflare.com"]',
    '#captcha',
    '[data-testid*="captcha"]',
  ];
  return captchaSelectors.some((sel) => document.querySelector(sel) !== null);
}

function isRegionUnavailablePage(): boolean {
  const bodyText = (document.body?.innerText ?? '').toLowerCase();
  const patterns = [
    /currently unavailable in your platform or region/i,
    /currently unavailable in your region/i,
    /not available in your region/i,
    /not available in your country/i,
    /unavailable in your country/i,
  ];
  return patterns.some((re) => re.test(bodyText));
}

function findClickableByText(patterns: RegExp[], root: ParentNode = document): HTMLElement | null {
  const candidates = root.querySelectorAll<HTMLElement>(
    'button, a[role="button"], a.btn, input[type="submit"], [role="button"]',
  );
  for (const el of candidates) {
    const text = (el.textContent ?? el.getAttribute('aria-label') ?? '').trim();
    if (!text) continue;
    if (patterns.some((re) => re.test(text))) {
      return el;
    }
  }
  return null;
}

async function claimOnEpic(): Promise<ContentClaimResponse> {
  if (hasCaptchaPresent()) {
    return { status: 'captcha_required', message: 'Epic Games security check required.' };
  }

  if (window.location.pathname.includes('/login') || document.querySelector('a[href*="/login"]')) {
    const signInBtn = findClickableByText([/^sign in$/i]);
    if (signInBtn && !document.querySelector('[data-testid="purchase-cta-button"]')) {
      return { status: 'login_required', message: 'Please sign in to Epic Games Store.' };
    }
  }

  const ownedText = findClickableByText([/^in library$/i, /^owned$/i]);
  if (ownedText) {
    return { status: 'already_owned' };
  }

  const getBtn =
    document.querySelector<HTMLElement>('[data-testid="purchase-cta-button"]') ??
    findClickableByText([/^get$/i, /^get free$/i]);

  if (!getBtn) {
    return { status: 'failed', message: 'Could not find the Get button on Epic Games.' };
  }

  getBtn.click();
  await delay(3000);

  if (hasCaptchaPresent()) {
    return { status: 'captcha_required', message: 'Epic Games security check required.' };
  }

  if (window.location.href.includes('epicgames.com/id/login')) {
    return { status: 'login_required', message: 'Please sign in to Epic Games Store.' };
  }

  const placeOrderBtn = findClickableByText([/^place order$/i]);
  if (placeOrderBtn) {
    placeOrderBtn.click();
    await delay(3000);
    if (hasCaptchaPresent()) {
      return { status: 'captcha_required', message: 'Complete Epic Games verification.' };
    }
    return { status: 'claimed' };
  }

  return {
    status: 'failed',
    message: 'Opened checkout on Epic Games. Please confirm the order if prompted.',
  };
}

async function claimOnSteam(): Promise<ContentClaimResponse> {
  if (hasCaptchaPresent()) {
    return { status: 'captcha_required' };
  }

  if (document.querySelector('a.global_action_link[href*="/login"]')) {
    return { status: 'login_required', message: 'Please sign in to Steam first.' };
  }

  if (document.querySelector('.already_in_library')) {
    return { status: 'already_owned' };
  }

  const addBtn =
    document.querySelector<HTMLElement>('.btn_addtocart a[href*="addFreeLicense"]') ??
    findClickableByText([/^add to account$/i]);

  if (!addBtn) {
    return { status: 'failed', message: 'Could not find "Add to Account" button on Steam.' };
  }

  addBtn.click();
  await delay(2500);
  return { status: 'claimed' };
}

async function claimOnGog(): Promise<ContentClaimResponse> {
  if (hasCaptchaPresent()) {
    return { status: 'captcha_required' };
  }

  if (document.querySelector('a[hook-test="menuSignIn"]')) {
    return { status: 'login_required', message: 'Please sign in to GOG first.' };
  }

  const claimBtn = findClickableByText([
    /^yes, and claim the game$/i,
    /^claim$/i,
    /^add to library$/i,
    /^go to giveaway$/i,
  ]);

  if (!claimBtn) {
    const owned = findClickableByText([/^in library$/i, /^claimed$/i]);
    if (owned) return { status: 'already_owned' };
    return { status: 'failed', message: 'Could not find the Claim button on GOG.' };
  }

  claimBtn.click();
  await delay(2500);
  return { status: 'claimed' };
}

async function claimOnIndieGala(): Promise<ContentClaimResponse> {
  if (hasCaptchaPresent()) {
    return { status: 'captcha_required' };
  }

  const loginPrompt = findClickableByText([/^login to add to your library$/i, /^sign in$/i]);
  if (loginPrompt) {
    return { status: 'login_required', message: 'Please sign in to IndieGala first.' };
  }

  const claimBtn = findClickableByText([/^add to your library$/i, /^add to library$/i]);
  if (!claimBtn) {
    const owned = findClickableByText([/^in your library$/i, /^go to your library$/i]);
    if (owned) return { status: 'already_owned' };
    return { status: 'failed', message: 'Could not find "Add to Your Library" on IndieGala.' };
  }

  claimBtn.click();
  await delay(2500);
  return { status: 'claimed' };
}

async function claimOnPrime(): Promise<ContentClaimResponse> {
  if (hasCaptchaPresent()) {
    return { status: 'captcha_required' };
  }

  const signInBtn = findClickableByText([/^sign in$/i, /^try prime$/i]);
  if (signInBtn && !findClickableByText([/^claim game$/i, /^get game$/i])) {
    return { status: 'login_required', message: 'Please sign in to Prime Gaming.' };
  }

  const owned = findClickableByText([/^claimed$/i, /^collected$/i]);
  if (owned) {
    return { status: 'already_owned' };
  }

  const claimBtn = findClickableByText([/^claim game$/i, /^get game$/i, /^claim$/i]);
  if (!claimBtn) {
    return { status: 'failed', message: 'Could not find the Claim Game button on Prime Gaming.' };
  }

  claimBtn.click();
  await delay(2500);
  return { status: 'claimed' };
}

async function handleClaim(game: FreeGame): Promise<ContentClaimResponse> {
  if (isRegionUnavailablePage()) {
    return {
      status: 'region_unavailable',
      message: 'This content is currently unavailable in your platform or region.',
    };
  }

  switch (game.store) {
    case 'epic':
      return claimOnEpic();
    case 'steam':
      return claimOnSteam();
    case 'gog':
      return claimOnGog();
    case 'indiegala':
      return claimOnIndieGala();
    case 'prime':
      return claimOnPrime();
  }
}

chrome.runtime.onMessage.addListener((message: RuntimeMessage, _sender, sendResponse) => {
  if (message.type !== 'CONTENT_CLAIM_REQUEST') return;

  handleClaim(message.game)
    .then((result) => sendResponse(result))
    .catch((err) =>
      sendResponse({
        status: 'failed',
        message: err instanceof Error ? err.message : 'Claim script error',
      } satisfies ContentClaimResponse),
    );

  return true;
});
