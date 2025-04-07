export interface Bookmark {
  id?: number;
  title: string;
  url: string;
  tags: string[];
  addDate?: number | null;
  lastModified?: number | null;
  domain?: string;
  description?: string;
}

export interface Tag {
  name: string;
  count: number;
}

export interface BookmarksFileStats {
  totalBookmarks: number;
  totalTags: number;
  uniqueTags: number;
}

export interface ParseResult {
  stats: BookmarksFileStats;
  bookmarks: Bookmark[];
  tags: Record<string, number>;
}

export interface TagCloudOptions {
  minFontSize: number;
  maxFontSize: number;
  fontSizeScale: number;
}

// "all" or a specific year as string (e.g., "2022")
export type YearFilterOption = "all" | string;

export interface YearCount {
  year: number;
  count: number;
}
