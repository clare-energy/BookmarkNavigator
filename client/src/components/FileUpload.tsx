import { useState, useRef } from "react";
import { BookmarksFileStats } from "@/types";

interface FileUploadProps {
  onUpload: (file: File) => void;
  isUploading: boolean;
  uploadStats?: BookmarksFileStats;
}

export default function FileUpload({ onUpload, isUploading, uploadStats }: FileUploadProps) {
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDrag = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    e.preventDefault();
    
    if (e.target.files && e.target.files[0]) {
      processFile(e.target.files[0]);
    }
  };

  const handleClick = () => {
    if (fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  const processFile = (file: File) => {
    // Validate file type
    if (!file.name.endsWith('.html') && file.type !== 'text/html') {
      alert('Please upload an HTML file');
      return;
    }
    
    onUpload(file);
  };

  return (
    <div className="mb-12">
      <div 
        className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors duration-200 mb-4 ${
          dragActive 
            ? "border-blue-600 bg-blue-50" 
            : "border-gray-300 bg-white hover:bg-gray-50"
        }`}
        onDragEnter={handleDrag}
        onDragOver={handleDrag}
        onDragLeave={handleDrag}
        onDrop={handleDrop}
        onClick={handleClick}
      >
        <div className="flex flex-col items-center justify-center">
          <svg 
            xmlns="http://www.w3.org/2000/svg" 
            className="h-12 w-12 text-blue-600 mb-3"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
            <polyline points="17 8 12 3 7 8" />
            <line x1="12" y1="3" x2="12" y2="15" />
          </svg>
          
          <h3 className="text-xl font-medium mb-2">
            Drag & Drop your bookmarks.html file
          </h3>
          
          <p className="text-gray-500 mb-4">or</p>
          
          <label 
            htmlFor="file-input" 
            className="bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-4 rounded-md transition-colors cursor-pointer"
          >
            Browse Files
          </label>
          
          <input 
            type="file" 
            id="file-input" 
            accept=".html" 
            className="hidden" 
            ref={fileInputRef}
            onChange={handleChange}
          />
          
          <p className="text-sm text-gray-500 mt-4">
            Only Firefox bookmarks HTML export format is supported
          </p>
        </div>
      </div>
      
      {/* Upload Status */}
      {isUploading && (
        <div className="bg-blue-100 border border-blue-400 text-blue-700 rounded-md p-4 mb-4">
          <div className="flex items-center">
            <svg 
              className="animate-spin -ml-1 mr-3 h-5 w-5 text-blue-600" 
              xmlns="http://www.w3.org/2000/svg" 
              fill="none" 
              viewBox="0 0 24 24"
            >
              <circle 
                className="opacity-25" 
                cx="12" 
                cy="12" 
                r="10" 
                stroke="currentColor" 
                strokeWidth="4"
              ></circle>
              <path 
                className="opacity-75" 
                fill="currentColor" 
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
              ></path>
            </svg>
            <span>Processing bookmarks file...</span>
          </div>
        </div>
      )}
      
      {uploadStats && (
        <div className="bg-green-100 border border-green-400 text-green-700 rounded-md p-4 mb-4">
          <div className="flex items-center">
            <svg 
              xmlns="http://www.w3.org/2000/svg" 
              className="h-5 w-5 mr-2" 
              viewBox="0 0 20 20" 
              fill="currentColor"
            >
              <path 
                fillRule="evenodd" 
                d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" 
                clipRule="evenodd" 
              />
            </svg>
            <span>
              Bookmarks file uploaded successfully!{" "}
              <span className="font-medium">{uploadStats.totalBookmarks}</span> bookmarks and{" "}
              <span className="font-medium">{uploadStats.uniqueTags}</span> unique tags found.
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
