import { useRef, useState } from 'react';
import { api } from '../api';

export default function ImageUpload({ currentUrl, onUpload, label = 'Add image' }) {
  const inputRef = useRef();
  const [uploading, setUploading] = useState(false);

  const handleFile = async (file) => {
    if (!file) return;
    setUploading(true);
    try {
      const { url } = await api.uploadImage(file);
      onUpload(url);
    } catch (e) {
      alert('Upload failed: ' + e.message);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="flex flex-col gap-2">
      {currentUrl && (
        <div className="relative inline-block">
          <img src={currentUrl} alt="" className="max-h-40 rounded-lg object-contain border border-gray-600" />
          <button
            type="button"
            onClick={() => onUpload(null)}
            className="absolute top-1 right-1 bg-red-600 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs font-bold hover:bg-red-700"
          >✕</button>
        </div>
      )}
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        disabled={uploading}
        className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-gray-700 hover:bg-gray-600 text-sm text-gray-200 disabled:opacity-50 w-fit"
      >
        {uploading ? (
          <span className="animate-spin">⏳</span>
        ) : (
          <span>🖼</span>
        )}
        {uploading ? 'Uploading…' : label}
      </button>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => handleFile(e.target.files[0])}
      />
    </div>
  );
}
