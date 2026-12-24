export type KickoffFreshnessTone = 'live' | 'soon' | 'upcoming' | 'done';

export interface KickoffFreshnessInfo {
  label: string;
  timezoneLabel: string;
  tone: KickoffFreshnessTone;
  isFallbackModel: boolean;
}

/**
 * Returns the browser's short local timezone label (e.g. "EAT", "GMT", "EST", "UTC").
 */
export function getLocalTimezoneShort(date: Date = new Date()): string {
  try {
    const parts = new Intl.DateTimeFormat(undefined, { timeZoneName: 'short' }).formatToParts(date);
    const tzPart = parts.find((p) => p.type === 'timeZoneName')?.value;
    if (tzPart && tzPart.trim().length > 0 && tzPart.trim().length <= 8) {
      return tzPart.trim();
    }
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'Local';
  } catch {
    return 'Local';
  }
}

/**
 * Computes a truthful kickoff freshness badge and timezone string for a fixture.
 */
export function getKickoffFreshness(
  matchDateIso?: string | null,
  status?: string | null,
  aiModel?: string | null,
  nowMs: number = Date.now()
): KickoffFreshnessInfo {
  const normalizedStatus = (status || '').trim().toLowerCase();
  const isFallbackModel = Boolean(
    aiModel && /fallback|deterministic|statistical-v2|offline/i.test(aiModel)
  );

  const parsed = matchDateIso ? new Date(matchDateIso) : null;
  const hasValidDate = Boolean(parsed && Number.isFinite(parsed.getTime()));
  const timezoneLabel = getLocalTimezoneShort(hasValidDate && parsed ? parsed : new Date(nowMs));

  if (
    normalizedStatus === 'live' ||
    normalizedStatus === 'in_play' ||
    normalizedStatus === 'ht' ||
    normalizedStatus === 'halftime'
  ) {
    return {
      label: 'Live now',
      timezoneLabel,
      tone: 'live',
      isFallbackModel,
    };
  }

  if (
    normalizedStatus === 'finished' ||
    normalizedStatus === 'ft' ||
    normalizedStatus === 'completed' ||
    normalizedStatus === 'settled' ||
    normalizedStatus === 'aet' ||
    normalizedStatus === 'pen'
  ) {
    return {
      label: 'Full time',
      timezoneLabel,
      tone: 'done',
      isFallbackModel,
    };
  }

  if (!hasValidDate || !parsed) {
    return {
      label: 'Scheduled',
      timezoneLabel,
      tone: 'upcoming',
      isFallbackModel,
    };
  }

  const diffMs = parsed.getTime() - nowMs;
  const diffMins = Math.round(diffMs / 60_000);
  const diffHours = Math.round(diffMs / 3_600_000);

  if (diffMins <= 0 && diffMins >= -120) {
    return {
      label: 'Kickoff window',
      timezoneLabel,
      tone: 'live',
      isFallbackModel,
    };
  }

  if (diffMins < -120) {
    return {
      label: 'Completed',
      timezoneLabel,
      tone: 'done',
      isFallbackModel,
    };
  }

  if (diffMins <= 60) {
    return {
      label: `Starts in ${Math.max(1, diffMins)}m`,
      timezoneLabel,
      tone: 'soon',
      isFallbackModel,
    };
  }

  if (diffHours <= 6) {
    return {
      label: `Starts in ${diffHours}h`,
      timezoneLabel,
      tone: 'soon',
      isFallbackModel,
    };
  }

  const today = new Date(nowMs);
  const tomorrow = new Date(nowMs + 86_400_000);
  const isSameDay =
    parsed.getFullYear() === today.getFullYear() &&
    parsed.getMonth() === today.getMonth() &&
    parsed.getDate() === today.getDate();
  const isTomorrow =
    parsed.getFullYear() === tomorrow.getFullYear() &&
    parsed.getMonth() === tomorrow.getMonth() &&
    parsed.getDate() === tomorrow.getDate();

  if (isSameDay) {
    return {
      label: 'Today',
      timezoneLabel,
      tone: 'upcoming',
      isFallbackModel,
    };
  }

  if (isTomorrow) {
    return {
      label: 'Tomorrow',
      timezoneLabel,
      tone: 'upcoming',
      isFallbackModel,
    };
  }

  return {
    label: `In ${Math.max(2, Math.ceil(diffHours / 24))}d`,
    timezoneLabel,
    tone: 'upcoming',
    isFallbackModel,
  };
}
