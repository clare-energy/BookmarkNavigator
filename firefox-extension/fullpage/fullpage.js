// Full Page script for Bookmark Tag Explorer

// State
let allBookmarks = [];
let allTags = {};
let filteredBookmarks = [];
let selectedTags = [];
let yearFilter = "all";
let searchQuery = "";
let tagSearchQuery = "";
let alphaFilter = "all"; // For alphabetical filtering
let isGridView = false; // Toggle between stacked and side-by-side layout

// DOM Elements
const bookmarkCountEl = document.getElementById('bookmark-count');
const tagCountEl = document.getElementById('tag-count');
const searchInputEl = document.getElementById('search-input');
const tagSearchInputEl = document.getElementById('tag-search-input');
const yearSelectorEl = document.getElementById('year-selector');
const activeFiltersEl = document.getElementById('active-filters');
const alphaFilterEl = document.getElementById('alpha-filter');
const tagCloudContainerEl = document.getElementById('tag-cloud-container');
const bookmarkListContainerEl = document.getElementById('bookmark-list-container');
const refreshBtn = document.getElementById('refresh-btn');
const toggleViewBtn = document.getElementById('toggle-view-btn');
const mainContentEl = document.querySelector('.main-content');

// Options for the tag cloud
const tagCloudOptions = {
  minFontSize: 14,
  maxFontSize: 32,
  fontSizeScale: 3
};

// Initialize
document.addEventListener('DOMContentLoaded', () => {
  // Add event listeners
  searchInputEl.addEventListener('input', handleSearchChange);
  tagSearchInputEl.addEventListener('input', handleTagSearchChange);
  yearSelectorEl.addEventListener('change', handleYearChange);
  refreshBtn.addEventListener('click', refreshBookmarks);
  toggleViewBtn.addEventListener('click', toggleViewLayout);
  
  // Create alphabetical filter
  populateAlphabeticalFilter();
  
  // Show welcome message
  showMessage("Welcome to the Bookmark Tag Explorer full page view. Click on tags to filter your bookmarks.", "info");
  
  // Load bookmark data
  loadBookmarkData();
});

// Load bookmark data from background script
function loadBookmarkData() {
  browser.runtime.sendMessage({ action: "getBookmarks" })
    .then(response => {
      if (!response) {
        showError("Failed to get bookmarks data");
        return;
      }
      
      // Process the data
      allBookmarks = response.bookmarks;
      allTags = response.tags;
      
      // Update UI stats
      bookmarkCountEl.textContent = allBookmarks.length;
      tagCountEl.textContent = Object.keys(allTags).length;
      
      // Populate year filter
      populateYearSelector();
      
      // Apply initial filtering
      applyFilters();
      
      // Update UI
      renderTagCloud();
      renderBookmarkList();
    })
    .catch(error => {
      showError("Error loading bookmarks: " + error.message);
    });
}

// Refresh bookmarks data
function refreshBookmarks() {
  showMessage("Refreshing bookmarks data...");
  
  browser.runtime.sendMessage({ action: "refreshBookmarks" })
    .then(response => {
      if (!response) {
        showError("Failed to refresh bookmarks data");
        return;
      }
      
      // Process the data
      allBookmarks = response.bookmarks;
      allTags = response.tags;
      
      // Update UI stats
      bookmarkCountEl.textContent = allBookmarks.length;
      tagCountEl.textContent = Object.keys(allTags).length;
      
      // Populate year filter
      populateYearSelector();
      
      // Apply initial filtering
      applyFilters();
      
      // Update UI
      renderTagCloud();
      renderBookmarkList();
      
      showMessage("Bookmarks data refreshed successfully!", "success");
    })
    .catch(error => {
      showError("Error refreshing bookmarks: " + error.message);
    });
}

// Toggle between side-by-side and stacked layout
function toggleViewLayout() {
  isGridView = !isGridView;
  mainContentEl.classList.toggle('stacked', !isGridView);
  toggleViewBtn.textContent = isGridView ? "Stack Layout" : "Side-by-Side Layout";
}

