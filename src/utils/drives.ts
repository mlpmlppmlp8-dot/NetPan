import type { DriveType, ResourceCategory, SearchResource } from '../types';

export interface DriveMeta {
  id: DriveType;
  label: string;
  shortLabel: string;
  accentText: string;
  accentBg: string;
  downloadTip: string;
  supportsAutoPwd: boolean;
}

export const DRIVE_META: Record<DriveType, DriveMeta> = {
  quark: {
    id: 'quark',
    label: '夸克网盘',
    shortLabel: '夸克',
    accentText: 'text-blue-600 dark:text-blue-400',
    accentBg: 'bg-blue-600',
    downloadTip: '打开夸克网盘页面转存后，可通过桌面端/手机端满速下载，或配合 OpenList / Aria2 拉取直链。',
    supportsAutoPwd: true,
  },
  aliyun: {
    id: 'aliyun',
    label: '阿里云盘',
    shortLabel: '阿里',
    accentText: 'text-indigo-600 dark:text-indigo-400',
    accentBg: 'bg-indigo-600',
    downloadTip: '支持高速不限速在线原画预览与桌面客户端多线程下载，提取码已自动附带复制。',
    supportsAutoPwd: false,
  },
  baidu: {
    id: 'baidu',
    label: '百度网盘',
    shortLabel: '百度',
    accentText: 'text-sky-600 dark:text-sky-400',
    accentBg: 'bg-sky-600',
    downloadTip: '直达链接已自动拼接 ?pwd= 提取码，点击即可一键识别密码并转存至个人网盘。',
    supportsAutoPwd: true,
  },
  pan115: {
    id: 'pan115',
    label: '115 网盘',
    shortLabel: '115',
    accentText: 'text-cyan-700 dark:text-cyan-400',
    accentBg: 'bg-cyan-600',
    downloadTip: '115 网盘大文件与蓝光原盘资源丰富，支持离线秒传与客户端极速下载。',
    supportsAutoPwd: true,
  },
  xunlei: {
    id: 'xunlei',
    label: '迅雷云盘',
    shortLabel: '迅雷',
    accentText: 'text-blue-700 dark:text-blue-300',
    accentBg: 'bg-blue-700',
    downloadTip: '可直接调用迅雷客户端取回本地，支持边下边播与断点续传。',
    supportsAutoPwd: false,
  },
  pan123: {
    id: 'pan123',
    label: '123 云盘',
    shortLabel: '123盘',
    accentText: 'text-emerald-700 dark:text-emerald-400',
    accentBg: 'bg-emerald-600',
    downloadTip: '123 云盘支持免登录高速下载与直链分享，非常适合大体积软件与资料包。',
    supportsAutoPwd: true,
  },
  uc: {
    id: 'uc',
    label: 'UC 网盘',
    shortLabel: 'UC',
    accentText: 'text-amber-700 dark:text-amber-400',
    accentBg: 'bg-amber-600',
    downloadTip: 'UC 浏览器与 UC 网盘客户端原生支持不限速转存和在线播放。',
    supportsAutoPwd: false,
  },
  tianyi: {
    id: 'tianyi',
    label: '天翼云盘',
    shortLabel: '天翼',
    accentText: 'text-orange-700 dark:text-orange-400',
    accentBg: 'bg-orange-600',
    downloadTip: '中国电信天翼云盘，宽带直连下载速度稳定，大文件传输不限速。',
    supportsAutoPwd: false,
  },
  pikpak: {
    id: 'pikpak',
    label: 'PikPak',
    shortLabel: 'PikPak',
    accentText: 'text-violet-700 dark:text-violet-400',
    accentBg: 'bg-violet-600',
    downloadTip: '支持磁力秒离线与 WebDAV 挂载，可直接导出直链推送至 Aria2 / IDM。',
    supportsAutoPwd: false,
  },
  mobile: {
    id: 'mobile',
    label: '移动云盘',
    shortLabel: '移动',
    accentText: 'text-teal-700 dark:text-teal-400',
    accentBg: 'bg-teal-600',
    downloadTip: '中国移动云盘不限速下载，支持移动端免流量与 PC 客户端同步。',
    supportsAutoPwd: false,
  },
  lanzou: {
    id: 'lanzou',
    label: '蓝奏云',
    shortLabel: '蓝奏',
    accentText: 'text-sky-700 dark:text-sky-300',
    accentBg: 'bg-sky-700',
    downloadTip: '蓝奏云免登录直链下载，特别适合绿色软件、脚本与轻量文档。',
    supportsAutoPwd: false,
  },
  magnet: {
    id: 'magnet',
    label: '磁力 / ED2K',
    shortLabel: '磁力',
    accentText: 'text-rose-700 dark:text-rose-400',
    accentBg: 'bg-rose-600',
    downloadTip: '磁力与电驴协议链接，可直接复制至 qBittorrent、Motrix、Aria2 或迅雷客户端高速下载。',
    supportsAutoPwd: false,
  },
  github: {
    id: 'github',
    label: 'GitHub 直链',
    shortLabel: 'GitHub',
    accentText: 'text-slate-800 dark:text-slate-200',
    accentBg: 'bg-slate-800',
    downloadTip: '开源项目直链：支持一键展开 Releases 安装包直接下载，或复制 aria2c / curl 命令拉取。',
    supportsAutoPwd: false,
  },
};

