import { useRef, useState } from 'react';
import { buttonStyles } from '../styles';

type UploadButtonProps = {
  onFileSelect: (file: File) => void | Promise<void>;
  disabled?: boolean;
  isUploading?: boolean;
};

export default function UploadButton({ onFileSelect, disabled = false, isUploading = false }: UploadButtonProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [selectedFileName, setSelectedFileName] = useState<string>('');
  const isDisabled = disabled || isUploading;

  const handlePickFile = () => {
    if (isDisabled) {
      return;
    }

    inputRef.current?.click();
  };

  const handleChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    setSelectedFileName(file.name);
    try {
      await onFileSelect(file);
    } finally {
      event.target.value = '';
    }
  };

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <button
        type="button"
        onClick={handlePickFile}
        disabled={isDisabled}
        className={buttonStyles.primaryMd}
      >
        {isUploading ? 'Uploading...' : 'Upload File'}
      </button>
      <div className="min-h-[24px]">
        {selectedFileName ? (
          <p className="inline-flex max-w-full items-center rounded-full border border-indigo-100 bg-indigo-50 px-3 py-1 text-sm text-indigo-700">
            <span className="truncate">Selected: {selectedFileName}</span>
          </p>
        ) : (
          <p className="text-sm text-slate-500">No file selected</p>
        )}
      </div>
      <input ref={inputRef} type="file" className="hidden" onChange={handleChange} disabled={isDisabled} />
    </div>
  );
}
