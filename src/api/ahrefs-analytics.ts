import {
  handleAhrefsAnalyticsRequest,
  handleAhrefsAIResponsesCountRequest,
  handleAhrefsSiteAuditIssuesRequest,
  DEFAULT_AHREFS_PROJECT_ID,
  DEFAULT_AHREFS_FROM,
  DEFAULT_AHREFS_TO,
  DEFAULT_AI_RESPONSES_SELECT,
  DEFAULT_AI_RESPONSES_TARGET,
  DEFAULT_SITE_AUDIT_DATE,
  DEFAULT_SITE_AUDIT_DATE_COMPARED,
} from '../server/ahrefsAnalyticsHandler';
import {
  handleAhrefsSiteExplorerRequest,
  isAhrefsSiteExplorerEndpoint,
} from '../server/ahrefsSiteExplorerHandler';

function shouldDispatchSiteExplorer(
  endpointType: string,
  params: URLSearchParams | Record<string, unknown>
): boolean {
  if (isAhrefsSiteExplorerEndpoint(endpointType)) return true;
  if (params instanceof URLSearchParams) {
    return (
      params.has('date_from') || params.has('date_to') || params.has('history_grouping')
    );
  }
  return Boolean(
    params.date_from !== undefined ||
      params.date_to !== undefined ||
      params.history_grouping !== undefined
  );
}

function toSiteExplorerSearchParams(body: Record<string, unknown>): URLSearchParams {
  const sp = new URLSearchParams();
  const keys = [
    'endpoint',
    'target',
    'date_from',
    'date_to',
    'date',
    'history_grouping',
    'select',
    'refresh',
  ];
  for (const key of keys) {
    const val = body[key];
    if (typeof val === 'string' && val.trim() !== '') {
      sp.set(key, val.trim());
    } else if (typeof val === 'boolean') {
      sp.set(key, String(val));
    }
  }
  return sp;
}

export default async function handler(request: Request) {
  if (request.method === 'OPTIONS') {
    return new Response(null, {
      status: 204,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      },
    });
  }

  try {
    const url = new URL(request.url);
    const endpointType = url.searchParams.get('endpoint') || '';

    if (
      request.method === 'GET' &&
      shouldDispatchSiteExplorer(endpointType, url.searchParams)
    ) {
      const seData = await handleAhrefsSiteExplorerRequest(url.searchParams);
      const { statusCode, ...publicPayload } = seData;
      return new Response(JSON.stringify(publicPayload), {
        status: statusCode,
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Cache-Control':
            seData.success && seData.configured ? 'private, max-age=120' : 'no-store',
        },
      });
    }

    const isSiteAuditIssues =
      endpointType === 'site-audit-issues' ||
      endpointType === 'site-audit/issues' ||
      url.searchParams.has('date_compared');

    if (isSiteAuditIssues) {
      const project_id = url.searchParams.get('project_id') || DEFAULT_AHREFS_PROJECT_ID;
      const date = url.searchParams.get('date') || DEFAULT_SITE_AUDIT_DATE;
      const date_compared =
        url.searchParams.get('date_compared') || DEFAULT_SITE_AUDIT_DATE_COMPARED;
      const auditData = await handleAhrefsSiteAuditIssuesRequest({
        project_id,
        date,
        date_compared,
      });
      return new Response(JSON.stringify(auditData), {
        status: 200,
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Access-Control-Allow-Origin': '*',
          'Cache-Control': 'public, s-maxage=120, stale-while-revalidate=300',
        },
      });
    }

    const hasAiSelect =
      endpointType === 'ai-responses-count' ||
      url.searchParams.has('select') ||
      url.searchParams.has('target');

    if (hasAiSelect) {
      const target = url.searchParams.get('target') || DEFAULT_AI_RESPONSES_TARGET;
      const select = url.searchParams.get('select') || DEFAULT_AI_RESPONSES_SELECT;
      const aiData = await handleAhrefsAIResponsesCountRequest({ target, select });
      return new Response(JSON.stringify(aiData), {
        status: 200,
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Access-Control-Allow-Origin': '*',
          'Cache-Control': 'public, s-maxage=120, stale-while-revalidate=300',
        },
      });
    }

    let project_id: string | number =
      url.searchParams.get('project_id') || DEFAULT_AHREFS_PROJECT_ID;
    let from = url.searchParams.get('from') || DEFAULT_AHREFS_FROM;
    let to = url.searchParams.get('to') || DEFAULT_AHREFS_TO;

    if (request.method === 'POST') {
      const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
      const bodyEndpoint = typeof body.endpoint === 'string' ? body.endpoint : '';
      if (shouldDispatchSiteExplorer(bodyEndpoint, body)) {
        const seData = await handleAhrefsSiteExplorerRequest(toSiteExplorerSearchParams(body));
        const { statusCode, ...publicPayload } = seData;
        return new Response(JSON.stringify(publicPayload), {
          status: statusCode,
          headers: {
            'Content-Type': 'application/json; charset=utf-8',
            'Cache-Control': 'no-store',
          },
        });
      }
      if (
        bodyEndpoint === 'site-audit-issues' ||
        bodyEndpoint === 'site-audit/issues' ||
        body.date_compared
      ) {
        const auditData = await handleAhrefsSiteAuditIssuesRequest({
          project_id: (body.project_id as string | number) || DEFAULT_AHREFS_PROJECT_ID,
          date: (body.date as string) || DEFAULT_SITE_AUDIT_DATE,
          date_compared: (body.date_compared as string) || DEFAULT_SITE_AUDIT_DATE_COMPARED,
        });
        return new Response(JSON.stringify(auditData), {
          status: 200,
          headers: {
            'Content-Type': 'application/json; charset=utf-8',
            'Access-Control-Allow-Origin': '*',
          },
        });
      }
      if (bodyEndpoint === 'ai-responses-count' || body.select || body.target) {
        const aiData = await handleAhrefsAIResponsesCountRequest({
          target: (body.target as string) || DEFAULT_AI_RESPONSES_TARGET,
          select: (body.select as string) || DEFAULT_AI_RESPONSES_SELECT,
        });
        return new Response(JSON.stringify(aiData), {
          status: 200,
          headers: {
            'Content-Type': 'application/json; charset=utf-8',
            'Access-Control-Allow-Origin': '*',
          },
        });
      }
      if (body.project_id) project_id = body.project_id as string | number;
      if (body.from) from = body.from as string;
      if (body.to) to = body.to as string;
    }

    const data = await handleAhrefsAnalyticsRequest({ project_id, from, to });
    return new Response(JSON.stringify(data), {
      status: 200,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Access-Control-Allow-Origin': '*',
        'Cache-Control': 'public, s-maxage=120, stale-while-revalidate=300',
      },
    });

  } catch (err: any) {
    return new Response(
      JSON.stringify({
        success: false,
        error: err?.message || 'Failed to fetch Ahrefs v3 telemetry',
      }),
      {
        status: 500,
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Access-Control-Allow-Origin': '*',
        },
      }
    );
  }
}

