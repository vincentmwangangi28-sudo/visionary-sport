export type AdCsvRowFlag = 'low_fill' | 'low_viewability' | 'low_ecpm' | 'top_earner';

export interface AdCsvRow {
  label: string;
  requests: number | null;
  impressions: number;
  unfilled: number | null;
  revenue: number | null;
  ecpm: number | null;
  fillRatePct: number | null;
  viewabilityPct: number | null;
  clicks: number | null;
  ctrPct: number | null;
  flags: AdCsvRowFlag[];
}

export interface AdCsvAnalysisReport {
  detectedSource: 'predictpro' | 'monetag' | 'adsterra' | 'hilltopads' | 'network_export';
  delimiter: ',' | ';' | '\t';
  skippedSummaryRows: number;
  headers: string[];
  rows: AdCsvRow[];
  totals: {
    requests: number;
    impressions: number;
    revenue: number;
    clicks: number;
    weightedEcpm: number | null;
    avgFillRatePct: number | null;
    avgViewabilityPct: number | null;
    avgCtrPct: number | null;
  };
  recommendations: string[];
  warnings: string[];
}

const MAX_ANALYZED_ROWS = 500;

function detectDelimiter(raw: string): ',' | ';' | '\t' {
  const firstLine = raw.replace(/^\uFEFF/, '').split(/\r?\n/, 1)[0] || '';
  let inQuotes = false;
  let commas = 0;
  let semis = 0;
  let tabs = 0;
  for (let i = 0; i < firstLine.length; i += 1) {
    const ch = firstLine[i];
    if (ch === '"') {
      inQuotes = !inQuotes;
    } else if (!inQuotes) {
      if (ch === ',') commas += 1;
      else if (ch === ';') semis += 1;
      else if (ch === '\t') tabs += 1;
    }
  }
  if (semis > commas && semis >= tabs) return ';';
  if (tabs > commas && tabs > semis) return '\t';
  return ',';
}

function parseCsvLines(raw: string, delimiter: ',' | ';' | '\t'): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  const normalized = raw.replace(/^\uFEFF/, '');
  for (let i = 0; i < normalized.length; i += 1) {
    const ch = normalized[i];
    const next = normalized[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        field += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === delimiter) {
      row.push(field.trim());
      field = '';
    } else if (ch === '\r' && next === '\n') {
      row.push(field.trim());
      if (row.some((cell) => cell.length > 0)) rows.push(row);
      row = [];
      field = '';
      i += 1;
    } else if (ch === '\n' || ch === '\r') {
      row.push(field.trim());
      if (row.some((cell) => cell.length > 0)) rows.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }

  row.push(field.trim());
  if (row.some((cell) => cell.length > 0)) rows.push(row);
  return rows;
}

const SUMMARY_LABEL_PATTERN = /^(?:total|grand\s*total|summary|all|subtotal)$/i;

function parseNumericCell(value?: string): number | null {
  if (!value) return null;
  const cleaned = value
    .replace(/[$€£¥,%]/g, '')
    .replace(/\b(?:USD|EUR|GBP|KES)\b/gi, '')
    .replace(/\s+/g, '')
    .trim();
  if (!cleaned || cleaned === '-' || cleaned.toLowerCase() === 'n/a') return null;
  const parsed = Number.parseFloat(cleaned);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
}

function findColumnIndex(headers: string[], patterns: RegExp[]): number {
  for (const pattern of patterns) {
    const idx = headers.findIndex((h) => pattern.test(h));
    if (idx >= 0) return idx;
  }
  return -1;
}

