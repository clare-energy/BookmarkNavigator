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
  
  // 1. Check if we have Firefox tag info in the bookmark object's TAGS attribute (case insensitive)
  // This is similar to how the web app extracts tags from the HTML file's TAGS attribute
  const getTagsAttr = () => {
    // Check all variations of the "tags" attribute in the bookmark
    const attrs = ['tags', 'TAGS', 'Tags'];
    for (const attr of attrs) {
      if (bookmark[attr]) {
        return bookmark[attr];
      }
    }
    return null;
  };
  
  const tagsAttr = getTagsAttr();
  if (tagsAttr) {
    // Handle both string and array formats
    if (typeof tagsAttr === 'string') {
      const attrTags = tagsAttr.split(',').map(tag => tag.trim()).filter(tag => tag.length > 0);
      tags.push(...attrTags);
    } else if (Array.isArray(tagsAttr)) {
      tags.push(...tagsAttr); // Use native tags if available
    }
  }
  
  // 2. Look for tags in the URL's keyword fragment
  // Some bookmark systems encode tags in the URL (e.g., Pinboard, Delicious)
  try {
    const url = new URL(bookmark.url);
    // Check for #tags=tag1,tag2 format
    const urlParams = new URLSearchParams(url.hash.substring(1));
    if (urlParams.has('tags')) {
      const urlTags = urlParams.get('tags').split(',').map(tag => tag.trim());
      tags.push(...urlTags);
    }
    
    // Also check query parameters for tags (e.g., ?tags=tag1,tag2)
    const queryParams = new URLSearchParams(url.search);
    if (queryParams.has('tags')) {
      const queryTags = queryParams.get('tags').split(',').map(tag => tag.trim());
      tags.push(...queryTags);
    }
  } catch (e) {
    // Skip URL parsing if invalid
  }
  
  // 3. Check for bracketed tag lists in title
  // This looks for tags enclosed in [] or () anywhere in the title, not just at the end
  // Format examples: "Title [tag1, tag2]" or "Title (tag1, tag2)" or "Title | [tag1, tag2]"
  const bracketPatterns = [
    /\[(.*?)\]/g,               // [tag1, tag2]
    /\((.*?)\)/g,               // (tag1, tag2)
    /\|\s*\[(.*?)\]/g,          // | [tag1, tag2]
    /\|\s*\((.*?)\)/g,          // | (tag1, tag2)
    /-\s*\[(.*?)\]/g,           // - [tag1, tag2]
    /-\s*\((.*?)\)/g            // - (tag1, tag2)
  ];
  
  let cleanTitle = title;
  for (const pattern of bracketPatterns) {
    let match;
    // Reset the regex lastIndex to start from the beginning each time
    pattern.lastIndex = 0;
    
    while ((match = pattern.exec(title)) !== null) {
      if (match[1]) {
        // Split by commas and/or spaces
        const bracketTags = match[1].split(/,\s*|;\s*/).map(tag => tag.trim()).filter(tag => tag.length > 0);
        tags.push(...bracketTags);
        
        // Clean the title by removing the tag part
        cleanTitle = cleanTitle.replace(match[0], ' ').trim();
      }
    }
  }
  
  // 4. Check for hashtags in title
  // More permissive pattern to capture various hashtag formats
  const hashtagPattern = /(^|\s)#([a-zA-Z0-9_\-]+)(\s|$|[,.;:!?])/g;
  let hashtagMatch;
  
  // Reset cleanTitle to the current state
  title = cleanTitle;
  while ((hashtagMatch = hashtagPattern.exec(title)) !== null) {
    // Add the hashtag as a tag (without the # symbol)
    const tag = hashtagMatch[2];
    if (tag && !tags.includes(tag)) {
      tags.push(tag);
    }
    
    // Replace the hashtag with just a space to avoid affecting other matches
    cleanTitle = cleanTitle.replace(hashtagMatch[0], hashtagMatch[1] + ' ' + hashtagMatch[3]).trim();
  }
  
  // 5. Look for tags from "tags:" or "tag:" prefix anywhere in the title
  // Format examples: "Title | Tags: tag1, tag2" or "Tags: tag1, tag2 | Title" 
  const tagPrefixPatterns = [
    /\bTags?:\s*([^|]+)(?:\||$)/i,  // Tags: tag1, tag2 | or Tags: tag1, tag2
    /\|\s*Tags?:\s*([^|]+)(?:\||$)/i // | Tags: tag1, tag2 | or | Tags: tag1, tag2
  ];
  
  for (const pattern of tagPrefixPatterns) {
    const tagPrefixMatch = cleanTitle.match(pattern);
    if (tagPrefixMatch && tagPrefixMatch[1]) {
      // Split by commas, semicolons, or other common separators
      const prefixTags = tagPrefixMatch[1].split(/[,;]\s*/).map(tag => tag.trim()).filter(tag => tag.length > 0);
      tags.push(...prefixTags);
      
      // Remove the tag section from the title
      cleanTitle = cleanTitle.replace(tagPrefixMatch[0], ' ').trim();
    }
  }
  
  // 6. Try to extract keyword-like segments (less strict matching)
  // This can help identify tags in bookmark titles that don't follow standard patterns
  // For example, "Web Development JavaScript React" might extract these as tags
  if (tags.length === 0 && cleanTitle.split(/\s+/).length <= 6) {
    // If we haven't found any tags yet and the title is relatively short,
    // treat individual words as potential tags (for keyword-style bookmarks)
    const potentialTags = cleanTitle.split(/\s+/).filter(word => {
      // Only consider words that look like keywords (exclude common stop words)
      return word.length >= 3 && 
             word.length <= 20 && 
             !/^(the|and|or|in|on|at|to|a|an|for|with|by|about|from|of)$/i.test(word);
    });
    
    // Only use this approach if we have 1-5 potential tags
    if (potentialTags.length > 0 && potentialTags.length <= 5) {
      tags.push(...potentialTags);
    }
  }
  
  // Remove duplicates and normalize tags
  tags = [...new Set(tags.map(tag => tag.trim()))];
  
  // Apply less restrictive tag filtering to match the web app behavior
  tags = tags.filter(tag => {
    if (!tag || tag.length === 0) return false;
    if (tag.length > 40) return false; // Slightly more permissive length limit
    if (tag.split(' ').length > 6) return false; // Allow longer phrases to match web app
    // Allow more special characters - only exclude obvious non-tag content
    if (/^[\d-_]+$/.test(tag)) return false; // Just numbers and separators
    // Exclude very common words that are unlikely to be tags
    if (/^(the|and|or|with|for)$/i.test(tag)) return false;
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