// Event Handlers
function handleSearchChange(event) {
  searchQuery = event.target.value.trim().toLowerCase();
  applyFilters();
  renderBookmarkList();
  updateActiveFilters();
}

function handleTagSearchChange(event) {
  tagSearchQuery = event.target.value.trim().toLowerCase();
  renderTagCloud();
}

function handleYearChange(event) {
  yearFilter = event.target.value;
  applyFilters();
  renderBookmarkList();
  updateActiveFilters();
}

function handleTagClick(tagName) {
  if (selectedTags.includes(tagName)) {
    // Remove tag if already selected
    selectedTags = selectedTags.filter(tag => tag !== tagName);
  } else {
    // Add tag if not selected
    selectedTags.push(tagName);
  }
  
  applyFilters();
  renderTagCloud();
  renderBookmarkList();
  updateActiveFilters();
}

function removeFilter(filterType, value) {
  if (filterType === 'tag') {
    selectedTags = selectedTags.filter(tag => tag !== value);
  } else if (filterType === 'year') {
    yearFilter = 'all';
    yearSelectorEl.value = 'all';
  } else if (filterType === 'alpha') {
    alphaFilter = 'all';
    updateAlphaFilterUI();
  } else if (filterType === 'search') {
    searchQuery = '';
    searchInputEl.value = '';
  }
  
  applyFilters();
  renderTagCloud();
  renderBookmarkList();
  updateActiveFilters();
}

function clearAllFilters() {
  selectedTags = [];
  yearFilter = 'all';
  searchQuery = '';
  alphaFilter = 'all';
  
  // Reset form inputs
  yearSelectorEl.value = 'all';
  searchInputEl.value = '';
  
  // Reset alpha filter UI
  updateAlphaFilterUI();
  
  applyFilters();
  renderTagCloud();
  renderBookmarkList();
  updateActiveFilters();
}

// Function to create and populate the alphabetical filter
function populateAlphabeticalFilter() {
  // Clear current content except for the "All" filter
  alphaFilterEl.innerHTML = '';
  
  // Add the "All" filter
  const allFilter = document.createElement('span');
  allFilter.className = 'alpha-filter-item';
  allFilter.classList.toggle('selected', alphaFilter === 'all');
  allFilter.textContent = 'All';
  allFilter.dataset.letter = 'all';
  allFilter.addEventListener('click', () => handleAlphaFilterClick('all'));
  alphaFilterEl.appendChild(allFilter);
  
  // Add A-Z filters
  for (let i = 65; i <= 90; i++) {
    const letter = String.fromCharCode(i);
    const letterFilter = document.createElement('span');
    letterFilter.className = 'alpha-filter-item';
    letterFilter.classList.toggle('selected', alphaFilter === letter.toLowerCase());
    letterFilter.textContent = letter;
    letterFilter.dataset.letter = letter.toLowerCase();
    letterFilter.addEventListener('click', () => handleAlphaFilterClick(letter.toLowerCase()));
    alphaFilterEl.appendChild(letterFilter);
  }
  
  // Add # filter for numerics and special characters
  const numericFilter = document.createElement('span');
  numericFilter.className = 'alpha-filter-item';
  numericFilter.classList.toggle('selected', alphaFilter === '#');
  numericFilter.textContent = '#';
  numericFilter.dataset.letter = '#';
  numericFilter.addEventListener('click', () => handleAlphaFilterClick('#'));
  alphaFilterEl.appendChild(numericFilter);
}

// Handle click on an alphabetical filter
function handleAlphaFilterClick(letter) {
  // Update state
  alphaFilter = letter;
  
  // Update UI
  updateAlphaFilterUI();
  
  // Refresh tag cloud with the filter
  renderTagCloud();
  
  // Update active filters
  updateActiveFilters();
}

// Update the UI to show the selected alpha filter
function updateAlphaFilterUI() {
  // Update selected state
  const alphaItems = alphaFilterEl.querySelectorAll('.alpha-filter-item');
  alphaItems.forEach(item => {
    item.classList.toggle('selected', item.dataset.letter === alphaFilter);
  });
}

