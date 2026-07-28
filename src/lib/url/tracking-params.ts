/**
 * Registry of tracking / affiliate / session query parameters the URL cleaner
 * strips. Split between exact keys and regex patterns. Kept declarative so it's
 * easy to audit and extend.
 */

export interface TrackingRule {
  test: (key: string) => boolean;
  reason: string;
}

const EXACT: Record<string, string> = {
  // Google / Analytics
  gclid: 'Google Ads click id',
  gclsrc: 'Google Ads',
  dclid: 'DoubleClick click id',
  gbraid: 'Google Ads (iOS)',
  wbraid: 'Google Ads (web-to-app)',
  _ga: 'Google Analytics',
  _gl: 'Google Analytics linker',
  // Facebook / Meta
  fbclid: 'Facebook click id',
  fbadid: 'Facebook ad id',
  // Microsoft / Bing
  msclkid: 'Microsoft Ads click id',
  // Others
  yclid: 'Yandex click id',
  igshid: 'Instagram share id',
  igsh: 'Instagram share id',
  twclid: 'Twitter click id',
  ttclid: 'TikTok click id',
  li_fat_id: 'LinkedIn ad id',
  mc_cid: 'Mailchimp campaign id',
  mc_eid: 'Mailchimp email id',
  _hsenc: 'HubSpot',
  _hsmi: 'HubSpot',
  vero_id: 'Vero',
  vero_conv: 'Vero',
  oly_anon_id: 'Omeda',
  oly_enc_id: 'Omeda',
  wickedid: 'Wicked Reports',
  hsa_cam: 'HubSpot Ads',
  // Affiliate
  ref: 'Referral tag',
  ref_src: 'Referral source',
  referrer: 'Referrer tag',
  affiliate: 'Affiliate tag',
  aff_id: 'Affiliate id',
  affid: 'Affiliate id',
  cjevent: 'Commission Junction',
  irclickid: 'Impact affiliate',
  // Amazon
  tag: 'Amazon associates tag',
  linkCode: 'Amazon link code',
  ascsubtag: 'Amazon sub-tag',
  creativeASIN: 'Amazon creative',
  // Session
  sessionid: 'Session id',
  sid: 'Session id',
  jsessionid: 'Java session id',
  phpsessid: 'PHP session id',
  s_cid: 'Session/campaign id',
};

const PATTERNS: { re: RegExp; reason: string }[] = [
  { re: /^utm_/i, reason: 'UTM campaign parameter' },
  { re: /^pk_/i, reason: 'Matomo/Piwik parameter' },
  { re: /^mtm_/i, reason: 'Matomo parameter' },
  { re: /^hsa_/i, reason: 'HubSpot Ads parameter' },
  { re: /^__hs/i, reason: 'HubSpot parameter' },
  { re: /^ga_/i, reason: 'Google Analytics parameter' },
  { re: /^vero_/i, reason: 'Vero parameter' },
  { re: /^oly_/i, reason: 'Omeda parameter' },
  { re: /^spm/i, reason: 'Alibaba tracking' },
  { re: /^scm/i, reason: 'Alibaba tracking' },
  { re: /^_openstat$/i, reason: 'OpenStat' },
];

export function trackingReason(key: string): string | null {
  const exact = EXACT[key] ?? EXACT[key.toLowerCase()];
  if (exact) return exact;
  for (const p of PATTERNS) {
    if (p.re.test(key)) return p.reason;
  }
  return null;
}

/** The set of exact keys — surfaced in the Options page so users can audit. */
export const TRACKING_KEYS = Object.keys(EXACT);
