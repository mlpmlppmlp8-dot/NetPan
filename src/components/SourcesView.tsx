import { useEffect, useState } from 'react';
import {
  Check,
  ExternalLink,
  GitBranch,
  Loader2,
  Plus,
  RefreshCw,
  Star,
  Trash2,
} from 'lucide-react';
import type { AwesomeProjectInfo, ChannelInfo } from '../types';
import { DRIVE_META, sanitizeHref } from '../utils/drives';

interface SourcesViewProps {
  defaultChannels: ChannelInfo[];
  enabledChannelIds: string[];
  customChannels: string[];
  includeGithub: boolean;
  onToggleChannel: (id: string) => void;
  onAddCustomChannel: (id: string) => void;
  onRemoveCustomChannel: (id: string) => void;
  onToggleGithub: () => void;
  onResetDefaults: () => void;
  onNotify: (msg: string) => void;
}

export function SourcesView({
  defaultChannels,
  enabledChannelIds,
  customChannels,
  includeGithub,
  onToggleChannel,
  onAddCustomChannel,
  onRemoveCustomChannel,
  onToggleGithub,
  onResetDefaults,
  onNotify,
}: SourcesViewProps) {
  const [newChannelInput, setNewChannelInput] = useState('');
  const [testingChannel, setTestingChannel] = useState(false);
  const [testFeedback, setTestFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);
  const [awesomeProjects, setAwesomeProjects] = useState<AwesomeProjectInfo[]>([]);
  const [loadingAwesome, setLoadingAwesome] = useState(true);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/github/awesome')
      .then((r) => (r.ok ? r.json() : { projects: [] }))
      .then((data: { projects?: AwesomeProjectInfo[] }) => {
        if (!cancelled) setAwesomeProjects(data.projects || []);
      })
      .catch(() => {
        if (!cancelled) setAwesomeProjects([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingAwesome(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleTestAndAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newChannelInput.trim().replace(/^@/, '').replace(/^https?:\/\/t\.me\/(?:s\/)?/i, '').split(/[/?#]/)[0];
    if (!/^[a-zA-Z0-9_]{3,40}$/.test(cleaned)) {
      setTestFeedback({
        ok: false,
        message: '请输入合法的公开 Telegram 频道用户名（3-40 位字母、数字或下划线）。',
      });
      return;
    }

    setTestingChannel(true);
    setTestFeedback(null);

    try {
      const resp = await fetch(`/api/channels/test?id=${encodeURIComponent(cleaned)}`);
      const data = (await resp.json()) as {
        ok?: boolean;
        foundLinks?: number;
        durationMs?: number;
        sampleTitle?: string | null;
        error?: string;
      };
      if (!resp.ok || !data.ok) {
        setTestFeedback({
          ok: false,
          message: data.error || '未能连通该公开频道，请确认频道名正确且允许网页预览。',
        });
      } else {
        onAddCustomChannel(cleaned);
        setNewChannelInput('');
        setTestFeedback({
          ok: true,
          message: `频道 @${cleaned} 验证成功（耗时 ${data.durationMs}ms，近期解析出 ${data.foundLinks} 条网盘资源），已加入并发源。`,
        });
        onNotify(`已添加自定义数据源 @${cleaned}`);
      }
    } catch {
      setTestFeedback({
        ok: false,
        message: '探测请求失败，请检查网络连接后重试。',
      });
    } finally {
      setTestingChannel(false);
    }
  };

  return (
    <div className="mx-auto max-w-[1200px] px-4 py-8 sm:px-6 lg:px-8 space-y-10">
      {/* Section 1: Active Multi-Channel Sources */}
      <section>
        <div className="flex flex-col gap-3 border-b border-slate-200 dark:border-slate-800 pb-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
              数据源与并发检索配置
            </h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              借鉴 PanSou 并发工作池架构，所有勾选频道与 GitHub 仓库将在一次查询中并发检索、去重并智能排序。
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              onResetDefaults();
              onNotify('已恢复全部默认高活跃数据源');
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors self-start sm:self-auto whitespace-nowrap"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>恢复默认源</span>
          </button>
        </div>

        {/* GitHub Source Switch */}
        <div className="mt-5 flex items-center justify-between gap-4 rounded-xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900/60 px-5 py-4">
          <div>
            <div className="flex items-center gap-2 font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
              <GitBranch className="h-4 w-4 text-blue-600" />
              <span>GitHub 开源仓库与 Releases 直链引擎</span>
            </div>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              并发检索 GitHub 热门项目，并在详情面板实时拉取 Releases 安装包与源码 ZIP 直接下载链接。
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={includeGithub}
            onClick={onToggleGithub}
            className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
              includeGithub ? 'bg-blue-600' : 'bg-slate-300 dark:bg-slate-700'
            }`}
          >
            <span
              className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-xs transition duration-150 ${
                includeGithub ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        {/* Built-in Verified Telegram Channels Grid */}
        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {defaultChannels.map((ch) => {
            const enabled = enabledChannelIds.includes(ch.id);
            return (
              <button
                key={ch.id}
                type="button"
                onClick={() => onToggleChannel(ch.id)}
                className={`flex flex-col justify-between rounded-xl border p-4 text-left transition-colors ${
                  enabled
                    ? 'border-blue-600/40 bg-white dark:bg-slate-900/80'
                    : 'border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 opacity-65 hover:opacity-100'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {ch.name}
                    </div>
                    <div className="mt-0.5 font-mono text-xs text-slate-400">@{ch.id}</div>
                  </div>
                  <span
                    className={`inline-flex h-5 w-5 items-center justify-center rounded-md border text-xs shrink-0 ${
                      enabled
                        ? 'border-blue-600 bg-blue-600 text-white'
                        : 'border-slate-300 dark:border-slate-700 text-transparent'
                    }`}
                  >
                    <Check className="h-3.5 w-3.5" />
                  </span>
                </div>

                <div className="mt-3 text-xs text-slate-500 dark:text-slate-400">
                  {ch.focus}
                </div>

                <div className="mt-2.5 flex flex-wrap items-center gap-x-2 text-[11px] text-slate-500 dark:text-slate-400">
                  {ch.primaryDrives.map((d, i) => (
                    <span key={d} className="inline-flex items-center gap-2">
                      {i > 0 && <span aria-hidden="true">·</span>}
                      <span className={`font-medium ${DRIVE_META[d].accentText}`}>
                        {DRIVE_META[d].shortLabel}
                      </span>
                    </span>
                  ))}
                </div>
              </button>
            );
          })}
        </div>

        {/* Add Custom Channel Form */}
        <div className="mt-6 rounded-xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900/60 p-5">
          <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
            扩展自定义公开频道（热插拔）
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            输入任意支持网页预览的公开 Telegram 网盘分享频道名（如 <code className="font-mono">NewQuark</code>），系统将自动连通测试并加入并发搜索池。
          </p>

          <form onSubmit={handleTestAndAdd} className="mt-3.5 flex flex-col gap-2 sm:flex-row">
            <input
              type="text"
              value={newChannelInput}
              onChange={(e) => setNewChannelInput(e.target.value)}
              placeholder="输入频道用户名，例如 @yunpanshare 或 t.me/s/..."
              className="flex-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white dark:focus:bg-slate-900 focus:outline-none"
            />
            <button
              type="submit"
              disabled={testingChannel || !newChannelInput.trim()}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-900 dark:bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800 dark:hover:bg-blue-500 transition-colors whitespace-nowrap disabled:opacity-50"
            >
              {testingChannel ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Plus className="h-3.5 w-3.5" />
              )}
              <span>测试并添加频道</span>
            </button>
          </form>

          {testFeedback && (
            <p
              className={`mt-2.5 text-xs font-medium ${
                testFeedback.ok
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-rose-600 dark:text-rose-400'
              }`}
            >
              {testFeedback.message}
            </p>
          )}

          {customChannels.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-3 border-t border-slate-200/70 dark:border-slate-800 pt-3.5">
              {customChannels.map((cid) => (
                <div
                  key={cid}
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-1.5 text-xs"
                >
                  <span className="font-mono font-medium text-slate-800 dark:text-slate-200">
                    @{cid}
                  </span>
                  <button
                    type="button"
                    onClick={() => onRemoveCustomChannel(cid)}
                    aria-label={`移除 ${cid}`}
                    className="text-slate-400 hover:text-rose-600 transition-colors"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Section 2: GitHub Open-Source Ecosystem Benchmark */}
      <section className="space-y-4">
        <div className="border-b border-slate-200 dark:border-slate-800 pb-4">
          <h2 className="font-display text-xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            GitHub 顶级网盘搜索与挂载开源方案参考
          </h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            PanGrid 融合了以下 GitHub 高星开源项目的核心工程理念（并发抓取、智能去重排序、多盘直链导出），适合进一步自建私有服务或配合 OpenList / Aria2 实现自动化下载。
          </p>
        </div>

        {loadingAwesome ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="h-44 animate-pulse rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100/70 dark:bg-slate-900/50"
              />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {awesomeProjects.map((proj) => (
              <div
                key={proj.fullName}
                className="flex flex-col justify-between rounded-xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900/60 p-5"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="font-display text-base font-bold text-slate-900 dark:text-slate-50">
                        {proj.title}
                      </h3>
                      <div className="mt-0.5 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                        <span className="font-mono">{proj.fullName}</span>
                        <span aria-hidden="true">·</span>
                        <span>{proj.language}</span>
                        {proj.stars > 0 && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="inline-flex items-center gap-0.5 font-mono tabular-nums text-amber-600 dark:text-amber-400">
                              <Star className="h-3 w-3 fill-current" />
                              {proj.stars.toLocaleString()}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                    <a
                      href={sanitizeHref(proj.url)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-md border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      <span>GitHub</span>
                    </a>
                  </div>

                  <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                    {proj.tagline}
                  </p>

                  <ul className="mt-3 space-y-1 text-xs text-slate-500 dark:text-slate-400">
                    {proj.highlights.map((hl) => (
                      <li key={hl} className="flex items-center gap-2">
                        <span className="h-1 w-1 rounded-full bg-blue-600 shrink-0" />
                        <span>{hl}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-4 border-t border-slate-200/70 dark:border-slate-800 pt-3 font-mono text-[11px] text-slate-400">
                  技术栈：{proj.architecture}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
