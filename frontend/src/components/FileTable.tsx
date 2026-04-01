import type { FileItem } from '../types';
import { buttonStyles } from '../styles';

type FileTableProps = {
  files: FileItem[];
  onDownload: (file: FileItem) => void | Promise<void>;
  onRename: (file: FileItem) => void | Promise<void>;
  onDelete: (file: FileItem) => void | Promise<void>;
  disabled?: boolean;
  activeFileId?: string | null;
};

function formatBytes(sizeBytes: number): string {
  if (sizeBytes < 1024) {
    return `${sizeBytes} B`;
  }

  const units = ['KB', 'MB', 'GB', 'TB'];
  let value = sizeBytes / 1024;
  let index = 0;

  while (value >= 1024 && index < units.length - 1) {
    value /= 1024;
    index += 1;
  }

  const rounded = value >= 10 ? Math.round(value) : Math.round(value * 10) / 10;
  return `${rounded} ${units[index]}`;
}

function formatDate(createdAt: string): string {
  const date = new Date(createdAt);
  if (Number.isNaN(date.getTime())) {
    return createdAt;
  }

  return date.toLocaleString();
}

export default function FileTable({
  files,
  onDownload,
  onRename,
  onDelete,
  disabled = false,
  activeFileId = null,
}: FileTableProps) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-slate-200/90 bg-white shadow-[0_16px_40px_-30px_rgba(15,23,42,0.45)]">
      <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
        <thead className="bg-gradient-to-b from-slate-100 to-slate-50 text-xs uppercase tracking-wide text-slate-600">
          <tr>
            <th className="px-4 py-3.5 font-semibold">Name</th>
            <th className="px-4 py-3.5 font-semibold">Size</th>
            <th className="px-4 py-3.5 font-semibold">Created</th>
            <th className="px-4 py-3.5 font-semibold">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-200 bg-white text-slate-600">
          {files.map((file, index) => {
            const rowDisabled = disabled || activeFileId === file.id;

            return (
              <tr
                key={file.id}
                className={`${index % 2 === 1 ? 'bg-slate-50/60' : 'bg-white'} transition-colors duration-150 hover:bg-indigo-50/80`}
              >
                <td className="whitespace-nowrap px-4 py-3 font-medium text-slate-800">{file.filename}</td>
                <td className="whitespace-nowrap px-4 py-3">{formatBytes(file.size_bytes)}</td>
                <td className="whitespace-nowrap px-4 py-3">{formatDate(file.created_at)}</td>
                <td className="whitespace-nowrap px-4 py-3">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void onDownload(file)}
                      disabled={rowDisabled}
                      className={buttonStyles.primarySm}
                    >
                      Download
                    </button>
                    <button
                      type="button"
                      onClick={() => void onRename(file)}
                      disabled={rowDisabled}
                      className={buttonStyles.secondarySm}
                    >
                      Rename
                    </button>
                    <button
                      type="button"
                      onClick={() => void onDelete(file)}
                      disabled={rowDisabled}
                      className={buttonStyles.dangerSm}
                    >
                      Delete
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
