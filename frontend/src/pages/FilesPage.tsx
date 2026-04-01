import { useCallback, useEffect, useRef, useState } from 'react';
import { ApiError } from '../api/client';
import {
  completeUpload,
  deleteFile,
  getDownloadUrl,
  initUpload,
  listFiles,
  logout,
  renameFile,
} from '../api/drivebox';
import FileTable from '../components/FileTable';
import UploadButton from '../components/UploadButton';
import Modal from '../components/ui/Modal';
import { buttonStyles, surfaceStyles } from '../styles';
import type { FileItem } from '../types';

type FilesPageProps = {
  onLogout: () => void;
};

function getErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }

  return 'Something went wrong. Please try again.';
}

export default function FilesPage({ onLogout }: FilesPageProps) {
  const [files, setFiles] = useState<FileItem[]>([]);
  const [isLoadingFiles, setIsLoadingFiles] = useState(true);
  const [isUploading, setIsUploading] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [downloadFileId, setDownloadFileId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [renameFileTarget, setRenameFileTarget] = useState<FileItem | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const [renameError, setRenameError] = useState<string | null>(null);
  const [isRenaming, setIsRenaming] = useState(false);

  const [deleteFileTarget, setDeleteFileTarget] = useState<FileItem | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const renameInputRef = useRef<HTMLInputElement>(null);
  const deleteCancelButtonRef = useRef<HTMLButtonElement>(null);

  const loadFiles = useCallback(async () => {
    setIsLoadingFiles(true);
    setError(null);

    try {
      const response = await listFiles();
      setFiles(response);
    } catch (loadError) {
      if (loadError instanceof ApiError && loadError.status === 401) {
        onLogout();
        return;
      }

      setError(getErrorMessage(loadError));
    } finally {
      setIsLoadingFiles(false);
    }
  }, [onLogout]);

  useEffect(() => {
    void loadFiles();
  }, [loadFiles]);

  const handleUpload = async (file: File) => {
    const contentType = file.type || 'application/octet-stream';
    setError(null);
    setIsUploading(true);

    try {
      const { file_id: fileId, upload_url: uploadUrl } = await initUpload(file.name, contentType);
      const uploadResponse = await fetch(uploadUrl, {
        method: 'PUT',
        headers: {
          'Content-Type': contentType,
        },
        body: file,
      });

      if (!uploadResponse.ok) {
        const uploadErrorText = await uploadResponse.text().catch(() => '');
        throw new Error(uploadErrorText || `Upload failed with status ${uploadResponse.status}`);
      }

      await completeUpload(fileId);
      await loadFiles();
    } catch (uploadError) {
      if (uploadError instanceof ApiError && uploadError.status === 401) {
        onLogout();
        return;
      }

      setError(getErrorMessage(uploadError));
    } finally {
      setIsUploading(false);
    }
  };

  const handleDownload = async (file: FileItem) => {
    setError(null);
    setDownloadFileId(file.id);

    try {
      const response = await getDownloadUrl(file.id);
      window.location.href = response.download_url;
    } catch (downloadError) {
      if (downloadError instanceof ApiError && downloadError.status === 401) {
        onLogout();
        return;
      }

      setError(getErrorMessage(downloadError));
    } finally {
      setDownloadFileId(null);
    }
  };

  const openRenameModal = (file: FileItem) => {
    setRenameFileTarget(file);
    setRenameValue(file.filename);
    setRenameError(null);
  };

  const closeRenameModal = () => {
    if (isRenaming) {
      return;
    }

    setRenameFileTarget(null);
    setRenameValue('');
    setRenameError(null);
  };

  const openDeleteModal = (file: FileItem) => {
    setDeleteFileTarget(file);
    setDeleteError(null);
  };

  const closeDeleteModal = () => {
    if (isDeleting) {
      return;
    }

    setDeleteFileTarget(null);
    setDeleteError(null);
  };

  const handleRenameSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!renameFileTarget) {
      return;
    }

    const nextFilename = renameValue.trim();
    if (!nextFilename || nextFilename === renameFileTarget.filename || isRenaming) {
      return;
    }

    setRenameError(null);
    setIsRenaming(true);

    try {
      await renameFile(renameFileTarget.id, nextFilename);
      setRenameFileTarget(null);
      setRenameValue('');
      setRenameError(null);
      await loadFiles();
    } catch (renameActionError) {
      if (renameActionError instanceof ApiError && renameActionError.status === 401) {
        onLogout();
        return;
      }

      setRenameError(getErrorMessage(renameActionError));
    } finally {
      setIsRenaming(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteFileTarget || isDeleting) {
      return;
    }

    setDeleteError(null);
    setIsDeleting(true);

    try {
      await deleteFile(deleteFileTarget.id);
      setDeleteFileTarget(null);
      setDeleteError(null);
      await loadFiles();
    } catch (deleteActionError) {
      if (deleteActionError instanceof ApiError && deleteActionError.status === 401) {
        onLogout();
        return;
      }

      setDeleteError(getErrorMessage(deleteActionError));
    } finally {
      setIsDeleting(false);
    }
  };

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await logout();
    } catch {
      // Even if logout fails, transition to anonymous state to keep UX simple.
    } finally {
      setFiles([]);
      setIsLoadingFiles(false);
      setIsUploading(false);
      setDownloadFileId(null);
      setError(null);

      setRenameFileTarget(null);
      setRenameValue('');
      setRenameError(null);
      setIsRenaming(false);

      setDeleteFileTarget(null);
      setDeleteError(null);
      setIsDeleting(false);

      setIsLoggingOut(false);
      onLogout();
    }
  };

  const trimmedRename = renameValue.trim();
  const canSubmitRename =
    Boolean(renameFileTarget) && Boolean(trimmedRename) && trimmedRename !== renameFileTarget?.filename && !isRenaming;

  const isModalOpen = Boolean(renameFileTarget) || Boolean(deleteFileTarget);
  const isBusy = isLoadingFiles || isUploading || isLoggingOut || isRenaming || isDeleting || Boolean(downloadFileId);
  const isInteractionLocked = isBusy || isModalOpen;
  const activeFileId =
    downloadFileId ?? (isRenaming ? renameFileTarget?.id ?? null : isDeleting ? deleteFileTarget?.id ?? null : null);

  return (
    <div className="min-h-screen text-slate-800">
      <header className={surfaceStyles.appBar}>
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <span className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-indigo-600 shadow-lg shadow-indigo-500/30">
              <span className="h-3.5 w-3.5 rounded bg-white/95" />
              <span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full bg-sky-300 ring-2 ring-white/90" />
            </span>
            <div>
              <h1 className="text-lg font-semibold tracking-tight text-slate-800">Drivebox</h1>
              <p className="text-xs text-slate-500">Your personal cloud workspace</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void handleLogout()}
            disabled={isLoggingOut}
            className={buttonStyles.secondaryMd}
          >
            {isLoggingOut ? 'Logging out...' : 'Logout'}
          </button>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
        <section className={surfaceStyles.contentCard}>
          {error ? (
            <div className={`mb-4 ${surfaceStyles.bannerError}`}>
              <p className="font-medium">Request failed</p>
              <p className="mt-0.5">{error}</p>
            </div>
          ) : null}

          <div className="mb-4">
            <UploadButton onFileSelect={handleUpload} isUploading={isUploading} disabled={isInteractionLocked} />
          </div>

          {isLoadingFiles ? (
            <div className="rounded-2xl border border-slate-200 bg-slate-50/80 px-6 py-10 text-center shadow-inner shadow-slate-200/60">
              <div className="mx-auto mb-4 h-10 w-10 animate-pulse rounded-full bg-indigo-100 ring-8 ring-indigo-50" />
              <p className="text-sm font-medium text-slate-700">Loading files...</p>
              <p className="mt-1 text-xs text-slate-500">Fetching your latest uploads.</p>
            </div>
          ) : files.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50/80 px-6 py-10 text-center shadow-inner shadow-slate-200/70">
              <svg
                aria-hidden="true"
                viewBox="0 0 64 64"
                className="mx-auto mb-4 h-14 w-14 text-indigo-400"
                fill="none"
              >
                <rect x="10" y="14" width="44" height="36" rx="8" className="fill-indigo-50 stroke-current" strokeWidth="2" />
                <path d="M24 30h16M24 36h10" className="stroke-indigo-400" strokeWidth="2.5" strokeLinecap="round" />
                <path d="M34 24l6 6-6 6" className="stroke-indigo-500" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <p className="text-sm font-medium text-slate-700">No files yet</p>
              <p className="mt-1 text-xs text-slate-500">Upload your first file to start building your Drivebox library.</p>
            </div>
          ) : (
            <FileTable
              files={files}
              onDownload={handleDownload}
              onRename={openRenameModal}
              onDelete={openDeleteModal}
              disabled={isInteractionLocked}
              activeFileId={activeFileId}
            />
          )}
        </section>
      </main>

      <Modal
        open={Boolean(renameFileTarget)}
        onClose={closeRenameModal}
        disableClose={isRenaming}
        title="Rename file"
        description="Choose a new name for your file."
        initialFocusRef={renameInputRef}
      >
        <form className="space-y-4" onSubmit={handleRenameSubmit}>
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-slate-700">Filename</span>
            <input
              ref={renameInputRef}
              type="text"
              value={renameValue}
              onChange={(event) => setRenameValue(event.target.value)}
              disabled={isRenaming}
              className="w-full rounded-xl border border-slate-300/90 bg-white/95 px-3.5 py-2.5 text-sm text-slate-800 shadow-sm shadow-slate-200/60 outline-none transition-all duration-200 placeholder:text-slate-400 focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100 disabled:cursor-not-allowed disabled:bg-slate-100/80"
            />
          </label>

          {renameError ? (
            <div className={surfaceStyles.bannerError}>
              <p className="font-medium">Rename failed</p>
              <p className="mt-0.5">{renameError}</p>
            </div>
          ) : null}

          <div className="flex items-center justify-end gap-3">
            <button type="button" onClick={closeRenameModal} disabled={isRenaming} className={buttonStyles.secondaryMd}>
              Cancel
            </button>
            <button type="submit" disabled={!canSubmitRename} className={buttonStyles.primaryMd}>
              {isRenaming ? 'Saving...' : 'Save'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(deleteFileTarget)}
        onClose={closeDeleteModal}
        disableClose={isDeleting}
        title="Delete file"
        description="This will permanently delete the file."
        initialFocusRef={deleteCancelButtonRef}
      >
        <div className="space-y-4">
          <div className="rounded-xl border border-red-100 bg-red-50/70 px-3.5 py-3 text-sm text-red-700">
            <p>
              You are about to delete <span className="font-semibold">{deleteFileTarget?.filename}</span>.
            </p>
            <p className="mt-1">This will permanently delete the file.</p>
          </div>

          {deleteError ? (
            <div className={surfaceStyles.bannerError}>
              <p className="font-medium">Delete failed</p>
              <p className="mt-0.5">{deleteError}</p>
            </div>
          ) : null}

          <div className="flex items-center justify-end gap-3">
            <button
              ref={deleteCancelButtonRef}
              type="button"
              onClick={closeDeleteModal}
              disabled={isDeleting}
              className={buttonStyles.secondaryMd}
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => void handleDeleteConfirm()}
              disabled={isDeleting}
              className={buttonStyles.dangerMd}
            >
              {isDeleting ? (
                <span className="flex items-center gap-2">
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/60 border-t-white" />
                  Deleting...
                </span>
              ) : (
                'Delete'
              )}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
