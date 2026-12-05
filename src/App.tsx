import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpDown,
  Check,
  Clock,
  Layers,
  List,
  Loader2,
  Moon,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Sun,
  X,
} from 'lucide-react';
import { DownloadQueueView } from './components/DownloadQueueView';
import { InspectorDrawer } from './components/InspectorDrawer';
import { ResourceRow } from './components/ResourceRow';
import { SourcesView } from './components/SourcesView';
import { TopBar, type ActiveTab } from './components/TopBar';
import type {
  ChannelInfo,
  DriveType,
  LinkCheckResult,
  LinkValidityStatus,
  ResourceCategory,
  SearchResource,
  SearchResponse,
} from './types';
import {
  CATEGORY_LABELS,
  DRIVE_META,
  DRIVE_ORDER,
  formatCopyLine,
  HOT_KEYWORDS,
} from './utils/drives';

function loadStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export default function App() {
  // Navigation & Theme
  const [activeTab, setActiveTab] = useState<ActiveTab>('search');
  const [darkMode, setDarkMode] = useState<boolean>(() =>
    loadStorage('pangrid:dark', false)
  );

  // Search State
  const [queryInput, setQueryInput] = useState('');
  const [activeQuery, setActiveQuery] = useState('');
  const [searchResult, setSearchResult] = useState<SearchResponse | null>(null);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  // Live Discovery Feed State
  const [latestItems, setLatestItems] = useState<SearchResource[]>([]);
  const [loadingLatest, setLoadingLatest] = useState(true);

  // Filters & Layout Options
  const [selectedDrive, setSelectedDrive] = useState<DriveType | 'all'>('all');
  const [selectedCategory, setSelectedCategory] = useState<ResourceCategory>('all');
  const [sortBy, setSortBy] = useState<'relevance' | 'latest'>('relevance');
  const [groupByDrive, setGroupByDrive] = useState(false);
  const [onlyWithPassword, setOnlyWithPassword] = useState(false);

  // Sources State
  const [defaultChannels, setDefaultChannels] = useState<ChannelInfo[]>([]);
  const [enabledChannelIds, setEnabledChannelIds] = useState<string[]>(() =>
    loadStorage('pangrid:channels', [])
  );
  const [customChannels, setCustomChannels] = useState<string[]>(() =>
    loadStorage('pangrid:customChannels', [])
  );
  const [includeGithub, setIncludeGithub] = useState<boolean>(() =>
    loadStorage('pangrid:includeGithub', true)
  );

  // User Productivity State (History, Download Queue, Bookmarks, Link Health)
  const [history, setHistory] = useState<string[]>(() =>
    loadStorage('pangrid:history', ['三体', '4K HDR', 'Python'])
  );
  const [queue, setQueue] = useState<SearchResource[]>(() =>
    loadStorage('pangrid:queue', [])
  );
  const [bookmarks, setBookmarks] = useState<SearchResource[]>(() =>
    loadStorage('pangrid:bookmarks', [])
  );
  const [validityMap, setValidityMap] = useState<Record<string, LinkValidityStatus>>({});
  const [validityDetailMap, setValidityDetailMap] = useState<Record<string, LinkCheckResult>>({});

  // Inspector & Feedback
  const [selectedItem, setSelectedItem] = useState<SearchResource | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const searchInputRef = useRef<HTMLInputElement>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2400);
  }, []);

  // Sync dark mode class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) root.classList.add('dark');
    else root.classList.remove('dark');
    localStorage.setItem('pangrid:dark', JSON.stringify(darkMode));
  }, [darkMode]);

  // Persist user collections
  useEffect(() => {
    localStorage.setItem('pangrid:history', JSON.stringify(history));
  }, [history]);
  useEffect(() => {
    localStorage.setItem('pangrid:queue', JSON.stringify(queue));
  }, [queue]);
  useEffect(() => {
    localStorage.setItem('pangrid:bookmarks', JSON.stringify(bookmarks));
  }, [bookmarks]);
  useEffect(() => {
    localStorage.setItem('pangrid:customChannels', JSON.stringify(customChannels));
  }, [customChannels]);
  useEffect(() => {
    localStorage.setItem('pangrid:includeGithub', JSON.stringify(includeGithub));
  }, [includeGithub]);
  useEffect(() => {
    if (enabledChannelIds.length > 0) {
      localStorage.setItem('pangrid:channels', JSON.stringify(enabledChannelIds));
    }
  }, [enabledChannelIds]);

  // Load default channels & initial real live feed on boot
  const loadLatestFeed = useCallback(async (refresh = false) => {
    setLoadingLatest(true);
    try {
      const resp = await fetch(`/api/latest${refresh ? '?refresh=1' : ''}`);
      if (resp.ok) {
        const data = (await resp.json()) as { items?: SearchResource[] };
        setLatestItems(data.items || []);
      }
    } catch {
      // Keep previous list on network hiccup
    } finally {
      setLoadingLatest(false);
    }
  }, []);

  useEffect(() => {
    fetch('/api/channels')
      .then((r) => (r.ok ? r.json() : { channels: [] }))
      .then((data: { channels?: ChannelInfo[] }) => {
        const list = data.channels || [];
        setDefaultChannels(list);
        setEnabledChannelIds((prev) =>
          prev.length > 0 ? prev : list.filter((c) => c.enabledByDefault).map((c) => c.id)
        );
      })
      .catch(() => {});

    loadLatestFeed(false);
  }, [loadLatestFeed]);

  // Global keyboard shortcuts: Cmd/Ctrl+K or '/' focuses search, Escape closes inspector
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setActiveTab('search');
        setTimeout(() => {
          searchInputRef.current?.focus();
          searchInputRef.current?.select();
        }, 20);
      } else if (
        e.key === '/' &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA'
      ) {
        e.preventDefault();
        setActiveTab('search');
        setTimeout(() => searchInputRef.current?.focus(), 20);
      } else if (e.key === 'Escape') {
        setSelectedItem(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const executeSearch = useCallback(
    async (rawQuery: string, refresh = false) => {
      const q = rawQuery.trim();
      if (!q) return;

      setActiveTab('search');
      setQueryInput(q);
      setActiveQuery(q);
      setSelectedDrive('all');
      setSelectedCategory('all');
      setSearching(true);
      setSearchError(null);

      setHistory((prev) => [q, ...prev.filter((h) => h !== q)].slice(0, 10));

      try {
        const channelsToUse = Array.from(new Set([...enabledChannelIds, ...customChannels]));
        const params = new URLSearchParams({
          q,
          github: includeGithub ? '1' : '0',
          refresh: refresh ? '1' : '0',
        });
        if (channelsToUse.length > 0) {
          params.set('channels', channelsToUse.join(','));
        }

        const resp = await fetch(`/api/search?${params.toString()}`);
        const data = (await resp.json()) as SearchResponse & { error?: string };
        if (!resp.ok) {
          setSearchError(data.error || '检索失败，请稍后重试');
          setSearchResult(null);
        } else {
          setSearchResult(data);
        }
      } catch {
        setSearchError('网络请求异常，请检查服务是否正常运行');
      } finally {
        setSearching(false);
      }
    },
    [enabledChannelIds, customChannels, includeGithub]
  );

  const handleCopyText = useCallback(
    async (text: string, label: string) => {
      if (text) {
        try {
          await navigator.clipboard.writeText(text);
        } catch {
          // Fallback textarea copy for restricted iframe clipboard contexts
          const ta = document.createElement('textarea');
          ta.value = text;
          ta.style.position = 'fixed';
          ta.style.opacity = '0';
          document.body.appendChild(ta);
          ta.select();
          document.execCommand('copy');
          document.body.removeChild(ta);
        }
      }
      showToast(label);
    },
    [showToast]
  );

  const handleCopyItem = useCallback(
    (item: SearchResource) => {
      handleCopyText(
        formatCopyLine(item),
        item.password ? `已复制链接与提取码 (${item.password})` : '已复制资源链接'
      );
      setCopiedId(item.id);
      window.setTimeout(() => setCopiedId((prev) => (prev === item.id ? null : prev)), 1600);
    },
    [handleCopyText]
  );

  const handleCheckLink = useCallback(
    async (item: SearchResource) => {
      setValidityMap((prev) => ({ ...prev, [item.id]: 'checking' }));
      try {
        const resp = await fetch('/api/check-link', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ url: item.openUrl }),
        });
        const data = (await resp.json()) as LinkCheckResult;
        setValidityMap((prev) => ({ ...prev, [item.id]: data.status || 'needs_check' }));
        setValidityDetailMap((prev) => ({ ...prev, [item.id]: data }));
      } catch {
        setValidityMap((prev) => ({ ...prev, [item.id]: 'needs_check' }));
      }
    },
    []
  );

  const queueIds = useMemo(() => new Set(queue.map((i) => i.id)), [queue]);
  const bookmarkIds = useMemo(() => new Set(bookmarks.map((i) => i.id)), [bookmarks]);

  const toggleQueue = useCallback(
    (item: SearchResource) => {
      setQueue((prev) => {
        const exists = prev.some((i) => i.id === item.id);
        if (exists) {
          showToast('已移出下载队列');
          return prev.filter((i) => i.id !== item.id);
        }
        showToast('已加入下载队列');
        return [item, ...prev];
      });
    },
    [showToast]
  );

  const toggleBookmark = useCallback(
    (item: SearchResource) => {
      setBookmarks((prev) => {
        const exists = prev.some((i) => i.id === item.id);
        if (exists) {
          showToast('已取消收藏');
          return prev.filter((i) => i.id !== item.id);
        }
        showToast('已保存到本地收藏夹');
        return [item, ...prev];
      });
    },
    [showToast]
  );

  // Determine active source items (search results or live discovery feed)
  const isShowingDiscover = activeTab === 'discover' || (activeTab === 'search' && !activeQuery);
  const baseItems = useMemo(
    () => (isShowingDiscover ? latestItems : searchResult?.items || []),
    [isShowingDiscover, latestItems, searchResult]
  );

  // Compute live drive counts for current item pool
  const driveCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const item of baseItems) {
      if (selectedCategory !== 'all' && item.category !== selectedCategory) continue;
      if (onlyWithPassword && !item.password) continue;
      counts[item.drive] = (counts[item.drive] || 0) + 1;
    }
    return counts;
  }, [baseItems, selectedCategory, onlyWithPassword]);

  // Apply drive filter, category filter, password filter, and sort order
  const filteredItems = useMemo(() => {
    const list = baseItems.filter((item) => {
      if (selectedDrive !== 'all' && item.drive !== selectedDrive) return false;
      if (selectedCategory !== 'all' && item.category !== selectedCategory) return false;
      if (onlyWithPassword && !item.password) return false;
      return true;
    });

    if (sortBy === 'latest') {
      return [...list].sort(
        (a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
      );
    }
    return list;
  }, [baseItems, selectedDrive, selectedCategory, onlyWithPassword, sortBy]);

  // Grouped by drive view
  const groupedItems = useMemo(() => {
    const groups: Array<{ drive: DriveType; items: SearchResource[] }> = [];
    for (const d of DRIVE_ORDER) {
      const bucket = filteredItems.filter((item) => item.drive === d);
      if (bucket.length > 0) groups.push({ drive: d, items: bucket });
    }
    return groups;
  }, [filteredItems]);

  const activeDrivesInPool = useMemo(
    () => DRIVE_ORDER.filter((d) => (driveCounts[d] || 0) > 0),
    [driveCounts]
  );

  const totalFilteredAllDrives = useMemo(
    () => Object.values(driveCounts).reduce((sum, n) => sum + n, 0),
    [driveCounts]
  );

  const handlePrimaryHeaderAction = () => {
    if (queue.length > 0) {
      setActiveTab('queue');
    } else {
      setActiveTab('search');
      setTimeout(() => searchInputRef.current?.focus(), 20);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col">
      <TopBar
        activeTab={activeTab}
        onSelectTab={(tab) => {
          setActiveTab(tab);
          setSelectedItem(null);
        }}
        queueCount={queue.length}
        onPrimaryAction={handlePrimaryHeaderAction}
      />

      {/* Main Content Area */}
      <main className="flex-1">
        {(activeTab === 'search' || activeTab === 'discover') && (
          <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8">
            {/* Search Workbench Header */}
            {activeTab === 'search' && (
              <section className="mx-auto max-w-4xl">
                {!activeQuery && (
                  <div className="mb-5 text-center sm:text-left">
                    <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-950 dark:text-white [text-wrap:balance]">
                      一次检索，直达全网盘资源与开源直链
                    </h1>
                    <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
                      并发聚合夸克、阿里云盘、百度网盘、115、迅雷、123云盘、UC、天翼、PikPak、磁力与 GitHub Releases，支持实时验链与批量导出下载。
                    </p>
                  </div>
                )}

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    executeSearch(queryInput);
                  }}
                  className="relative flex items-center"
                >
                  <Search className="pointer-events-none absolute left-4 h-5 w-5 text-slate-400" />
                  <input
                    ref={searchInputRef}
                    type="text"
                    value={queryInput}
                    onChange={(e) => setQueryInput(e.target.value)}
                    placeholder="输入片名、软件、电子书、教程或开源项目名，按 Enter 全网盘并发检索..."
                    className="h-12 w-full rounded-xl border border-slate-300/90 dark:border-slate-700 bg-white dark:bg-slate-900 pl-11 pr-28 text-[15px] text-slate-900 dark:text-slate-100 placeholder:text-slate-400 shadow-xs focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20 transition-all"
                  />
                  {queryInput && (
                    <button
                      type="button"
                      onClick={() => {
                        setQueryInput('');
                        setActiveQuery('');
                        setSearchResult(null);
                        setSelectedDrive('all');
                        searchInputRef.current?.focus();
                      }}
                      aria-label="清空搜索"
                      className="absolute right-24 inline-flex h-7 w-7 items-center justify-center rounded-md text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
                  <button
                    type="submit"
                    disabled={searching || !queryInput.trim()}
                    className="absolute right-1.5 inline-flex h-9 items-center gap-1.5 rounded-lg bg-blue-600 px-4 text-sm font-medium text-white hover:bg-blue-700 transition-colors whitespace-nowrap disabled:opacity-50"
                  >
                    {searching ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <span>搜索</span>
                    )}
                  </button>
                </form>

                {/* Hot Keywords & Recent Search Bar */}
                <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-500 dark:text-slate-400">
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                    <span className="font-medium text-slate-400 dark:text-slate-500">热搜：</span>
                    {HOT_KEYWORDS.map((kw) => (
                      <button
                        key={kw}
                        type="button"
                        onClick={() => executeSearch(kw)}
                        className="hover:text-blue-600 dark:hover:text-blue-400 hover:underline transition-colors whitespace-nowrap"
                      >
                        {kw}
                      </button>
                    ))}
                  </div>

                  {history.length > 0 && (
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 sm:ml-auto">
                      <Clock className="h-3.5 w-3.5 text-slate-400" />
                      {history.slice(0, 4).map((h) => (
                        <button
                          key={h}
                          type="button"
                          onClick={() => executeSearch(h)}
                          className="hover:text-slate-900 dark:hover:text-slate-100 transition-colors whitespace-nowrap"
                        >
                          {h}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </section>
            )}

            {/* Discover Mode Header */}
            {activeTab === 'discover' && (
              <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between border-b border-slate-200 dark:border-slate-800 pb-4">
                <div>
                  <h1 className="font-display text-2xl font-bold tracking-tight text-slate-950 dark:text-white">
                    实时发现 · 全网盘最新分享流
                  </h1>
                  <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                    实时聚合 9 大高活跃公开网盘频道最新发布的 4K 影音、软件工具与学习资料。
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => loadLatestFeed(true)}
                  disabled={loadingLatest}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors self-start sm:self-auto whitespace-nowrap"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${loadingLatest ? 'animate-spin' : ''}`} />
                  <span>刷新最新资源</span>
                </button>
              </div>
            )}

            {/* Workspace Split: Left Filter Rail (240px) + Main Results Viewport */}
            <div className="mt-6 flex flex-col gap-6 lg:flex-row lg:items-start">
              {/* Mobile Filter Toggle */}
              <div className="flex items-center justify-between lg:hidden">
                <button
                  type="button"
                  onClick={() => setMobileFiltersOpen((v) => !v)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200"
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" />
                  <span>{mobileFiltersOpen ? '收起筛选' : '筛选与视图'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDarkMode((d) => !d)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200"
                >
                  {darkMode ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
                  <span>{darkMode ? '浅色' : '深色'}</span>
                </button>
              </div>

              {/* Left Sidebar Rail */}
              <aside
                className={`${
                  mobileFiltersOpen ? 'block' : 'hidden'
                } w-full shrink-0 space-y-6 lg:block lg:w-56`}
              >
                {/* Category Filter */}
                <div>
                  <h2 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    资源分类
                  </h2>
                  <div className="mt-2 space-y-0.5">
                    {(Object.keys(CATEGORY_LABELS) as ResourceCategory[]).map((cat) => {
                      const active = selectedCategory === cat;
                      return (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => setSelectedCategory(cat)}
                          className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                            active
                              ? 'bg-slate-900 dark:bg-blue-600 text-white'
                              : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-900'
                          }`}
                        >
                          <span>{CATEGORY_LABELS[cat]}</span>
                          {active && <Check className="h-3.5 w-3.5" />}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Display & Sort Controls */}
                <div className="border-t border-slate-200/80 dark:border-slate-800 pt-5 space-y-3">
                  <h2 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    排序与展示
                  </h2>

                  <div className="grid grid-cols-2 gap-1 rounded-lg bg-slate-200/60 dark:bg-slate-900 p-1">
                    <button
                      type="button"
                      onClick={() => setSortBy('relevance')}
                      className={`flex items-center justify-center gap-1 rounded-md py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                        sortBy === 'relevance'
                          ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                          : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      <ArrowUpDown className="h-3 w-3" />
                      <span>综合</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setSortBy('latest')}
                      className={`flex items-center justify-center gap-1 rounded-md py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                        sortBy === 'latest'
                          ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                          : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      <Clock className="h-3 w-3" />
                      <span>最新</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-1 rounded-lg bg-slate-200/60 dark:bg-slate-900 p-1">
                    <button
                      type="button"
                      onClick={() => setGroupByDrive(false)}
                      className={`flex items-center justify-center gap-1 rounded-md py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                        !groupByDrive
                          ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                          : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      <List className="h-3 w-3" />
                      <span>列表</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setGroupByDrive(true)}
                      className={`flex items-center justify-center gap-1 rounded-md py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                        groupByDrive
                          ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                          : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      <Layers className="h-3 w-3" />
                      <span>分盘</span>
                    </button>
                  </div>

                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={onlyWithPassword}
                    onClick={() => setOnlyWithPassword((v) => !v)}
                    className="flex w-full items-center gap-2.5 pt-1 text-left text-xs text-slate-600 dark:text-slate-300 cursor-pointer select-none"
                  >
                    <span
                      className={`inline-flex h-4 w-4 items-center justify-center rounded border transition-colors ${
                        onlyWithPassword
                          ? 'border-blue-600 bg-blue-600 text-white'
                          : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900'
                      }`}
                    >
                      {onlyWithPassword && <Check className="h-3 w-3 stroke-[3]" />}
                    </span>
                    <span>仅看含提取码资源</span>
                  </button>
                </div>

                {/* Theme & Source Quick Link */}
                <div className="border-t border-slate-200/80 dark:border-slate-800 pt-5 space-y-2.5">
                  <button
                    type="button"
                    onClick={() => setDarkMode((d) => !d)}
                    className="hidden lg:flex w-full items-center justify-between rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                  >
                    <span>{darkMode ? '切换浅色外观' : '切换深色外观'}</span>
                    {darkMode ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
                  </button>

                  <div className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                    当前启用{' '}
                    <span className="font-mono font-semibold text-slate-800 dark:text-slate-200 tabular-nums">
                      {enabledChannelIds.length + customChannels.length}
                    </span>{' '}
                    个公开频道{includeGithub ? ' + GitHub' : ''}。
                    <button
                      type="button"
                      onClick={() => setActiveTab('sources')}
                      className="ml-1 font-medium text-blue-600 dark:text-blue-400 hover:underline"
                    >
                      管理源
                    </button>
                  </div>
                </div>
              </aside>

              {/* Main Results Column */}
              <div className="min-w-0 flex-1">
                {/* Interactive Segmented Drive Filter Tabs */}
                <div className="flex items-center gap-1.5 overflow-x-auto pb-2 no-scrollbar">
                  <button
                    type="button"
                    onClick={() => setSelectedDrive('all')}
                    className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                      selectedDrive === 'all'
                        ? 'bg-slate-900 dark:bg-blue-600 text-white'
                        : 'bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    全部网盘 ({totalFilteredAllDrives})
                  </button>

                  {activeDrivesInPool.map((driveId) => {
                    const meta = DRIVE_META[driveId];
                    const active = selectedDrive === driveId;
                    return (
                      <button
                        key={driveId}
                        type="button"
                        onClick={() => setSelectedDrive(driveId)}
                        className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                          active
                            ? 'bg-slate-900 dark:bg-blue-600 text-white'
                            : 'bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                        }`}
                      >
                        {meta.shortLabel} ({driveCounts[driveId]})
                      </button>
                    );
                  })}
                </div>

                {/* Result Context Bar */}
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    {activeQuery && activeTab === 'search' ? (
                      <>
                        <span>
                          关键词 <strong className="text-slate-900 dark:text-slate-100">“{activeQuery}”</strong>
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">共找到 {filteredItems.length} 条可用结果</span>
                        {searchResult && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono tabular-nums">
                              {searchResult.cached ? '缓存命中 ' : ''}
                              {(searchResult.durationMs / 1000).toFixed(2)}s
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums">
                              {searchResult.sources.filter((s) => s.ok).length}/{searchResult.sources.length} 源响应
                            </span>
                          </>
                        )}
                      </>
                    ) : (
                      <>
                        <span className="font-medium text-slate-700 dark:text-slate-200">
                          实时更新资源流
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">展示 {filteredItems.length} 条近期热门分享</span>
                      </>
                    )}
                  </div>

                  {activeQuery && activeTab === 'search' && (
                    <button
                      type="button"
                      onClick={() => executeSearch(activeQuery, true)}
                      disabled={searching}
                      className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                    >
                      <RefreshCw className={`h-3 w-3 ${searching ? 'animate-spin' : ''}`} />
                      <span>强制刷新实时源</span>
                    </button>
                  )}
                </div>

                {/* Error State */}
                {searchError && (
                  <div className="mt-4 rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50/70 dark:bg-rose-950/30 px-4 py-3 text-sm text-rose-700 dark:text-rose-300">
                    {searchError}
                  </div>
                )}

                {/* Loading Skeleton State (matches row geometry cleanly) */}
                {(searching || (isShowingDiscover && loadingLatest && baseItems.length === 0)) ? (
                  <div className="mt-3 overflow-hidden rounded-xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900/60 divide-y divide-slate-200/75 dark:divide-slate-800/80">
                    {Array.from({ length: 8 }).map((_, idx) => (
                      <div key={idx} className="flex items-center justify-between gap-4 px-4 py-4">
                        <div className="flex-1 space-y-2">
                          <div className="h-4 w-3/5 animate-pulse rounded bg-slate-200/80 dark:bg-slate-800" />
                          <div className="h-3 w-2/5 animate-pulse rounded bg-slate-100 dark:bg-slate-800/60" />
                        </div>
                        <div className="flex gap-2">
                          <div className="h-8 w-16 animate-pulse rounded-md bg-slate-100 dark:bg-slate-800" />
                          <div className="h-8 w-20 animate-pulse rounded-md bg-slate-200/80 dark:bg-slate-800" />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : filteredItems.length === 0 ? (
                  /* Empty State */
                  <div className="mt-4 flex flex-col items-center justify-center rounded-xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900/60 px-6 py-16 text-center">
                    <Search className="h-8 w-8 text-slate-300 dark:text-slate-600" />
                    <h2 className="mt-4 font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                      未匹配到符合条件的网盘资源
                    </h2>
                    <p className="mt-1.5 max-w-md text-sm text-slate-500 dark:text-slate-400">
                      可以尝试缩短关键词、切换“全部网盘”筛选，或在数据源配置中开启更多公开频道。
                    </p>
                    <div className="mt-5 flex items-center gap-2.5">
                      {(selectedDrive !== 'all' || selectedCategory !== 'all' || onlyWithPassword) && (
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedDrive('all');
                            setSelectedCategory('all');
                            setOnlyWithPassword(false);
                          }}
                          className="rounded-lg border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                        >
                          重置筛选条件
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => executeSearch('4K')}
                        className="rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-blue-700"
                      >
                        搜索热门 4K 资源
                      </button>
                    </div>
                  </div>
                ) : groupByDrive ? (
                  /* Grouped-by-Drive View */
                  <div className="mt-3 space-y-6">
                    {groupedItems.map(({ drive, items }) => (
                      <section key={drive}>
                        <div className="mb-2 flex items-baseline justify-between px-1">
                          <h3 className={`font-display text-sm font-bold ${DRIVE_META[drive].accentText}`}>
                            {DRIVE_META[drive].label}
                          </h3>
                          <span className="text-xs text-slate-400 tabular-nums">
                            {items.length} 条资源
                          </span>
                        </div>
                        <div className="overflow-hidden rounded-xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900/60">
                          {items.map((item) => (
                            <ResourceRow
                              key={item.id}
                              item={item}
                              isSelected={selectedItem?.id === item.id}
                              isQueued={queueIds.has(item.id)}
                              isBookmarked={bookmarkIds.has(item.id)}
                              isCopied={copiedId === item.id}
                              validity={validityMap[item.id]}
                              onSelect={setSelectedItem}
                              onToggleQueue={toggleQueue}
                              onToggleBookmark={toggleBookmark}
                              onCopy={handleCopyItem}
                              onCheckLink={handleCheckLink}
                            />
                          ))}
                        </div>
                      </section>
                    ))}
                  </div>
                ) : (
                  /* Standard High-Density Flat List View */
                  <div className="mt-3 overflow-hidden rounded-xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900/60">
                    {filteredItems.map((item) => (
                      <ResourceRow
                        key={item.id}
                        item={item}
                        isSelected={selectedItem?.id === item.id}
                        isQueued={queueIds.has(item.id)}
                        isBookmarked={bookmarkIds.has(item.id)}
                        isCopied={copiedId === item.id}
                        validity={validityMap[item.id]}
                        onSelect={setSelectedItem}
                        onToggleQueue={toggleQueue}
                        onToggleBookmark={toggleBookmark}
                        onCopy={handleCopyItem}
                        onCheckLink={handleCheckLink}
                      />
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'queue' && (
          <DownloadQueueView
            queue={queue}
            bookmarks={bookmarks}
            validityMap={validityMap}
            onRemoveFromQueue={(id) =>
              setQueue((prev) => prev.filter((item) => item.id !== id))
            }
            onClearQueue={() => {
              setQueue([]);
              showToast('已清空下载队列');
            }}
            onToggleBookmark={toggleBookmark}
            onAddToQueue={(item) => {
              if (!queueIds.has(item.id)) {
                setQueue((prev) => [item, ...prev]);
                showToast('已加入下载队列');
              } else {
                showToast('该资源已在队列中');
              }
            }}
            onCheckLink={handleCheckLink}
            onSelectItem={setSelectedItem}
            onCopyText={handleCopyText}
            onGoSearch={() => setActiveTab('search')}
          />
        )}

        {activeTab === 'sources' && (
          <SourcesView
            defaultChannels={defaultChannels}
            enabledChannelIds={enabledChannelIds}
            customChannels={customChannels}
            includeGithub={includeGithub}
            onToggleChannel={(id) => {
              setEnabledChannelIds((prev) =>
                prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
              );
            }}
            onAddCustomChannel={(id) => {
              setCustomChannels((prev) => (prev.includes(id) ? prev : [...prev, id]));
            }}
            onRemoveCustomChannel={(id) => {
              setCustomChannels((prev) => prev.filter((x) => x !== id));
              showToast(`已移除自定义频道 @${id}`);
            }}
            onToggleGithub={() => setIncludeGithub((v) => !v)}
            onResetDefaults={() => {
              setEnabledChannelIds(
                defaultChannels.filter((c) => c.enabledByDefault).map((c) => c.id)
              );
              setIncludeGithub(true);
            }}
            onNotify={showToast}
          />
        )}
      </main>

      {/* Clean Minimal Footer */}
      <footer className="mt-12 border-t border-slate-200/80 dark:border-slate-800/80 py-6">
        <div className="mx-auto flex max-w-[1440px] flex-col items-center justify-between gap-2 px-4 text-xs text-slate-400 dark:text-slate-500 sm:flex-row sm:px-6 lg:px-8">
          <span>PanGrid 盘格 · 仅聚合检索公开分享索引，不存储任何文件，请遵守版权法规。</span>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setActiveTab('sources')}
              className="hover:text-slate-700 dark:hover:text-slate-300 transition-colors"
            >
              开源方案参考
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('queue')}
              className="hover:text-slate-700 dark:hover:text-slate-300 transition-colors"
            >
              批量导出工具
            </button>
          </div>
        </div>
      </footer>

      {/* Backdrop & Slide-over Inspector Drawer */}
      {selectedItem && (
        <>
          <div
            className="fixed inset-0 z-30 bg-slate-950/25 dark:bg-black/50 backdrop-blur-[1px]"
            onClick={() => setSelectedItem(null)}
            aria-hidden="true"
          />
          <InspectorDrawer
            item={selectedItem}
            onClose={() => setSelectedItem(null)}
            isQueued={queueIds.has(selectedItem.id)}
            isBookmarked={bookmarkIds.has(selectedItem.id)}
            validity={validityMap[selectedItem.id]}
            validityDetail={validityDetailMap[selectedItem.id]}
            onToggleQueue={toggleQueue}
            onToggleBookmark={toggleBookmark}
            onCheckLink={handleCheckLink}
            onCopyText={handleCopyText}
          />
        </>
      )}

      {/* Subtle Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-lg bg-slate-900 dark:bg-slate-100 px-4 py-2 text-xs font-medium text-white dark:text-slate-900 shadow-lg"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
