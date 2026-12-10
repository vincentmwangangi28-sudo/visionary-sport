import zlib from 'zlib';
import fs from 'fs';
import crypto from 'crypto';
import type { IncomingMessage, ServerResponse } from 'http';

export type SupportedEncoding = 'br' | 'gzip' | 'identity';

interface CachedStaticAsset {
  mtimeMs: number;
  etag: string;
  raw: Buffer;
  br: Buffer | null;
  gzip: Buffer | null;
}

const STATIC_ASSET_CACHE = new Map<string, CachedStaticAsset>();
const MIN_COMPRESS_BYTES = 512;

export function negotiateEncoding(req: IncomingMessage): SupportedEncoding {
  const acceptEncoding = String(req.headers['accept-encoding'] || '').toLowerCase();
  if (acceptEncoding.includes('br')) return 'br';
  if (acceptEncoding.includes('gzip')) return 'gzip';
  return 'identity';
}

export function isCompressibleContentType(contentType: string): boolean {
  const ct = contentType.toLowerCase();
  return (
    ct.startsWith('text/') ||
    ct.includes('application/javascript') ||
    ct.includes('application/json') ||
    ct.includes('application/xml') ||
    ct.includes('application/rss+xml') ||
    ct.includes('application/atom+xml') ||
    ct.includes('application/manifest+json') ||
    ct.includes('application/linkset+json') ||
    ct.includes('image/svg+xml')
  );
}

export function appendVaryHeader(res: ServerResponse, token: string): void {
  const existing = res.getHeader('Vary');
  if (!existing) {
    res.setHeader('Vary', token);
    return;
  }
  const currentStr = Array.isArray(existing) ? existing.join(', ') : String(existing);
  const parts = currentStr
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean);
  if (!parts.some((p) => p.toLowerCase() === token.toLowerCase())) {
    parts.push(token);
    res.setHeader('Vary', parts.join(', '));
  }
}

export function compressBufferSync(raw: Buffer, encoding: SupportedEncoding): Buffer {
  if (encoding === 'br') {
    return zlib.brotliCompressSync(raw, {
      params: {
        [zlib.constants.BROTLI_PARAM_QUALITY]: 5,
      },
    });
  }
  if (encoding === 'gzip') {
    return zlib.gzipSync(raw, { level: 6 });
  }
  return raw;
}

export function sendCompressedPayload(
  req: IncomingMessage,
  res: ServerResponse,
  status: number,
  body: string | Buffer,
  contentType: string,
  extraHeaders: Record<string, string> = {}
): void {
  const raw = typeof body === 'string' ? Buffer.from(body, 'utf-8') : body;
  res.setHeader('Content-Type', contentType);
  for (const [k, v] of Object.entries(extraHeaders)) {
    res.setHeader(k, v);
  }

  const canCompress = raw.byteLength >= MIN_COMPRESS_BYTES && isCompressibleContentType(contentType);
  const encoding = canCompress ? negotiateEncoding(req) : 'identity';

  if (canCompress) {
    appendVaryHeader(res, 'Accept-Encoding');
  }

  let payload = raw;
  if (encoding === 'br') {
    payload = compressBufferSync(raw, 'br');
    res.setHeader('Content-Encoding', 'br');
  } else if (encoding === 'gzip') {
    payload = compressBufferSync(raw, 'gzip');
    res.setHeader('Content-Encoding', 'gzip');
  }

  res.setHeader('Content-Length', String(payload.byteLength));
  res.statusCode = status;
  if (req.method === 'HEAD') {
    res.end();
    return;
  }
  res.end(payload);
}

export function serveCachedStaticFile(
  req: IncomingMessage,
  res: ServerResponse,
  filePath: string,
  contentType: string
): void {
  const stat = fs.statSync(filePath);
  let cached = STATIC_ASSET_CACHE.get(filePath);

  if (!cached || cached.mtimeMs !== stat.mtimeMs) {
    const raw = fs.readFileSync(filePath);
    const compressible = raw.byteLength >= MIN_COMPRESS_BYTES && isCompressibleContentType(contentType);
    const etagHash = crypto.createHash('sha1').update(raw).digest('hex').slice(0, 16);
    cached = {
      mtimeMs: stat.mtimeMs,
      etag: `"${etagHash}"`,
      raw,
      br: compressible ? compressBufferSync(raw, 'br') : null,
      gzip: compressible ? compressBufferSync(raw, 'gzip') : null,
    };
    STATIC_ASSET_CACHE.set(filePath, cached);
  }

  res.setHeader('Content-Type', contentType);
  res.setHeader('ETag', cached.etag);

  const ifNoneMatch = req.headers['if-none-match'];
  if (ifNoneMatch && String(ifNoneMatch).includes(cached.etag)) {
    res.statusCode = 304;
    res.end();
    return;
  }

  const encoding = negotiateEncoding(req);
  let payload = cached.raw;

  if (cached.br || cached.gzip) {
    appendVaryHeader(res, 'Accept-Encoding');
    if (encoding === 'br' && cached.br) {
      payload = cached.br;
      res.setHeader('Content-Encoding', 'br');
    } else if (encoding === 'gzip' && cached.gzip) {
      payload = cached.gzip;
      res.setHeader('Content-Encoding', 'gzip');
    }
  }

  res.setHeader('Content-Length', String(payload.byteLength));
  res.statusCode = 200;
  if (req.method === 'HEAD') {
    res.end();
    return;
  }
  res.end(payload);
}
