import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { parseResultSchema } from "@shared/schema";
import multer from "multer";
import * as cheerio from "cheerio";
import { URL } from "url";

// Set up multer for file upload
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024, // Limit file size to 10MB
  },
});

export async function registerRoutes(app: Express): Promise<Server> {
  // Get all bookmarks
  app.get("/api/bookmarks", async (req, res) => {
    try {
      const bookmarks = await storage.getAllBookmarks();
      res.json(bookmarks);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch bookmarks", error: (error as Error).message });
    }
  });

  // Get bookmarks filtered by tags
  app.get("/api/bookmarks/filter", async (req, res) => {
    try {
      const tags = req.query.tags 
        ? Array.isArray(req.query.tags) 
          ? req.query.tags as string[] 
          : [req.query.tags as string]
        : [];
      
      const bookmarks = await storage.getBookmarksByTags(tags);
      res.json(bookmarks);
    } catch (error) {
      res.status(500).json({ message: "Failed to filter bookmarks", error: (error as Error).message });
    }
  });

  // Get all tags
  app.get("/api/tags", async (req, res) => {
    try {
      const tags = await storage.getAllTags();
      res.json(tags);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch tags", error: (error as Error).message });
    }
  });

  // Get latest parse result
  app.get("/api/parse-result", async (req, res) => {
    try {
      const result = await storage.getLatestParseResult();
      if (!result) {
        return res.status(404).json({ message: "No parse result found" });
      }
      res.json(result);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch parse result", error: (error as Error).message });
    }
  });

  // Upload and parse bookmarks.html file
  app.post("/api/upload", upload.single("bookmarksFile"), async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: "No file uploaded" });
      }
      
      if (req.file.mimetype !== "text/html" && !req.file.originalname.endsWith(".html")) {
        return res.status(400).json({ message: "File must be HTML format" });
      }
      
      // Parse the HTML content
      const htmlContent = req.file.buffer.toString("utf-8");
      const parseResult = parseBookmarksFile(htmlContent);
      
      // Validate parse result
      const validatedResult = parseResultSchema.parse(parseResult);
      
      // Save the parse result
      await storage.saveParseResult(validatedResult);
      
      res.json(validatedResult);
    } catch (error) {
      res.status(500).json({ 
        message: "Failed to parse bookmarks file", 
        error: (error as Error).message 
      });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}

function parseBookmarksFile(htmlContent: string) {
  const $ = cheerio.load(htmlContent);
  const bookmarks: any[] = [];
  const tags: Record<string, number> = {};
  let totalBookmarks = 0;
  let totalTags = 0;

  // Function to extract and process tags from bookmark elements
  function processBookmark(element: cheerio.Element) {
    const $element = $(element);
    const title = $element.text().trim();
    const url = $element.attr("href") || "";
    
    if (!url || url.startsWith("place:")) {
      return null; // Skip folder entries or invalid bookmarks
    }
    
    // Extract the domain from the URL
    let domain = "";
    try {
      const urlObj = new URL(url);
      domain = urlObj.hostname;
    } catch (e) {
      // Invalid URL, just leave domain as empty string
    }
    
    // Parse the tags from the tags attribute
    const tagsAttr = $element.attr("tags") || "";
    const bookmarkTags = tagsAttr
      .split(",")
      .map(tag => tag.trim())
      .filter(tag => tag.length > 0);
    
    // Update tag counts
    bookmarkTags.forEach(tag => {
      tags[tag] = (tags[tag] || 0) + 1;
      totalTags++;
    });
    
    // Extract additional metadata
    const addDate = $element.attr("add_date") 
      ? parseInt($element.attr("add_date") || "0", 10) 
      : null;
      
    const lastModified = $element.attr("last_modified") 
      ? parseInt($element.attr("last_modified") || "0", 10) 
      : null;
    
    totalBookmarks++;
    
    return {
      title,
      url,
      tags: bookmarkTags,
      addDate,
      lastModified,
      domain,
      description: "",
    };
  }

  // Find all anchor tags (bookmarks)
  $("a").each((_, element) => {
    const bookmark = processBookmark(element);
    if (bookmark) {
      bookmarks.push(bookmark);
    }
  });

  return {
    stats: {
      totalBookmarks,
      totalTags,
      uniqueTags: Object.keys(tags).length,
    },
    bookmarks,
    tags,
  };
}
