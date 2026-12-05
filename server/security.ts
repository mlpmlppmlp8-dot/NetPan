import type { Request, Response, NextFunction } from 'express';

const ALLOWED_DRIVE_HOSTS = new Set<string>([
  'pan.quark.cn',
  'pan.baidu.com',
  'yun.baidu.com',
  'www.alipan.com',
  'alipan.com',
  'www.aliyundrive.com',
  'aliyundrive.com',
  '115.com',
  '115cdn.com',
  'anxia.com',
  'pan.xunlei.com',
  'www.123pan.com',
  '123pan.com',
  'www.123pan.cn',
  '123pan.cn',
  'www.123684.com',
  '123684.com',
  'www.123865.com',
  '123865.com',
  'www.123912.com',
  '123912.com',
  'drive.uc.cn',
  'cloud.189.cn',
  'mypikpak.com',
  'www.mypikpak.com',
  'caiyun.139.com',
  'github.com',
  'objects.githubusercontent.com',
]);

const LANZOU_HOST_REGEX = /^[a-z0-9-]{1,40}\.lanzou[a-z]{1,2}\.com$/i;
const TG_CHANNEL_REGEX = /^[a-zA-Z0-9_]{3,40}$/;
const GITHUB_IDENT_REGEX = /^[a-zA-Z0-9_.-]{1,100}$/;

function isPrivateOrLoopbackHost(hostname: string): boolean {
  const lower = hostname.toLowerCase();
  if (
    lower === 'localhost' ||
    lower === '::1' ||
    lower.endsWith('.local') ||
    lower.endsWith('.internal')
  ) {
    return true;
  }
  // Reject raw IPv4 / IPv6 addresses completely for allowlisted host checks
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(lower) || lower.includes(':')) {
    return true;
  }
  return false;
}

export function isAllowedCheckHost(hostname: string): boolean {
  const lower = hostname.toLowerCase();
  if (isPrivateOrLoopbackHost(lower)) {
    return false;
  }
  if (ALLOWED_DRIVE_HOSTS.has(lower)) {
    return true;
  }
  if (LANZOU_HOST_REGEX.test(lower)) {
    return true;
  }
  return false;
}

export function parseAndValidateDriveUrl(rawUrl: unknown): URL | null {
  if (typeof rawUrl !== 'string' || rawUrl.length < 8 || rawUrl.length > 2048) {
    return null;
  }
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return null;
    }
    if (!isAllowedCheckHost(parsed.hostname)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function sanitizeChannelId(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const cleaned = raw.trim().replace(/^@/, '');
  return TG_CHANNEL_REGEX.test(cleaned) ? cleaned : null;
}

export function isValidGithubIdent(raw: unknown): raw is string {
  return typeof raw === 'string' && GITHUB_IDENT_REGEX.test(raw) && raw !== '.' && raw !== '..';
}

export function isSafeResourceUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (/^(magnet:\?xt=urn:|ed2k:\/\/)/i.test(trimmed)) {
    return true;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

// Lightweight sliding-window rate limiter for API endpoints
const ipHits = new Map<string, { count: number; resetAt: number }>();

export function apiRateLimit(maxPerMinute = 90) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const now = Date.now();
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    const record = ipHits.get(ip);

    if (!record || now > record.resetAt) {
      ipHits.set(ip, { count: 1, resetAt: now + 60_000 });
      // Prevent unbounded memory growth
      if (ipHits.size > 1000) {
        for (const [key, val] of ipHits.entries()) {
          if (now > val.resetAt) ipHits.delete(key);
        }
      }
      next();
      return;
    }

    if (record.count >= maxPerMinute) {
      res.status(429).json({ error: '请求过于频繁，请稍后再试' });
      return;
    }

    record.count += 1;
    next();
  };
}
