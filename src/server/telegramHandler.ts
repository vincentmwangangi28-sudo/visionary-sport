// Server-Side Telegram Bot API Integration
// Uses process.env.TELEGRAM_BOT_TOKEN or dynamically configured tokens,
// and process.env.TELEGRAM_CHAT_ID to dispatch admin-authorized alerts.

import {
  classifyUpstreamError,
  recordServiceDegraded,
  recordServiceFailure,
  recordServiceSuccess,
  sanitizeHealthErrorMessage,
} from './systemHealthRegistry.ts';

export const ALLOWED_TELEGRAM_ACTIONS = [
  'check_bot',
  'configure_bot',
  'get_config',
  'clear_queue',
  'broadcast',
  'send_banker',
  'send_prediction',
  'send_high_confidence',
  'send_live_score',
  'send_live_inplay',
  'send_acca',
  'send_value_bet',
  'send_portfolio_digest',
] as const;

export type TelegramAction = (typeof ALLOWED_TELEGRAM_ACTIONS)[number];
const ALLOWED_ACTIONS_SET = new Set<string>(ALLOWED_TELEGRAM_ACTIONS);
const ALLOWED_PARSE_MODES = new Set(['HTML', 'Markdown', 'MarkdownV2']);

export interface TelegramRequestPayload {
  action: TelegramAction;
  channel?: string;
  chatId?: string;
  chat_id?: string;
  botToken?: string;
  bot_token?: string;
  message?: string;
  parse_mode?: 'HTML' | 'Markdown' | 'MarkdownV2';
  dryRun?: boolean;
  dry_run?: boolean;
  idempotencyKey?: string;
  banker?: Record<string, any>;
  prediction?: Record<string, any>;
  liveMatch?: Record<string, any>;
  liveInplay?: Record<string, any>;
  acca?: Record<string, any>;
  valueBet?: Record<string, any>;
  portfolioDigest?: Record<string, any>;
}

export interface TelegramTransmissionLog {
  id: string;
  timestamp: string;
  action: string;
  chatId: string;
  success: boolean;
  simulated: boolean;
  dryRun?: boolean;
  status: string;
  preview: string;
  error?: string;
}

const TELEGRAM_HTTP_TIMEOUT_MS = 5000;
const DEDUP_WINDOW_MS = 6 * 60 * 60 * 1000;
const IDEMPOTENCY_TTL_MS = 30 * 60 * 1000;
const DISPATCH_RATE_WINDOW_MS = 60_000;
const DISPATCH_RATE_MAX = 15;

let cachedRuntimeConfig: { botToken?: string; chatId?: string; autoBroadcast?: boolean } | null = null;
const transmissionLogs: TelegramTransmissionLog[] = [];
const recentDispatchedHashes = new Map<string, number>();
const idempotencyResults = new Map<string, { timestamp: number; response: Record<string, any> }>();
const dispatchRateTimestamps: number[] = [];

export function resetTelegramRuntimeStateForTests(): void {
  transmissionLogs.length = 0;
  recentDispatchedHashes.clear();
  idempotencyResults.clear();
  dispatchRateTimestamps.length = 0;
  cachedRuntimeConfig = null;
}

function isDispatchRateLimited(): boolean {
  const now = Date.now();
  while (dispatchRateTimestamps.length > 0 && now - dispatchRateTimestamps[0]! >= DISPATCH_RATE_WINDOW_MS) {
    dispatchRateTimestamps.shift();
  }
  if (dispatchRateTimestamps.length >= DISPATCH_RATE_MAX) {
    return true;
  }
  dispatchRateTimestamps.push(now);
  return false;
}

function isDuplicateTransmission(chatId: string, action: string, text: string): boolean {
  const now = Date.now();
  for (const [k, ts] of recentDispatchedHashes.entries()) {
    if (now - ts > DEDUP_WINDOW_MS) {
      recentDispatchedHashes.delete(k);
    }
  }
  const key = `${chatId}::${action}::${text.slice(0, 240)}`;
  const prev = recentDispatchedHashes.get(key);
  if (prev && now - prev < DEDUP_WINDOW_MS) {
    return true;
  }
  recentDispatchedHashes.set(key, now);
  return false;
}

