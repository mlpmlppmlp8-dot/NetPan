# PanGrid 盘格 · 全网盘聚合搜索引擎与下载工作台

<p align="center">
  <strong>一次检索，并发聚合全网主流网盘资源与 GitHub Releases 直链，支持实时验链、提取码自动解析与批量下载导出。</strong>
</p>

<p align="center">
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-5.x-3178C6?style=flat-square&logo=typescript&logoColor=white" />
  <img alt="React 19" src="https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=black" />
  <img alt="Express" src="https://img.shields.io/badge/Express-4.x-000000?style=flat-square&logo=express&logoColor=white" />
  <img alt="Tailwind CSS v4" src="https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white" />
  <img alt="License" src="https://img.shields.io/badge/License-Apache_2.0-16A34A?style=flat-square" />
</p>

---

## 核心特性

- **13 类网盘与协议全覆盖**：自动识别并分类 **夸克网盘、阿里云盘、百度网盘、115 网盘、迅雷云盘、123 云盘、UC 网盘、天翼云盘、PikPak、移动云盘、蓝奏云、磁力 / ED2K** 以及 **GitHub Releases / 源码直链**。
- **PanSou 级并发检索引擎**：内置 11 个高活跃公开网盘频道 + GitHub 仓库并发工作池，单次查询约 `1~2s` 聚合数百条去重结果；内置 L1 LRU 内存 TTL 缓存，重复查询毫秒级响应。
- **一站式转存与下载工作流**：
  - 自动提取分享密码/提取码，自动拼接 `?pwd=` 直达链接，点击即可一键复制提取码并打开转存页。
  - **GitHub Releases 直链下载器**：在侧边详情面板实时拉取仓库最新发行版二进制包（`.exe` / `.dmg` / `.zip` / `.tar.gz`），支持浏览器直接下载及 `aria2c -x 16 -s 16` 命令行复制。
  - **批量下载队列与多格式导出**：支持勾选多个资源并发验证链接有效性，一键导出 **TXT 链接清单、Aria2 任务文件、CSV 表格与 JSON 数据**。
- **实时链接有效性探测**：内置服务端白名单探测接口 `/api/check-link`，自动识别 404、“分享已取消/来晚了”等失效页面。
- **丝滑桌面级交互体验**：支持 `⌘K` / `/` 全局快速聚焦、`Esc` 快捷关闭、列表/分盘双视图切换、浅色/深色双主题无缝适配、热插拔自定义公开频道并实时连通测速。

---

## 界面预览

### 1. 全网盘并发检索工作台（浅色模式）
![PanGrid 全网盘并发检索工作台](docs/screenshots/01-search-workbench.png)

### 2. 资源详情、同帖多网盘镜像与一键转存下载面板
![PanGrid 资源详情与下载侧边栏](docs/screenshots/02-inspector-drawer.png)

### 3. 深色模式与按网盘分组视图
![PanGrid 深色模式与分盘视图](docs/screenshots/03-dark-mode-grouped.png)

### 4. 自定义热插拔数据源与 GitHub 开源生态参考
![PanGrid 数据源配置与 GitHub 开源方案](docs/screenshots/04-sources-github.png)

---

## 支持的网盘与资源类型

| 平台 / 协议 | 识别域名 / 格式 | 自动拼接提取码 | 支持下载 / 导出方式 |
| :--- | :--- | :---: | :--- |
| **夸克网盘** | `pan.quark.cn/s/*` | ✅ | 直达转存 / 复制+码 / TXT / CSV |
| **阿里云盘** | `alipan.com/s/*` · `aliyundrive.com/s/*` | 复制剪贴板 | 直达转存 / 复制+码 / TXT / CSV |
| **百度网盘** | `pan.baidu.com/s/*` · `yun.baidu.com/s/*` | ✅ (`?pwd=`) | 自动填码转存 / 批量导出 |
| **115 网盘** | `115.com/s/*` · `115cdn.com/s/*` · `anxia.com/s/*` | ✅ | 直达转存 / 离线大包 |
| **迅雷云盘** | `pan.xunlei.com/s/*` | 复制剪贴板 | 客户端直达 / 批量清单 |
| **123 云盘** | `123pan.com` · `123684.com` · `123865.com` · `123912.com` | ✅ | 免登录高速直达 |
| **UC / 天翼 / 移动** | `drive.uc.cn` · `cloud.189.cn` · `caiyun.139.com` | 复制剪贴板 | 直达转存 / 批量导出 |
| **PikPak / 蓝奏云** | `mypikpak.com/s/*` · `*.lanzou*.com/*` | 复制剪贴板 | 直达下载 / Aria2 命令 |
| **磁力 / ED2K** | `magnet:?xt=urn:btih:*` · `ed2k://\|file\|*` | — | Aria2 / qBittorrent / 迅雷 |
| **GitHub 直链** | `github.com/{owner}/{repo}` | — | **Releases 安装包直链下载** / 源码 ZIP / `aria2c` |

---

## 架构概览

