import { 
  bookmarks, 
  tagStats, 
  type Bookmark, 
  type TagStat, 
  type InsertBookmark, 
  type InsertTagStats,
  type ParseResult
} from "@shared/schema";

export interface IStorage {
  // Bookmark operations
  getAllBookmarks(): Promise<Bookmark[]>;
  getBookmarksByTags(tags: string[]): Promise<Bookmark[]>;
  insertBookmarks(bookmarks: InsertBookmark[]): Promise<Bookmark[]>;
  clearBookmarks(): Promise<void>;
  
  // Tag operations
  getAllTags(): Promise<TagStat[]>;
  getTagsByBookmarks(bookmarkIds: number[]): Promise<TagStat[]>;
  insertTagStats(tagStats: InsertTagStats[]): Promise<TagStat[]>;
  clearTags(): Promise<void>;
  
  // Parse result operations
  saveParseResult(result: ParseResult): Promise<void>;
  getLatestParseResult(): Promise<ParseResult | null>;
}

export class MemStorage implements IStorage {
  private bookmarks: Map<number, Bookmark>;
  private tags: Map<number, TagStat>;
  private parseResult: ParseResult | null;
  private currentBookmarkId: number;
  private currentTagId: number;

  constructor() {
    this.bookmarks = new Map();
    this.tags = new Map();
    this.parseResult = null;
    this.currentBookmarkId = 1;
    this.currentTagId = 1;
  }

  async getAllBookmarks(): Promise<Bookmark[]> {
    return Array.from(this.bookmarks.values());
  }

  async getBookmarksByTags(tags: string[]): Promise<Bookmark[]> {
    if (tags.length === 0) {
      return Array.from(this.bookmarks.values());
    }
    
    return Array.from(this.bookmarks.values()).filter(bookmark => 
      tags.every(tag => bookmark.tags.includes(tag))
    );
  }

  async insertBookmarks(newBookmarks: InsertBookmark[]): Promise<Bookmark[]> {
    const inserted: Bookmark[] = [];
    
    for (const bookmarkData of newBookmarks) {
      const id = this.currentBookmarkId++;
      const bookmark: Bookmark = { ...bookmarkData, id };
      this.bookmarks.set(id, bookmark);
      inserted.push(bookmark);
    }
    
    return inserted;
  }

  async clearBookmarks(): Promise<void> {
    this.bookmarks.clear();
    this.currentBookmarkId = 1;
  }

  async getAllTags(): Promise<TagStat[]> {
    return Array.from(this.tags.values());
  }

  async getTagsByBookmarks(bookmarkIds: number[]): Promise<TagStat[]> {
    // Get all bookmarks with the given IDs
    const filteredBookmarks = Array.from(this.bookmarks.values())
      .filter(bookmark => bookmarkIds.includes(bookmark.id));
    
    // Extract all unique tags from these bookmarks
    const uniqueTags = new Set<string>();
    filteredBookmarks.forEach(bookmark => {
      bookmark.tags.forEach(tag => uniqueTags.add(tag));
    });
    
    // Return tag stats for these unique tags
    return Array.from(this.tags.values())
      .filter(tagStat => uniqueTags.has(tagStat.tag));
  }

  async insertTagStats(newTagStats: InsertTagStats[]): Promise<TagStat[]> {
    const inserted: TagStat[] = [];
    
    for (const tagData of newTagStats) {
      const id = this.currentTagId++;
      const tag: TagStat = { ...tagData, id };
      this.tags.set(id, tag);
      inserted.push(tag);
    }
    
    return inserted;
  }

  async clearTags(): Promise<void> {
    this.tags.clear();
    this.currentTagId = 1;
  }

  async saveParseResult(result: ParseResult): Promise<void> {
    this.parseResult = result;
    
    // Clear existing data
    await this.clearBookmarks();
    await this.clearTags();
    
    // Insert new bookmarks
    const bookmarksToInsert: InsertBookmark[] = result.bookmarks.map(bookmark => ({
      title: bookmark.title,
      url: bookmark.url,
      tags: bookmark.tags,
      addDate: bookmark.addDate ? new Date(bookmark.addDate * 1000) : null,
      lastModified: bookmark.lastModified ? new Date(bookmark.lastModified * 1000) : null,
      domain: bookmark.domain || '',
      description: bookmark.description || '',
    }));
    
    await this.insertBookmarks(bookmarksToInsert);
    
    // Insert tag stats
    const tagStatsToInsert: InsertTagStats[] = Object.entries(result.tags).map(
      ([tag, count]) => ({ tag, count })
    );
    
    await this.insertTagStats(tagStatsToInsert);
  }

  async getLatestParseResult(): Promise<ParseResult | null> {
    return this.parseResult;
  }
}

export const storage = new MemStorage();
