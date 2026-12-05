import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  DEFAULT_CHANNELS,
  fetchAwesomeGitHubSolutions,
  fetchGitHubReleaseInfo,
  fetchLatestFeed,
  runAggregatedSearch,
  scrapeTelegramChannel,
  verifyCloudLink,
} from './server/searchEngine.ts';
import { apiRateLimit, isValidGithubIdent, sanitizeChannelId } from './server/security.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '64kb' }));

  // Basic security headers for API responses (frame-friendly for preview environment)
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  app.use('/api', apiRateLimit(120));

  // Health & default channel registry
  app.get('/api/channels', (_req, res) => {
    res.json({ channels: DEFAULT_CHANNELS });
  });

  // Test a custom public Telegram channel handle before adding
  app.get('/api/channels/test', async (req, res) => {
    const channelId = sanitizeChannelId(req.query.id);
    if (!channelId) {
      res.status(400).json({ error: '无效的 Telegram 频道名称（仅支持 3-40 位字母、数字与下划线）' });
      return;
    }
    const result = await scrapeTelegramChannel(channelId, '');
    res.json({
      channelId,
      ok: result.timing.ok,
      foundLinks: result.items.length,
      durationMs: result.timing.durationMs,
      sampleTitle: result.items[0]?.title || null,
    });
  });

  // Main aggregated multi-drive search endpoint
  app.get('/api/search', async (req, res) => {
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    if (!q) {
      res.status(400).json({ error: '请输入搜索关键词' });
      return;
    }

    const rawChannels =
      typeof req.query.channels === 'string' && req.query.channels.trim()
        ? req.query.channels.split(',').map((s) => s.trim()).filter(Boolean)
        : undefined;
    const includeGithub = req.query.github !== '0';
    const refresh = req.query.refresh === '1';

    try {
      const data = await runAggregatedSearch({
        query: q,
        channels: rawChannels,
        includeGithub,
        refresh,
      });
      res.json(data);
    } catch {
      res.status(500).json({ error: '聚合检索服务暂时繁忙，请稍后重试' });
    }
  });

  // Live latest feed across active channels
  app.get('/api/latest', async (req, res) => {
    const refresh = req.query.refresh === '1';
    try {
      const items = await fetchLatestFeed(refresh);
      res.json({ total: items.length, items });
    } catch {
      res.status(500).json({ error: '获取实时发现列表失败' });
    }
  });

  // Real cloud-drive link validity checker (strictly allowlisted domains)
  app.post('/api/check-link', async (req, res) => {
    const url = typeof req.body?.url === 'string' ? req.body.url.trim() : '';
    if (!url) {
      res.status(400).json({ error: '缺少待检测链接' });
      return;
    }
    const result = await verifyCloudLink(url);
    res.json(result);
  });

  // Fetch downloadable release assets for a GitHub repository
  app.get('/api/github/releases', async (req, res) => {
    const owner = req.query.owner;
    const repo = req.query.repo;
    if (!isValidGithubIdent(owner) || !isValidGithubIdent(repo)) {
      res.status(400).json({ error: '无效的 GitHub 仓库参数' });
      return;
    }
    const info = await fetchGitHubReleaseInfo(owner, repo);
    if (!info) {
      res.status(502).json({ error: '暂时无法获取该仓库的 Releases 列表' });
      return;
    }
    res.json(info);
  });

  // Curated open-source GitHub netdisk search solutions with live stats
  app.get('/api/github/awesome', async (_req, res) => {
    const projects = await fetchAwesomeGitHubSolutions();
    res.json({ projects });
  });

  // Mount Vite middleware in dev, or serve static dist in prod
  const distDir = path.resolve(__dirname, 'dist');
  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else if (fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.get('/{*path}', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`PanGrid server listening on http://localhost:${PORT}`);
  });
}

startServer();
