import { useEffect, useRef } from "react";
import { Tag } from "@/types";
import { calculateTagFontSize } from "@/lib/bookmarkParser";
import * as d3 from "d3";

interface TagCloudProps {
  tags: Tag[];
  selectedTags: string[];
  onTagClick: (tag: string) => void;
}

export default function TagCloud({ tags, selectedTags, onTagClick }: TagCloudProps) {
  const tagCloudRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!tagCloudRef.current || tags.length === 0) return;

    renderTagCloud();
  }, [tags, selectedTags]);

  const renderTagCloud = () => {
    if (!tagCloudRef.current) return;
    
    // Clear existing content
    while (tagCloudRef.current.firstChild) {
      tagCloudRef.current.removeChild(tagCloudRef.current.firstChild);
    }
    
    // Find min and max tag counts
    const minCount = Math.min(...tags.map(tag => tag.count));
    const maxCount = Math.max(...tags.map(tag => tag.count));
    
    // Sort tags by name for consistent display
    const sortedTags = [...tags].sort((a, b) => a.name.localeCompare(b.name));
    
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
      <h2 className="text-xl font-semibold mb-4 flex items-center">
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
        <span className="ml-2 text-sm font-normal text-gray-500">
          (Click tags to filter bookmarks)
        </span>
      </h2>
      
      <div 
        ref={tagCloudRef}
        className="flex flex-wrap gap-3 min-h-[120px] max-h-[240px] overflow-y-auto pb-2 custom-scrollbar"
        style={{
          scrollbarWidth: 'thin',
          scrollbarColor: '#c1c1c1 #f1f1f1'
        }}
      >
        {tags.length === 0 && (
          <div className="text-gray-500 text-center w-full py-10">
            No tags found. Upload a bookmarks file with tags to see them here.
          </div>
        )}
      </div>
    </div>
  );
}
