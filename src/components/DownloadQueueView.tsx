import { useState } from 'react';
import {
  Bookmark,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  FileCode2,
  FileSpreadsheet,
  FileText,
  Loader2,
  ShieldAlert,
  ShieldCheck,
  ShieldQuestion,
  Trash2,
} from 'lucide-react';
import type { LinkValidityStatus, SearchResource } from '../types';
import {
  DRIVE_META,
  exportResourcesAsAria2,
  exportResourcesAsCsv,
  exportResourcesAsJson,
  exportResourcesAsTxt,
  formatCopyLine,
  formatRelativeTime,
  sanitizeHref,
} from '../utils/drives';

interface DownloadQueueViewProps {
  queue: SearchResource[];
  bookmarks: SearchResource[];
  validityMap: Record<string, LinkValidityStatus>;
  onRemoveFromQueue: (id: string) => void;
  onClearQueue: () => void;
  onToggleBookmark: (item: SearchResource) => void;
  onAddToQueue: (item: SearchResource) => void;
  onCheckLink: (item: SearchResource) => Promise<void>;
  onSelectItem: (item: SearchResource) => void;
  onCopyText: (text: string, label: string) => void;
  onGoSearch: () => void;
}

export function DownloadQueueView({
  queue,
  bookmarks,
  validityMap,
  onRemoveFromQueue,
  onClearQueue,
  onToggleBookmark,
  onAddToQueue,
  onCheckLink,
  onSelectItem,
  onCopyText,
  onGoSearch,
}: DownloadQueueViewProps) {
  const [subTab, setSubTab] = useState<'queue' | 'bookmarks'>('queue');
  const [batchChecking, setBatchChecking] = useState(false);
  const [checkedCount, setCheckedCount] = useState(0);

  const activeList = subTab === 'queue' ? queue : bookmarks;

  const handleBatchVerify = async () => {
    if (activeList.length === 0 || batchChecking) return;
    setBatchChecking(true);
    setCheckedCount(0);

    // Concurrency limit of 3 so target drives aren't hammered
    const copy = [...activeList];
    let index = 0;
    const workers = Array.from({ length: Math.min(3, copy.length) }, async () => {
      while (index < copy.length) {
        const current = copy[index];
        index += 1;
        await onCheckLink(current);
        setCheckedCount((c) => c + 1);
      }
    });
    await Promise.all(workers);
    setBatchChecking(false);
  };

  const handleCopyAll = () => {
    if (activeList.length === 0) return;
    const text = activeList.map(formatCopyLine).join('\n\n');
    onCopyText(text, `已批量复制 ${activeList.length} 条资源链接与提取码`);
  };

  return (
    <div className="mx-auto max-w-[1200px] px-4 py-8 sm:px-6 lg:px-8">
      {/* Header & Segmented Switcher */}
      <div className="flex flex-col gap-4 border-b border-slate-200 dark:border-slate-800 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            下载队列与收藏夹
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            批量校验分享链接有效性，一键导出 Aria2 任务、迅雷链接清单或 Excel 表格。
          </p>
        </div>

        <div className="inline-flex items-center rounded-lg bg-slate-100 dark:bg-slate-900 p-1 border border-slate-200/70 dark:border-slate-800 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setSubTab('queue')}
            className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap tabular-nums ${
              subTab === 'queue'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            下载队列 ({queue.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('bookmarks')}
            className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap tabular-nums ${
              subTab === 'bookmarks'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            已收藏 ({bookmarks.length})
          </button>
        </div>
      </div>

      {/* Action Toolbar */}
      {activeList.length > 0 && (
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleBatchVerify}
              disabled={batchChecking}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-blue-700 transition-colors whitespace-nowrap disabled:opacity-60"
            >
              {batchChecking ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span className="tabular-nums">
                    正在验链 ({checkedCount}/{activeList.length})
                  </span>
                </>
              ) : (
                <>
                  <ShieldCheck className="h-3.5 w-3.5" />
                  <span>批量检测有效性</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleCopyAll}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
            >
              <Copy className="h-3.5 w-3.5" />
              <span>复制全部链接</span>
            </button>

            <button
              type="button"
              onClick={() => {
                exportResourcesAsTxt(activeList);
                onCopyText('', '已导出 TXT 链接清单');
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
            >
              <FileText className="h-3.5 w-3.5" />
              <span>导出 TXT</span>
            </button>

            <button
              type="button"
              onClick={() => {
                exportResourcesAsAria2(activeList);
                onCopyText('', '已导出 Aria2 批量下载任务文件');
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5" />
              <span>导出 Aria2</span>
            </button>

            <button
              type="button"
              onClick={() => {
                exportResourcesAsCsv(activeList);
                onCopyText('', '已导出 CSV 表格');
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
            >
              <FileSpreadsheet className="h-3.5 w-3.5" />
              <span>CSV</span>
            </button>

            <button
              type="button"
              onClick={() => {
                exportResourcesAsJson(activeList);
                onCopyText('', '已导出 JSON 数据');
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
            >
              <FileCode2 className="h-3.5 w-3.5" />
              <span>JSON</span>
            </button>
          </div>

          {subTab === 'queue' && (
            <button
              type="button"
              onClick={onClearQueue}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-rose-600 dark:text-slate-400 dark:hover:text-rose-400 transition-colors"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>清空队列</span>
            </button>
          )}
        </div>
      )}

      {/* List or Empty State */}
      {activeList.length === 0 ? (
        <div className="mt-10 flex flex-col items-center justify-center rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/50 px-6 py-16 text-center">
          {subTab === 'queue' ? (
            <Download className="h-8 w-8 text-slate-300 dark:text-slate-600" />
          ) : (
            <Bookmark className="h-8 w-8 text-slate-300 dark:text-slate-600" />
          )}
          <h2 className="mt-4 font-display text-base font-semibold text-slate-900 dark:text-slate-100">
            {subTab === 'queue' ? '下载队列还是空的' : '暂无收藏资源'}
          </h2>
          <p className="mt-1.5 max-w-md text-sm text-slate-500 dark:text-slate-400">
            {subTab === 'queue'
              ? '在搜索结果或实时发现中勾选任意网盘资源，即可集中验链、批量复制或导出为 Aria2 / 迅雷下载任务。'
              : '点击任意资源行右侧的书签图标即可永久保存在本地浏览器，随时快速访问。'}
          </p>
          <button
            type="button"
            onClick={onGoSearch}
            className="mt-5 rounded-lg bg-slate-900 dark:bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800 dark:hover:bg-blue-500 transition-colors"
          >
            前往检索资源
          </button>
        </div>
      ) : (
        <div className="mt-4 overflow-hidden rounded-xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900/60 divide-y divide-slate-200/75 dark:divide-slate-800/80">
          {activeList.map((item) => {
            const drive = DRIVE_META[item.drive];
            const validity = validityMap[item.id] || 'unchecked';
            return (
              <div
                key={item.id}
                onClick={() => onSelectItem(item)}
                className="flex flex-col gap-3 px-4 py-3.5 hover:bg-slate-50/80 dark:hover:bg-slate-900 transition-colors cursor-pointer sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 flex-1">
                  <div className="truncate font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {item.title}
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400">
                    <span className={`font-semibold ${drive.accentText}`}>{drive.label}</span>
                    <span aria-hidden="true">·</span>
                    {item.password && (
                      <>
                        <span className="font-mono text-slate-700 dark:text-slate-200">
                          提取码 {item.password}
                        </span>
                        <span aria-hidden="true">·</span>
                      </>
                    )}
                    <span className="truncate max-w-[260px] font-mono text-[11px]">{item.url}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{formatRelativeTime(item.publishedAt)}</span>
                    {validity === 'valid' && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-medium">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          有效
                        </span>
                      </>
                    )}
                    {validity === 'expired' && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1 text-rose-600 dark:text-rose-400 font-medium">
                          <ShieldAlert className="h-3.5 w-3.5" />
                          已失效
                        </span>
                      </>
                    )}
                    {validity === 'needs_check' && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400 font-medium">
                          <ShieldQuestion className="h-3.5 w-3.5" />
                          需确认
                        </span>
                      </>
                    )}
                    {validity === 'checking' && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1 text-blue-600">
                          <Loader2 className="h-3 w-3 animate-spin" />
                          检测中
                        </span>
                      </>
                    )}
                  </div>
                </div>

                <div
                  className="flex items-center gap-2 shrink-0"
                  onClick={(e) => e.stopPropagation()}
                >
                  {subTab === 'bookmarks' && (
                    <button
                      type="button"
                      onClick={() => onAddToQueue(item)}
                      className="rounded-md border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
                    >
                      加入队列
                    </button>
                  )}

                  <a
                    href={sanitizeHref(item.openUrl)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-md bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700 transition-colors whitespace-nowrap"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    <span>下载</span>
                  </a>

                  <button
                    type="button"
                    onClick={() =>
                      subTab === 'queue'
                        ? onRemoveFromQueue(item.id)
                        : onToggleBookmark(item)
                    }
                    aria-label="移除"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/30 dark:hover:text-rose-400 transition-colors"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
