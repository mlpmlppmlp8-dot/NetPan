import {
  Bookmark,
  Check,
  Copy,
  Download,
  ExternalLink,
  Loader2,
  ShieldAlert,
  ShieldCheck,
  ShieldQuestion,
} from 'lucide-react';
import type { LinkValidityStatus, SearchResource } from '../types';
import { CATEGORY_LABELS, DRIVE_META, formatRelativeTime, sanitizeHref } from '../utils/drives';

interface ResourceRowProps {
  item: SearchResource;
  isSelected: boolean;
  isQueued: boolean;
  isBookmarked: boolean;
  isCopied: boolean;
  validity?: LinkValidityStatus;
  onSelect: (item: SearchResource) => void;
  onToggleQueue: (item: SearchResource) => void;
  onToggleBookmark: (item: SearchResource) => void;
  onCopy: (item: SearchResource) => void;
  onCheckLink: (item: SearchResource) => void;
}

export function ResourceRow({
  item,
  isSelected,
  isQueued,
  isBookmarked,
  isCopied,
  validity = 'unchecked',
  onSelect,
  onToggleQueue,
  onToggleBookmark,
  onCopy,
  onCheckLink,
}: ResourceRowProps) {
  const drive = DRIVE_META[item.drive];
  const safeOpenHref = sanitizeHref(item.openUrl);
  const isDirectDownload = item.drive === 'github' && Boolean(item.githubMeta);

  return (
    <div
      role="row"
      tabIndex={0}
      onClick={() => onSelect(item)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect(item);
        }
      }}
      className={`group flex flex-col gap-2.5 border-b border-slate-200/75 dark:border-slate-800/80 px-4 py-3.5 transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-600 sm:flex-row sm:items-center sm:justify-between sm:gap-4 ${
        isSelected
          ? 'bg-blue-50/60 dark:bg-blue-950/25'
          : 'hover:bg-slate-50/90 dark:hover:bg-slate-900/70'
      }`}
    >
      {/* Left: checkbox + title + clean unboxed metadata */}
      <div className="flex min-w-0 flex-1 items-start gap-3">
        <div
          className="pt-0.5 shrink-0"
          onClick={(e) => {
            e.stopPropagation();
          }}
        >
          <button
            type="button"
            role="checkbox"
            aria-checked={isQueued}
            aria-label={`加入下载队列：${item.title}`}
            onClick={() => onToggleQueue(item)}
            className={`inline-flex h-4 w-4 items-center justify-center rounded border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
              isQueued
                ? 'border-blue-600 bg-blue-600 text-white'
                : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-blue-500'
            }`}
          >
            {isQueued && <Check className="h-3 w-3 stroke-[3]" />}
          </button>
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-baseline gap-2.5">
            <h3 className="truncate font-display text-[15px] font-semibold text-slate-900 dark:text-slate-100 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
              {item.title}
            </h3>
            {item.mirrors.length > 1 && (
              <span className="shrink-0 text-xs font-medium text-slate-400 dark:text-slate-500 tabular-nums">
                +{item.mirrors.length - 1} 个镜像盘
              </span>
            )}
          </div>

          {/* Unboxed typographic metadata row with clean · separators (Zero-Pill Discipline) */}
          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400">
            <span className={`font-semibold ${drive.accentText}`}>{drive.label}</span>
            <span aria-hidden="true">·</span>
            <span>{CATEGORY_LABELS[item.category]}</span>
            {item.password && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono text-slate-700 dark:text-slate-200 tabular-nums">
                  提取码 {item.password}
                </span>
              </>
            )}
            {item.sizeText && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">{item.sizeText}</span>
              </>
            )}
            {item.githubMeta && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  ★ {item.githubMeta.stars.toLocaleString()}
                </span>
              </>
            )}
            <span aria-hidden="true">·</span>
            <span className="truncate max-w-[160px]">{item.sourceName}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{formatRelativeTime(item.publishedAt)}</span>

            {validity !== 'unchecked' && (
              <>
                <span aria-hidden="true">·</span>
                {validity === 'checking' && (
                  <span className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-400">
                    <Loader2 className="h-3 w-3 animate-spin" />
                    检测中
                  </span>
                )}
                {validity === 'valid' && (
                  <span className="inline-flex items-center gap-1 font-medium text-emerald-600 dark:text-emerald-400">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    链接有效
                  </span>
                )}
                {validity === 'expired' && (
                  <span className="inline-flex items-center gap-1 font-medium text-rose-600 dark:text-rose-400">
                    <ShieldAlert className="h-3.5 w-3.5" />
                    已失效
                  </span>
                )}
                {validity === 'needs_check' && (
                  <span className="inline-flex items-center gap-1 font-medium text-amber-600 dark:text-amber-400">
                    <ShieldQuestion className="h-3.5 w-3.5" />
                    需打开确认
                  </span>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {/* Right: Functional compact actions */}
      <div
        className="flex items-center gap-1.5 pl-7 sm:pl-0 shrink-0"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={() => onCheckLink(item)}
          disabled={validity === 'checking'}
          title="检测链接有效性"
          className="inline-flex h-8 items-center gap-1 rounded-md px-2.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
        >
          {validity === 'checking' ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <ShieldCheck className="h-3.5 w-3.5" />
          )}
          <span className="hidden xl:inline">验链</span>
        </button>

        <button
          type="button"
          onClick={() => onCopy(item)}
          title={item.password ? '复制链接与提取码' : '复制资源链接'}
          className="inline-flex h-8 items-center gap-1.5 rounded-md border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-slate-900 px-2.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-slate-300 dark:hover:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
        >
          {isCopied ? (
            <>
              <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
              <span className="text-emerald-600 dark:text-emerald-400">已复制</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" />
              <span>{item.password ? '复制+码' : '复制'}</span>
            </>
          )}
        </button>

        <a
          href={safeOpenHref}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => {
            if (item.password) onCopy(item);
          }}
          className="inline-flex h-8 items-center gap-1.5 rounded-md bg-blue-600 px-3 text-xs font-medium text-white hover:bg-blue-700 dark:bg-blue-600 dark:hover:bg-blue-500 transition-colors whitespace-nowrap shrink-0"
        >
          {isDirectDownload ? (
            <>
              <Download className="h-3.5 w-3.5" />
              <span>直链下载</span>
            </>
          ) : (
            <>
              <ExternalLink className="h-3.5 w-3.5" />
              <span>转存下载</span>
            </>
          )}
        </a>

        <button
          type="button"
          onClick={() => onToggleBookmark(item)}
          aria-label={isBookmarked ? '取消收藏' : '收藏资源'}
          title={isBookmarked ? '取消收藏' : '收藏资源'}
          className={`inline-flex h-8 w-8 items-center justify-center rounded-md transition-colors shrink-0 ${
            isBookmarked
              ? 'text-amber-500 hover:bg-amber-50 dark:hover:bg-amber-950/40'
              : 'text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <Bookmark className={`h-4 w-4 ${isBookmarked ? 'fill-current' : ''}`} />
        </button>
      </div>
    </div>
  );
}
