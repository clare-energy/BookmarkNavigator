// Background script for Bookmark Tag Explorer extension

// Global state to store processed bookmarks and tags
let processedBookmarks = [];
let processedTags = {};

// Process a bookmark and extract tags
function processBookmark(bookmark) {
  // Skip folders and separators
  if (!bookmark.url) return null;
  
  // Extract potential tags from bookmark title or description
  // Firefox doesn't have a native tagging system in the API, so we need to
  // look for tags in the title format: "Title [tag1, tag2, tag3]" or similar patterns
  
  let title = bookmark.title;
  let tags = [];
  let description = "";
  
  // Check if we have Firefox tag info using TAGS attribute
  // Firefox sometimes stores tags in the TAGS attribute, check if it exists
  if (bookmark.tags && Array.isArray(bookmark.tags)) {
    tags = [...bookmark.tags]; // Use native tags if available
  }
  
  // Look for Firefox tags in the URL's keyword fragment
  // Some bookmark systems encode tags in the URL
  try {
    const url = new URL(bookmark.url);
    const urlParams = new URLSearchParams(url.hash.substring(1));
    if (urlParams.has('tags')) {
      const urlTags = urlParams.get('tags').split(',').map(tag => tag.trim());
      tags.push(...urlTags);
    }
  } catch (e) {
    // Skip URL parsing if invalid
  }
  
  // Better pattern to extract tags from title
  // Looking for formats like "[tag1, tag2]" or "#tag1 #tag2" or "(tag1, tag2)"
  
  // 1. Check for bracketed tag lists
  // This looks for tags enclosed in [] or () at the end of the title 
  // or separated by a delimiter like | or -
  const bracketPattern = /\s*[\|\-]\s*\[(.*?)\]$|\s*[\|\-]\s*\((.*?)\)$|\[(.*?)\]$|\((.*?)\)$/;
  const bracketMatch = title.match(bracketPattern);
  
  if (bracketMatch) {
    // Find the first non-null capturing group
    const tagPart = bracketMatch[1] || bracketMatch[2] || bracketMatch[3] || bracketMatch[4];
    if (tagPart) {
      // Split by commas or spaces
      const bracketTags = tagPart.split(/,\s*/).map(tag => tag.trim()).filter(tag => {
        // Validate tag - exclude entries that are too long or have special chars
        return tag && tag.length > 0 && tag.length < 30 && !/[^\w\s\-]/.test(tag);
      });
      
      tags.push(...bracketTags);
      
      // Clean the title by removing the tag part
      title = title.replace(bracketMatch[0], '').trim();
    }
  }
  
  // 2. Check for hashtags (more strict pattern to avoid false positives)
  // This requires hashtags to be space-delimited to avoid capturing things like
  // "Product#123" as a tag
  const hashtagPattern = /(\s|^)#(\w{2,20})(\s|$)/g;
  let hashtagMatch;
  let cleanTitle = title;
  
  while ((hashtagMatch = hashtagPattern.exec(title)) !== null) {
    // Add the hashtag as a tag (without the # symbol)
    const tag = hashtagMatch[2];
    if (tag && !tags.includes(tag) && tag.length >= 2 && tag.length <= 20) {
      tags.push(tag);
    }
    
    // Remove the hashtag from the title (preserving spaces)
    cleanTitle = cleanTitle.replace(hashtagMatch[0], hashtagMatch[1] + hashtagMatch[3]).trim();
  }
  
  // 3. Look for tags from Firefox tag system (sometimes in title with "tags:" prefix)
  const tagPrefixPattern = /\s*\bTags?:\s*([^,;:]+(?:,\s*[^,;:]+)*)/i;
  const tagPrefixMatch = title.match(tagPrefixPattern);
  
  if (tagPrefixMatch && tagPrefixMatch[1]) {
    const prefixTags = tagPrefixMatch[1].split(',').map(tag => tag.trim())
      .filter(tag => tag && tag.length > 0 && tag.length < 30);
    
    tags.push(...prefixTags);
    cleanTitle = cleanTitle.replace(tagPrefixMatch[0], '').trim();
  }
  
  // Remove duplicates and normalize tags
  tags = [...new Set(tags.map(tag => tag.trim()))];
  
  // Filter out tags that are likely not real tags (too long, contain too many spaces)
  tags = tags.filter(tag => {
    if (!tag || tag.length === 0) return false;
    if (tag.length > 30) return false; // Too long to be a tag
    if (tag.split(' ').length > 4) return false; // Too many words to be a tag
    if (/^\d+$/.test(tag)) return false; // Just numbers
    return true;
  });
  
  title = cleanTitle.trim();
  
  // Get timestamp for "add date" and "last modified"
  const addDate = bookmark.dateAdded ? Math.floor(bookmark.dateAdded / 1000) : null;
  const lastModified = bookmark.lastModified ? Math.floor(bookmark.lastModified / 1000) : null;
  
  // Extract domain from URL
  let domain = "";
  try {
    domain = new URL(bookmark.url).hostname;
  } catch (e) {
    console.error("Error parsing URL: ", bookmark.url, e);
  }
  
  // Return processed bookmark
  return {
    id: bookmark.id,
    title: title,
    url: bookmark.url,
    tags: tags,
    addDate: addDate,
    lastModified: lastModified,
    domain: domain,
    description: description
  };
}