// Filtering and Processing Functions
function populateYearSelector() {
  // Extract years from bookmarks
  const years = getAvailableYears(allBookmarks);
  
  // Clear existing options except 'All Years'
  while (yearSelectorEl.options.length > 1) {
    yearSelectorEl.options.remove(yearSelectorEl.options.length - 1);
  }
  
  // Add year options with counts
  years.forEach(year => {
    const count = allBookmarks.filter(bookmark => 
      getYearFromTimestamp(bookmark.addDate) === year
    ).length;
    
    const option = document.createElement('option');
    option.value = year.toString();
    option.textContent = `${year} (${count})`;
    yearSelectorEl.appendChild(option);
  });
}

function applyFilters() {
  filteredBookmarks = [...allBookmarks];
  
  // Apply tag filter
  if (selectedTags.length > 0) {
    filteredBookmarks = filteredBookmarks.filter(bookmark => 
      selectedTags.every(tag => bookmark.tags.includes(tag))
    );
  }
  
  // Apply year filter
  if (yearFilter !== 'all') {
    const filterYear = parseInt(yearFilter);
    filteredBookmarks = filteredBookmarks.filter(bookmark => 
      getYearFromTimestamp(bookmark.addDate) === filterYear
    );
  }
  
  // Apply search query
  if (searchQuery) {
    filteredBookmarks = filteredBookmarks.filter(bookmark => 
      bookmark.title.toLowerCase().includes(searchQuery) || 
      bookmark.url.toLowerCase().includes(searchQuery) ||
      (bookmark.description && bookmark.description.toLowerCase().includes(searchQuery))
    );
  }
}

function updateActiveFilters() {
  // Clear current filters
  activeFiltersEl.innerHTML = '';
  
  let hasFilters = false;
  
  // Add tag filters
  selectedTags.forEach(tag => {
    hasFilters = true;
    const filterElement = createFilterElement('tag', tag);
    activeFiltersEl.appendChild(filterElement);
  });
  
  // Add year filter
  if (yearFilter !== 'all') {
    hasFilters = true;
    const filterElement = createFilterElement('year', `Year: ${yearFilter}`);
    activeFiltersEl.appendChild(filterElement);
  }
  
  // Add alpha filter
  if (alphaFilter !== 'all') {
    hasFilters = true;
    const filterDisplay = alphaFilter === '#' ? 'A-Z: #' : `A-Z: ${alphaFilter.toUpperCase()}`;
    const filterElement = createFilterElement('alpha', filterDisplay);
    activeFiltersEl.appendChild(filterElement);
  }
  
  // Add search filter
  if (searchQuery) {
    hasFilters = true;
    const filterElement = createFilterElement('search', `Search: ${searchQuery}`);
    activeFiltersEl.appendChild(filterElement);
  }
  
  // Add clear all button if there are filters
  if (hasFilters) {
    const clearAllElement = document.createElement('button');
    clearAllElement.className = 'filter-tag clear-all';
    clearAllElement.textContent = 'Clear All';
    clearAllElement.addEventListener('click', clearAllFilters);
    activeFiltersEl.appendChild(clearAllElement);
  }
}

function createFilterElement(type, value) {
  const filterElement = document.createElement('div');
  filterElement.className = 'filter-tag';
  
  const displayValue = type === 'tag' ? value : value;
  filterElement.textContent = displayValue;
  
  const removeButton = document.createElement('button');
  removeButton.innerHTML = '×';
  removeButton.title = 'Remove filter';
  removeButton.addEventListener('click', () => removeFilter(type, value));
  
  filterElement.appendChild(removeButton);
  return filterElement;
}

