import { Download, Search } from 'lucide-react';

export type ActiveTab = 'search' | 'discover' | 'queue' | 'sources';

interface TopBarProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  queueCount: number;
  onPrimaryAction: () => void;
}

export function TopBar({
  activeTab,
  onSelectTab,
  queueCount,
  onPrimaryAction,
}: TopBarProps) {
  const navItems: Array<{ id: ActiveTab; label: string }> = [
    { id: 'search', label: '资源检索' },
    { id: 'discover', label: '实时发现' },
    { id: 'queue', label: queueCount > 0 ? `下载队列 (${queueCount})` : '下载队列' },
    { id: 'sources', label: '数据源与方案' },
  ];

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 dark:border-slate-800/90 bg-white/90 dark:bg-slate-950/90 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Single-line brand wordmark */}
        <button
          type="button"
          onClick={() => onSelectTab('search')}
          className="flex items-center gap-2.5 text-left font-display text-lg font-bold tracking-tight text-slate-900 dark:text-slate-50 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded-md"
        >
          <svg
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
            className="text-blue-600 dark:text-blue-500 shrink-0"
          >
            <rect x="2.5" y="2.5" width="8" height="8" rx="2" fill="currentColor" />
            <rect x="13.5" y="2.5" width="8" height="8" rx="2" stroke="currentColor" strokeWidth="2" />
            <rect x="2.5" y="13.5" width="8" height="8" rx="2" stroke="currentColor" strokeWidth="2" />
            <rect x="13.5" y="13.5" width="8" height="8" rx="2" fill="currentColor" fillOpacity="0.35" stroke="currentColor" strokeWidth="2" />
          </svg>
          <span>PanGrid</span>
        </button>

        {/* Zone 2: 4 clean single-line navigation links */}
        <nav aria-label="主导航" className="flex items-center gap-5 sm:gap-7 overflow-x-auto no-scrollbar">
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`relative py-4 text-sm font-medium transition-colors whitespace-nowrap shrink-0 tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded-sm ${
                  isActive
                    ? 'text-slate-950 dark:text-white'
                    : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                }`}
              >
                {item.label}
                {isActive && (
                  <span className="absolute inset-x-0 bottom-0 h-0.5 bg-blue-600 dark:bg-blue-500 rounded-full" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="hidden sm:flex items-center shrink-0">
          <button
            type="button"
            onClick={onPrimaryAction}
            className="inline-flex items-center gap-2 rounded-lg bg-slate-900 dark:bg-blue-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-slate-800 dark:hover:bg-blue-500 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-950"
          >
            {queueCount > 0 ? (
              <>
                <Download className="h-3.5 w-3.5" />
                <span>批量导出 ({queueCount})</span>
              </>
            ) : (
              <>
                <Search className="h-3.5 w-3.5" />
                <span>快速检索</span>
                <kbd className="font-mono text-[11px] opacity-75">⌘K</kbd>
              </>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
