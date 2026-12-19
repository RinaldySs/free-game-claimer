export interface RegionOption {
  code: string;
  label: string;
}

export const REGION_OPTIONS: RegionOption[] = [
  { code: 'auto', label: 'Auto-detect' },
  { code: 'ID', label: 'Indonesia (ID)' },
  { code: 'SG', label: 'Singapore (SG)' },
  { code: 'MY', label: 'Malaysia (MY)' },
  { code: 'PH', label: 'Philippines (PH)' },
  { code: 'TH', label: 'Thailand (TH)' },
  { code: 'VN', label: 'Vietnam (VN)' },
  { code: 'JP', label: 'Japan (JP)' },
  { code: 'KR', label: 'South Korea (KR)' },
  { code: 'IN', label: 'India (IN)' },
  { code: 'AU', label: 'Australia (AU)' },
  { code: 'US', label: 'United States (US)' },
  { code: 'CA', label: 'Canada (CA)' },
  { code: 'GB', label: 'United Kingdom (GB)' },
  { code: 'DE', label: 'Germany (DE)' },
  { code: 'FR', label: 'France (FR)' },
  { code: 'NL', label: 'Netherlands (NL)' },
  { code: 'BR', label: 'Brazil (BR)' },
  { code: 'TR', label: 'Turkey (TR)' },
];

const TIMEZONE_TO_COUNTRY: Record<string, string> = {
  'Asia/Jakarta': 'ID',
  'Asia/Pontianak': 'ID',
  'Asia/Makassar': 'ID',
  'Asia/Jayapura': 'ID',
  'Asia/Singapore': 'SG',
  'Asia/Kuala_Lumpur': 'MY',
  'Asia/Kuching': 'MY',
  'Asia/Manila': 'PH',
  'Asia/Bangkok': 'TH',
  'Asia/Ho_Chi_Minh': 'VN',
  'Asia/Saigon': 'VN',
  'Asia/Tokyo': 'JP',
  'Asia/Seoul': 'KR',
  'Asia/Kolkata': 'IN',
  'Asia/Calcutta': 'IN',
  'Australia/Sydney': 'AU',
  'Australia/Melbourne': 'AU',
  'Australia/Brisbane': 'AU',
  'Australia/Perth': 'AU',
  'America/New_York': 'US',
  'America/Chicago': 'US',
  'America/Denver': 'US',
  'America/Los_Angeles': 'US',
  'America/Phoenix': 'US',
  'America/Toronto': 'CA',
  'America/Vancouver': 'CA',
  'Europe/London': 'GB',
  'Europe/Berlin': 'DE',
  'Europe/Paris': 'FR',
  'Europe/Amsterdam': 'NL',
  'America/Sao_Paulo': 'BR',
  'Europe/Istanbul': 'TR',
};

export function detectRegionCode(
  timeZone?: string,
  locale?: string,
): string {
  const tz =
    timeZone ??
    (() => {
      try {
        return Intl.DateTimeFormat().resolvedOptions().timeZone;
      } catch {
        return '';
      }
    })();

  if (tz && TIMEZONE_TO_COUNTRY[tz]) {
    return TIMEZONE_TO_COUNTRY[tz];
  }

  const lang =
    locale ??
    (typeof navigator !== 'undefined' ? navigator.language : '');

  const match = /[-_]([A-Za-z]{2})\b/.exec(lang);
  if (match) {
    return match[1].toUpperCase();
  }

  return 'US';
}

export function resolveRegionCode(regionSetting?: string): string {
  if (!regionSetting || regionSetting === 'auto') {
    return detectRegionCode();
  }
  return regionSetting.toUpperCase();
}