// Rendering Functions
function renderTagCloud() {
  // Clear existing content
  tagCloudContainerEl.innerHTML = '';
  
  // Filter tags based on search query, alpha filter, and apply quality filters
  let tagsToShow = Object.entries(allTags)
    .filter(([tagName, count]) => {
      // Apply quality filters for tags
      if (tagName.length < 2 || tagName.length > 30) return false; // Exclude very short or long tag names
      if (count < 2) return false; // Exclude tags that only appear once
      if (/^\d+$/.test(tagName)) return false; // Exclude tags that are just numbers
      if (tagName.split(' ').length > 3) return false; // Exclude long phrases that are likely not tags
      
      // Apply alphabetical filter
      if (alphaFilter !== 'all') {
        const firstChar = tagName.charAt(0).toLowerCase();
        if (alphaFilter === '#') {
          // Show numeric and special character tags
          return !/^[a-z]/i.test(firstChar) && (!tagSearchQuery || tagName.toLowerCase().includes(tagSearchQuery));
        } else {
          // Show tags starting with the specific letter
          return firstChar === alphaFilter && (!tagSearchQuery || tagName.toLowerCase().includes(tagSearchQuery));
        }
      }
      
      // Apply search filter if no alpha filter
      return !tagSearchQuery || tagName.toLowerCase().includes(tagSearchQuery);
    })
    .map(([name, count]) => ({ name, count }));
  
  // Sort by count (most frequent first)
  tagsToShow.sort((a, b) => b.count - a.count);
  
  // Limit to the top 150 most frequent tags for full page view
  if (tagsToShow.length > 150) {
    tagsToShow = tagsToShow.slice(0, 150);
  }
  
  // Convert to array for d3
  const tagArray = calculateTagFontSizes(tagsToShow);
  
  // Create tag cloud container
  const tagCloud = document.createElement('div');
  tagCloud.className = 'tag-cloud';
  
  // Create tag elements
  tagArray.forEach(tag => {
    const tagElement = document.createElement('span');
    tagElement.className = 'tag';
    tagElement.classList.toggle('selected', selectedTags.includes(tag.name));
    tagElement.textContent = `${tag.name} (${tag.count})`;
    tagElement.style.fontSize = `${tag.fontSize}px`;
    tagElement.addEventListener('click', () => handleTagClick(tag.name));
    
    tagCloud.appendChild(tagElement);
  });
  
  // Show message if no tags to display
  if (tagArray.length === 0) {
    const message = document.createElement('div');
    message.className = 'no-tags';
    
    if (tagSearchQuery && alphaFilter !== 'all') {
      message.textContent = `No matching tags found starting with '${alphaFilter === '#' ? 'special characters' : alphaFilter.toUpperCase()}' that match your search.`;
    } else if (tagSearchQuery) {
      message.textContent = 'No matching tags found. Try a different search.';
    } else if (alphaFilter !== 'all') {
      message.textContent = `No tags found starting with '${alphaFilter === '#' ? 'special characters' : alphaFilter.toUpperCase()}'.`;
    } else {
      message.textContent = 'No tags found in your bookmarks.';
    }
    
    tagCloudContainerEl.appendChild(message);
  } else {
    tagCloudContainerEl.appendChild(tagCloud);
  }
}

function renderBookmarkList() {
  // Clear current list
  bookmarkListContainerEl.innerHTML = '';
  
  // Show message if no filtered bookmarks
  if (filteredBookmarks.length === 0) {
    const message = document.createElement('div');
    message.className = 'no-bookmarks';
    message.textContent = 'No bookmarks match your filters. Try adjusting your filter criteria.';
    bookmarkListContainerEl.appendChild(message);
    return;
  }
  
  // Create bookmark items
  filteredBookmarks.forEach(bookmark => {
    const bookmarkElement = createBookmarkElement(bookmark);
    bookmarkListContainerEl.appendChild(bookmarkElement);
  });
}

