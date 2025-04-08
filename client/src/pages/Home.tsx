import { useState, useMemo } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import FileUpload from "@/components/FileUpload";
import TagCloud from "@/components/TagCloud";
import BookmarkList from "@/components/BookmarkList";
import YearFilter from "@/components/YearFilter";
import { ParseResult, YearFilterOption, YearCount } from "@/types";

// Type for alphabetical filter
type AlphaFilterOption = "all" | string;
import { 
  filterBookmarksByTags, 
  filterBookmarksByYear,
  getRelatedTags, 
  searchBookmarks,
  tagsObjectToArray,
  getAvailableYears,
  getYearFromTimestamp,
  applyAllFilters
} from "@/lib/bookmarkParser";

export default function Home() {
  const { toast } = useToast();
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [isGridView, setIsGridView] = useState<boolean>(true);
  const [yearFilter, setYearFilter] = useState<YearFilterOption>("all");
  const [tagFilter, setTagFilter] = useState<string>("");
  const [alphaFilter, setAlphaFilter] = useState<AlphaFilterOption>("all");
  
  // Fetch parse result if it exists
  const { 
    data: parseResult,
    isLoading,
    isError 
  } = useQuery<ParseResult>({
    queryKey: ['/api/parse-result'],
    retry: false,
    refetchOnWindowFocus: false,
    enabled: true,
  });

  // Get available years and year counts
  const availableYears = useMemo(() => {
    if (!parseResult) return [];
    return getAvailableYears(parseResult.bookmarks);
  }, [parseResult]);

  const yearCounts = useMemo(() => {
    if (!parseResult) return [];
    
    const counts: Record<number, number> = {};
    
    parseResult.bookmarks.forEach(bookmark => {
      if (bookmark.addDate) {
        const year = getYearFromTimestamp(bookmark.addDate);
        if (year) {
          counts[year] = (counts[year] || 0) + 1;
        }
      }
    });
    
    return Object.entries(counts).map(([year, count]) => ({
      year: parseInt(year),
      count
    }));
  }, [parseResult]);

  // Upload mutation
  const uploadMutation = useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append("bookmarksFile", file);
      
      // Debug to see what's being sent
      console.log("Uploading file:", file.name, file.type, file.size);
      
      const res = await apiRequest("POST", "/api/upload", formData, {
        headers: {
          // Don't set Content-Type here, let the browser set it with the boundary parameter
        }
      });
      return res.json();
    },
    onSuccess: (data) => {
      // Invalidate queries
      queryClient.invalidateQueries({ queryKey: ['/api/parse-result'] });
      queryClient.invalidateQueries({ queryKey: ['/api/bookmarks'] });
      queryClient.invalidateQueries({ queryKey: ['/api/tags'] });
      
      // Reset filters
      setYearFilter("all");
      setSelectedTags([]);
      setSearchQuery("");
      setTagFilter("");
      setAlphaFilter("all");
      
      toast({
        title: "Upload successful",
        description: `Processed ${data.stats.totalBookmarks} bookmarks with ${data.stats.uniqueTags} unique tags.`,
      });
    },
    onError: (error) => {
      toast({
        title: "Upload failed",
        description: (error as Error).message || "Failed to upload bookmarks file",
        variant: "destructive",
      });
    }
  });

  // Handle tag selection
  const handleTagClick = (tagName: string) => {
    setSelectedTags(prev => {
      if (prev.includes(tagName)) {
        return prev.filter(tag => tag !== tagName);
      } else {
        return [...prev, tagName];
      }
    });
  };

  // Clear all filters
  const handleClearFilters = () => {
    setSelectedTags([]);
    setSearchQuery("");
    setYearFilter("all");
    setTagFilter("");
    setAlphaFilter("all");
  };

  // Toggle view mode
  const handleToggleView = () => {
    setIsGridView(prev => !prev);
  };

  // Filter and search bookmarks
  const filteredBookmarks = parseResult ? 
    applyAllFilters(parseResult.bookmarks, selectedTags, searchQuery, yearFilter) : 
    [];

  // Get related tags for filtering the tag cloud
  const relatedTags = parseResult && (selectedTags.length > 0 || yearFilter !== "all") ? 
    getRelatedTags(
      yearFilter !== "all" 
        ? filterBookmarksByYear(parseResult.bookmarks, yearFilter) 
        : parseResult.bookmarks, 
      selectedTags
    ) : 
    parseResult?.tags || {};

  return (
    <div className="bg-gray-50 min-h-screen">
      <div className="container mx-auto px-4 py-8 max-w-7xl">
        <header className="mb-8 text-center">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Bookmark Tag Explorer</h1>
          <p className="text-gray-600 max-w-2xl mx-auto">
            Upload your Firefox bookmarks.html file to visualize and explore your bookmarks by tags.
          </p>
        </header>

        <FileUpload 
          onUpload={(file) => uploadMutation.mutate(file)} 
          isUploading={uploadMutation.isPending}
          uploadStats={parseResult?.stats}
        />

        {parseResult && (
          <div id="content-container" className="mt-8">
            {/* Filters & Actions Bar */}
            <div className="bg-white rounded-lg shadow-sm p-4 mb-6">
              <div className="flex flex-wrap justify-between items-center mb-4">
                <div className="flex items-center space-x-2 mb-2 sm:mb-0">
                  <span className="text-gray-600 font-medium">Active filters:</span>
                  <div className="flex flex-wrap gap-2">
                    {selectedTags.length === 0 && yearFilter === "all" && tagFilter === "" && alphaFilter === "all" ? (
                      <span className="text-gray-500 text-sm italic">None</span>
                    ) : (
                      <>
                        {selectedTags.map(tag => (
                          <span 
                            key={tag} 
                            className="bg-blue-100 text-blue-800 px-2 py-1 rounded-full text-sm font-medium flex items-center"
                          >
                            {tag}
                            <button 
                              className="ml-1 focus:outline-none"
                              onClick={() => handleTagClick(tag)}
                              aria-label={`Remove ${tag} filter`}
                            >
                              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" className="w-4 h-4 fill-current">
                                <path d="M12 10.586l4.95-4.95 1.414 1.414-4.95 4.95 4.95 4.95-1.414 1.414-4.95-4.95-4.95 4.95-1.414-1.414 4.95-4.95-4.95-4.95 1.414-1.414 4.95 4.95z" />
                              </svg>
                            </button>
                          </span>
                        ))}
                        {yearFilter !== "all" && (
                          <span 
                            className="bg-green-100 text-green-800 px-2 py-1 rounded-full text-sm font-medium flex items-center"
                          >
                            Year: {yearFilter}
                            <button 
                              className="ml-1 focus:outline-none"
                              onClick={() => setYearFilter("all")}
                              aria-label="Remove year filter"
                            >
                              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" className="w-4 h-4 fill-current">
                                <path d="M12 10.586l4.95-4.95 1.414 1.414-4.95 4.95 4.95 4.95-1.414 1.414-4.95-4.95-4.95 4.95-1.414-1.414 4.95-4.95-4.95-4.95 1.414-1.414 4.95 4.95z" />
                              </svg>
                            </button>
                          </span>
                        )}
                        {tagFilter !== "" && (
                          <span 
                            className="bg-purple-100 text-purple-800 px-2 py-1 rounded-full text-sm font-medium flex items-center"
                          >
                            Tag filter: {tagFilter}
                            <button 
                              className="ml-1 focus:outline-none"
                              onClick={() => setTagFilter("")}
                              aria-label="Remove tag filter"
                            >
                              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" className="w-4 h-4 fill-current">
                                <path d="M12 10.586l4.95-4.95 1.414 1.414-4.95 4.95 4.95 4.95-1.414 1.414-4.95-4.95-4.95 4.95-1.414-1.414 4.95-4.95-4.95-4.95 1.414-1.414 4.95 4.95z" />
                              </svg>
                            </button>
                          </span>
                        )}
                        {alphaFilter !== "all" && (
                          <span 
                            className="bg-cyan-100 text-cyan-800 px-2 py-1 rounded-full text-sm font-medium flex items-center"
                          >
                            Alpha filter: {alphaFilter === "#" ? "Special chars" : alphaFilter.toUpperCase()}
                            <button 
                              className="ml-1 focus:outline-none"
                              onClick={() => setAlphaFilter("all")}
                              aria-label="Remove alphabetical filter"
                            >
                              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" className="w-4 h-4 fill-current">
                                <path d="M12 10.586l4.95-4.95 1.414 1.414-4.95 4.95 4.95 4.95-1.414 1.414-4.95-4.95-4.95 4.95-1.414-1.414 4.95-4.95-4.95-4.95 1.414-1.414 4.95 4.95z" />
                              </svg>
                            </button>
                          </span>
                        )}
                      </>
                    )}
                  </div>
                </div>
                <div className="flex space-x-2">
                  <button 
                    id="clear-filters" 
                    className="text-gray-600 hover:text-gray-800 px-3 py-1 rounded-md text-sm flex items-center disabled:opacity-50 disabled:cursor-not-allowed"
                    disabled={selectedTags.length === 0 && searchQuery === "" && yearFilter === "all" && tagFilter === "" && alphaFilter === "all"}
                    onClick={handleClearFilters}
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" className="w-4 h-4 mr-1">
                      <path fill="currentColor" d="M12 20a8 8 0 0 1-8-8c0-3.86 2.73-7.1 6.36-7.82C11.26 4.06 12 4.91 12 5.84a1 1 0 0 0 1.11.99A6 6 0 0 1 18 12v1.17l.1-.11a1 1 0 0 1 1.4 1.41l-2.83 2.83a1 1 0 0 1-1.41 0l-2.83-2.83a1 1 0 0 1 1.41-1.41l.11.11V12a4 4 0 0 0-4-4 .93.93 0 0 0-.9.99A.98.98 0 0 0 11 8a3 3 0 0 0-3 3c0 1.13.64 2.11 1.56 2.62.92.51 2 .51 2.92 0C13.38 13.11 14 12.13 14 11a1 1 0 0 1 2 0c0 1.86-1.04 3.48-2.56 4.38-1.52.9-3.36.9-4.88 0A4.99 4.99 0 0 1 7 11c0-2.76 2.24-5 5-5 .36 0 .71.04 1.04.11A4.98 4.98 0 0 1 12 6c-3.31 0-6 2.69-6 6a6 6 0 0 0 6 6 6 6 0 0 0 5.07-2.77 1 1 0 0 1 1.69 1.07A8 8 0 0 1 12 20z" />
                    </svg>
                    Clear filters
                  </button>
                  <button 
                    id="toggle-view" 
                    className="text-blue-600 hover:text-blue-700 px-3 py-1 rounded-md text-sm flex items-center border border-blue-600"
                    onClick={handleToggleView}
                  >
                    {isGridView ? (
                      <>
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" className="w-4 h-4 mr-1">
                          <path fill="currentColor" d="M3 4h18v2H3V4zm0 7h18v2H3v-2zm0 7h18v2H3v-2z" />
                        </svg>
                        List view
                      </>
                    ) : (
                      <>
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" className="w-4 h-4 mr-1">
                          <path fill="currentColor" d="M3 3h8v8H3V3zm10 0h8v8h-8V3zM3 13h8v8H3v-8zm10 0h8v8h-8v-8z" />
                        </svg>
                        Grid view
                      </>
                    )}
                  </button>
                </div>
              </div>
              
              {/* Year Filter */}
              {availableYears.length > 0 && (
                <YearFilter
                  years={availableYears}
                  selectedYear={yearFilter}
                  onYearChange={setYearFilter}
                  yearCounts={yearCounts}
                />
              )}
            </div>
            
            {/* Tag Cloud */}
            <TagCloud 
              tags={tagsObjectToArray(relatedTags)}
              selectedTags={selectedTags}
              onTagClick={handleTagClick}
              tagFilter={tagFilter}
              onTagFilterChange={setTagFilter}
              alphaFilter={alphaFilter}
              onAlphaFilterChange={setAlphaFilter}
            />
            
            {/* Bookmark List */}
            <BookmarkList 
              bookmarks={filteredBookmarks}
              isGridView={isGridView}
              isLoading={isLoading}
              onSearch={setSearchQuery}
              searchQuery={searchQuery}
              totalBookmarks={parseResult.bookmarks.length}
            />
          </div>
        )}
      </div>
    </div>
  );
}