export function analyzeAdPerformanceCsv(rawCsv: string): AdCsvAnalysisReport {
  const warnings: string[] = [];
  const trimmed = rawCsv.trim();
  if (!trimmed) {
    return {
      detectedSource: 'network_export',
      delimiter: ',',
      skippedSummaryRows: 0,
      headers: [],
      rows: [],
      totals: {
        requests: 0,
        impressions: 0,
        revenue: 0,
        clicks: 0,
        weightedEcpm: null,
        avgFillRatePct: null,
        avgViewabilityPct: null,
        avgCtrPct: null,
      },
      recommendations: [],
      warnings: ['Paste CSV text or upload a .csv export from Adsterra, Monetag, HilltopAds, or PredictPro.'],
    };
  }

  const delimiter = detectDelimiter(trimmed);
  const parsedLines = parseCsvLines(trimmed, delimiter);
  if (parsedLines.length < 2) {
    return {
      detectedSource: 'network_export',
      delimiter,
      skippedSummaryRows: 0,
      headers: parsedLines[0] || [],
      rows: [],
      totals: {
        requests: 0,
        impressions: 0,
        revenue: 0,
        clicks: 0,
        weightedEcpm: null,
        avgFillRatePct: null,
        avgViewabilityPct: null,
        avgCtrPct: null,
      },
      recommendations: [],
      warnings: ['Need a header row and at least one data row to analyze.'],
    };
  }

  const rawHeaders = parsedLines[0];
  const lowerHeaders = rawHeaders.map((h) => h.toLowerCase().trim());

  const labelIdx = findColumnIndex(lowerHeaders, [
    /slot/,
    /placement/,
    /zone/,
    /country/,
    /geo/,
    /format/,
    /campaign/,
    /site/,
    /date/,
    /name/,
  ]);
  const requestsIdx = findColumnIndex(lowerHeaders, [/requests?/, /requested/]);
  const impressionsIdx = findColumnIndex(lowerHeaders, [/^filled$/, /impressions?/, /imps?/, /views?/]);
  const unfilledIdx = findColumnIndex(lowerHeaders, [/unfilled/]);
  const revenueIdx = findColumnIndex(lowerHeaders, [/revenue/, /earnings?/, /profit/, /income/, /payout/, /amount/]);
  const ecpmIdx = findColumnIndex(lowerHeaders, [/ecpm/, /\bcpm\b/, /\brpm\b/]);
  const fillRateIdx = findColumnIndex(lowerHeaders, [/fill\s*rate/, /fill_rate/, /^fill\b/]);
  const viewabilityIdx = findColumnIndex(lowerHeaders, [/viewability/, /\bmrc\b/]);
  const clicksIdx = findColumnIndex(lowerHeaders, [/clicks?/]);
  const ctrIdx = findColumnIndex(lowerHeaders, [/\bctr\b/]);

  const detectedSource: AdCsvAnalysisReport['detectedSource'] =
    lowerHeaders.some((h) => h.includes('slot format')) &&
    lowerHeaders.some((h) => h.includes('viewable'))
      ? 'predictpro'
      : lowerHeaders.some((h) => h.includes('profit')) && delimiter === ';'
      ? 'monetag'
      : lowerHeaders.some((h) => h.includes('revenue, usd')) ||
        lowerHeaders.some((h) => h.includes('cpm, usd'))
      ? 'hilltopads'
      : lowerHeaders.includes('ctr') &&
        lowerHeaders.includes('clicks') &&
        lowerHeaders.includes('revenue')
      ? 'adsterra'
      : 'network_export';

  const dataSlice = parsedLines.slice(1, MAX_ANALYZED_ROWS + 1);
  if (parsedLines.length - 1 > MAX_ANALYZED_ROWS) {
    warnings.push(`Analyzed the first ${MAX_ANALYZED_ROWS} rows to keep the browser responsive.`);
  }

  const rows: AdCsvRow[] = [];
  let sumRequests = 0;
  let sumImpressions = 0;
  let sumRevenue = 0;
  let hasAnyRevenue = false;
  let sumClicks = 0;
  let fillRateAccumulator = 0;
  let fillRateCount = 0;
  let viewabilityAccumulator = 0;
  let viewabilityCount = 0;
  let skippedSummaryRows = 0;

  for (const cells of dataSlice) {
    const rawLabel = (labelIdx >= 0 ? cells[labelIdx] : cells[0])?.replace(/^["']|["']$/g, '').trim() || '';
    if (
      SUMMARY_LABEL_PATTERN.test(rawLabel) ||
      (!rawLabel && dataSlice.length > 1)
    ) {
      skippedSummaryRows += 1;
      continue;
    }
    const label = rawLabel || 'Unknown';
    const requests = requestsIdx >= 0 ? parseNumericCell(cells[requestsIdx]) : null;
    const impressions = impressionsIdx >= 0 ? parseNumericCell(cells[impressionsIdx]) ?? 0 : 0;
    const unfilled = unfilledIdx >= 0 ? parseNumericCell(cells[unfilledIdx]) : null;
    const revenue = revenueIdx >= 0 ? parseNumericCell(cells[revenueIdx]) : null;
    const explicitEcpm = ecpmIdx >= 0 ? parseNumericCell(cells[ecpmIdx]) : null;
    const explicitFill = fillRateIdx >= 0 ? parseNumericCell(cells[fillRateIdx]) : null;
    const viewabilityPct = viewabilityIdx >= 0 ? parseNumericCell(cells[viewabilityIdx]) : null;
    const clicks = clicksIdx >= 0 ? parseNumericCell(cells[clicksIdx]) : null;
    const explicitCtr = ctrIdx >= 0 ? parseNumericCell(cells[ctrIdx]) : null;

    if (
      requests === null &&
      impressions === 0 &&
      revenue === null &&
      explicitEcpm === null &&
      clicks === null
    ) {
      continue;
    }

    const fillRatePct =
      explicitFill !== null
        ? explicitFill
        : requests !== null && requests > 0
        ? (impressions / requests) * 100
        : null;

    const ecpm =
      explicitEcpm !== null
        ? explicitEcpm
        : revenue !== null && impressions > 0
        ? (revenue / impressions) * 1000
        : null;

    const ctrPct =
      explicitCtr !== null
        ? explicitCtr
        : clicks !== null && impressions > 0
        ? (clicks / impressions) * 100
        : null;

    const flags: AdCsvRowFlag[] = [];
    if (fillRatePct !== null && fillRatePct < 65 && (requests ?? impressions) >= 10) {
      flags.push('low_fill');
    }
    if (viewabilityPct !== null && viewabilityPct < 50 && impressions >= 5) {
      flags.push('low_viewability');
    }
    if (ecpm !== null && ecpm < 0.25 && impressions >= 20) {
      flags.push('low_ecpm');
    }

    sumRequests += requests ?? 0;
    sumImpressions += impressions;
    if (revenue !== null) {
      hasAnyRevenue = true;
      sumRevenue += revenue;
    }
    sumClicks += clicks ?? 0;
    if (fillRatePct !== null) {
      fillRateAccumulator += fillRatePct;
      fillRateCount += 1;
    }
    if (viewabilityPct !== null) {
      viewabilityAccumulator += viewabilityPct;
      viewabilityCount += 1;
    }

    rows.push({
      label,
      requests,
      impressions,
      unfilled,
      revenue,
      ecpm,
      fillRatePct,
      viewabilityPct,
      clicks,
      ctrPct,
      flags,
    });
  }

  // Flag highest revenue or eCPM row as top earner when meaningful
  if (rows.length >= 2) {
    const bestByRev = [...rows]
      .filter((r) => (r.revenue ?? 0) > 0)
      .sort((a, b) => (b.revenue ?? 0) - (a.revenue ?? 0))[0];
    if (bestByRev) {
      bestByRev.flags.push('top_earner');
    } else {
      const bestByEcpm = [...rows]
        .filter((r) => (r.ecpm ?? 0) > 0)
        .sort((a, b) => (b.ecpm ?? 0) - (a.ecpm ?? 0))[0];
      if (bestByEcpm) bestByEcpm.flags.push('top_earner');
    }
  }

  const weightedEcpm =
    hasAnyRevenue && sumImpressions > 0 ? (sumRevenue / sumImpressions) * 1000 : null;
  const avgFillRatePct =
    sumRequests > 0
      ? (sumImpressions / sumRequests) * 100
      : fillRateCount > 0
      ? fillRateAccumulator / fillRateCount
      : null;
  const avgViewabilityPct = viewabilityCount > 0 ? viewabilityAccumulator / viewabilityCount : null;
  const avgCtrPct = sumImpressions > 0 && sumClicks > 0 ? (sumClicks / sumImpressions) * 100 : null;

  const recommendations: string[] = [];
  const lowFillRows = rows.filter((r) => r.flags.includes('low_fill'));
  const lowViewRows = rows.filter((r) => r.flags.includes('low_viewability'));
  const lowEcpmRows = rows.filter((r) => r.flags.includes('low_ecpm'));
  const topRow = rows.find((r) => r.flags.includes('top_earner'));

  if (lowFillRows.length > 0) {
    recommendations.push(
      `Low fill rate (<65%) on ${lowFillRows.map((r) => r.label).slice(0, 3).join(', ')} — turn on Direct Sponsor / House-Promo Fallback so unfilled space promotes Telegram alerts or direct sponsors.`
    );
  }
  if (lowViewRows.length > 0) {
    recommendations.push(
      `Low MRC viewability (<50%) on ${lowViewRows.map((r) => r.label).slice(0, 3).join(', ')} — consider repositioning below high-engagement match cards or removing rarely scrolled slots.`
    );
  }
  if (lowEcpmRows.length > 0) {
    recommendations.push(
      `Low eCPM (<$0.25) on ${lowEcpmRows.map((r) => r.label).slice(0, 3).join(', ')} — compare against alternative networks or replace with a clean house promo/direct sponsorship.`
    );
  }
  if (topRow) {
    const metric =
      topRow.revenue !== null
        ? `$${topRow.revenue.toFixed(2)} revenue`
        : topRow.ecpm !== null
        ? `$${topRow.ecpm.toFixed(2)} eCPM`
        : `${topRow.impressions.toLocaleString()} impressions`;
    recommendations.push(
      `Top performer: ${topRow.label} (${metric}). Prioritize clean viewability and protect organic traffic on this placement.`
    );
  }
  const zeroRevRows = rows.filter((r) => r.revenue !== null && r.revenue === 0 && r.impressions > 0);
  if (zeroRevRows.length > 0) {
    const zeroImps = zeroRevRows.reduce((sum, r) => sum + r.impressions, 0);
    recommendations.push(
      `${zeroRevRows.length} row${zeroRevRows.length === 1 ? '' : 's'} reported $0 revenue across ${zeroImps.toLocaleString()} impressions — common on low-volume days or CPA-weighted zones.`
    );
  }
  if (rows.length > 0 && !hasAnyRevenue && ecpmIdx < 0) {
    recommendations.push(
      'This export contains fill/viewability data without revenue columns. Upload an Adsterra, Monetag, or HilltopAds earnings CSV to calculate weighted eCPM.'
    );
  }
  if (skippedSummaryRows > 0) {
    recommendations.push(
      `Skipped ${skippedSummaryRows} summary/total row${skippedSummaryRows === 1 ? '' : 's'} to prevent double-counting.`
    );
  }
  if (rows.length === 0) {
    warnings.push(
      'No numeric rows could be parsed. Verify the CSV includes headers like Slot/Zone, Impressions, Revenue, eCPM, or Fill Rate.'
    );
  }

  return {
    detectedSource,
    delimiter,
    skippedSummaryRows,
    headers: rawHeaders,
    rows,
    totals: {
      requests: sumRequests,
      impressions: sumImpressions,
      revenue: sumRevenue,
      clicks: sumClicks,
      weightedEcpm,
      avgFillRatePct,
      avgViewabilityPct,
      avgCtrPct,
    },
    recommendations,
    warnings,
  };
}

export interface AdNetworkComparisonRow {
  networkName: string;
  detectedSource: AdCsvAnalysisReport['detectedSource'];
  impressions: number;
  revenue: number;
  weightedEcpm: number | null;
  revenueSharePct: number;
  cpmRatioVsLowest: number | null;
  isWinner: boolean;
}

export interface AdNetworkComparisonReport {
  rows: AdNetworkComparisonRow[];
  totalImpressions: number;
  totalRevenue: number;
  blendedEcpm: number | null;
  insight: string;
}

export function compareAdNetworkReports(
  entries: Array<{ name: string; report: AdCsvAnalysisReport }>
): AdNetworkComparisonReport {
  const validEntries = entries.filter((e) => e.report.rows.length > 0);
  const totalImpressions = validEntries.reduce((sum, e) => sum + e.report.totals.impressions, 0);
  const totalRevenue = validEntries.reduce((sum, e) => sum + e.report.totals.revenue, 0);
  const blendedEcpm = totalImpressions > 0 ? (totalRevenue / totalImpressions) * 1000 : null;

  const positiveCpms = validEntries
    .map((e) => e.report.totals.weightedEcpm)
    .filter((v): v is number => v !== null && v > 0);
  const lowestPositiveCpm = positiveCpms.length > 0 ? Math.min(...positiveCpms) : null;
  const highestPositiveCpm = positiveCpms.length > 0 ? Math.max(...positiveCpms) : null;

  const rows: AdNetworkComparisonRow[] = validEntries
    .map(({ name, report }) => {
      const ecpm = report.totals.weightedEcpm;
      const revenueSharePct = totalRevenue > 0 ? (report.totals.revenue / totalRevenue) * 100 : 0;
      const cpmRatioVsLowest =
        ecpm !== null && ecpm > 0 && lowestPositiveCpm !== null && lowestPositiveCpm > 0
          ? ecpm / lowestPositiveCpm
          : null;
      const isWinner =
        ecpm !== null &&
        highestPositiveCpm !== null &&
        ecpm === highestPositiveCpm &&
        validEntries.length >= 2;
      return {
        networkName: name,
        detectedSource: report.detectedSource,
        impressions: report.totals.impressions,
        revenue: report.totals.revenue,
        weightedEcpm: ecpm,
        revenueSharePct,
        cpmRatioVsLowest,
        isWinner,
      };
    })
    .sort((a, b) => (b.weightedEcpm ?? -1) - (a.weightedEcpm ?? -1));

  let insight = 'Upload 2 or more network CSV exports together to compare CPM and revenue share side by side.';
  if (rows.length >= 2) {
    const top = rows[0];
    const bottom = [...rows].reverse().find((r) => (r.weightedEcpm ?? 0) > 0);
    if (
      top &&
      bottom &&
      top.networkName !== bottom.networkName &&
      top.weightedEcpm !== null &&
      bottom.weightedEcpm !== null &&
      bottom.weightedEcpm > 0
    ) {
      const multiple = top.weightedEcpm / bottom.weightedEcpm;
      insight = `${top.networkName} led at $${top.weightedEcpm.toFixed(3)} CPM — ${multiple.toFixed(1)}× higher than ${bottom.networkName} ($${bottom.weightedEcpm.toFixed(3)} CPM). Consider shifting volume or pausing low-CPM tags.`;
    }
  }

  return {
    rows,
    totalImpressions,
    totalRevenue,
    blendedEcpm,
    insight,
  };
}
