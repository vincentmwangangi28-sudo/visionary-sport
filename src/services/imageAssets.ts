import heroStadiumNight from '@/assets/images/hero_stadium_night_1796472661269.webp';
import episodeXgDetective from '@/assets/images/episode_xg_detective_1796472661567.webp';
import episodeFormReputation from '@/assets/images/episode_form_reputation_1796472663102.webp';
import episodeRivalryRewind from '@/assets/images/episode_rivalry_rewind_1796472663790.webp';
import episodeInsideNumbers from '@/assets/images/episode_inside_numbers_1796472663323.webp';
import episodeMatchLab from '@/assets/images/episode_match_lab_1796472663283.webp';

export type ImageAssetType =
  | 'team_logo'
  | 'player_portrait'
  | 'competition_logo'
  | 'stadium'
  | 'episode_thumbnail';

export type ImageSourceProvider =
  | 'api_football'
  | 'espn_cdn'
  | 'curated_local'
  | 'club_svg_crest'
  | 'unavailable';

export interface ImageAssetMetadata {
  image_url: string;
  image_source: ImageSourceProvider;
  image_type: ImageAssetType;
  attribution: string;
  last_verified_at: string;
}

export const HERO_STADIUM_ASSET: ImageAssetMetadata & { src: string } = {
  src: heroStadiumNight,
  image_url: heroStadiumNight,
  image_source: 'curated_local',
  image_type: 'stadium',
  attribution: 'PredictPro Editorial Stadium Media',
  last_verified_at: '2026-12-05T00:00:00Z',
};

export interface EpisodeVisualAsset extends ImageAssetMetadata {
  episodeNumber: string;
  src: string;
  objectPositionClass?: string;
}

export const EPISODE_THUMBNAIL_ASSETS: Record<string, EpisodeVisualAsset> = {
  '01': {
    episodeNumber: '01',
    src: episodeXgDetective,
    image_url: episodeXgDetective,
    image_source: 'curated_local',
    image_type: 'episode_thumbnail',
    attribution: 'PredictPro Intelligence Visual Studio',
    last_verified_at: '2026-12-05T00:00:00Z',
    objectPositionClass: 'object-center',
  },
  '02': {
    episodeNumber: '02',
    src: episodeFormReputation,
    image_url: episodeFormReputation,
    image_source: 'curated_local',
    image_type: 'episode_thumbnail',
    attribution: 'PredictPro Intelligence Visual Studio',
    last_verified_at: '2026-12-05T00:00:00Z',
    objectPositionClass: 'object-center',
  },
  '03': {
    episodeNumber: '03',
    src: episodeRivalryRewind,
    image_url: episodeRivalryRewind,
    image_source: 'curated_local',
    image_type: 'episode_thumbnail',
    attribution: 'PredictPro Intelligence Visual Studio',
    last_verified_at: '2026-12-05T00:00:00Z',
    objectPositionClass: 'object-center',
  },
  '04': {
    episodeNumber: '04',
    src: episodeInsideNumbers,
    image_url: episodeInsideNumbers,
    image_source: 'curated_local',
    image_type: 'episode_thumbnail',
    attribution: 'PredictPro Intelligence Visual Studio',
    last_verified_at: '2026-12-05T00:00:00Z',
    objectPositionClass: 'object-center',
  },
  '05': {
    episodeNumber: '05',
    src: episodeMatchLab,
    image_url: episodeMatchLab,
    image_source: 'curated_local',
    image_type: 'episode_thumbnail',
    attribution: 'PredictPro Intelligence Visual Studio',
    last_verified_at: '2026-12-05T00:00:00Z',
    // Frame the broadcast control monitors & dark studio right side
    objectPositionClass: 'object-right',
  },
};

const FAILED_ASSET_STORAGE_KEY = 'predictpro_failed_image_assets_v1';
const failedAssetCache = new Set<string>();

if (typeof window !== 'undefined') {
  try {
    const raw = localStorage.getItem(FAILED_ASSET_STORAGE_KEY);
    if (raw) {
      const list = JSON.parse(raw);
      if (Array.isArray(list)) {
        for (const item of list) {
          if (typeof item === 'string' && item.trim()) {
            failedAssetCache.add(item);
          }
        }
      }
    }
  } catch {
    // Ignore storage read errors
  }
}

export function isValidImageAssetUrl(rawUrl?: string | null): boolean {
  if (!rawUrl || typeof rawUrl !== 'string') return false;
  const trimmed = rawUrl.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('data:image/')) return true;
  if (trimmed.startsWith('/')) return true;
  if (trimmed.startsWith('https://')) return true;
  if (trimmed.startsWith('http://')) return true;
  return false;
}

