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
  
  // Pattern to extract tags from title: "Title [tag1, tag2]" or "Title (tag1, tag2)"
  const tagPattern1 = /\[(.*?)\]|\((.*?)\)/;
  const tagMatch = title.match(tagPattern1);
  
  if (tagMatch) {
    // Extract the tag part and split it
    const tagPart = tagMatch[1] || tagMatch[2];
    tags = tagPart.split(/,\s*/).map(tag => tag.trim()).filter(tag => tag);
    
    // Clean the title by removing the tag part
    title = title.replace(tagPattern1, '').trim();
  }
  
  // Alternative format: "Title #tag1 #tag2 #tag3"
  const hashtagPattern = /#(\w+)/g;
  let hashtagMatch;
  let cleanTitle = title;
  
  while ((hashtagMatch = hashtagPattern.exec(title)) !== null) {
    // Add the hashtag as a tag (without the # symbol)
    if (!tags.includes(hashtagMatch[1])) {
      tags.push(hashtagMatch[1]);
    }
    
    // Remove the hashtag from the title
    cleanTitle = cleanTitle.replace(hashtagMatch[0], '');
  }
  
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