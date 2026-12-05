export type DriveType =
  | 'quark'
  | 'aliyun'
  | 'baidu'
  | 'pan115'
  | 'xunlei'
  | 'pan123'
  | 'uc'
  | 'tianyi'
  | 'pikpak'
  | 'mobile'
  | 'lanzou'
  | 'magnet'
  | 'github';

export type ResourceCategory =
  | 'all'
  | 'video'
  | 'software'
  | 'ebook'
  | 'anime'
  | 'music'
  | 'other';

export type LinkValidityStatus = 'unchecked' | 'checking' | 'valid' | 'expired' | 'needs_check';

export interface DriveMirrorLink {
  drive: DriveType;
  url: string;
  password?: string;
}

export interface SearchResource {
  id: string;
  title: string;
  description: string;
  drive: DriveType;
  url: string;
  openUrl: string;
  password?: string;
  sizeText?: string;
  category: Exclude<ResourceCategory, 'all'>;
  sourceChannel: string;
  sourceName: string;
  publishedAt: string;
  score: number;
  mirrors: DriveMirrorLink[];
  // Optional GitHub-specific metadata for direct release downloads
  githubMeta?: {
    owner: string;
    repo: string;
    stars: number;
    language: string | null;
    license: string | null;
    defaultBranch: string;
    archiveUrl: string;
  };
}

export interface ChannelInfo {
  id: string;
  name: string;
  focus: string;
  primaryDrives: DriveType[];
  enabledByDefault: boolean;
}

export interface SourceTiming {
  source: string;
  count: number;
  durationMs: number;
  ok: boolean;
}

export interface SearchResponse {
  query: string;
  total: number;
  cached: boolean;
  durationMs: number;
  driveCounts: Record<string, number>;
  sources: SourceTiming[];
  items: SearchResource[];
}

export interface LinkCheckResult {
  url: string;
  status: Exclude<LinkValidityStatus, 'unchecked' | 'checking'>;
  httpStatus?: number;
  message: string;
  checkedAt: string;
}

export interface GitHubReleaseAsset {
  name: string;
  size: number;
  downloadCount: number;
  downloadUrl: string;
  contentType: string;
}

export interface GitHubReleaseInfo {
  owner: string;
  repo: string;
  tagName: string;
  releaseName: string;
  publishedAt: string;
  htmlUrl: string;
  zipballUrl: string;
  assets: GitHubReleaseAsset[];
}

export interface AwesomeProjectInfo {
  fullName: string;
  title: string;
  tagline: string;
  architecture: string;
  highlights: string[];
  stars: number;
  language: string;
  updatedAt: string;
  url: string;
}
