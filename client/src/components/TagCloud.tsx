import { useEffect, useRef, useState } from "react";
import { Tag } from "@/types";
import { calculateTagFontSize } from "@/lib/bookmarkParser";
import * as d3 from "d3";

interface TagCloudProps {
  tags: Tag[];
  selectedTags: string[];
  onTagClick: (tag: string) => void;
  tagFilter?: string;
  onTagFilterChange?: (filter: string) => void;
}

export default function TagCloud({ 
  tags, 
  selectedTags, 
  onTagClick,
  tagFilter = "",
  onTagFilterChange
}: TagCloudProps) {
  const tagCloudRef = useRef<HTMLDivElement>(null);
  const [internalTagFilter, setInternalTagFilter] = useState<string>(tagFilter);

  // Update internal filter when prop changes
  useEffect(() => {
    setInternalTagFilter(tagFilter);
  }, [tagFilter]);

  useEffect(() => {
    if (!tagCloudRef.current) return;
    renderTagCloud();
  }, [tags, selectedTags, internalTagFilter]);

  // Handle tag filter change
  const handleTagFilterChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newFilter = e.target.value;
    setInternalTagFilter(newFilter);
    if (onTagFilterChange) {
      onTagFilterChange(newFilter);
    }
  };

  // Apply tag filter
  const getFilteredTags = () => {
    if (!internalTagFilter) return tags;
    
    return tags.filter(tag => 
      tag.name.toLowerCase().includes(internalTagFilter.toLowerCase())
    );
  };

  const renderTagCloud = () => {
    if (!tagCloudRef.current) return;
    
    // Clear existing content
    while (tagCloudRef.current.firstChild) {
      tagCloudRef.current.removeChild(tagCloudRef.current.firstChild);
    }
    
    // Get filtered tags
    const filteredTags = getFilteredTags();
    
    if (filteredTags.length === 0) {
      const noTagsMessage = document.createElement("div");
      noTagsMessage.className = "text-gray-500 text-center w-full py-10";
      noTagsMessage.textContent = internalTagFilter 
        ? `No tags matching "${internalTagFilter}" found.` 
        : "No tags found. Upload a bookmarks file with tags to see them here.";
      tagCloudRef.current.appendChild(noTagsMessage);
      return;
    }
    
    // Find min and max tag counts
    const minCount = Math.min(...filteredTags.map(tag => tag.count));
    const maxCount = Math.max(...filteredTags.map(tag => tag.count));
    
    // Sort tags by name for consistent display
    const sortedTags = [...filteredTags].sort((a, b) => a.name.localeCompare(b.name));
    
    // Create and append tag elements
    sortedTags.forEach(tag => {
      const fontSize = calculateTagFontSize(tag.count, minCount, maxCount, 12, 24);
      
      const tagElement = document.createElement("span");
      tagElement.className = `tag ${
        selectedTags.includes(tag.name) 
          ? "bg-blue-100 text-blue-800" 
          : "bg-gray-100 hover:bg-blue-100 hover:text-blue-600"
      } cursor-pointer px-3 py-1.5 rounded-full font-medium inline-flex items-center transition-all`;
      tagElement.style.fontSize = `${fontSize}px`;
      tagElement.setAttribute("data-tag", tag.name);
      tagElement.innerHTML = `${tag.name} <span class="ml-1.5 bg-gray-200 text-gray-700 text-xs rounded-full px-1.5">${tag.count}</span>`;
      
      tagElement.addEventListener("click", () => onTagClick(tag.name));
      
      tagCloudRef.current?.appendChild(tagElement);
    });
  };

  return (
    <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
      <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
        <h2 className="text-xl font-semibold flex items-center">
          <svg 
            xmlns="http://www.w3.org/2000/svg" 
            className="h-5 w-5 mr-2 text-blue-600" 
            viewBox="0 0 20 20" 
            fill="currentColor"
          >
            <path 
              fillRule="evenodd" 
              d="M17.707 9.293a1 1 0 010 1.414l-7 7a1 1 0 01-1.414 0l-7-7A.997.997 0 012 10V5a3 3 0 013-3h5c.256 0 .512.098.707.293l7 7zM5 6a1 1 0 100-2 1 1 0 000 2z" 
              clipRule="evenodd" 
            />
          </svg>
          Tag Cloud
          <span className="ml-2 text-sm font-normal text-gray-500 hidden sm:inline">
            (Click tags to filter bookmarks)
          </span>
        </h2>
        
        {/* Tag Filter Input */}
        <div className="relative">
          <input
            type="text"
            placeholder="Filter tags..."
            className="pl-9 pr-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
            value={internalTagFilter}
            onChange={handleTagFilterChange}
          />
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="h-5 w-5 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400"
            viewBox="0 0 20 20"
            fill="currentColor"
          >
            <path fillRule="evenodd" d="M8 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.476l4.817 4.817a1 1 0 01-1.414 1.414l-4.816-4.816A6 6 0 012 8z" clipRule="evenodd" />
          </svg>
          {internalTagFilter && (
            <button
              className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
              onClick={() => {
                setInternalTagFilter("");
                if (onTagFilterChange) onTagFilterChange("");
              }}
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
              </svg>
            </button>
          )}
        </div>
      </div>
      
      <div 
        ref={tagCloudRef}
        className="flex flex-wrap gap-3 min-h-[120px] max-h-[240px] overflow-y-auto pb-2 custom-scrollbar"
        style={{
          scrollbarWidth: 'thin',
          scrollbarColor: '#c1c1c1 #f1f1f1'
        }}
      >
        {/* Tag elements will be rendered here dynamically */}
      </div>
    </div>
  );
}