export function getStoredTelegramConfig(): { botToken: string; chatId: string; autoBroadcast: boolean } {
  if (cachedRuntimeConfig) {
    return {
      botToken: (cachedRuntimeConfig.botToken || process.env.TELEGRAM_BOT_TOKEN || '').trim(),
      chatId: (cachedRuntimeConfig.chatId || process.env.TELEGRAM_CHAT_ID || '@predictproAi').trim(),
      autoBroadcast: cachedRuntimeConfig.autoBroadcast ?? true,
    };
  }

  cachedRuntimeConfig = {
    botToken: (process.env.TELEGRAM_BOT_TOKEN || '').trim(),
    chatId: (process.env.TELEGRAM_CHAT_ID || '@predictproAi').trim(),
    autoBroadcast: true,
  };
  return cachedRuntimeConfig as { botToken: string; chatId: string; autoBroadcast: boolean };
}

export function saveStoredTelegramConfig(config: { botToken?: string; chatId?: string; autoBroadcast?: boolean }) {
  const current = getStoredTelegramConfig();
  const updated = {
    botToken: config.botToken !== undefined ? config.botToken.trim() : current.botToken,
    chatId: config.chatId !== undefined ? config.chatId.trim() : current.chatId,
    autoBroadcast: config.autoBroadcast !== undefined ? config.autoBroadcast : current.autoBroadcast,
    updatedAt: new Date().toISOString(),
  };
  cachedRuntimeConfig = updated;
  return updated;
}

function recordTransmission(entry: TelegramTransmissionLog) {
  transmissionLogs.unshift(entry);
  if (transmissionLogs.length > 50) {
    transmissionLogs.pop();
  }
}

export function getTelegramTransmissionLogs(): TelegramTransmissionLog[] {
  return transmissionLogs;
}

function escapeHtml(input: unknown): string {
  return String(input ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function stripHtmlTags(input: string): string {
  return input.replace(/<\/?[^>]+(>|$)/g, '');
}

async function fetchTelegramApiWithTimeout(url: string, init?: RequestInit): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TELEGRAM_HTTP_TIMEOUT_MS);
  try {
    return await fetch(url, {
      ...init,
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timer);
  }
}

export function validateTelegramPayload(raw: unknown):
  | { valid: true; payload: TelegramRequestPayload }
  | { valid: false; error: string } {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { valid: false, error: 'Telegram request body must be a JSON object.' };
  }
  const obj = raw as Record<string, unknown>;
  const action = String(obj.action || '').trim();
  if (!ALLOWED_ACTIONS_SET.has(action)) {
    return {
      valid: false,
      error: `Invalid or missing Telegram action "${action}". Allowed actions: ${ALLOWED_TELEGRAM_ACTIONS.join(', ')}.`,
    };
  }

  if (obj.parse_mode !== undefined && !ALLOWED_PARSE_MODES.has(String(obj.parse_mode))) {
    return { valid: false, error: 'Invalid parse_mode. Allowed: HTML, Markdown, MarkdownV2.' };
  }

  if (action === 'broadcast') {
    const msg = typeof obj.message === 'string' ? obj.message.trim() : '';
    if (!msg) {
      return { valid: false, error: 'Broadcast action requires a non-empty "message" string.' };
    }
    if (msg.length > 4000) {
      return { valid: false, error: 'Broadcast message exceeds Telegram 4,000-character limit.' };
    }
  } else if (typeof obj.message === 'string' && obj.message.length > 4000) {
    return { valid: false, error: 'Message exceeds Telegram 4,000-character limit.' };
  }

  if (obj.idempotencyKey !== undefined) {
    if (typeof obj.idempotencyKey !== 'string' || obj.idempotencyKey.length > 128) {
      return { valid: false, error: 'Invalid idempotencyKey.' };
    }
  }

  const chatTarget = obj.channel ?? obj.chatId ?? obj.chat_id;
  if (chatTarget !== undefined) {
    if (typeof chatTarget !== 'string' || chatTarget.length > 120 || Array.from(chatTarget).some((ch) => ch.charCodeAt(0) < 32)) {
      return { valid: false, error: 'Invalid Telegram target chatId/channel.' };
    }
  }

  return { valid: true, payload: obj as unknown as TelegramRequestPayload };
}

