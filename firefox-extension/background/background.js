// Background script for Bookmark Tag Explorer extension

// Global state to store processed bookmarks and tags
let processedBookmarks = [];
let processedTags = {};

// Process a bookmark and extract tags
function processBookmark(bookmark) {
  // Skip folders and separators
  if (!bookmark.url) return null;
  
  // Create debug data to track tag sources
  const debugData = {
    title: bookmark.title,
    url: bookmark.url,
    tagSources: {
      attributeTags: [],
      urlTags: [],
      bracketTags: [],
      hashtagTags: [],
      prefixTags: [],
      keywordTags: []
    },
    tagsBeforeFiltering: [],
    tagsAfterFiltering: []
  };
  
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
      debugData.tagSources.attributeTags.push(...attrTags);
      tags.push(...attrTags);
      console.debug(`[TAG-DEBUG] Found ${attrTags.length} tags in TAGS attribute of bookmark: "${bookmark.title}"`);
    } else if (Array.isArray(tagsAttr)) {
      debugData.tagSources.attributeTags.push(...tagsAttr);
      tags.push(...tagsAttr); // Use native tags if available
      console.debug(`[TAG-DEBUG] Found ${tagsAttr.length} tags in TAGS array of bookmark: "${bookmark.title}"`);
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
      debugData.tagSources.urlTags.push(...urlTags);
      tags.push(...urlTags);
      console.debug(`[TAG-DEBUG] Found ${urlTags.length} tags in URL hash of: "${bookmark.url}"`);
    }
    
    // Also check query parameters for tags (e.g., ?tags=tag1,tag2)
    const queryParams = new URLSearchParams(url.search);
    if (queryParams.has('tags')) {
      const queryTags = queryParams.get('tags').split(',').map(tag => tag.trim());
      debugData.tagSources.urlTags.push(...queryTags);
      tags.push(...queryTags);
      console.debug(`[TAG-DEBUG] Found ${queryTags.length} tags in URL query params of: "${bookmark.url}"`);
    }
  } catch (e) {
    // Skip URL parsing if invalid
  }
  
  // 3. Check for bracketed tag lists in title
  // Only look for tag-indicating patterns, not all brackets
  // Format examples: "Title [tag1, tag2]" or "Title | Tags: (tag1, tag2)"
  const bracketPatterns = [
    // Be more selective about bracket patterns
    { pattern: /\[tags?:?\s*(.*?)\]/gi, name: "[tags: ...]" },      // [tags: tag1, tag2]
    { pattern: /\|\s*\[(.*?)\]$/g, name: "| [tag] at end" },        // | [tag1, tag2] at end of title
    { pattern: /\[(.*?)\]$/g, name: "[tag] at end" },               // [tag1, tag2] at end of title
    { pattern: /\|\s*\((.*?)\)$/g, name: "| (tag) at end" },        // | (tag1, tag2) at end of title
    { pattern: /\((.*?)\)$/g, name: "(tag) at end" },               // (tag1, tag2) at end of title
  ];
  
  let cleanTitle = title;
  let totalBracketTags = 0;
  
  bracketPatterns.forEach(({ pattern, name }) => {
    let match;
    // Reset the regex lastIndex to start from the beginning each time
    pattern.lastIndex = 0;
    let foundTagsForPattern = [];
    
    while ((match = pattern.exec(title)) !== null) {
      if (match[1]) {
        // Split by commas and/or spaces
        const bracketTags = match[1].split(/,\s*|;\s*/).map(tag => tag.trim()).filter(tag => tag.length > 0);
        foundTagsForPattern.push(...bracketTags);
        debugData.tagSources.bracketTags.push(...bracketTags);
        tags.push(...bracketTags);
        
        // Clean the title by removing the tag part
        cleanTitle = cleanTitle.replace(match[0], ' ').trim();
      }
    }
    
    if (foundTagsForPattern.length > 0) {
      totalBracketTags += foundTagsForPattern.length;
      console.debug(`[TAG-DEBUG] Found ${foundTagsForPattern.length} tags using ${name} pattern in: "${bookmark.title}"`);
      console.debug(`[TAG-DEBUG] Pattern ${name} tags: ${foundTagsForPattern.join(', ')}`);
    }
  });
  
  if (totalBracketTags > 0) {
    console.debug(`[TAG-DEBUG] Total bracket tags found: ${totalBracketTags}`);
  }
  
  // 4. Check for hashtags in title
  // More permissive pattern to capture various hashtag formats
  const hashtagPattern = /(^|\s)#([a-zA-Z0-9_\-]+)(\s|$|[,.;:!?])/g;
  let hashtagMatch;
  let hashtagCount = 0;
  
  // Reset cleanTitle to the current state
  title = cleanTitle;
  while ((hashtagMatch = hashtagPattern.exec(title)) !== null) {
    // Add the hashtag as a tag (without the # symbol)
    const tag = hashtagMatch[2];
    if (tag && !tags.includes(tag)) {
      debugData.tagSources.hashtagTags.push(tag);
      tags.push(tag);
      hashtagCount++;
    }
    
    // Replace the hashtag with just a space to avoid affecting other matches
    cleanTitle = cleanTitle.replace(hashtagMatch[0], hashtagMatch[1] + ' ' + hashtagMatch[3]).trim();
  }
  
  if (hashtagCount > 0) {
    console.debug(`[TAG-DEBUG] Found ${hashtagCount} hashtags in: "${bookmark.title}"`);
    console.debug(`[TAG-DEBUG] Hashtags: ${debugData.tagSources.hashtagTags.join(', ')}`);
  }
  
  // 5. Look for tags from "tags:" or "tag:" prefix anywhere in the title
  // Format examples: "Title | Tags: tag1, tag2" or "Tags: tag1, tag2 | Title" 
  const tagPrefixPatterns = [
    { pattern: /\bTags?:\s*([^|]+)(?:\||$)/i, name: "Tags: prefix" },  // Tags: tag1, tag2 | or Tags: tag1, tag2
    { pattern: /\|\s*Tags?:\s*([^|]+)(?:\||$)/i, name: "| Tags: prefix" } // | Tags: tag1, tag2 | or | Tags: tag1, tag2
  ];
  
  let totalPrefixTags = 0;
  
  tagPrefixPatterns.forEach(({ pattern, name }) => {
    const tagPrefixMatch = cleanTitle.match(pattern);
    if (tagPrefixMatch && tagPrefixMatch[1]) {
      // Split by commas, semicolons, or other common separators
      const prefixTags = tagPrefixMatch[1].split(/[,;]\s*/).map(tag => tag.trim()).filter(tag => tag.length > 0);
      debugData.tagSources.prefixTags.push(...prefixTags);
      tags.push(...prefixTags);
      totalPrefixTags += prefixTags.length;
      
      console.debug(`[TAG-DEBUG] Found ${prefixTags.length} tags using ${name} in: "${bookmark.title}"`);
      console.debug(`[TAG-DEBUG] Prefix pattern ${name} tags: ${prefixTags.join(', ')}`);
      
      // Remove the tag section from the title
      cleanTitle = cleanTitle.replace(tagPrefixMatch[0], ' ').trim();
    }
  });
  
  // 6. Try to extract keyword-like segments ONLY for specific types of bookmarks
  // This approach is DISABLED by default since it's likely causing too many false positives
  // We'll only use keyword extraction for very specific types of titles that look like they're just tags
  
  // Only enable keyword extraction for debugging and to see how many tags it would generate
  const enableKeywordExtraction = false;
  
  if (enableKeywordExtraction && tags.length === 0) {
    // Strict criteria for when to apply keyword extraction:
    // 1. No tags found by other methods
    // 2. Title is short (2-4 words)
    // 3. No common sentence structure (no articles, prepositions, etc.)
    // 4. Keywords look like technology terms, programming languages, etc.
    
    const words = cleanTitle.split(/\s+/);
    const isShortTitle = words.length >= 2 && words.length <= 4;
    const hasNoSentenceStructure = !cleanTitle.match(/\b(the|a|an|in|on|at|of|for|to|with|by|from)\b/i);
    
    if (isShortTitle && hasNoSentenceStructure) {
      // Stricter filter for keywords
      const potentialTags = words.filter(word => {
        // Only consider words that look like technology terms or clear keywords
        return word.length >= 3 && 
               word.length <= 20 && 
               // Exclude an expanded list of common words
               !/^(the|and|or|in|on|at|to|a|an|for|with|by|about|from|of|as|are|is|was|were|be|been|have|has|had|this|that|these|those|there|their|they|them|he|she|his|her|him|it|its|we|us|our|you|your|me|my|mine|all|any|some|many|few|other|another|such|what|which|who|whom|whose|when|where|why|how)$/i.test(word);
      });
      
      // Only use keyworrd extraction if we have 2-3 high-quality keywords
      if (potentialTags.length >= 2 && potentialTags.length <= 3) {
        debugData.tagSources.keywordTags.push(...potentialTags);
        tags.push(...potentialTags);
        console.debug(`[TAG-DEBUG] Extracted ${potentialTags.length} keyword tags from title: "${bookmark.title}"`);
        console.debug(`[TAG-DEBUG] Keyword tags: ${potentialTags.join(', ')}`);
      }
    }
  }
  
  // Save tags before filtering for debugging
  debugData.tagsBeforeFiltering = [...tags];
  
  // Remove duplicates and normalize tags
  tags = [...new Set(tags.map(tag => tag.trim()))];
  
  // Apply more restrictive tag filtering to reduce false positives
  tags = tags.filter(tag => {
    // Basic filters
    if (!tag || tag.length === 0) return false;
    if (tag.length > 40) return false; // Length limit
    if (tag.split(' ').length > 4) return false; // More restrictive word count limit
    
    // Filter out numeric-only tags and common separator patterns
    if (/^[\d-_.,:;!?]+$/.test(tag)) return false;
    
    // Exclude very common words and phrases that are unlikely to be intentional tags
    if (/^(the|and|or|with|for|this|that|these|those|from|have|has|had|not|but|are|is|am|was|were|being|been|how|what|where|when|who|which|why|can|will|should|would|could|may|might|must|shall|should|my|your|his|her|their|our|its|in|on|at|to|of|by|as)$/i.test(tag)) return false;
    
    // Exclude common phrases found in bookmarks that aren't really tags
    if (/^(a general|with pictures|and other|about the|for the|of the|in the|from the|how to|general|overview|pictures|introduction|tutorial|guide|basics|advanced|beginners|experts|example|examples|reference|official|website|homepage|review|reviews|documentation|manual|specification)$/i.test(tag)) return false;
    
    // Exclude very short words that aren't likely to be tags
    if (tag.length < 3 && !/^[A-Z0-9]+$/.test(tag)) return false; // Allow short uppercase acronyms
    
    // Exclude phrases that start with common articles, prepositions, etc.
    if (/^(the |a |an |this |that |these |those |some |any |in |on |at |to |of |for |with |by |as )/i.test(tag)) return false;
    
    // Exclude fragments of sentences that look like they're part of titles, not tags
    if (/^(using|based|from|using|part|series|chapter|section|article|post|about|making)/i.test(tag)) return false;
    
    return true;
  });
  
  // Save filtered tags for debugging
  debugData.tagsAfterFiltering = [...tags];
  
  // Print number of tags filtered out
  const filteredOutCount = debugData.tagsBeforeFiltering.length - debugData.tagsAfterFiltering.length;
  if (filteredOutCount > 0) {
    console.debug(`[TAG-DEBUG] Filtered out ${filteredOutCount} tags from: "${bookmark.title}"`);
  }
  
  // Print tag source breakdown
  const totalBySource = {
    attributeTags: debugData.tagSources.attributeTags.length,
    urlTags: debugData.tagSources.urlTags.length,
    bracketTags: debugData.tagSources.bracketTags.length,
    hashtagTags: debugData.tagSources.hashtagTags.length,
    prefixTags: debugData.tagSources.prefixTags.length,
    keywordTags: debugData.tagSources.keywordTags.length
  };
  
  if (tags.length > 0) {
    console.debug(`[TAG-DEBUG] Final tag count for "${bookmark.title}": ${tags.length}`);
    console.debug(`[TAG-DEBUG] Tags by source:`, totalBySource);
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