// Process all bookmarks recursively
function processBookmarksTree(bookmarkItems) {
  const results = [];
  const tags = {};
  
  function traverse(items) {
    for (const item of items) {
      // If it's a folder, process its children
      if (item.children) {
        traverse(item.children);
      } 
      // Otherwise, process the bookmark
      else if (item.url) {
        const processedBookmark = processBookmark(item);
        if (processedBookmark) {
          results.push(processedBookmark);
          
          // Count tags
          processedBookmark.tags.forEach(tag => {
            tags[tag] = (tags[tag] || 0) + 1;
          });
        }
      }
    }
  }
  
  traverse(bookmarkItems);
  
  return {
    bookmarks: results,
    tags: tags
  };
}

// Fetch and process all bookmarks
function fetchAndProcessBookmarks() {
  return browser.bookmarks.getTree().then(bookmarkItems => {
    const result = processBookmarksTree(bookmarkItems);
    
    // Store the processed results
    processedBookmarks = result.bookmarks;
    processedTags = result.tags;
    
    // Calculate statistics
    const totalBookmarks = processedBookmarks.length;
    const totalTags = Object.values(processedTags).reduce((sum, count) => sum + count, 0);
    const uniqueTags = Object.keys(processedTags).length;
    
    return {
      stats: {
        totalBookmarks,
        totalTags,
        uniqueTags
      },
      bookmarks: processedBookmarks,
      tags: processedTags
    };
  });
}

// Listen for messages from popup/sidebar
browser.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === "getBookmarks") {
    // Return already processed bookmarks if available
    if (processedBookmarks.length > 0) {
      return Promise.resolve({
        stats: {
          totalBookmarks: processedBookmarks.length,
          totalTags: Object.values(processedTags).reduce((sum, count) => sum + count, 0),
          uniqueTags: Object.keys(processedTags).length
        },
        bookmarks: processedBookmarks,
        tags: processedTags
      });
    }
    
    // Otherwise, fetch and process bookmarks
    return fetchAndProcessBookmarks();
  }
  
  if (message.action === "refreshBookmarks") {
    // Force refresh bookmarks
    return fetchAndProcessBookmarks();
  }
});

// Initialize when the extension is installed or Firefox is started
browser.runtime.onInstalled.addListener(() => {
  console.log("Bookmark Tag Explorer extension installed");
  fetchAndProcessBookmarks().then(result => {
    console.log(`Processed ${result.stats.totalBookmarks} bookmarks with ${result.stats.uniqueTags} unique tags`);
  });
});

// Refresh bookmarks when they are updated
browser.bookmarks.onCreated.addListener(() => fetchAndProcessBookmarks());
browser.bookmarks.onRemoved.addListener(() => fetchAndProcessBookmarks());
browser.bookmarks.onChanged.addListener(() => fetchAndProcessBookmarks());
browser.bookmarks.onMoved.addListener(() => fetchAndProcessBookmarks());