export function sanitizeImageAssetUrl(rawUrl?: string | null): string | null {
  if (!isValidImageAssetUrl(rawUrl)) return null;
  const trimmed = String(rawUrl).trim();

  // Strip ESPN combiner URLs disallowed by espncdn robots
  if (trimmed.includes('espncdn.com/combiner/i')) {
    try {
      const parsed = new URL(trimmed);
      const imgPath = parsed.searchParams.get('img');
      if (imgPath && imgPath.startsWith('/')) {
        return `https://a.espncdn.com${imgPath}`;
      }
    } catch {
      return null;
    }
  }

  // Upgrade plain http:// CDN URLs for trusted providers to https://
  if (trimmed.startsWith('http://')) {
    return `https://${trimmed.slice(7)}`;
  }

  return trimmed;
}

export function isAssetUrlFailed(url?: string | null): boolean {
  if (!url) return false;
  return failedAssetCache.has(url);
}

export function markAssetUrlFailed(url?: string | null): void {
  if (!url) return;
  failedAssetCache.add(url);
  if (typeof window !== 'undefined') {
    try {
      const recent = Array.from(failedAssetCache).slice(-250);
      localStorage.setItem(FAILED_ASSET_STORAGE_KEY, JSON.stringify(recent));
    } catch {
      // Ignore storage quota errors
    }
  }
}

export function detectImageSource(url?: string | null): ImageSourceProvider {
  if (!url) return 'unavailable';
  if (url.includes('media.api-sports.io')) return 'api_football';
  if (url.includes('espncdn.com')) return 'espn_cdn';
  if (url.startsWith('data:image/svg+xml')) return 'club_svg_crest';
  if (url.startsWith('/')) return 'curated_local';
  return 'api_football';
}

export function buildImageAssetMetadata(
  url: string | null | undefined,
  imageType: ImageAssetType,
  attribution?: string
): ImageAssetMetadata {
  const sanitized = sanitizeImageAssetUrl(url);
  const source = detectImageSource(sanitized);
  return {
    image_url: sanitized || '',
    image_source: sanitized ? source : 'unavailable',
    image_type: imageType,
    attribution:
      attribution ||
      (source === 'api_football'
        ? 'API-Football Media CDN'
        : source === 'espn_cdn'
        ? 'ESPN Sports Crest CDN'
        : source === 'club_svg_crest'
        ? 'PredictPro Verified Club Crest'
        : source === 'curated_local'
        ? 'PredictPro Editorial Media'
        : 'Fallback Placeholder'),
    last_verified_at: new Date().toISOString(),
  };
}

const COUNTRY_FLAGS: Record<string, string> = {
  england: '🏴󠁧󠁢󠁥󠁮󠁧󠁿',
  spain: '🇪🇸',
  italy: '🇮🇹',
  germany: '🇩🇪',
  france: '🇫🇷',
  netherlands: '🇳🇱',
  portugal: '🇵🇹',
  brazil: '🇧🇷',
  argentina: '🇦🇷',
  norway: '🇳🇴',
  egypt: '🇪🇬',
  kenya: '🇰🇪',
  nigeria: '🇳🇬',
  morocco: '🇲🇦',
  senegal: '🇸🇳',
  ghana: '🇬🇭',
  cameroon: '🇨🇲',
  'ivory coast': '🇨🇮',
  'south africa': '🇿🇦',
  uruguay: '🇺🇾',
  colombia: '🇨🇴',
  sweden: '🇸🇪',
  croatia: '🇭🇷',
  belgium: '🇧🇪',
  scotland: '🏴󠁧󠁢󠁳󠁣󠁴󠁿',
  turkey: '🇹🇷',
  usa: '🇺🇸',
  'united states': '🇺🇸',
  mexico: '🇲🇽',
  japan: '🇯🇵',
  austria: '🇦🇹',
  switzerland: '🇨🇭',
  denmark: '🇩🇰',
  poland: '🇵🇱',
  'saudi arabia': '🇸🇦',
  'south korea': '🇰🇷',
  georgia: '🇬🇪',
  canada: '🇨🇦',
  ukraine: '🇺🇦',
  serbia: '🇷🇸',
  ecuador: '🇪🇨',
  chile: '🇨🇱',
  australia: '🇦🇺',
  wales: '🏴󠁧󠁢󠁷󠁬󠁳󠁿',
  ireland: '🇮🇪',
  greece: '🇬🇷',
  slovakia: '🇸🇰',
  finland: '🇫🇮',
  romania: '🇷🇴',
  peru: '🇵🇪',
};

export function getCountryFlagEmoji(countryOrNationality?: string | null): string | null {
  if (!countryOrNationality) return null;
  const key = countryOrNationality.trim().toLowerCase();
  if (!key || key === 'unavailable' || key === 'unknown') return null;
  if (COUNTRY_FLAGS[key]) return COUNTRY_FLAGS[key];
  for (const [k, flag] of Object.entries(COUNTRY_FLAGS)) {
    if (key.includes(k) || k.includes(key)) return flag;
  }
  return null;
}