export const DRIVE_ORDER: DriveType[] = [
  'quark',
  'aliyun',
  'baidu',
  'pan115',
  'xunlei',
  'pan123',
  'uc',
  'tianyi',
  'pikpak',
  'mobile',
  'lanzou',
  'magnet',
  'github',
];

export const CATEGORY_LABELS: Record<ResourceCategory, string> = {
  all: '全部类型',
  video: '影视 4K',
  software: '软件工具',
  ebook: '教程与书籍',
  anime: '动漫番剧',
  music: '无损音乐',
  other: '综合资料',
};

export const HOT_KEYWORDS = [
  '三体',
  '黑神话',
  'Python',
  '4K HDR',
  'Office',
  '纪录片',
  '考研',
  'pansou',
  'Photoshop',
  '宫崎骏',
];

export function sanitizeHref(raw: string): string {
  const trimmed = (raw || '').trim();
  if (/^(https?:\/\/|magnet:\?xt=urn:|ed2k:\/\/)/i.test(trimmed)) {
    return trimmed;
  }
  return '#';
}

export function formatRelativeTime(isoDate: string): string {
  const ts = new Date(isoDate).getTime();
  if (Number.isNaN(ts)) return '近期';
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return '刚刚';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)} 分钟前`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)} 小时前`;
  if (diffSec < 86400 * 30) return `${Math.floor(diffSec / 86400)} 天前`;
  const d = new Date(ts);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  const idx = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
  const val = bytes / 1024 ** idx;
  return `${val >= 100 ? val.toFixed(0) : val.toFixed(1)} ${units[idx]}`;
}

export function formatCopyLine(item: SearchResource): string {
  const driveName = DRIVE_META[item.drive]?.label || item.drive;
  const pwdPart = item.password ? ` 提取码: ${item.password}` : '';
  return `【${driveName}】${item.title}\n${item.openUrl}${pwdPart}`;
}

export function triggerFileDownload(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportResourcesAsTxt(items: SearchResource[]): void {
  const body = items.map(formatCopyLine).join('\n\n');
  triggerFileDownload(`pangrid-links-${Date.now()}.txt`, body, 'text/plain;charset=utf-8');
}

export function exportResourcesAsAria2(items: SearchResource[]): void {
  const lines = items.map((item) => {
    const safeName = item.title.replace(/[\\/:*?"<>|\r\n]+/g, '_').slice(0, 60);
    const comment = `# [${DRIVE_META[item.drive]?.label || item.drive}] ${item.title}${item.password ? ` (提取码: ${item.password})` : ''}`;
    if (item.drive === 'github' && item.githubMeta) {
      return `${comment}\n${item.githubMeta.archiveUrl}\n  out=${safeName}.zip`;
    }
    return `${comment}\n${item.openUrl}`;
  });
  triggerFileDownload(`pangrid-aria2-${Date.now()}.txt`, lines.join('\n\n'), 'text/plain;charset=utf-8');
}

export function exportResourcesAsCsv(items: SearchResource[]): void {
  const esc = (v: string) => `"${(v || '').replace(/"/g, '""')}"`;
  const header = ['标题', '网盘', '链接', '提取码', '体积', '来源频道', '发布时间'].join(',');
  const rows = items.map((item) =>
    [
      esc(item.title),
      esc(DRIVE_META[item.drive]?.label || item.drive),
      esc(item.openUrl),
      esc(item.password || ''),
      esc(item.sizeText || ''),
      esc(item.sourceName),
      esc(item.publishedAt),
    ].join(',')
  );
  // Prefix UTF-8 BOM for clean Excel opening
  triggerFileDownload(`pangrid-export-${Date.now()}.csv`, `\uFEFF${header}\n${rows.join('\n')}`, 'text/csv;charset=utf-8');
}

export function exportResourcesAsJson(items: SearchResource[]): void {
  triggerFileDownload(
    `pangrid-export-${Date.now()}.json`,
    JSON.stringify(items, null, 2),
    'application/json;charset=utf-8'
  );
}
