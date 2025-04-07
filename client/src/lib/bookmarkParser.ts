import { Tag, Bookmark, ParseResult } from "@/types";

// Function to convert the parse result tags object to an array of Tag objects
export function tagsObjectToArray(tags: Record<string, number>): Tag[] {
  return Object.entries(tags).map(([name, count]) => ({ name, count }));
}

// Calculate font size for tag based on its frequency
export function calculateTagFontSize(
  count: number,
  minCount: number,
  maxCount: number,
  minFontSize = 12,
  maxFontSize = 24
): number {
  // If there's only one unique count, return the average font size
  if (minCount === maxCount) {
    return (minFontSize + maxFontSize) / 2;
  }
  
  // Calculate size proportionally
  const sizeRatio = (count - minCount) / (maxCount - minCount);
  return minFontSize + sizeRatio * (maxFontSize - minFontSize);
}

// Extract domain from URL
export function extractDomain(url: string): string {
  try {
    const urlObj = new URL(url);
    return urlObj.hostname;
  } catch (e) {
    // If URL parsing fails, return empty string
    return "";
  }
}

// Format timestamp to readable date
export function formatDate(timestamp: number | undefined | null): string {
  if (!timestamp) return "";
  
  const date = new Date(timestamp * 1000);
  const now = new Date();
  const diffInMilliseconds = now.getTime() - date.getTime();
  const diffInDays = diffInMilliseconds / (1000 * 60 * 60 * 24);
  
  if (diffInDays < 1) {
    return "Today";
  } else if (diffInDays < 2) {
    return "Yesterday";
  } else if (diffInDays < 7) {
    return `${Math.floor(diffInDays)} days ago`;
  } else if (diffInDays < 30) {
    return `${Math.floor(diffInDays / 7)} weeks ago`;
  } else if (diffInDays < 365) {
    return `${Math.floor(diffInDays / 30)} months ago`;
  } else {
    return `${Math.floor(diffInDays / 365)} years ago`;
  }
}

// Filter bookmarks by selected tags (AND logic)
export function filterBookmarksByTags(bookmarks: Bookmark[], selectedTags: string[]): Bookmark[] {
  if (selectedTags.length === 0) {
    return bookmarks;
  }
  
  return bookmarks.filter(bookmark => 
    selectedTags.every(tag => bookmark.tags.includes(tag))
  );
}

// Get related tags (tags that co-occur with selected tags)
export function getRelatedTags(
  bookmarks: Bookmark[],
  selectedTags: string[]
): Record<string, number> {
  // First filter bookmarks by selected tags
  const filteredBookmarks = filterBookmarksByTags(bookmarks, selectedTags);
  
  // Then count occurrences of each tag in filtered bookmarks
  const tagCounts: Record<string, number> = {};
  
  filteredBookmarks.forEach(bookmark => {
    bookmark.tags.forEach(tag => {
      tagCounts[tag] = (tagCounts[tag] || 0) + 1;
    });
  });
  
  return tagCounts;
}

// Search bookmarks by query string
export function searchBookmarks(bookmarks: Bookmark[], query: string): Bookmark[] {
  if (!query.trim()) {
    return bookmarks;
  }
  
  const searchTerms = query.toLowerCase().trim().split(/\s+/);
  
  return bookmarks.filter(bookmark => {
    const textToSearch = [
      bookmark.title,
      bookmark.url,
      bookmark.domain,
      bookmark.description,
      ...bookmark.tags
    ].join(' ').toLowerCase();
    
    return searchTerms.every(term => textToSearch.includes(term));
  });
}
