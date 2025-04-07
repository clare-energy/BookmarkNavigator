import { pgTable, text, serial, integer, jsonb, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Bookmark table schema
export const bookmarks = pgTable("bookmarks", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  url: text("url").notNull(),
  tags: text("tags").array().notNull(),
  addDate: timestamp("add_date"),
  lastModified: timestamp("last_modified"),
  domain: text("domain"),
  description: text("description"),
});

// Tag statistics
export const tagStats = pgTable("tag_stats", {
  id: serial("id").primaryKey(),
  tag: text("tag").notNull().unique(),
  count: integer("count").notNull().default(0),
});

// Insert schemas
export const insertBookmarkSchema = createInsertSchema(bookmarks);
export const insertTagStatsSchema = createInsertSchema(tagStats);

// Define types for parsed bookmarks file
export const bookmarksFileStatsSchema = z.object({
  totalBookmarks: z.number(),
  totalTags: z.number(),
  uniqueTags: z.number(),
});

export const tagSchema = z.object({
  name: z.string(),
  count: z.number(),
});

export const bookmarkSchema = z.object({
  id: z.number().optional(),
  title: z.string(),
  url: z.string(),
  tags: z.array(z.string()),
  addDate: z.number().nullable().optional(),
  lastModified: z.number().nullable().optional(),
  domain: z.string().optional(),
  description: z.string().optional(),
});

export const parseResultSchema = z.object({
  stats: bookmarksFileStatsSchema,
  bookmarks: z.array(bookmarkSchema),
  tags: z.record(z.string(), z.number()),
});

// Types
export type InsertBookmark = z.infer<typeof insertBookmarkSchema>;
export type InsertTagStats = z.infer<typeof insertTagStatsSchema>;
export type Bookmark = typeof bookmarks.$inferSelect;
export type TagStat = typeof tagStats.$inferSelect;
export type BookmarksFileStats = z.infer<typeof bookmarksFileStatsSchema>;
export type Tag = z.infer<typeof tagSchema>;
export type ParseResult = z.infer<typeof parseResultSchema>;