export function buildTelegramAlertHtml(payload: TelegramRequestPayload): string {
  const { action } = payload;

  if (action === 'broadcast' && payload.message) {
    return payload.message;
  }

  if (action === 'send_banker' && payload.banker) {
    const b = payload.banker;
    const home = escapeHtml(b.home_team || b.homeTeam || 'Home Team');
    const away = escapeHtml(b.away_team || b.awayTeam || 'Away Team');
    const league = escapeHtml(b.league || 'Football');
    const pick = escapeHtml(b.predicted_outcome || b.prediction || b.tip || 'Home Win');
    const odds = Number(b.odds || b.home_odds || 1.85).toFixed(2);
    const conf = Number(b.confidence_score ?? b.confidence ?? 85);
    const reason = escapeHtml(b.reasoning || b.analysis || 'Strong Bivariate Poisson & ELO statistical edge.');

    return [
      `🔒 <b>PREDICTPRO AI FEATURED MATCH BRIEF</b> 🔒`,
      ``,
      `⚽ <b>${home} vs ${away}</b>`,
      `🏆 <i>${league}</i>`,
      `🎯 <b>Model Projection:</b> ${pick}`,
      `📐 <b>Implied Index:</b> ${odds}`,
      `📊 <b>Model Confidence:</b> ${conf}%`,
      ``,
      `🧠 <b>Quantitative Rationale:</b>`,
      `${reason}`,
      ``,
      `🔗 <a href="https://www.predictpro.guru/best-bets">View Live xG &amp; Full Slate on PredictPro.guru</a>`,
    ].join('\n');
  }

  if ((action === 'send_prediction' || action === 'send_high_confidence') && payload.prediction) {
    const p = payload.prediction;
    const home = escapeHtml(p.home_team || p.homeTeam || 'Home Team');
    const away = escapeHtml(p.away_team || p.awayTeam || 'Away Team');
    const league = escapeHtml(p.league || 'Football League');
    const pick = escapeHtml(p.predicted_outcome || p.prediction || 'Home Win');
    const conf = Number(p.confidence_score ?? p.confidence ?? 82);
    const score = escapeHtml(p.correct_score || p.projected_score || '2-1');
    const indexVal =
      p.odds ||
      (pick.toLowerCase().includes('away')
        ? p.away_odds
        : pick.toLowerCase().includes('draw')
        ? p.draw_odds
        : p.home_odds) ||
      1.95;
    const reason = escapeHtml(
      p.reasoning || p.analysis || 'High-confidence Bivariate Poisson probability and xG differential.'
    );

    return [
      `🚨 <b>HIGH-CONFIDENCE AI PROJECTION (${conf}%)</b> 🚨`,
      ``,
      `⚽ <b>${home} vs ${away}</b>`,
      `🏆 <i>${league}</i>`,
      `🎯 <b>AI Verdict:</b> ${pick} (Index: ${Number(indexVal).toFixed(2)})`,
      `🔢 <b>Projected Scoreline:</b> ${score}`,
      `📈 <b>Model Confidence:</b> ${conf}%`,
      ``,
      `💡 <i>${reason}</i>`,
      ``,
      `👉 <a href="https://www.predictpro.guru/predict">Open Match Center on PredictPro.guru</a>`,
    ].join('\n');
  }

  if ((action === 'send_live_score' || action === 'send_live_inplay') && (payload.liveMatch || payload.liveInplay)) {
    const m = (payload.liveMatch || payload.liveInplay) as Record<string, any>;
    const home = escapeHtml(m.home_team || m.homeTeam || 'Home');
    const away = escapeHtml(m.away_team || m.awayTeam || 'Away');
    const league = escapeHtml(m.league || 'Live Match');
    const score = escapeHtml(
      m.score ?? `${m.homeScore ?? m.home_score ?? 0} - ${m.awayScore ?? m.away_score ?? 0}`
    );
    const minute = escapeHtml(m.minute ?? m.status ?? 'LIVE');
    const eventType = escapeHtml(m.eventType || 'LIVE SCORE UPDATE');
    const tip = m.tip ? `\n🎯 <b>In-Play Telemetry:</b> ${escapeHtml(m.tip)}` : '';
    const pulse = m.tacticalPulse ? `\n⚡ <i>${escapeHtml(m.tacticalPulse)}</i>` : '';

    return [
      `⚽ <b>${eventType} — ${minute}'</b>`,
      ``,
      `🏟️ <b>${home}  [ ${score} ]  ${away}</b>`,
      `🏆 <i>${league}</i>${tip}${pulse}`,
      ``,
      `📡 <a href="https://www.predictpro.guru/live">Track Live Match &amp; Telemetry</a>`,
    ].join('\n');
  }

  if (action === 'send_acca' && payload.acca) {
    const a = payload.acca;
    const title = escapeHtml(a.title || 'PredictPro Multi-Match Statistical Slate');
    const legs = Array.isArray(a.selections) ? a.selections : [];
    const legsText = legs
      .map((l: any, idx: number) => {
        const matchName = escapeHtml(l.match || `${l.homeTeam || ''} vs ${l.awayTeam || ''}`);
        return `${idx + 1}. <b>${matchName}</b> — ${escapeHtml(l.market)}`;
      })
      .join('\n');

    return [
      `📊 <b>${title.toUpperCase()}</b> 📊`,
      ``,
      legsText,
      ``,
      `🔗 <a href="https://www.predictpro.guru/accumulator">View Analysis on PredictPro.guru</a>`,
    ].join('\n');
  }

  if (action === 'send_value_bet' && payload.valueBet) {
    const v = payload.valueBet;
    const home = escapeHtml(v.home_team || v.homeTeam || 'Home');
    const away = escapeHtml(v.away_team || v.awayTeam || 'Away');
    const league = escapeHtml(v.league || 'Football');
    const market = escapeHtml(v.market || 'Home Win');
    const aiProb = Number(v.aiProbability || 55).toFixed(1);
    const edge = Number(v.valuePct || 6.5).toFixed(1);

    return [
      `💎 <b>STATISTICAL MODEL DIFFERENTIAL (+${edge}%)</b> 💎`,
      ``,
      `⚽ <b>${home} vs ${away}</b> (${league})`,
      `🎯 <b>Projection:</b> ${market}`,
      `📊 <b>AI True Probability:</b> ${aiProb}% (+${edge}% Differential)`,
      ``,
      `🔗 <a href="https://www.predictpro.guru/value-bets">View Analytics on PredictPro.guru</a>`,
    ].join('\n');
  }

  if (action === 'send_portfolio_digest' && payload.portfolioDigest) {
    const d = payload.portfolioDigest;
    const headline = escapeHtml(d.headline || 'PredictPro AI Matchday Analytical Digest');
    const riskNote = escapeHtml(d.riskWatchNote || 'Cross-league uncorrelated statistical digest.');

    const formatTier = (label: string, tier: Record<string, any> | undefined) => {
      if (!tier) return '';
      const legs = Array.isArray(tier.legs) ? tier.legs : [];
      const legsLines = legs
        .map(
          (l: any, idx: number) =>
            `  ${idx + 1}. <b>${escapeHtml(l.match)}</b> — ${escapeHtml(l.market)}`
        )
        .join('\n');
      return `<b>${escapeHtml(label)}</b>\n${legsLines}`;
    };

    const sections = [
      formatTier('1. Primary Analytical Focus', d.bankerTier),
      formatTier('2. Balanced Form Focus', d.balancedDoubleTier),
      formatTier('3. High-Variance Watchlist', d.valueLongshotTier),
    ].filter(Boolean);

    return [
      `📊 <b>${headline.toUpperCase()}</b>`,
      ``,
      ...sections.flatMap((s) => [s, ``]),
      `ℹ️ <i>${riskNote}</i>`,
      ``,
      `🔗 <a href="https://www.predictpro.guru/value-bets">Open Analytics on PredictPro.guru</a>`,
    ].join('\n');
  }

  return payload.message || '🔥 <b>PredictPro.guru Analytical Brief</b>';
}

