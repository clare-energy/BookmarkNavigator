// Popup script for Bookmark Tag Explorer

// DOM elements
const totalBookmarksEl = document.getElementById('total-bookmarks');
const uniqueTagsEl = document.getElementById('unique-tags');
const totalTagsEl = document.getElementById('total-tags');
const openSidebarBtn = document.getElementById('open-sidebar-btn');
const openFullpageBtn = document.getElementById('open-fullpage-btn');
const refreshBtn = document.getElementById('refresh-btn');

// Initialize statistics display
function updateStats(stats) {
  if (!stats) return;
  
  totalBookmarksEl.textContent = stats.totalBookmarks.toLocaleString();
  uniqueTagsEl.textContent = stats.uniqueTags.toLocaleString();
  totalTagsEl.textContent = stats.totalTags.toLocaleString();
}

// Fetch bookmarks data from background script
function fetchBookmarksData(forceRefresh = false) {
  const action = forceRefresh ? "refreshBookmarks" : "getBookmarks";
  
  browser.runtime.sendMessage({ action })
    .then(response => {
      updateStats(response.stats);
    })
    .catch(error => {
      console.error("Error fetching bookmarks:", error);
    });
}

// Open the extension in Firefox sidebar
function openSidebar() {
  browser.sidebarAction.open()
    .then(() => {
      // Close the popup after opening the sidebar
      window.close();
    })
    .catch(error => {
      console.error("Error opening sidebar:", error);
    });
}

// Refresh bookmarks data
function refreshBookmarks() {
  // Show loading state
  totalBookmarksEl.textContent = "...";
  uniqueTagsEl.textContent = "...";
  totalTagsEl.textContent = "...";
  
  // Fetch fresh data
  fetchBookmarksData(true);
}

// Open the extension in a new tab (full page view)
function openFullPage() {
  browser.tabs.create({
    url: "/fullpage/index.html"
  })
  .then(() => {
    // Close the popup after opening the tab
    window.close();
  })
  .catch(error => {
    console.error("Error opening full page view:", error);
  });
}

// Event listeners
document.addEventListener('DOMContentLoaded', () => {
  // Fetch data when popup is opened
  fetchBookmarksData();
  
  // Add button event listeners
  openSidebarBtn.addEventListener('click', openSidebar);
  openFullpageBtn.addEventListener('click', openFullPage);
  refreshBtn.addEventListener('click', refreshBookmarks);
});