import { useEffect, useState } from 'react';
import {
  Bookmark,
  Check,
  Copy,
  Download,
  ExternalLink,
  ListPlus,
  Loader2,
  Package,
  ShieldAlert,
  ShieldCheck,
  ShieldQuestion,
  Terminal,
  X,
} from 'lucide-react';
import type {
  GitHubReleaseInfo,
  LinkCheckResult,
  LinkValidityStatus,
  SearchResource,
} from '../types';
import {
  CATEGORY_LABELS,
  DRIVE_META,
  formatBytes,
  formatCopyLine,
  formatRelativeTime,
  sanitizeHref,
} from '../utils/drives';

interface InspectorDrawerProps {
  item: SearchResource | null;
  onClose: () => void;
  isQueued: boolean;
  isBookmarked: boolean;
  validity?: LinkValidityStatus;
  validityDetail?: LinkCheckResult;
  onToggleQueue: (item: SearchResource) => void;
  onToggleBookmark: (item: SearchResource) => void;
  onCheckLink: (item: SearchResource) => void;
  onCopyText: (text: string, label: string) => void;
}

export function InspectorDrawer({
  item,
  onClose,
  isQueued,
  isBookmarked,
  validity = 'unchecked',
  validityDetail,
  onToggleQueue,
  onToggleBookmark,
  onCheckLink,
  onCopyText,
}: InspectorDrawerProps) {
  const [releaseInfo, setReleaseInfo] = useState<GitHubReleaseInfo | null>(null);
  const [loadingRelease, setLoadingRelease] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  useEffect(() => {
    if (!item?.githubMeta) {
      setReleaseInfo(null);
      setLoadingRelease(false);
      return;
    }

    let cancelled = false;
    setLoadingRelease(true);
    setReleaseInfo(null);

    const { owner, repo } = item.githubMeta;
    fetch(
      `/api/github/releases?owner=${encodeURIComponent(owner)}&repo=${encodeURIComponent(repo)}`
    )
      .then((r) => (r.ok ? r.json() : null))
      .then((data: GitHubReleaseInfo | null) => {
        if (!cancelled) setReleaseInfo(data);
      })
      .catch(() => {
        if (!cancelled) setReleaseInfo(null);
      })
      .finally(() => {
        if (!cancelled) setLoadingRelease(false);
      });

    return () => {
      cancelled = true;
    };
  }, [item?.id, item?.githubMeta]);

  if (!item) return null;

  const drive = DRIVE_META[item.drive];
  const safeOpenHref = sanitizeHref(item.openUrl);
  const safeRawHref = sanitizeHref(item.url);

  const handleFieldCopy = (key: string, value: string, label: string) => {
    onCopyText(value, label);
    setCopiedField(key);
    setTimeout(() => setCopiedField((prev) => (prev === key ? null : prev)), 1600);
  };

  const cliDownloadUrl =
    item.drive === 'github' && item.githubMeta
      ? releaseInfo?.assets[0]?.downloadUrl || item.githubMeta.archiveUrl
      : item.openUrl;
  const aria2Command = `aria2c -x 16 -s 16 -c "${cliDownloadUrl}"`;

  return (
    <aside
      aria-label="资源详情与下载面板"
      className="fixed inset-y-0 right-0 z-40 flex w-full max-w-lg flex-col border-l border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 shadow-2xl"
    >
      {/* Drawer Header */}
      <div className="flex items-start justify-between gap-4 border-b border-slate-200/80 dark:border-slate-800 px-6 py-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span className={`font-semibold ${drive.accentText}`}>{drive.label}</span>
            <span aria-hidden="true">·</span>
            <span>{CATEGORY_LABELS[item.category]}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{formatRelativeTime(item.publishedAt)}</span>
          </div>
          <h2 className="mt-1 font-display text-lg font-bold leading-snug text-slate-900 dark:text-slate-50">
            {item.title}
          </h2>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="关闭详情"
          className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200 transition-colors shrink-0"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
        {/* Primary Transfer & Download Actions */}
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2">
            <a
              href={safeOpenHref}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => {
                if (item.password) {
                  onCopyText(item.password, `已自动复制提取码 ${item.password}`);
                }
              }}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 transition-colors whitespace-nowrap"
            >
              {item.drive === 'github' ? (
                <>
                  <Download className="h-4 w-4" />
                  <span>直接下载 ZIP 压缩包</span>
                </>
              ) : (
                <>
                  <ExternalLink className="h-4 w-4" />
                  <span>前往 {drive.label} 转存/下载</span>
                </>
              )}
            </a>

            <button
              type="button"
              onClick={() => handleFieldCopy('full', formatCopyLine(item), '已复制完整分享信息')}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
            >
              {copiedField === 'full' ? (
                <Check className="h-4 w-4 text-emerald-600" />
              ) : (
                <Copy className="h-4 w-4" />
              )}
              <span>复制</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onToggleQueue(item)}
              className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                isQueued
                  ? 'border-blue-600/40 bg-blue-50/70 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300'
                  : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-900'
              }`}
            >
              <ListPlus className="h-3.5 w-3.5" />
              <span>{isQueued ? '已在下载队列中' : '加入批量下载队列'}</span>
            </button>

            <button
              type="button"
              onClick={() => onToggleBookmark(item)}
              className={`inline-flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                isBookmarked
                  ? 'border-amber-500/40 bg-amber-50/70 text-amber-700 dark:bg-amber-950/30 dark:text-amber-300'
                  : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-900'
              }`}
            >
              <Bookmark className={`h-3.5 w-3.5 ${isBookmarked ? 'fill-current' : ''}`} />
              <span>{isBookmarked ? '已收藏' : '收藏'}</span>
            </button>

            <button
              type="button"
              onClick={() => onCheckLink(item)}
              disabled={validity === 'checking'}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-800 px-3 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-900 transition-colors whitespace-nowrap disabled:opacity-50"
            >
              {validity === 'checking' ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <ShieldCheck className="h-3.5 w-3.5" />
              )}
              <span>检测有效性</span>
            </button>
          </div>
        </div>

        {/* Link Validity Feedback */}
        {validity !== 'unchecked' && (
          <div className="rounded-lg border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 px-4 py-3 text-xs">
            <div className="flex items-center gap-2 font-medium">
              {validity === 'checking' && (
                <>
                  <Loader2 className="h-4 w-4 animate-spin text-blue-600" />
                  <span className="text-slate-700 dark:text-slate-200">正在实时探测网盘链接状态...</span>
                </>
              )}
              {validity === 'valid' && (
                <>
                  <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                  <span className="text-emerald-700 dark:text-emerald-400">
                    {validityDetail?.message || '链接探测正常，可立即转存或下载'}
                  </span>
                </>
              )}
              {validity === 'expired' && (
                <>
                  <ShieldAlert className="h-4 w-4 text-rose-600 dark:text-rose-400" />
                  <span className="text-rose-700 dark:text-rose-400">
                    {validityDetail?.message || '该分享链接似乎已过期或被取消'}
                  </span>
                </>
              )}
              {validity === 'needs_check' && (
                <>
                  <ShieldQuestion className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                  <span className="text-amber-700 dark:text-amber-400">
                    {validityDetail?.message || '目标网盘需要客户端或网页打开验证'}
                  </span>
                </>
              )}
            </div>
          </div>
        )}

        {/* Share URL & Extraction Code */}
        <div className="space-y-3 border-t border-slate-200/70 dark:border-slate-800/80 pt-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">资源链接</span>
            {item.sizeText && (
              <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                参考体积 {item.sizeText}
              </span>
            )}
          </div>
          <div className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 px-3 py-2">
            <a
              href={safeRawHref}
              target="_blank"
              rel="noopener noreferrer"
              className="truncate font-mono text-xs text-blue-600 dark:text-blue-400 hover:underline"
            >
              {item.url}
            </a>
            <button
              type="button"
              onClick={() => handleFieldCopy('url', item.openUrl, '已复制链接')}
              className="shrink-0 text-xs font-medium text-slate-500 hover:text-slate-900 dark:hover:text-slate-100"
            >
              {copiedField === 'url' ? '已复制' : '复制'}
            </button>
          </div>

          {item.password && (
            <div className="flex items-center justify-between rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 px-3.5 py-2.5">
              <div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">访问提取码</div>
                <div className="font-mono text-base font-bold tracking-wider text-slate-900 dark:text-slate-50 tabular-nums">
                  {item.password}
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleFieldCopy('pwd', item.password!, `已复制提取码 ${item.password}`)}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
              >
                {copiedField === 'pwd' ? (
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                <span>复制提取码</span>
              </button>
            </div>
          )}
        </div>

        {/* GitHub Releases Direct Asset Downloader */}
        {item.githubMeta && (
          <div className="space-y-3 border-t border-slate-200/70 dark:border-slate-800/80 pt-5">
            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200">
                <Package className="h-3.5 w-3.5 text-blue-600" />
                <span>GitHub Releases 直链下载包</span>
              </h3>
              {releaseInfo && (
                <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
                  {releaseInfo.tagName}
                </span>
              )}
            </div>

            {loadingRelease ? (
              <div className="flex items-center gap-2 py-4 text-xs text-slate-500">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>正在拉取最新发行版文件列表...</span>
              </div>
            ) : releaseInfo && releaseInfo.assets.length > 0 ? (
              <div className="divide-y divide-slate-200/70 dark:divide-slate-800/80 rounded-lg border border-slate-200 dark:border-slate-800">
                {releaseInfo.assets.map((asset) => (
                  <div
                    key={asset.name}
                    className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="truncate font-mono font-medium text-slate-800 dark:text-slate-100">
                        {asset.name}
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                        {formatBytes(asset.size)} · {asset.downloadCount.toLocaleString()} 次下载
                      </div>
                    </div>
                    <a
                      href={sanitizeHref(asset.downloadUrl)}
                      target="_blank"
                      rel="noopener noreferrer"
                      download
                      className="inline-flex items-center gap-1 rounded-md bg-slate-900 dark:bg-blue-600 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-slate-700 dark:hover:bg-blue-500 transition-colors whitespace-nowrap shrink-0"
                    >
                      <Download className="h-3 w-3" />
                      <span>下载</span>
                    </a>
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 px-3.5 py-3 text-xs text-slate-600 dark:text-slate-400">
                该仓库暂未发布独立二进制安装包，可直接点击上方按钮下载主分支源码 ZIP 包，或访问仓库主页查看构建指南。
              </div>
            )}
          </div>
        )}

        {/* Sibling Mirror Drives from Same Source Post */}
        {item.mirrors.length > 1 && (
          <div className="space-y-2.5 border-t border-slate-200/70 dark:border-slate-800/80 pt-5">
            <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              同帖多网盘镜像（{item.mirrors.length} 个来源）
            </h3>
            <div className="divide-y divide-slate-200/70 dark:divide-slate-800/80 rounded-lg border border-slate-200 dark:border-slate-800">
              {item.mirrors.map((mirror, idx) => {
                const mDrive = DRIVE_META[mirror.drive];
                return (
                  <div
                    key={`${mirror.drive}-${idx}`}
                    className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs"
                  >
                    <div className="min-w-0">
                      <span className={`font-semibold ${mDrive.accentText}`}>{mDrive.label}</span>
                      {mirror.password && (
                        <span className="ml-2 font-mono text-slate-500 dark:text-slate-400">
                          码: {mirror.password}
                        </span>
                      )}
                      <div className="truncate font-mono text-[11px] text-slate-400 mt-0.5">
                        {mirror.url}
                      </div>
                    </div>
                    <a
                      href={sanitizeHref(mirror.url)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-md border border-slate-200 dark:border-slate-700 px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
                    >
                      <ExternalLink className="h-3 w-3" />
                      <span>打开</span>
                    </a>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* CLI / Aria2 Helper for Direct & Magnet Downloads */}
        {(item.drive === 'github' || item.drive === 'magnet' || item.drive === 'lanzou') && (
          <div className="space-y-2 border-t border-slate-200/70 dark:border-slate-800/80 pt-5">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400">
                <Terminal className="h-3.5 w-3.5" />
                Aria2 多线程命令行下载
              </span>
              <button
                type="button"
                onClick={() => handleFieldCopy('aria2', aria2Command, '已复制 aria2c 命令')}
                className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline"
              >
                {copiedField === 'aria2' ? '已复制' : '复制命令'}
              </button>
            </div>
            <pre className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-900 px-3.5 py-2.5 font-mono text-[11px] leading-relaxed text-slate-100">
              {aria2Command}
            </pre>
          </div>
        )}

        {/* Original Source Description */}
        <div className="space-y-2 border-t border-slate-200/70 dark:border-slate-800/80 pt-5">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span className="font-semibold">原始发布说明</span>
            <span>频道：{item.sourceName}</span>
          </div>
          <p className="whitespace-pre-line text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            {item.description}
          </p>
        </div>

        {/* Download Tip */}
        <div className="border-t border-slate-200/70 dark:border-slate-800/80 pt-4 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
          <span className="font-semibold text-slate-700 dark:text-slate-300">下载建议：</span>
          {drive.downloadTip}
        </div>
      </div>
    </aside>
  );
}
