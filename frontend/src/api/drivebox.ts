import { apiDelete, apiGet, apiPatch, apiPost } from './client';
import type { FileItem } from '../types';

type AuthPayload = {
  email: string;
  password: string;
};

type InitUploadPayload = {
  filename: string;
  content_type: string;
};

type RenamePayload = {
  filename: string;
};

type RegisterResponse = {
  id: string;
};

type LoginResponse = {
  status: 'ok';
};

type MeResponse = {
  user: string;
};

type InitUploadResponse = {
  file_id: string;
  upload_url: string;
  storage_key: string;
};

type CompleteUploadResponse = {
  status: 'ready';
};

type DownloadUrlResponse = {
  download_url: string;
};

type RenameResponse = {
  status: 'ok';
};

type LogoutResponse = {
  status: 'logged_out';
};

export function register(email: string, password: string) {
  return apiPost<RegisterResponse, AuthPayload>('/register', { email, password });
}

export function login(email: string, password: string) {
  return apiPost<LoginResponse, AuthPayload>('/login', { email, password });
}

export function me() {
  return apiGet<MeResponse>('/me');
}

export function listFiles() {
  return apiGet<FileItem[]>('/files');
}

export function initUpload(filename: string, contentType: string) {
  return apiPost<InitUploadResponse, InitUploadPayload>('/files/init-upload', {
    filename,
    content_type: contentType,
  });
}

export function completeUpload(fileId: string) {
  return apiPost<CompleteUploadResponse>(`/files/${fileId}/complete`);
}

export function getDownloadUrl(fileId: string) {
  return apiGet<DownloadUrlResponse>(`/files/${fileId}/download-url`);
}

export function renameFile(fileId: string, filename: string) {
  return apiPatch<RenameResponse, RenamePayload>(`/files/${fileId}`, { filename });
}

export function deleteFile(fileId: string) {
  return apiDelete<void>(`/files/${fileId}`);
}

export function logout() {
  return apiPost<LogoutResponse>('/logout');
}