```text
┌───────────────────────────────────────────────────────────────────┐
│  React 19 + TypeScript + Tailwind CSS v4 (Vite SPA)               │
│  ├─ 资源检索工作台 (⌘K 聚焦 / 网盘筛选 / 分盘视图 / 双主题)       │
│  ├─ 实时发现流 (/api/latest)                                      │
│  ├─ 下载队列与收藏夹 (批量验链 / TXT · Aria2 · CSV · JSON 导出)   │
│  └─ 数据源管理 (热插拔公开频道探测 + GitHub 开源生态实时数据)     │
└───────────────────────────────┬───────────────────────────────────┘
                                │ REST API (/api/*)
┌───────────────────────────────▼───────────────────────────────────┐
│  Express Full-Stack Server (server.ts)                            │
│  ├─ Security Layer (server/security.ts)                           │
│  │   ├─ 域名白名单 SSRF 防护（仅放行主流网盘与 GitHub 官方域名）  │
│  │   ├─ 频道名 / GitHub 标识符正则校验 + URL 协议过滤             │
│  │   └─ 滑动窗口速率限制 (Rate Limiter)                           │
│  └─ Concurrent Search Engine (server/searchEngine.ts)             │
│      ├─ L1 LRU 内存缓存 (300 entries / 10min TTL)                 │
│      ├─ 多公开频道并发抓取 + Cheerio 智能行级标题与提取码解析     │
│      ├─ SHA-1 去重合并与多维度相关性评分                          │
│      ├─ GitHub Search + Releases 资产直链拉取                     │
│      └─ 实时 HTTP + 页面特征验链探测器                            │
└───────────────────────────────────────────────────────────────────┘
```

---

## 快速开始

### 1. 安装依赖

```bash
npm install
```

### 2. 配置环境变量（可选）

复制 `.env.example` 为 `.env`。不配置任何密钥即可直接运行；如需提高 GitHub API 查询速率上限（从 60 次/小时提升至 5000 次/小时），可填入个人 `GITHUB_TOKEN`：

```bash
cp .env.example .env
```

```env
PORT=3000
# 可选：提升 GitHub 搜索与 Releases 接口速率上限
GITHUB_TOKEN=""
```

### 3. 本地开发运行

```bash
npm run dev
```

访问 `http://localhost:3000` 即可使用完整前后端聚合搜索功能。

### 4. 生产构建与启动

```bash
npm run build
NODE_ENV=production npm start
```

---

## 后端 API 接口文档

| 方法 | 路径 | 说明 |
| :--- | :--- | :--- |
| `GET` | `/api/search?q=<关键词>&channels=<id1,id2>&github=1&refresh=0` | 多频道 + GitHub 并发聚合搜索，返回去重排序结果与各网盘统计 |
| `GET` | `/api/latest?refresh=0` | 拉取当前活跃公开频道的最新网盘分享流 |
| `GET` | `/api/channels` | 获取默认内置的高活跃网盘频道列表 |
| `GET` | `/api/channels/test?id=<channel>` | 连通性测试自定义公开频道并返回解析耗时与样本条数 |
| `POST` | `/api/check-link` | Body: `{ "url": "..." }`，探测主流网盘分享链接是否仍有效 |
| `GET` | `/api/github/releases?owner=<o>&repo=<r>` | 获取指定 GitHub 仓库最新 Release 可直接下载的二进制资产列表 |
| `GET` | `/api/github/awesome` | 获取网盘搜索与挂载领域高星开源参考项目实时信息 |

---

## 调研与参考的 GitHub 顶级开源方案

PanGrid 的架构设计参考并致敬了以下优秀的 GitHub 开源生态项目：

1. **[fish2018/pansou](https://github.com/fish2018/pansou)** — 高性能 Go 网盘搜索 API 服务，采用并发工作池、插件化扩展、多网盘识别与二级缓存，支持 Docker 一键部署。
2. **[unilei/aipan-netdisk-search](https://github.com/unilei/aipan-netdisk-search)** — 现代 Vue/Nuxt 全栈网盘资源聚合搜索与导航平台，支持在线播放与挂载源集成。
3. **[huanyu-a/panseek](https://github.com/huanyu-a/panseek)** — 基于 Nuxt 4 + Cloudflare Workers 的轻量级边缘聚合搜索方案。
4. **[OpenListTeam/OpenList](https://github.com/OpenListTeam/OpenList)** — 支持将阿里、夸克、百度、115、123 等网盘统一挂载为 WebDAV 并直链推送 Aria2 下载的利器。

---

## 安全与免责声明

- **安全保障**：服务端验链接口严格限定在主流网盘与 GitHub 官方域名白名单内，拒绝内网与回环地址访问；所有外部链接在渲染前均经过协议校验，杜绝不安全脚本协议；敏感凭据（如可选的 `GITHUB_TOKEN`）仅在服务端环境变量读取。
- **免责声明**：本项目仅用于技术学习与公开分享索引聚合演示，不存储、不缓存、不分发任何第三方网盘文件。请严格遵守所在地区法律法规及版权协议，切勿用于任何商业或侵权用途。