/**
 * Resilient Telegram dispatcher with rate-limit backoff, 5s request timeout, and HTML entity recovery.
 */
async function dispatchTelegramMessageDirect(
  botToken: string,
  targetChatId: string,
  text: string,
  parseMode: 'HTML' | 'Markdown' | 'MarkdownV2' = 'HTML',
  retries = 2
): Promise<{ success: boolean; statusCode?: number; data?: any; error?: string; usedFallback?: boolean }> {
  const apiBase = `https://api.telegram.org/bot${botToken}`;

  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const mode = attempt === retries ? undefined : parseMode;
      const sendText = attempt === retries ? stripHtmlTags(text) : text;

      const bodyObj: Record<string, any> = {
        chat_id: targetChatId,
        text: sendText,
        disable_web_page_preview: false,
      };
      if (mode) {
        bodyObj.parse_mode = mode;
      }

      const res = await fetchTelegramApiWithTimeout(`${apiBase}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(bodyObj),
      });

      const json = await res.json().catch(() => null);

      if (res.ok && json?.ok) {
        return { success: true, data: json.result, usedFallback: attempt > 0 };
      }

      // 429 Too Many Requests -> bounded wait
      if (res.status === 429 && json?.parameters?.retry_after && attempt < retries) {
        const waitSec = Math.min(3, Number(json.parameters.retry_after) || 1);
        await new Promise((r) => setTimeout(r, (waitSec + 0.25) * 1000));
        continue;
      }

      // 400 Bad Request: can't parse entities -> retry stripped plain text
      if (res.status === 400 && json?.description?.toLowerCase().includes('parse') && attempt < retries) {
        const plainRes = await fetchTelegramApiWithTimeout(`${apiBase}/sendMessage`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            chat_id: targetChatId,
            text: stripHtmlTags(text),
            disable_web_page_preview: false,
          }),
        });
        const plainJson = await plainRes.json().catch(() => null);
        if (plainRes.ok && plainJson?.ok) {
          return { success: true, data: plainJson.result, usedFallback: true };
        }
      }

      if (attempt === retries) {
        return {
          success: false,
          statusCode: res.status >= 500 ? 502 : res.status,
          error: sanitizeHealthErrorMessage(json?.description || `Telegram API HTTP ${res.status}`),
        };
      }
    } catch (err: any) {
      if (attempt === retries) {
        return {
          success: false,
          statusCode: err?.name === 'AbortError' ? 504 : 502,
          error: sanitizeHealthErrorMessage(err),
        };
      }
      await new Promise((r) => setTimeout(r, 400));
    }
  }

  return { success: false, statusCode: 502, error: 'Max delivery attempts exceeded' };
}

export async function handleTelegramRequest(payload: TelegramRequestPayload): Promise<Record<string, any>> {
  const startMs = Date.now();
  const validation = validateTelegramPayload(payload);
  if (!validation.valid) {
    return {
      success: false,
      statusCode: 400,
      errorCategory: 'validation_error',
      error: validation.error,
    };
  }

  const validPayload = validation.payload;
  const stored = getStoredTelegramConfig();
  const botToken = (validPayload.botToken || validPayload.bot_token || stored.botToken || '').trim();
  const targetChatId = (
    validPayload.channel ||
    validPayload.chatId ||
    validPayload.chat_id ||
    stored.chatId ||
    '@predictproAi'
  ).trim();
  const isDryRun = Boolean(validPayload.dryRun || validPayload.dry_run);

  // Action: clear_queue
  if (validPayload.action === 'clear_queue') {
    recentDispatchedHashes.clear();
    idempotencyResults.clear();
    return {
      success: true,
      statusCode: 200,
      cleared: true,
      message: 'Telegram deduplication queue cleared.',
    };
  }

  // Action: configure_bot
  if (validPayload.action === 'configure_bot') {
    const newConfig = saveStoredTelegramConfig({
      botToken: validPayload.botToken || validPayload.bot_token,
      chatId: validPayload.channel || validPayload.chatId || validPayload.chat_id,
    });

    let pingResult: any = { ok: false };
    if (newConfig.botToken && !isDryRun) {
      try {
        const res = await fetchTelegramApiWithTimeout(`https://api.telegram.org/bot${newConfig.botToken}/getMe`);
        pingResult = await res.json().catch(() => ({ ok: false }));
      } catch {
        // non-fatal
      }
    }

    return {
      success: true,
      statusCode: 200,
      configured: Boolean(newConfig.botToken),
      botTokenMasked: newConfig.botToken
        ? `${newConfig.botToken.slice(0, 6)}...${newConfig.botToken.slice(-4)}`
        : null,
      chatId: newConfig.chatId,
      bot: pingResult?.result || null,
      message: pingResult?.ok
        ? `Connected to @${pingResult.result?.username} (Target: ${newConfig.chatId})`
        : 'Credentials saved successfully',
    };
  }

  // Action: get_config
  if (validPayload.action === 'get_config') {
    return {
      success: true,
      statusCode: 200,
      configured: Boolean(botToken),
      botTokenMasked: botToken ? `${botToken.slice(0, 6)}...${botToken.slice(-4)}` : null,
      chatId: targetChatId,
      autoBroadcast: stored.autoBroadcast,
      recentDeliveries: getTelegramTransmissionLogs().slice(0, 10),
    };
  }

  // Action: check_bot
  if (validPayload.action === 'check_bot') {
    if (!botToken) {
      recordServiceDegraded('telegram', {
        errorCategory: 'missing_credentials',
        errorMessage: 'Telegram bot token not configured on server',
        latencyMs: Math.max(1, Date.now() - startMs),
        cacheState: 'unavailable',
      });
      return {
        success: true,
        statusCode: 200,
        configured: false,
        chatId: targetChatId,
        errorCategory: 'missing_credentials',
        message: 'No Telegram bot token configured. Admin dry-run preview mode is available.',
      };
    }

    if (isDryRun) {
      return {
        success: true,
        statusCode: 200,
        configured: true,
        dryRun: true,
        chatId: targetChatId,
        message: `Dry-run validated for ${targetChatId}.`,
      };
    }

    try {
      const apiBase = `https://api.telegram.org/bot${botToken}`;
      const [meRes, chatRes] = await Promise.all([
        fetchTelegramApiWithTimeout(`${apiBase}/getMe`),
        fetchTelegramApiWithTimeout(`${apiBase}/getChat?chat_id=${encodeURIComponent(targetChatId)}`).catch(() => null),
      ]);
      const meJson = await meRes.json().catch(() => null);
      const chatJson = chatRes ? await chatRes.json().catch(() => null) : null;

      if (!meJson?.ok) {
        const msg = sanitizeHealthErrorMessage(meJson?.description || 'Invalid Telegram bot token');
        recordServiceFailure('telegram', {
          errorCategory: 'auth_error',
          errorMessage: msg,
          latencyMs: Math.max(1, Date.now() - startMs),
        });
        return {
          success: false,
          statusCode: 502,
          configured: false,
          chatId: targetChatId,
          errorCategory: 'auth_error',
          error: msg,
        };
      }

      recordServiceSuccess('telegram', {
        latencyMs: Math.max(1, Date.now() - startMs),
        cacheState: 'fresh',
        details: { botUsername: meJson.result?.username || 'configured', chatId: targetChatId },
      });

      return {
        success: true,
        statusCode: 200,
        configured: true,
        chatId: targetChatId,
        bot: meJson.result,
        channel: chatJson?.ok ? chatJson.result : { id: targetChatId, title: targetChatId },
        message: `Connected to @${meJson.result?.username || 'Bot'} (Target: ${targetChatId})`,
      };
    } catch (err: any) {
      const cat = classifyUpstreamError(err);
      const msg = sanitizeHealthErrorMessage(err);
      recordServiceFailure('telegram', {
        errorCategory: cat,
        errorMessage: msg,
        latencyMs: Math.max(1, Date.now() - startMs),
      });
      return {
        success: false,
        statusCode: cat === 'upstream_timeout' ? 504 : 502,
        configured: false,
        chatId: targetChatId,
        errorCategory: cat,
        error: msg,
      };
    }
  }

  // Idempotency replay protection
  if (validPayload.idempotencyKey) {
    const now = Date.now();
    for (const [k, rec] of idempotencyResults.entries()) {
      if (now - rec.timestamp > IDEMPOTENCY_TTL_MS) idempotencyResults.delete(k);
    }
    const existing = idempotencyResults.get(validPayload.idempotencyKey);
    if (existing) {
      return {
        ...existing.response,
        deduplicated: true,
        idempotentReplay: true,
      };
    }
  }

  // Formatting message
  const text = buildTelegramAlertHtml(validPayload);

  // Dry-run admin test mode (never hits api.telegram.org)
  if (isDryRun) {
    recordTransmission({
      id: `tx-dry-${Date.now()}`,
      timestamp: new Date().toISOString(),
      action: validPayload.action,
      chatId: targetChatId,
      success: true,
      simulated: true,
      dryRun: true,
      status: 'dry_run_validated',
      preview: text.slice(0, 150),
    });
    const dryResp = {
      success: true,
      statusCode: 200,
      dryRun: true,
      simulated: true,
      configured: Boolean(botToken),
      chatId: targetChatId,
      previewText: text,
      message: `Dry-run validated without external Telegram dispatch (Target: ${targetChatId}).`,
    };
    if (validPayload.idempotencyKey) {
      idempotencyResults.set(validPayload.idempotencyKey, { timestamp: Date.now(), response: dryResp });
    }
    return dryResp;
  }

  // Deduplicate identical automated broadcasts within 6h window
  if (validPayload.action !== 'broadcast' && isDuplicateTransmission(targetChatId, validPayload.action, text)) {
    return {
      success: true,
      statusCode: 200,
      deduplicated: true,
      simulated: !botToken,
      chatId: targetChatId,
      previewText: text,
      message: `Alert already dispatched to ${targetChatId} within deduplication window.`,
    };
  }

  // Rate limit live dispatches
  if (isDispatchRateLimited()) {
    return {
      success: false,
      statusCode: 429,
      errorCategory: 'rate_limited',
      error: 'Telegram dispatch rate limit exceeded. Wait 60 seconds before sending more broadcasts.',
    };
  }

  // Live dispatch if bot token is present
  if (botToken) {
    const result = await dispatchTelegramMessageDirect(
      botToken,
      targetChatId,
      text,
      validPayload.parse_mode || 'HTML'
    );

    const safeErr = result.error ? sanitizeHealthErrorMessage(result.error) : undefined;
    recordTransmission({
      id: `tx-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: new Date().toISOString(),
      action: validPayload.action,
      chatId: targetChatId,
      success: result.success,
      simulated: false,
      status: result.success ? (result.usedFallback ? 'dispatched_plain_fallback' : 'dispatched_ok') : 'failed',
      preview: text.slice(0, 150),
      error: safeErr,
    });

    if (result.success) {
      recordServiceSuccess('telegram', {
        latencyMs: Math.max(1, Date.now() - startMs),
        cacheState: 'fresh',
        details: { lastAction: validPayload.action, chatId: targetChatId },
      });
      const resp = {
        success: true,
        statusCode: 200,
        simulated: false,
        chatId: targetChatId,
        previewText: text,
        message: `Alert dispatched to ${targetChatId}`,
        data: result.data,
      };
      if (validPayload.idempotencyKey) {
        idempotencyResults.set(validPayload.idempotencyKey, { timestamp: Date.now(), response: resp });
      }
      return resp;
    }

    recordServiceFailure('telegram', {
      errorCategory: result.statusCode === 504 ? 'upstream_timeout' : 'upstream_http_error',
      errorMessage: safeErr || 'Telegram dispatch failed',
      latencyMs: Math.max(1, Date.now() - startMs),
    });

    return {
      success: false,
      statusCode: result.statusCode || 502,
      simulated: false,
      chatId: targetChatId,
      previewText: text,
      errorCategory: result.statusCode === 504 ? 'upstream_timeout' : 'upstream_http_error',
      error: safeErr || 'Failed to dispatch to Telegram.',
    };
  }

  // No bot token configured -> simulated preview for admin
  recordTransmission({
    id: `tx-sim-${Date.now()}`,
    timestamp: new Date().toISOString(),
    action: validPayload.action,
    chatId: targetChatId,
    success: true,
    simulated: true,
    status: 'simulated_preview',
    preview: text.slice(0, 150),
  });
  recordServiceDegraded('telegram', {
    errorCategory: 'missing_credentials',
    errorMessage: 'Telegram bot token not configured; running preview mode',
    latencyMs: Math.max(1, Date.now() - startMs),
    cacheState: 'unavailable',
  });

  const simResp = {
    success: true,
    statusCode: 200,
    simulated: true,
    configured: false,
    chatId: targetChatId,
    previewText: text,
    message: `Alert formatted in preview mode (Target: ${targetChatId}). Configure TELEGRAM_BOT_TOKEN on the server for live delivery.`,
  };
  if (validPayload.idempotencyKey) {
    idempotencyResults.set(validPayload.idempotencyKey, { timestamp: Date.now(), response: simResp });
  }
  return simResp;
}
