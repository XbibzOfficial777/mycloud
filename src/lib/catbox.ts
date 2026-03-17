/**
 * Catbox.moe API Integration
 * API Documentation: https://catbox.moe/user/api.php
 */

const CATBOX_API_URL = 'https://catbox.moe/user/api.php';
const CATBOX_USER_HASH = '7eca8a232dfe09aeebe1fa29e';

export interface CatboxUploadResponse {
  success: boolean;
  url?: string;
  error?: string;
}

/**
 * Calculate SHA-256 hash of a file for duplicate detection
 */
export async function calculateFileHash(file: File): Promise<string> {
  const arrayBuffer = await file.arrayBuffer();
  const hashBuffer = await crypto.subtle.digest('SHA-256', arrayBuffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

/**
 * Upload file to Catbox.moe
 */
export async function uploadToCatbox(file: File): Promise<CatboxUploadResponse> {
  try {
    const formData = new FormData();
    formData.append('reqtype', 'fileupload');
    formData.append('userhash', CATBOX_USER_HASH);
    formData.append('fileToUpload', file);

    const response = await fetch(CATBOX_API_URL, {
      method: 'POST',
      body: formData,
    });

    if (!response.ok) {
      return {
        success: false,
        error: `HTTP error: ${response.status}`,
      };
    }

    const result = await response.text();
    
    // Catbox returns the URL on success
    if (result.startsWith('https://')) {
      return {
        success: true,
        url: result.trim(),
      };
    }
    
    // Error response
    return {
      success: false,
      error: result || 'Upload failed',
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Upload failed',
    };
  }
}

/**
 * Delete file from Catbox.moe (requires user account)
 */
export async function deleteFromCatbox(fileUrl: string): Promise<boolean> {
  try {
    // Extract filename from URL
    const filename = fileUrl.split('/').pop();
    if (!filename) return false;

    const formData = new FormData();
    formData.append('reqtype', 'deletefiles');
    formData.append('userhash', CATBOX_USER_HASH);
    formData.append('files', filename);

    const response = await fetch(CATBOX_API_URL, {
      method: 'POST',
      body: formData,
    });

    return response.ok;
  } catch (error) {
    console.error('Error deleting from Catbox:', error);
    return false;
  }
}

/**
 * Generate a short code for file sharing
 */
export function generateShortCode(): string {
  const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let result = '';
  for (let i = 0; i < 8; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

/**
 * Get file extension from filename
 */
export function getFileExtension(filename: string): string {
  return filename.split('.').pop()?.toLowerCase() || '';
}

/**
 * Check if file type is previewable
 */
export function isPreviewable(type: string): boolean {
  const previewableTypes = [
    'image/', // All images
    'video/', // All videos
    'audio/', // All audio
    'application/pdf', // PDF
    'application/msword', // DOC
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document', // DOCX
    'application/vnd.ms-excel', // XLS
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', // XLSX
    'application/vnd.ms-powerpoint', // PPT
    'application/vnd.openxmlformats-officedocument.presentationml.presentation', // PPTX
    'text/plain', // TXT
    'text/html', // HTML
    'text/css', // CSS
    'text/javascript', // JS
    'application/json', // JSON
    'text/markdown', // MD
  ];
  
  return previewableTypes.some(t => type.startsWith(t) || type === t);
}

/**
 * Get preview type category
 */
export function getPreviewType(type: string): 'image' | 'video' | 'audio' | 'pdf' | 'document' | 'code' | 'other' {
  if (type.startsWith('image/')) return 'image';
  if (type.startsWith('video/')) return 'video';
  if (type.startsWith('audio/')) return 'audio';
  if (type === 'application/pdf') return 'pdf';
  if (type.includes('word') || type.includes('document') || type.includes('excel') || type.includes('powerpoint') || type.includes('presentation') || type.includes('spreadsheet')) return 'document';
  if (type.includes('json') || type.includes('javascript') || type.includes('css') || type.includes('html') || type.includes('text/')) return 'code';
  return 'other';
}

/**
 * Format file size for display
 */
export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

/**
 * Get file icon name based on type
 */
export function getFileIcon(type: string): string {
  const previewType = getPreviewType(type);
  switch (previewType) {
    case 'image': return 'image';
    case 'video': return 'video';
    case 'audio': return 'music';
    case 'pdf': return 'file-text';
    case 'document': return 'file-spreadsheet';
    case 'code': return 'code';
    default: return 'file';
  }
}

/**
 * Maximum file size (50MB for Catbox free)
 */
export const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50MB
