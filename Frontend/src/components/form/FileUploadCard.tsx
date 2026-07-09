import React, { useRef } from "react";
import { Upload, X, File, Image as ImageIcon, Video } from "lucide-react";

interface FileUploadCardProps {
  label: string;
  value: string | null;
  onChange: (fileName: string | null) => void;
  error?: string;
  accept?: string;
  type?: "image" | "video" | "document";
}

export function FileUploadCard({ label, value, onChange, error, accept = "*/*", type = "image" }: FileUploadCardProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Fake upload: just save the file name into the form state
      onChange(file.name);
    }
    // Reset input so the same file can be selected again if removed
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleRemove = (e: React.MouseEvent) => {
    e.stopPropagation();
    onChange(null);
  };

  const handleClick = () => {
    fileInputRef.current?.click();
  };

  const Icon = type === "image" ? ImageIcon : type === "video" ? Video : File;

  return (
    <div className="flex flex-col gap-2">
      <span className="text-sm font-medium text-gray-900">{label}</span>
      <div 
        className={`relative border-2 border-dashed rounded-lg p-4 flex flex-col items-center justify-center text-center cursor-pointer transition-colors ${
          error ? 'border-red-300 bg-red-50 hover:bg-red-100' : 'border-gray-300 bg-gray-50 hover:bg-gray-100'
        } ${value ? 'border-orange-300 bg-orange-50' : ''}`}
        onClick={handleClick}
        style={{ minHeight: '120px' }}
      >
        <input 
          type="file"
          ref={fileInputRef}
          className="hidden"
          accept={accept}
          onChange={handleFileChange}
        />
        
        {value ? (
          <>
            <button 
              onClick={handleRemove}
              className="absolute top-2 right-2 p-1 bg-white rounded-full text-gray-500 hover:text-red-500 hover:bg-red-50 transition-colors shadow-sm"
              title="Remove"
            >
              <X size={16} />
            </button>
            <div className="w-12 h-12 rounded-full bg-orange-100 flex items-center justify-center mb-2 text-orange-600">
              <Icon size={24} />
            </div>
            <p className="text-sm font-medium text-gray-900 truncate max-w-full px-4">{value}</p>
            <p className="text-xs text-green-600 font-medium mt-1">Uploaded successfully</p>
          </>
        ) : (
          <>
            <div className="w-10 h-10 rounded-full bg-white flex items-center justify-center mb-2 text-gray-400 shadow-sm">
              <Upload size={20} />
            </div>
            <p className="text-sm font-medium text-gray-700">Click to upload</p>
            <p className="text-xs text-gray-400 mt-1">PNG, JPG, PDF up to 10MB</p>
          </>
        )}
      </div>
      {error && <span className="text-sm text-red-600">{error}</span>}
    </div>
  );
}
