import * as cheerio from 'cheerio';
import crypto from 'node:crypto';
import type {
  AwesomeProjectInfo,
  ChannelInfo,
  DriveMirrorLink,
  DriveType,
  GitHubReleaseInfo,
  LinkCheckResult,
  ResourceCategory,
  SearchResource,
  SearchResponse,
  SourceTiming,
} from '../src/types.ts';
import {
  isAllowedCheckHost,
  isSafeResourceUrl,
  isValidGithubIdent,
  parseAndValidateDriveUrl,
  sanitizeChannelId,
} from './security.ts';

export const DEFAULT_CHANNELS: ChannelInfo[] = [
  {
    id: 'Quark_Movies',
    name: '夸克影视资源库',
    focus: '4K 电影 · 热门剧集 · 纪录片',
    primaryDrives: ['quark'],
    enabledByDefault: true,
  },
  {
    id: 'shareAliyun',
    name: '阿里云盘发布频道',
    focus: '阿里云盘综合 · 剧集 · 教程 · 软件',
    primaryDrives: ['aliyun', 'quark'],
    enabledByDefault: true,
  },
  {
    id: 'Aliyun_4K_Movies',
    name: '三网 4K 影音精选',
    focus: '阿里 · 夸克 · 百度高码率 4K',
    primaryDrives: ['aliyun', 'quark', 'baidu'],
    enabledByDefault: true,
  },
  {
    id: 'bdwpzhpd',
    name: '百度网盘综合频道',
    focus: '百度网盘 · 电子书 · 课程 · 软件',
    primaryDrives: ['baidu'],
    enabledByDefault: true,
  },
  {
    id: 'clouddriveresources',
    name: '全网盘综合资源库',
    focus: '多网盘镜像 · 资料 · 工具',
    primaryDrives: ['quark', 'aliyun', 'baidu', 'uc', 'tianyi'],
    enabledByDefault: true,
  },
  {
    id: 'Channel_Shares_115',
    name: '115 网盘资源共享',
    focus: '115 高速大包 · 蓝光原盘 · 合集',
    primaryDrives: ['pan115'],
    enabledByDefault: true,
  },
  {
    id: 'PanjClub',
    name: '盘酱酱综合分享',
    focus: '夸克 · 阿里 · UC · 迅雷综合',
    primaryDrives: ['quark', 'aliyun', 'uc', 'xunlei'],
    enabledByDefault: true,
  },
  {
    id: 'TG654TG',
    name: '热门影视综艺网盘',
    focus: '热播剧 · 综艺 · 动漫多盘镜像',
    primaryDrives: ['quark', 'baidu', 'xunlei', 'uc'],
    enabledByDefault: true,
  },
  {
    id: 'quarkshare',
    name: '夸克云盘资源收集',
    focus: '夸克全品类资源 · 学习 · 电子书',
    primaryDrives: ['quark'],
    enabledByDefault: true,
  },
  {
    id: 'pan123share',
    name: '123 云盘高速分享',
    focus: '123 云盘不限速直连分享',
    primaryDrives: ['pan123'],
    enabledByDefault: true,
  },
  {
    id: 'pikpakshare',
    name: 'PikPak 云盘频道',
    focus: 'PikPak 磁力离线与海外高速资源',
    primaryDrives: ['pikpak', 'magnet'],
    enabledByDefault: true,
  },
];

const CHANNEL_NAME_MAP = new Map(DEFAULT_CHANNELS.map((c) => [c.id, c.name]));

const USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

interface DrivePattern {
  drive: DriveType;
  regex: RegExp;
}