function createBookmarkElement(bookmark) {
  const bookmarkElement = document.createElement('div');
  bookmarkElement.className = 'bookmark-item';
  
  // Title with link
  const titleElement = document.createElement('div');
  titleElement.className = 'bookmark-title';
  
  const linkElement = document.createElement('a');
  linkElement.href = bookmark.url;
  linkElement.textContent = bookmark.title;
  linkElement.target = '_blank';
  linkElement.title = bookmark.title;
  
  titleElement.appendChild(linkElement);
  bookmarkElement.appendChild(titleElement);
  
  // URL
  const urlElement = document.createElement('div');
  urlElement.className = 'bookmark-url';
  urlElement.textContent = bookmark.domain || bookmark.url;
  bookmarkElement.appendChild(urlElement);
  
  // Date added
  const metaElement = document.createElement('div');
  metaElement.className = 'bookmark-meta';
  
  if (bookmark.addDate) {
    const dateString = formatDate(bookmark.addDate);
    metaElement.textContent = `Added: ${dateString}`;
  }
  
  bookmarkElement.appendChild(metaElement);
  
  // Tags
  if (bookmark.tags && bookmark.tags.length > 0) {
    const tagsElement = document.createElement('div');
    tagsElement.className = 'bookmark-tags';
    
    bookmark.tags.forEach(tag => {
      const tagElement = document.createElement('span');
      tagElement.className = 'bookmark-tag';
      tagElement.textContent = tag;
      tagElement.addEventListener('click', () => {
        if (!selectedTags.includes(tag)) {
          handleTagClick(tag);
        }
      });
      
      tagsElement.appendChild(tagElement);
    });
    
    bookmarkElement.appendChild(tagsElement);
  }
  
  return bookmarkElement;
}

// Utility Functions
function getYearFromTimestamp(timestamp) {
  if (!timestamp) return null;
  const date = new Date(timestamp * 1000);
  return date.getFullYear();
}

function formatDate(timestamp) {
  if (!timestamp) return '';
  const date = new Date(timestamp * 1000);
  return date.toLocaleDateString();
}

function getAvailableYears(bookmarks) {
  const years = new Set();
  
  bookmarks.forEach(bookmark => {
    if (bookmark.addDate) {
      const year = getYearFromTimestamp(bookmark.addDate);
      if (year) {
        years.add(year);
      }
    }
  });
  
  return Array.from(years).sort((a, b) => b - a); // Sort descending
}

function calculateTagFontSizes(tags) {
  if (tags.length === 0) return [];
  
  // Find min and max counts
  const minCount = Math.min(...tags.map(tag => tag.count));
  const maxCount = Math.max(...tags.map(tag => tag.count));
  
  // Calculate font size for each tag
  return tags.map(tag => {
    let fontSize = tagCloudOptions.minFontSize;
    
    if (maxCount > minCount) {
      // Linear scale between min and max font size
      const scale = (tag.count - minCount) / (maxCount - minCount);
      fontSize = tagCloudOptions.minFontSize + 
                 scale * (tagCloudOptions.maxFontSize - tagCloudOptions.minFontSize);
      
      // Apply additional scaling factor
      fontSize = Math.pow(fontSize, tagCloudOptions.fontSizeScale / 10);
    }
    
    return {
      ...tag,
      fontSize: Math.max(tagCloudOptions.minFontSize, Math.min(tagCloudOptions.maxFontSize, fontSize))
    };
  });
}

function showError(message) {
  console.error(message);
  showMessage(message, 'error');
}

function showMessage(message, type = 'info') {
  // Remove any existing messages first
  const existingMessages = document.querySelectorAll('.error-message, .info-message, .success-message');
  existingMessages.forEach(msg => {
    if (msg.parentNode) {
      msg.parentNode.removeChild(msg);
    }
  });
  
  // Create message element
  const messageElement = document.createElement('div');
  
  // Set class based on message type
  switch(type) {
    case 'error':
      messageElement.className = 'error-message';
      break;
    case 'success':
      messageElement.className = 'success-message';
      break;
    default:
      messageElement.className = 'info-message';
  }
  
  messageElement.textContent = message;
  
  // Insert at top of page
  document.body.insertBefore(messageElement, document.body.firstChild);
  
  // Remove after 5 seconds - only for info and success messages
  if (type !== 'error') {
    setTimeout(() => {
      if (messageElement.parentNode) {
        messageElement.parentNode.removeChild(messageElement);
      }
    }, 5000);
  }
}