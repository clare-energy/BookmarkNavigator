import { useState } from "react";
import { Bookmark } from "@/types";
import { formatDate, getYearFromTimestamp } from "@/lib/bookmarkParser";

interface BookmarkListProps {
  bookmarks: Bookmark[];
  isGridView: boolean;
  isLoading: boolean;
  onSearch: (query: string) => void;
  searchQuery: string;
  totalBookmarks: number;
}

export default function BookmarkList({ 
  bookmarks, 
  isGridView, 
  isLoading, 
  onSearch,
  searchQuery,
  totalBookmarks
}: BookmarkListProps) {
  const [currentPage, setCurrentPage] = useState(1);
  const bookmarksPerPage = 12;
  
  // Calculate pagination
  const totalPages = Math.ceil(bookmarks.length / bookmarksPerPage);
  const startIndex = (currentPage - 1) * bookmarksPerPage;
  const endIndex = startIndex + bookmarksPerPage;
  const displayedBookmarks = bookmarks.slice(startIndex, endIndex);
  
  // Copy URL to clipboard
  const copyToClipboard = (url: string) => {
    navigator.clipboard.writeText(url)
      .then(() => {
        // Could use toast here, but keeping it simple
        alert("URL copied to clipboard!");
      })
      .catch(err => {
        console.error("Failed to copy URL: ", err);
      });
  };
  
  return (
    <div className="bg-white rounded-lg shadow-sm p-6">
      <div className="flex justify-between items-center mb-4 flex-wrap gap-2">
        <h2 className="text-xl font-semibold flex items-center">
          <svg 
            xmlns="http://www.w3.org/2000/svg" 
            className="h-5 w-5 mr-2 text-blue-600" 
            viewBox="0 0 20 20" 
            fill="currentColor"
          >
            <path d="M5 4a2 2 0 012-2h6a2 2 0 012 2v14l-5-2.5L5 18V4z" />
          </svg>
          Bookmarks
          <span id="bookmark-counter" className="ml-2 text-sm font-normal text-gray-500">
            {bookmarks.length === 0 ? "" : `(Showing ${Math.min(bookmarks.length, startIndex + 1)}-${Math.min(bookmarks.length, endIndex)} of ${bookmarks.length} bookmarks)`}
          </span>
        </h2>
        <div className="relative">
          <input 
            type="text" 
            id="search-bookmarks" 
            placeholder="Search in results..." 
            className="pl-9 pr-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
            value={searchQuery}
            onChange={(e) => onSearch(e.target.value)}
          />
          <svg 
            xmlns="http://www.w3.org/2000/svg" 
            className="h-5 w-5 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" 
            viewBox="0 0 20 20" 
            fill="currentColor"
          >
            <path fillRule="evenodd" d="M8 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.476l4.817 4.817a1 1 0 01-1.414 1.414l-4.816-4.816A6 6 0 012 8z" clipRule="evenodd" />
          </svg>
        </div>
      </div>

      {/* Loading state */}
      {isLoading && (
        <div className="py-8 text-center">
          <div className="inline-flex items-center px-4 py-2 font-semibold leading-6 text-sm rounded-md text-blue-600 bg-blue-100 transition ease-in-out duration-150">
            <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-blue-600" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
            Processing bookmarks...
          </div>
        </div>
      )}

      {/* Empty state */}
      {!isLoading && bookmarks.length === 0 && (
        <div className="py-12 text-center">
          <div className="mx-auto w-24 h-24 rounded-full bg-gray-100 flex items-center justify-center mb-4">
            <svg 
              xmlns="http://www.w3.org/2000/svg" 
              className="h-12 w-12 text-gray-400" 
              viewBox="0 0 20 20" 
              fill="currentColor"
            >
              <path d="M5 4a2 2 0 012-2h6a2 2 0 012 2v14l-5-2.5L5 18V4z" />
            </svg>
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-1">No bookmarks found</h3>
          <p className="text-gray-500 max-w-sm mx-auto">
            {totalBookmarks > 0 
              ? "Try removing some filters or use a different search term."
              : "Upload a bookmarks.html file to see your bookmarks here."}
          </p>
        </div>
      )}

      {/* Bookmarks grid/list */}
      {!isLoading && bookmarks.length > 0 && (
        <div className={`grid ${isGridView ? 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3' : 'grid-cols-1'} gap-4`}>
          {displayedBookmarks.map((bookmark, index) => (
            <div 
              key={bookmark.id || index} 
              className="bookmark-card bg-white border border-gray-200 rounded-lg overflow-hidden shadow-sm hover:shadow transition-all"
            >
              <div className="p-4">
                <div className="flex justify-between items-start mb-2">
                  <h3 className="font-medium text-base line-clamp-1 flex-1 mr-2">
                    <a 
                      href={bookmark.url} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="hover:text-blue-600 transition-colors"
                    >
                      {bookmark.title}
                    </a>
                  </h3>
                  <div className="text-xs text-gray-500 whitespace-nowrap flex flex-col items-end">
                    {bookmark.addDate && (
                      <>
                        <span className="font-medium text-green-600">
                          {getYearFromTimestamp(bookmark.addDate)}
                        </span>
                        <span>{formatDate(bookmark.addDate)}</span>
                      </>
                    )}
                  </div>
                </div>
                
                {bookmark.description && (
                  <p className="text-gray-600 text-sm mb-3 line-clamp-2">
                    {bookmark.description}
                  </p>
                )}
                
                <div className="flex flex-wrap gap-1 mb-2">
                  {bookmark.tags.map(tag => (
                    <span 
                      key={tag} 
                      className="inline-block bg-blue-100 text-blue-800 text-xs px-2 py-0.5 rounded"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
                
                <div className="flex justify-between items-center text-xs text-gray-500">
                  <span>{bookmark.domain || new URL(bookmark.url).hostname}</span>
                  <button 
                    className="text-gray-400 hover:text-blue-600 focus:outline-none" 
                    title="Copy URL"
                    onClick={() => copyToClipboard(bookmark.url)}
                  >
                    <svg 
                      xmlns="http://www.w3.org/2000/svg" 
                      className="h-4 w-4" 
                      viewBox="0 0 20 20" 
                      fill="currentColor"
                    >
                      <path d="M8 3a1 1 0 011-1h2a1 1 0 110 2H9a1 1 0 01-1-1z" />
                      <path d="M6 3a2 2 0 00-2 2v11a2 2 0 002 2h8a2 2 0 002-2V5a2 2 0 00-2-2 3 3 0 01-3 3H9a3 3 0 01-3-3z" />
                    </svg>
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Pagination */}
      {!isLoading && bookmarks.length > bookmarksPerPage && (
        <div className="mt-6 flex items-center justify-between border-t border-gray-200 pt-4">
          <div className="flex flex-1 justify-between sm:hidden">
            <button 
              className="relative inline-flex items-center rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
              disabled={currentPage === 1}
              onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
            >
              Previous
            </button>
            <button 
              className="relative ml-3 inline-flex items-center rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
              disabled={currentPage === totalPages}
              onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
            >
              Next
            </button>
          </div>
          
          <div className="hidden sm:flex sm:flex-1 sm:items-center sm:justify-between">
            <div>
              <p className="text-sm text-gray-700">
                Showing 
                <span className="font-medium"> {startIndex + 1} </span>
                to
                <span className="font-medium"> {Math.min(endIndex, bookmarks.length)} </span>
                of
                <span className="font-medium"> {bookmarks.length} </span>
                results
              </p>
            </div>
            
            <div>
              <nav className="isolate inline-flex -space-x-px rounded-md shadow-sm" aria-label="Pagination">
                <button 
                  className="relative inline-flex items-center rounded-l-md border border-gray-300 bg-white px-2 py-2 text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                  disabled={currentPage === 1}
                  onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                >
                  <span className="sr-only">Previous</span>
                  <svg 
                    className="h-5 w-5" 
                    xmlns="http://www.w3.org/2000/svg" 
                    viewBox="0 0 20 20" 
                    fill="currentColor" 
                    aria-hidden="true"
                  >
                    <path 
                      fillRule="evenodd" 
                      d="M12.707 5.293a1 1 0 010 1.414L9.414 10l3.293 3.293a1 1 0 01-1.414 1.414l-4-4a1 1 0 010-1.414l4-4a1 1 0 011.414 0z" 
                      clipRule="evenodd" 
                    />
                  </svg>
                </button>
                
                {/* Page numbers */}
                {[...Array(Math.min(totalPages, 5))].map((_, i) => {
                  // Display first 3 pages, last page, and current page with appropriate ellipsis
                  let pageNum = i + 1;
                  
                  if (totalPages > 5) {
                    if (currentPage <= 3) {
                      // Near start: show first 3, ellipsis, last
                      if (i === 3) return <span key="ellipsis" className="relative inline-flex items-center border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700">...</span>;
                      if (i === 4) pageNum = totalPages;
                    } else if (currentPage >= totalPages - 2) {
                      // Near end: show first, ellipsis, last 3
                      if (i === 0) pageNum = 1;
                      if (i === 1) return <span key="ellipsis" className="relative inline-flex items-center border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700">...</span>;
                      if (i >= 2) pageNum = totalPages - (4 - i);
                    } else {
                      // Middle: show first, ellipsis, current-1, current, current+1, ellipsis, last
                      if (i === 0) pageNum = 1;
                      if (i === 1) return <span key="ellipsis1" className="relative inline-flex items-center border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700">...</span>;
                      if (i === 2) pageNum = currentPage - 1;
                      if (i === 3) pageNum = currentPage;
                      if (i === 4) pageNum = currentPage + 1;
                      if (i === 5) return <span key="ellipsis2" className="relative inline-flex items-center border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700">...</span>;
                      if (i === 6) pageNum = totalPages;
                    }
                  }
                  
                  return (
                    <button
                      key={pageNum}
                      onClick={() => setCurrentPage(pageNum)}
                      className={`relative inline-flex items-center border ${
                        pageNum === currentPage 
                          ? 'bg-blue-50 border-blue-600 text-blue-600 z-10' 
                          : 'bg-white border-gray-300 text-gray-500 hover:bg-gray-50'
                      } px-4 py-2 text-sm font-medium`}
                    >
                      {pageNum}
                    </button>
                  );
                })}
                
                <button 
                  className="relative inline-flex items-center rounded-r-md border border-gray-300 bg-white px-2 py-2 text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                  disabled={currentPage === totalPages}
                  onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                >
                  <span className="sr-only">Next</span>
                  <svg 
                    className="h-5 w-5" 
                    xmlns="http://www.w3.org/2000/svg" 
                    viewBox="0 0 20 20" 
                    fill="currentColor" 
                    aria-hidden="true"
                  >
                    <path 
                      fillRule="evenodd" 
                      d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" 
                      clipRule="evenodd" 
                    />
                  </svg>
                </button>
              </nav>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