const DRIVE_PATTERNS: DrivePattern[] = [
  { drive: 'quark', regex: /https?:\/\/pan\.quark\.cn\/s\/[a-zA-Z0-9_-]+(?:\?[^\s"'<>]*)?/gi },
  {
    drive: 'aliyun',
    regex: /https?:\/\/(?:www\.)?(?:alipan|aliyundrive)\.com\/s\/[a-zA-Z0-9_-]+(?:\?[^\s"'<>]*)?/gi,
  },
  {
    drive: 'baidu',
    regex: /https?:\/\/(?:pan|yun)\.baidu\.com\/s\/[a-zA-Z0-9_-]+(?:\?[^\s"'<>]*)?/gi,
  },
  {
    drive: 'pan115',
    regex: /https?:\/\/(?:115\.com|115cdn\.com|anxia\.com)\/s\/[a-zA-Z0-9_-]+(?:\?[^\s"'<>]*)?/gi,
  },
  {
    drive: 'xunlei',
    regex: /https?:\/\/pan\.xunlei\.com\/s\/[a-zA-Z0-9_-]+(?:\?[^\s"'<>]*)?/gi,
  },
  {
    drive: 'pan123',
    regex:
      /https?:\/\/(?:www\.)?(?:123pan\.(?:com|cn)|123684\.com|123865\.com|123912\.com)\/s\/[a-zA-Z0-9_-]+(?:\?[^\s"'<>]*)?/gi,
  },
  { drive: 'uc', regex: /https?:\/\/drive\.uc\.cn\/s\/[a-zA-Z0-9_-]+(?:\?[^\s"'<>]*)?/gi },
  {
    drive: 'tianyi',
    regex: /https?:\/\/cloud\.189\.cn\/(?:t\/[a-zA-Z0-9_-]+|web\/share\?code=[a-zA-Z0-9_-]+)/gi,
  },
  {
    drive: 'pikpak',
    regex: /https?:\/\/(?:www\.)?mypikpak\.com\/s\/[a-zA-Z0-9_-]+(?:\?[^\s"'<>]*)?/gi,
  },
  {
    drive: 'mobile',
    regex: /https?:\/\/caiyun\.139\.com\/[^\s"'<>]+/gi,
  },
  {
    drive: 'lanzou',
    regex: /https?:\/\/[a-z0-9-]+\.lanzou[a-z]{1,2}\.com\/[a-zA-Z0-9_-]+/gi,
  },
  {
    drive: 'magnet',
    regex: /magnet:\?xt=urn:btih:[a-zA-Z0-9]{20,64}(?:&[^\s"'<>]*)?/gi,
  },
  {
    drive: 'magnet',
    regex: /ed2k:\/\/\|file\|[^\s"'<>]+\|\//gi,
  },
];

// L1 In-memory TTL cache (LRU capped at 300 entries, 10-min TTL)
interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

const searchCache = new Map<string, CacheEntry<SearchResponse>>();
const latestCache = new Map<string, CacheEntry<SearchResource[]>>();
const CACHE_TTL_MS = 10 * 60 * 1000;
const MAX_CACHE_SIZE = 300;

function getCache<T>(map: Map<string, CacheEntry<T>>, key: string): T | null {
  const entry = map.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    map.delete(key);
    return null;
  }
  // Refresh LRU order
  map.delete(key);
  map.set(key, entry);
  return entry.value;
}

function setCache<T>(map: Map<string, CacheEntry<T>>, key: string, value: T, ttlMs = CACHE_TTL_MS): void {
  if (map.size >= MAX_CACHE_SIZE) {
    const oldest = map.keys().next().value;
    if (oldest !== undefined) map.delete(oldest);
  }
  map.set(key, { value, expiresAt: Date.now() + ttlMs });
}

function cleanUrl(raw: string): string {
  return raw.replace(/[)\]}>,，。；;！!]+$/, '').trim();
}

function extractPassword(text: string, url: string): string | undefined {
  // Check if already in URL query (?pwd=xxxx or ?password=xxxx)
  const urlPwdMatch = url.match(/[?&](?:pwd|password|code)=([a-zA-Z0-9]{4,8})/i);
  if (urlPwdMatch) {
    return urlPwdMatch[1];
  }
  // Search text near the URL first, then whole post
  const idx = text.indexOf(url);
  const nearby = idx >= 0 ? text.slice(Math.max(0, idx - 30), idx + url.length + 60) : text;
  const patterns = [
    /(?:提取码|访问码|密码|解压码|口令|pwd|code)[：:\s]*([a-zA-Z0-9]{4,8})/i,
    /[（(]\s*([a-zA-Z0-9]{4})\s*[)）]/,
  ];
  for (const p of patterns) {
    const m = nearby.match(p) || text.match(p);
    if (m && !/^(1080|2160|202\d|199\d|http|html)$/i.test(m[1])) {
      return m[1];
    }
  }
  return undefined;
}

function buildOpenUrl(url: string, drive: DriveType, password?: string): string {
  if (!password) return url;
  if (drive === 'baidu' || drive === 'quark' || drive === 'pan123' || drive === 'pan115') {
    if (!/[?&]pwd=/i.test(url)) {
      return `${url}${url.includes('?') ? '&' : '?'}pwd=${encodeURIComponent(password)}`;
    }
  }
  return url;
}

function extractSize(text: string): string | undefined {
  const m = text.match(/(\d+(?:\.\d{1,2})?\s?(?:TB|GB|MB|KB|G|M))\b/i);
  if (!m) return undefined;
  let val = m[1].toUpperCase().replace(/\s+/g, ' ');
  if (/\d\s?G$/.test(val)) val = `${val}B`;
  if (/\d\s?M$/.test(val)) val = `${val}B`;
  return val;
}

function classifyCategory(title: string, description: string): Exclude<ResourceCategory, 'all'> {
  const combined = `${title} ${description}`.toLowerCase();
  if (/(电子书|pdf|epub|mobi|azw3|教程|课程|资料|考研|考公|教材|合集书|kindle|专栏|视频课|零基础|实战课)/i.test(combined)) {
    return 'ebook';
  }
  if (/(软件|破解|绿色版|便携版|windows|macos|apk|安卓|ios|插件|工具箱|客户端|installer|portable|开源|github|cli|sdk)/i.test(combined)) {
    return 'software';
  }
  if (/(动漫|番剧|日漫|国漫|动画|ova|bdrip|新番|宫崎骏|柯南|海贼王|火影)/i.test(combined)) {
    return 'anime';
  }
  if (/(无损|flac|ape|wav|mp3|专辑|音乐|歌单|原声带|ost|演唱会|hires)/i.test(combined)) {
    return 'music';
  }
  if (/(4k|2160p|1080p|hdr|蓝光|原盘|电影|剧集|全集|中字|国语|双语|综艺|纪录片|美剧|韩剧|日剧|短剧|豆瓣)/i.test(combined)) {
    return 'video';
  }
  return 'other';
}

function cleanTitle(rawLines: string[], fallback: string): string {
  for (const line of rawLines) {
    let cleaned = line
      .replace(/https?:\/\/\S+/gi, '')
      .replace(/magnet:\?\S+/gi, '')
      .replace(/ed2k:\/\/\S+/gi, '')
      .replace(/^[名称标题资源剧名片名文件]+[：:\s]+/, '')
      .replace(/^[\[\]【】#🔥🎬📚🎵💎⚡🌟✨📌👉👇\-\s]+/, '')
      .replace(/#\S+/g, '')
      .trim();
    if (cleaned.length >= 2) {
      return cleaned.slice(0, 120);
    }
  }
  return fallback.slice(0, 100);
}

function computeRelevanceScore(item: SearchResource, query: string): number {
  let score = 40;
  const q = query.trim().toLowerCase();
  const titleLower = item.title.toLowerCase();
  const descLower = item.description.toLowerCase();

  if (q) {
    if (titleLower === q) score += 50;
    else if (titleLower.includes(q)) score += 35;
    else {
      const tokens = q.split(/\s+/).filter(Boolean);
      const titleHits = tokens.filter((t) => titleLower.includes(t)).length;
      const descHits = tokens.filter((t) => descLower.includes(t)).length;
      score += titleHits * 18 + descHits * 7;
    }
  }

  // Reward multi-drive mirrors & metadata richness
  if (item.mirrors.length > 1) score += Math.min(12, item.mirrors.length * 4);
  if (item.password) score += 4;
  if (item.sizeText) score += 4;

  // Freshness boost
  const ageHours = (Date.now() - new Date(item.publishedAt).getTime()) / (1000 * 60 * 60);
  if (!Number.isNaN(ageHours)) {
    if (ageHours < 24) score += 15;
    else if (ageHours < 168) score += 10;
    else if (ageHours < 720) score += 5;
  }

  return Math.round(score);
}

export async function scrapeTelegramChannel(
  channelId: string,
  query: string
): Promise<{ items: SearchResource[]; timing: SourceTiming }> {
  const start = Date.now();
  const safeChannel = sanitizeChannelId(channelId);
  if (!safeChannel) {
    return {
      items: [],
      timing: { source: channelId, count: 0, durationMs: 0, ok: false },
    };
  }

  const targetUrl = query.trim()
    ? `https://t.me/s/${encodeURIComponent(safeChannel)}?q=${encodeURIComponent(query.trim())}`
    : `https://t.me/s/${encodeURIComponent(safeChannel)}`;

  try {
    const resp = await fetch(targetUrl, {
      headers: {
        'User-Agent': USER_AGENT,
        'Accept-Language': 'zh-CN,zh;q=0.9,en;q=0.8',
      },
      signal: AbortSignal.timeout(5500),
    });

    if (!resp.ok) {
      return {
        items: [],
        timing: { source: safeChannel, count: 0, durationMs: Date.now() - start, ok: false },
      };
    }

    const html = await resp.text();
    const $ = cheerio.load(html);
    const channelTitle =
      CHANNEL_NAME_MAP.get(safeChannel) ||
      $('.tgme_channel_info_header_title span').first().text().trim() ||
      safeChannel;

    const results: SearchResource[] = [];

    $('.tgme_widget_message_wrap').each((idx, wrap) => {
      const msgEl = $(wrap).find('.tgme_widget_message');
      const postAttr = msgEl.attr('data-post') || `${safeChannel}/${idx}`;
      const textEl = msgEl.find('.tgme_widget_message_text').first();
      if (!textEl.length) return;

      // Preserve line breaks before reading plain text
      const clone = textEl.clone();
      clone.find('br').replaceWith('\n');
      const rawText = clone.text().trim();

      // Collect both visible text links and href links inside message
      const hrefs: string[] = [];
      textEl.find('a[href]').each((_, a) => {
        const href = $(a).attr('href');
        if (href && !href.startsWith('https://t.me/')) {
          hrefs.push(href);
        }
      });

      const combinedSearchSpace = `${rawText}\n${hrefs.join('\n')}`;
      const rawMirrors: Array<DriveMirrorLink & { lineTitle?: string }> = [];
      const seenUrls = new Set<string>();
      const rawLines = rawText
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean);

      const findLocalTitle = (url: string): string | undefined => {
        const lineIdx = rawLines.findIndex((l) => l.includes(url));
        if (lineIdx < 0) return undefined;
        const inlineText = rawLines[lineIdx]
          .replace(/https?:\/\/\S+/gi, '')
          .replace(/magnet:\?\S+/gi, '')
          .replace(/^(夸克|阿里|百度|迅雷|115|UC|天翼|123|PikPak|链接|地址|网盘|提取码)[网云盘]*[：:\s]*/gi, '')
          .trim();
        if (inlineText.length >= 2 && !/^(链接|地址|提取码|密码|点击)/.test(inlineText)) {
          return inlineText.slice(0, 100);
        }
        if (lineIdx > 0) {
          const prev = rawLines[lineIdx - 1]
            .replace(/https?:\/\/\S+/gi, '')
            .replace(/^[名称标题资源剧名片名文件]+[：:\s]+/, '')
            .replace(/^[\[\]【】#🔥🎬📚🎵💎⚡🌟✨📌👉👇\-\d.\s]+/, '')
            .trim();
          if (
            prev.length >= 2 &&
            prev.length <= 90 &&
            !/^(链接|夸克|阿里|百度|提取码|密码|大小|描述|简介)/.test(prev)
          ) {
            return prev;
          }
        }
        return undefined;
      };

      for (const { drive, regex } of DRIVE_PATTERNS) {
        regex.lastIndex = 0;
        let match: RegExpExecArray | null;
        while ((match = regex.exec(combinedSearchSpace)) !== null) {
          const url = cleanUrl(match[0]);
          if (!isSafeResourceUrl(url)) continue;
          const normKey = url.split('?')[0].toLowerCase();
          if (seenUrls.has(normKey)) continue;
          seenUrls.add(normKey);
          const password = extractPassword(rawText, url);
          rawMirrors.push({ drive, url, password, lineTitle: findLocalTitle(url) });
        }
      }

      if (rawMirrors.length === 0) return;

      const timeStr =
        msgEl.find('time').first().attr('datetime') || new Date().toISOString();
      const postTitle = cleanTitle(rawLines, `${channelTitle} 分享资源`);
      const description = rawText
        .replace(/https?:\/\/\S+/gi, '')
        .replace(/\n{3,}/g, '\n\n')
        .trim()
        .slice(0, 420);
      const sizeText = extractSize(rawText);

      // Detect whether this is a multi-drive mirror post for ONE title vs a multi-item roundup post
      const uniqueDriveTypes = new Set(rawMirrors.map((m) => m.drive));
      const isRoundupPost = rawMirrors.length >= 4 && uniqueDriveTypes.size === 1;
      const qLower = query.trim().toLowerCase();
      const qTokens = qLower.split(/\s+/).filter(Boolean);

      const cleanMirrorsList: DriveMirrorLink[] = rawMirrors.map(({ drive, url, password }) => ({
        drive,
        url,
        password,
      }));

      // If it's a roundup post (many same-drive links in one post), only emit links whose lineTitle matches query (or cap at 1)
      const candidates = isRoundupPost
        ? (() => {
            const matched = rawMirrors.filter(
              (m) => m.lineTitle && qTokens.length > 0 && qTokens.some((t) => m.lineTitle!.toLowerCase().includes(t))
            );
            return matched.length > 0 ? matched.slice(0, 2) : rawMirrors.slice(0, 1);
          })()
        : // Otherwise emit at most 1 primary link per drive type in the post
          Array.from(
            new Map(rawMirrors.map((m) => [m.drive, m])).values()
          );

      for (const mirror of candidates) {
        const finalTitle =
          isRoundupPost && mirror.lineTitle ? mirror.lineTitle : postTitle;
        const category = classifyCategory(finalTitle, description);
        const hashId = crypto
          .createHash('sha1')
          .update(`${postAttr}:${mirror.drive}:${mirror.url}`)
          .digest('base64url')
          .slice(0, 14);

        const item: SearchResource = {
          id: `${safeChannel}-${hashId}`,
          title: finalTitle,
          description: description || finalTitle,
          drive: mirror.drive,
          url: mirror.url,
          openUrl: buildOpenUrl(mirror.url, mirror.drive, mirror.password),
          password: mirror.password,
          sizeText,
          category,
          sourceChannel: safeChannel,
          sourceName: channelTitle,
          publishedAt: timeStr,
          score: 0,
          mirrors: isRoundupPost
            ? [{ drive: mirror.drive, url: mirror.url, password: mirror.password }]
            : cleanMirrorsList,
        };
        item.score = computeRelevanceScore(item, query);
        // Slightly prefer dedicated single-topic posts over roundup digests
        if (isRoundupPost) item.score -= 12;
        results.push(item);
      }
    });

    return {
      items: results,
      timing: {
        source: safeChannel,
        count: results.length,
        durationMs: Date.now() - start,
        ok: true,
      },
    };
  } catch {
    return {
      items: [],
      timing: { source: safeChannel, count: 0, durationMs: Date.now() - start, ok: false },
    };
  }
}

function getGithubHeaders(): Record<string, string> {
  const headers: Record<string, string> = {
    'User-Agent': 'PanGrid-Netdisk-Aggregator/1.0',
    Accept: 'application/vnd.github+json',
  };
  if (process.env.GITHUB_TOKEN && process.env.GITHUB_TOKEN.trim().length > 0) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN.trim()}`;
  }
  return headers;
}

export async function searchGitHubResources(
  query: string
): Promise<{ items: SearchResource[]; timing: SourceTiming }> {
  const start = Date.now();
  const q = query.trim();
  if (!q) {
    return {
      items: [],
      timing: { source: 'github', count: 0, durationMs: 0, ok: true },
    };
  }

  try {
    const ghQuery = `${q} in:name,description`;
    const url = `https://api.github.com/search/repositories?q=${encodeURIComponent(ghQuery)}&sort=stars&order=desc&per_page=8`;
    const resp = await fetch(url, {
      headers: getGithubHeaders(),
      signal: AbortSignal.timeout(5000),
    });

    if (!resp.ok) {
      return {
        items: [],
        timing: { source: 'github', count: 0, durationMs: Date.now() - start, ok: false },
      };
    }

    const data = (await resp.json()) as {
      items?: Array<{
        id: number;
        full_name: string;
        name: string;
        owner: { login: string };
        html_url: string;
        description: string | null;
        stargazers_count: number;
        language: string | null;
        license: { spdx_id: string } | null;
        default_branch: string;
        updated_at: string;
        size: number;
      }>;
    };

    const items: SearchResource[] = (data.items || []).map((repo) => {
      const archiveUrl = `https://github.com/${repo.owner.login}/${repo.name}/archive/refs/heads/${repo.default_branch || 'main'}.zip`;
      const sizeMb = repo.size > 1024 ? `${(repo.size / 1024).toFixed(1)} MB` : `${repo.size} KB`;
      const desc = repo.description || `${repo.full_name} 开源仓库，支持一键获取源码 ZIP 或 Releases 安装包直链下载。`;
      const item: SearchResource = {
        id: `gh-${repo.id}`,
        title: `${repo.full_name}${repo.description ? ` — ${repo.description.slice(0, 60)}` : ''}`,
        description: desc,
        drive: 'github',
        url: repo.html_url,
        openUrl: archiveUrl,
        sizeText: sizeMb,
        category: 'software',
        sourceChannel: 'github',
        sourceName: 'GitHub Releases / 源码直链',
        publishedAt: repo.updated_at,
        score: 0,
        mirrors: [{ drive: 'github', url: repo.html_url }],
        githubMeta: {
          owner: repo.owner.login,
          repo: repo.name,
          stars: repo.stargazers_count,
          language: repo.language,
          license: repo.license?.spdx_id || null,
          defaultBranch: repo.default_branch || 'main',
          archiveUrl,
        },
      };
      item.score = computeRelevanceScore(item, query) + Math.min(8, Math.floor(Math.log10(repo.stargazers_count + 1) * 2));
      return item;
    });

    return {
      items,
      timing: { source: 'github', count: items.length, durationMs: Date.now() - start, ok: true },
    };
  } catch {
    return {
      items: [],
      timing: { source: 'github', count: 0, durationMs: Date.now() - start, ok: false },
    };
  }
}

export async function runAggregatedSearch(options: {
  query: string;
  channels?: string[];
  includeGithub?: boolean;
  refresh?: boolean;
}): Promise<SearchResponse> {
  const start = Date.now();
  const q = options.query.trim().slice(0, 120);
  const activeChannels =
    options.channels && options.channels.length > 0
      ? options.channels.map(sanitizeChannelId).filter((c): c is string => Boolean(c)).slice(0, 18)
      : DEFAULT_CHANNELS.filter((c) => c.enabledByDefault).map((c) => c.id);
  const includeGithub = options.includeGithub !== false;

  const cacheKey = `${q.toLowerCase()}|${activeChannels.slice().sort().join(',')}|gh:${includeGithub}`;
  if (!options.refresh) {
    const cached = getCache(searchCache, cacheKey);
    if (cached) {
      return { ...cached, cached: true, durationMs: Date.now() - start };
    }
  }

  const tasks: Array<Promise<{ items: SearchResource[]; timing: SourceTiming }>> =
    activeChannels.map((ch) => scrapeTelegramChannel(ch, q));

  if (includeGithub && q.length >= 2) {
    tasks.push(searchGitHubResources(q));
  }

  const settled = await Promise.allSettled(tasks);
  const sources: SourceTiming[] = [];
  const rawItems: SearchResource[] = [];

  for (const res of settled) {
    if (res.status === 'fulfilled') {
      sources.push(res.value.timing);
      rawItems.push(...res.value.items);
    }
  }

  // Deduplicate by canonicalized drive + URL path (preserving highest-scoring entry & merging mirrors)
  const dedupMap = new Map<string, SearchResource>();
  for (const item of rawItems) {
    const canonUrl = item.url.split('?')[0].replace(/\/+$/, '').toLowerCase();
    const key = `${item.drive}:${canonUrl}`;
    const existing = dedupMap.get(key);
    if (!existing) {
      dedupMap.set(key, item);
    } else {
      // Merge password or richer metadata
      if (!existing.password && item.password) {
        existing.password = item.password;
        existing.openUrl = buildOpenUrl(existing.url, existing.drive, item.password);
      }
      if (!existing.sizeText && item.sizeText) {
        existing.sizeText = item.sizeText;
      }
      if (item.score > existing.score) {
        dedupMap.set(key, {
          ...item,
          password: item.password || existing.password,
          sizeText: item.sizeText || existing.sizeText,
        });
      }
    }
  }

  const items = Array.from(dedupMap.values()).sort((a, b) => b.score - a.score);
  const driveCounts: Record<string, number> = {};
  for (const item of items) {
    driveCounts[item.drive] = (driveCounts[item.drive] || 0) + 1;
  }

  const response: SearchResponse = {
    query: q,
    total: items.length,
    cached: false,
    durationMs: Date.now() - start,
    driveCounts,
    sources,
    items,
  };

  setCache(searchCache, cacheKey, response);
  return response;
}

export async function fetchLatestFeed(refresh = false): Promise<SearchResource[]> {
  const cacheKey = 'latest-all';
  if (!refresh) {
    const cached = getCache(latestCache, cacheKey);
    if (cached) return cached;
  }

  // Query top diverse channels concurrently for the live homepage discovery stream
  const feedChannels = [
    'Quark_Movies',
    'shareAliyun',
    'Aliyun_4K_Movies',
    'bdwpzhpd',
    'Channel_Shares_115',
    'clouddriveresources',
    'PanjClub',
    'pan123share',
    'pikpakshare',
  ];

  const settled = await Promise.allSettled(
    feedChannels.map((ch) => scrapeTelegramChannel(ch, ''))
  );

  const dedup = new Map<string, SearchResource>();
  for (const res of settled) {
    if (res.status !== 'fulfilled') continue;
    for (const item of res.value.items) {
      const key = `${item.drive}:${item.url.split('?')[0].toLowerCase()}`;
      if (!dedup.has(key)) {
        dedup.set(key, item);
      }
    }
  }

  const items = Array.from(dedup.values())
    .sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime())
    .slice(0, 80);

  setCache(latestCache, cacheKey, items, 5 * 60 * 1000);
  return items;
}

export async function verifyCloudLink(rawUrl: string): Promise<LinkCheckResult> {
  const checkedAt = new Date().toISOString();

  if (/^(magnet:|ed2k:)/i.test(rawUrl.trim())) {
    return {
      url: rawUrl,
      status: 'valid',
      message: '磁力/ED2K 协议格式有效，可使用迅雷或 Aria2/qBittorrent 下载',
      checkedAt,
    };
  }

  const parsed = parseAndValidateDriveUrl(rawUrl);
  if (!parsed) {
    return {
      url: rawUrl,
      status: 'needs_check',
      message: '仅支持检测主流网盘与 GitHub 官方域名链接',
      checkedAt,
    };
  }

  try {
    let currentUrl = parsed.toString();
    let resp: Response | null = null;

    // Follow at most 2 redirects, validating every redirect hop against the allowlist
    for (let hop = 0; hop < 3; hop += 1) {
      resp = await fetch(currentUrl, {
        method: 'GET',
        headers: {
          'User-Agent': USER_AGENT,
          Accept: 'text/html,application/xhtml+xml,application/json;q=0.9,*/*;q=0.8',
          'Accept-Language': 'zh-CN,zh;q=0.9',
        },
        redirect: 'manual',
        signal: AbortSignal.timeout(5000),
      });

      if (resp.status >= 300 && resp.status < 400) {
        const loc = resp.headers.get('location');
        if (!loc) break;
        const nextUrl = new URL(loc, currentUrl);
        if (!isAllowedCheckHost(nextUrl.hostname)) {
          return {
            url: rawUrl,
            status: 'needs_check',
            httpStatus: resp.status,
            message: '链接重定向至登录或验证页，请点击直达确认',
            checkedAt,
          };
        }
        currentUrl = nextUrl.toString();
        continue;
      }
      break;
    }

    if (!resp) {
      return {
        url: rawUrl,
        status: 'needs_check',
        message: '未能获取网盘响应，请手动打开确认',
        checkedAt,
      };
    }

    if (resp.status === 404 || resp.status === 410) {
      return {
        url: rawUrl,
        status: 'expired',
        httpStatus: resp.status,
        message: '网盘返回 404，资源已失效或被取消分享',
        checkedAt,
      };
    }

    // Read small prefix of body to detect Chinese netdisk "expired/deleted" pages
    const bodyText = (await resp.text()).slice(0, 24000);
    const expiredRegex =
      /(啊哦，你来晚了|分享的文件已经被取消|分享已失效|链接不存在|文件不存在|违规无法分享|已取消分享|来晚啦|该分享已过期|share has expired|page not found)/i;
    const verifyRegex = /(提取码|请输入提取码|访问码|verify|captcha|安全验证)/i;

    if (expiredRegex.test(bodyText)) {
      return {
        url: rawUrl,
        status: 'expired',
        httpStatus: resp.status,
        message: '检测到分享已取消或过期',
        checkedAt,
      };
    }

    if (resp.status >= 200 && resp.status < 400) {
      return {
        url: rawUrl,
        status: 'valid',
        httpStatus: resp.status,
        message: verifyRegex.test(bodyText)
          ? '链接存活（打开后自动或手动填入提取码即可转存）'
          : '链接可正常访问，支持立即转存或下载',
        checkedAt,
      };
    }

    return {
      url: rawUrl,
      status: 'needs_check',
      httpStatus: resp.status,
      message: `网盘返回状态 ${resp.status}，建议直接点击打开确认`,
      checkedAt,
    };
  } catch {
    return {
      url: rawUrl,
      status: 'needs_check',
      message: '检测超时或目标网盘限制探测，可直接打开尝试',
      checkedAt,
    };
  }
}

export async function fetchGitHubReleaseInfo(
  owner: string,
  repo: string
): Promise<GitHubReleaseInfo | null> {
  if (!isValidGithubIdent(owner) || !isValidGithubIdent(repo)) {
    return null;
  }

  const headers = getGithubHeaders();
  const baseZip = `https://github.com/${owner}/${repo}/archive/refs/heads/main.zip`;

  try {
    const resp = await fetch(
      `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/releases/latest`,
      { headers, signal: AbortSignal.timeout(5000) }
    );

    if (!resp.ok) {
      return {
        owner,
        repo,
        tagName: 'main',
        releaseName: '最新源码打包 (Source ZIP)',
        publishedAt: new Date().toISOString(),
        htmlUrl: `https://github.com/${owner}/${repo}`,
        zipballUrl: baseZip,
        assets: [],
      };
    }

    const data = (await resp.json()) as {
      tag_name: string;
      name: string | null;
      published_at: string;
      html_url: string;
      zipball_url: string;
      assets?: Array<{
        name: string;
        size: number;
        download_count: number;
        browser_download_url: string;
        content_type: string;
      }>;
    };

    return {
      owner,
      repo,
      tagName: data.tag_name,
      releaseName: data.name || data.tag_name,
      publishedAt: data.published_at,
      htmlUrl: data.html_url,
      zipballUrl: data.zipball_url || baseZip,
      assets: (data.assets || []).slice(0, 12).map((a) => ({
        name: a.name,
        size: a.size,
        downloadCount: a.download_count,
        downloadUrl: a.browser_download_url,
        contentType: a.content_type,
      })),
    };
  } catch {
    return null;
  }
}

const AWESOME_REPOS: Array<{
  fullName: string;
  title: string;
  tagline: string;
  architecture: string;
  highlights: string[];
}> = [
  {
    fullName: 'fish2018/pansou',
    title: 'PanSou · 高性能网盘搜索 API',
    tagline: 'PanGrid 核心架构灵感来源：Go 并发工作池 + 多 TG 频道 + 插件热扩展 + 二级缓存',
    architecture: 'Go + 分片内存/磁盘缓存 + 插件引擎',
    highlights: ['自动识别 12+ 种主流网盘', '多维度智能相关度与新鲜度排序', 'Docker 一键部署与标准 REST API'],
  },
  {
    fullName: 'unilei/aipan-netdisk-search',
    title: 'Aipan 爱盼 · 全栈网盘资源平台',
    tagline: '现代 Vue/Nuxt 全栈聚合搜索、网盘导航与在线预览生态方案',
    architecture: 'Nuxt + Tailwind + 多源索引',
    highlights: ['自带影视剧集详情与导航站', '支持 Alist/OpenList 源挂载', '开箱即用的社区投稿与审核'],
  },
  {
    fullName: 'huanyu-a/panseek',
    title: 'PanSeek · 轻量边缘聚合搜索',
    tagline: '基于 Serverless 边缘计算的无服务器全网盘聚合搜索工具',
    architecture: 'Nuxt 4 + Cloudflare Workers',
    highlights: ['快速结果优先响应 + 异步补全', '零服务器成本部署', '纯前端配置多源插件'],
  },
  {
    fullName: 'OpenListTeam/OpenList',
    title: 'OpenList · 多网盘挂载与直链下载',
    tagline: '支持将阿里云盘、夸克、百度、115、123 等数十种网盘统一挂载为 WebDAV 与直链下载服务',
    architecture: 'Go + SolidJS + WebDAV / Aria2',
    highlights: ['全网盘统一文件浏览器与直链代理', '原生支持推送至 Aria2 / qBittorrent 下载', '开源社区活跃维护'],
  },
];

let awesomeCache: { data: AwesomeProjectInfo[]; expiresAt: number } | null = null;

export async function fetchAwesomeGitHubSolutions(): Promise<AwesomeProjectInfo[]> {
  if (awesomeCache && Date.now() < awesomeCache.expiresAt) {
    return awesomeCache.data;
  }

  const headers = getGithubHeaders();
  const settled = await Promise.allSettled(
    AWESOME_REPOS.map(async (entry) => {
      try {
        const resp = await fetch(`https://api.github.com/repos/${entry.fullName}`, {
          headers,
          signal: AbortSignal.timeout(4500),
        });
        if (resp.ok) {
          const json = (await resp.json()) as {
            stargazers_count?: number;
            language?: string | null;
            updated_at?: string;
            html_url?: string;
          };
          return {
            ...entry,
            stars: json.stargazers_count ?? 0,
            language: json.language || 'TypeScript',
            updatedAt: json.updated_at || new Date().toISOString(),
            url: json.html_url || `https://github.com/${entry.fullName}`,
          };
        }
      } catch {
        // Fallback to metadata if rate-limited
      }
      return {
        ...entry,
        stars: 0,
        language: entry.architecture.split(' ')[0],
        updatedAt: new Date().toISOString(),
        url: `https://github.com/${entry.fullName}`,
      };
    })
  );

  const data = settled
    .filter((r): r is PromiseFulfilledResult<AwesomeProjectInfo> => r.status === 'fulfilled')
    .map((r) => r.value);

  awesomeCache = { data, expiresAt: Date.now() + 30 * 60 * 1000 };
  return data;
}
