import { ref, set, get, remove, push, update, DataSnapshot, serverTimestamp } from 'firebase/database';
import { ref as storageRef, uploadBytes, getDownloadURL, deleteObject } from 'firebase/storage';
import { database, storage, CHUNK_SIZE, MAX_FILE_SIZE } from './firebase';
import { 
  FileMetadata, 
  FileData, 
  Profile, 
  UploadProgressCallback, 
  UploadResult,
  ChunkData,
  WebCloudFile 
} from '@/types/firebase';

// =====================================================
// Firebase Realtime Database - File URL Storage
// =====================================================

/**
 * Save file URL to Firebase Realtime Database
 * This stores file metadata including the catbox URL
 */
export const saveFileUrl = async (
  fileData: {
    id: string;
    name: string;
    size: number;
    type: string;
    url: string;  // Catbox URL
    shortCode: string;
    userId: string;
    hash?: string;
  }
): Promise<boolean> => {
  try {
    const fileRef = ref(database, `files/${fileData.shortCode}`);
    await set(fileRef, {
      id: fileData.id,
      name: fileData.name,
      size: fileData.size,
      type: fileData.type,
      url: fileData.url,
      shortCode: fileData.shortCode,
      userId: fileData.userId,
      hash: fileData.hash || '',
      clicks: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
    return true;
  } catch (error) {
    console.error('Error saving file URL to Firebase:', error);
    return false;
  }
};

/**
 * Get file info by short code from Firebase Realtime Database
 */
export const getFileByShortCode = async (shortCode: string): Promise<WebCloudFile | null> => {
  try {
    const fileRef = ref(database, `files/${shortCode}`);
    const snapshot = await get(fileRef);

    if (!snapshot.exists()) {
      return null;
    }

    const data = snapshot.val();
    return {
      id: data.id,
      name: data.name,
      size: data.size,
      type: data.type,
      url: data.url,
      shortCode: data.shortCode,
      clicks: data.clicks || 0,
      createdAt: new Date(data.createdAt),
      updatedAt: data.updatedAt ? new Date(data.updatedAt) : undefined,
    };
  } catch (error) {
    console.error('Error getting file from Firebase:', error);
    return null;
  }
};

/**
 * Get all files for a user from Firebase Realtime Database
 */
export const getUserFilesFromFirebase = async (userId: string): Promise<WebCloudFile[]> => {
  try {
    const filesRef = ref(database, 'files');
    const snapshot = await get(filesRef);

    if (!snapshot.exists()) {
      return [];
    }

    const files: WebCloudFile[] = [];
    snapshot.forEach((childSnapshot: DataSnapshot) => {
      const data = childSnapshot.val();
      if (data.userId === userId) {
        files.push({
          id: data.id,
          name: data.name,
          size: data.size,
          type: data.type,
          url: data.url,
          shortCode: data.shortCode,
          clicks: data.clicks || 0,
          createdAt: new Date(data.createdAt),
          updatedAt: data.updatedAt ? new Date(data.updatedAt) : undefined,
        });
      }
    });

    // Sort by upload date, newest first
    return files.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  } catch (error) {
    console.error('Error getting user files from Firebase:', error);
    return [];
  }
};

/**
 * Increment click count for a file
 */
export const incrementFileClicks = async (shortCode: string): Promise<boolean> => {
  try {
    const fileRef = ref(database, `files/${shortCode}`);
    const snapshot = await get(fileRef);

    if (!snapshot.exists()) {
      return false;
    }

    const data = snapshot.val();
    await update(fileRef, {
      clicks: (data.clicks || 0) + 1,
      updatedAt: new Date().toISOString(),
    });
    return true;
  } catch (error) {
    console.error('Error incrementing file clicks:', error);
    return false;
  }
};

/**
 * Delete file from Firebase Realtime Database
 */
export const deleteFileFromFirebase = async (shortCode: string): Promise<boolean> => {
  try {
    const fileRef = ref(database, `files/${shortCode}`);
    await remove(fileRef);
    return true;
  } catch (error) {
    console.error('Error deleting file from Firebase:', error);
    return false;
  }
};

/**
 * Rename file in Firebase Realtime Database
 */
export const renameFileInFirebase = async (shortCode: string, newName: string): Promise<boolean> => {
  try {
    const fileRef = ref(database, `files/${shortCode}`);
    await update(fileRef, {
      name: newName,
      updatedAt: new Date().toISOString(),
    });
    return true;
  } catch (error) {
    console.error('Error renaming file in Firebase:', error);
    return false;
  }
};

// =====================================================
// Firebase Realtime Database - URL Shortener Storage
// =====================================================

/**
 * Shortened URL interface
 */
export interface ShortenedUrl {
  id: string;
  originalUrl: string;
  shortCode: string;
  title?: string;
  clicks: number;
  userId: string;
  createdAt: Date;
  updatedAt?: Date;
}

/**
 * Save shortened URL to Firebase Realtime Database
 */
export const saveShortenedUrl = async (
  urlData: {
    id: string;
    originalUrl: string;
    shortCode: string;
    userId: string;
    title?: string;
  }
): Promise<boolean> => {
  try {
    const urlRef = ref(database, `urls/${urlData.shortCode}`);
    await set(urlRef, {
      id: urlData.id,
      originalUrl: urlData.originalUrl,
      shortCode: urlData.shortCode,
      userId: urlData.userId,
      title: urlData.title || '',
      clicks: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
    return true;
  } catch (error) {
    console.error('Error saving shortened URL to Firebase:', error);
    return false;
  }
};

/**
 * Get shortened URL by short code from Firebase Realtime Database
 */
export const getShortenedUrl = async (shortCode: string): Promise<ShortenedUrl | null> => {
  try {
    const urlRef = ref(database, `urls/${shortCode}`);
    const snapshot = await get(urlRef);

    if (!snapshot.exists()) {
      return null;
    }

    const data = snapshot.val();
    return {
      id: data.id,
      originalUrl: data.originalUrl,
      shortCode: data.shortCode,
      title: data.title || undefined,
      clicks: data.clicks || 0,
      userId: data.userId,
      createdAt: new Date(data.createdAt),
      updatedAt: data.updatedAt ? new Date(data.updatedAt) : undefined,
    };
  } catch (error) {
    console.error('Error getting shortened URL from Firebase:', error);
    return null;
  }
};

/**
 * Check if short code exists in Firebase
 */
export const checkShortCodeExists = async (shortCode: string): Promise<boolean> => {
  try {
    const urlRef = ref(database, `urls/${shortCode}`);
    const snapshot = await get(urlRef);
    return snapshot.exists();
  } catch (error) {
    console.error('Error checking short code existence:', error);
    return false;
  }
};

/**
 * Get all URLs for a user from Firebase Realtime Database
 */
export const getUserUrlsFromFirebase = async (userId: string): Promise<ShortenedUrl[]> => {
  try {
    const urlsRef = ref(database, 'urls');
    const snapshot = await get(urlsRef);

    if (!snapshot.exists()) {
      return [];
    }

    const urls: ShortenedUrl[] = [];
    snapshot.forEach((childSnapshot: DataSnapshot) => {
      const data = childSnapshot.val();
      if (data.userId === userId) {
        urls.push({
          id: data.id,
          originalUrl: data.originalUrl,
          shortCode: data.shortCode,
          title: data.title || undefined,
          clicks: data.clicks || 0,
          userId: data.userId,
          createdAt: new Date(data.createdAt),
          updatedAt: data.updatedAt ? new Date(data.updatedAt) : undefined,
        });
      }
    });

    // Sort by creation date, newest first
    return urls.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  } catch (error) {
    console.error('Error getting user URLs from Firebase:', error);
    return [];
  }
};

/**
 * Increment click count for a shortened URL
 */
export const incrementUrlClicks = async (shortCode: string): Promise<boolean> => {
  try {
    const urlRef = ref(database, `urls/${shortCode}`);
    const snapshot = await get(urlRef);

    if (!snapshot.exists()) {
      return false;
    }

    const data = snapshot.val();
    await update(urlRef, {
      clicks: (data.clicks || 0) + 1,
      updatedAt: new Date().toISOString(),
    });
    return true;
  } catch (error) {
    console.error('Error incrementing URL clicks:', error);
    return false;
  }
};

/**
 * Delete shortened URL from Firebase Realtime Database
 */
export const deleteShortenedUrl = async (shortCode: string): Promise<boolean> => {
  try {
    const urlRef = ref(database, `urls/${shortCode}`);
    await remove(urlRef);
    
    // Also delete all visits for this URL
    const visitsRef = ref(database, `visits/${shortCode}`);
    await remove(visitsRef);
    
    return true;
  } catch (error) {
    console.error('Error deleting shortened URL from Firebase:', error);
    return false;
  }
};

/**
 * Reset all visits/statistics for a short URL (keeps the URL)
 */
export const resetVisitsForUrl = async (shortCode: string): Promise<boolean> => {
  try {
    // Delete all visits for this URL
    const visitsRef = ref(database, `visits/${shortCode}`);
    await remove(visitsRef);
    
    // Reset click count to 0
    const urlRef = ref(database, `urls/${shortCode}`);
    await update(urlRef, {
      clicks: 0,
      updatedAt: new Date().toISOString(),
    });
    
    console.log('[Firebase] Reset visits for:', shortCode);
    return true;
  } catch (error) {
    console.error('Error resetting visits for URL:', error);
    return false;
  }
};

// =====================================================
// Firebase Realtime Database - Visit Tracking
// =====================================================

/**
 * Visit data interface - detailed tracking
 */
export interface UrlVisit {
  id: string;
  shortCode: string;
  // Network info
  ip: string | null;
  isp: string | null;
  org: string | null;
  as: string | null; // Autonomous System
  // Location info
  country: string | null;
  countryCode: string | null;
  city: string | null;
  region: string | null;
  regionName: string | null;
  timezone: string | null;
  latitude: number | null;
  longitude: number | null;
  // Device info
  userAgent: string | null;
  device: string | null;
  deviceBrand: string | null;
  deviceModel: string | null;
  browser: string | null;
  browserVersion: string | null;
  os: string | null;
  osVersion: string | null;
  // Screen info
  screenWidth: number | null;
  screenHeight: number | null;
  screenResolution: string | null;
  devicePixelRatio: number | null;
  // Browser info
  language: string | null;
  languages: string | null;
  platform: string | null;
  cookiesEnabled: boolean | null;
  doNotTrack: string | null;
  // Referrer
  referer: string | null;
  // Timestamp
  createdAt: Date;
}

/**
 * Save a visit record to Firebase
 */
export const saveVisit = async (visitData: Omit<UrlVisit, 'id' | 'createdAt'>): Promise<string | null> => {
  try {
    const visitId = `${Date.now()}-${Math.random().toString(36).substring(2, 11)}`;
    const visitRef = ref(database, `visits/${visitData.shortCode}/${visitId}`);
    await set(visitRef, {
      id: visitId,
      shortCode: visitData.shortCode,
      ip: visitData.ip || null,
      isp: visitData.isp || null,
      org: visitData.org || null,
      as: visitData.as || null,
      country: visitData.country || null,
      countryCode: visitData.countryCode || null,
      city: visitData.city || null,
      region: visitData.region || null,
      regionName: visitData.regionName || null,
      timezone: visitData.timezone || null,
      latitude: visitData.latitude || null,
      longitude: visitData.longitude || null,
      userAgent: visitData.userAgent || null,
      device: visitData.device || null,
      deviceBrand: visitData.deviceBrand || null,
      deviceModel: visitData.deviceModel || null,
      browser: visitData.browser || null,
      browserVersion: visitData.browserVersion || null,
      os: visitData.os || null,
      osVersion: visitData.osVersion || null,
      screenWidth: visitData.screenWidth || null,
      screenHeight: visitData.screenHeight || null,
      screenResolution: visitData.screenResolution || null,
      devicePixelRatio: visitData.devicePixelRatio || null,
      language: visitData.language || null,
      languages: visitData.languages || null,
      platform: visitData.platform || null,
      cookiesEnabled: visitData.cookiesEnabled ?? null,
      doNotTrack: visitData.doNotTrack || null,
      referer: visitData.referer || null,
      createdAt: new Date().toISOString(),
    });
    return visitId;
  } catch (error) {
    console.error('Error saving visit to Firebase:', error);
    return null;
  }
};

/**
 * Get all visits for a short URL
 */
export const getVisitsForUrl = async (shortCode: string): Promise<UrlVisit[]> => {
  try {
    const visitsRef = ref(database, `visits/${shortCode}`);
    const snapshot = await get(visitsRef);

    if (!snapshot.exists()) {
      return [];
    }

    const visits: UrlVisit[] = [];
    snapshot.forEach((childSnapshot: DataSnapshot) => {
      const data = childSnapshot.val();
      visits.push({
        id: data.id,
        shortCode: data.shortCode,
        ip: data.ip || null,
        isp: data.isp || null,
        org: data.org || null,
        as: data.as || null,
        country: data.country || null,
        countryCode: data.countryCode || null,
        city: data.city || null,
        region: data.region || null,
        regionName: data.regionName || null,
        timezone: data.timezone || null,
        latitude: data.latitude || null,
        longitude: data.longitude || null,
        userAgent: data.userAgent || null,
        device: data.device || null,
        deviceBrand: data.deviceBrand || null,
        deviceModel: data.deviceModel || null,
        browser: data.browser || null,
        browserVersion: data.browserVersion || null,
        os: data.os || null,
        osVersion: data.osVersion || null,
        screenWidth: data.screenWidth || null,
        screenHeight: data.screenHeight || null,
        screenResolution: data.screenResolution || null,
        devicePixelRatio: data.devicePixelRatio || null,
        language: data.language || null,
        languages: data.languages || null,
        platform: data.platform || null,
        cookiesEnabled: data.cookiesEnabled ?? null,
        doNotTrack: data.doNotTrack || null,
        referer: data.referer || null,
        createdAt: new Date(data.createdAt),
      });
    });

    // Sort by creation date, newest first
    return visits.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  } catch (error) {
    console.error('Error getting visits from Firebase:', error);
    return [];
  }
};

/**
 * Get visit statistics for a short URL
 */
export const getVisitStats = async (shortCode: string): Promise<{
  totalVisits: number;
  uniqueVisitors: number;
  countries: { country: string; countryCode: string; count: number }[];
  cities: { city: string; country: string; count: number }[];
  devices: { device: string; count: number }[];
  browsers: { browser: string; count: number }[];
  osList: { os: string; count: number }[];
  screenResolutions: { resolution: string; count: number }[];
  languages: { language: string; count: number }[];
  isps: { isp: string; count: number }[];
}> => {
  try {
    const visits = await getVisitsForUrl(shortCode);
    
    const countryMap = new Map<string, { countryCode: string; count: number }>();
    const cityMap = new Map<string, { country: string; count: number }>();
    const deviceMap = new Map<string, number>();
    const browserMap = new Map<string, number>();
    const osMap = new Map<string, number>();
    const resolutionMap = new Map<string, number>();
    const languageMap = new Map<string, number>();
    const ispMap = new Map<string, number>();
    const uniqueIps = new Set<string>();

    visits.forEach(visit => {
      // Track unique visitors
      if (visit.ip) uniqueIps.add(visit.ip);

      if (visit.country) {
        const existing = countryMap.get(visit.country) || { countryCode: visit.countryCode || '', count: 0 };
        countryMap.set(visit.country, { 
          countryCode: visit.countryCode || existing.countryCode, 
          count: existing.count + 1 
        });
      }
      if (visit.city) {
        const existing = cityMap.get(visit.city) || { country: visit.country || '', count: 0 };
        cityMap.set(visit.city, { 
          country: visit.country || existing.country, 
          count: existing.count + 1 
        });
      }
      if (visit.device) {
        deviceMap.set(visit.device, (deviceMap.get(visit.device) || 0) + 1);
      }
      if (visit.browser) {
        browserMap.set(visit.browser, (browserMap.get(visit.browser) || 0) + 1);
      }
      if (visit.os) {
        osMap.set(visit.os, (osMap.get(visit.os) || 0) + 1);
      }
      if (visit.screenResolution) {
        resolutionMap.set(visit.screenResolution, (resolutionMap.get(visit.screenResolution) || 0) + 1);
      }
      if (visit.language) {
        languageMap.set(visit.language, (languageMap.get(visit.language) || 0) + 1);
      }
      if (visit.isp) {
        ispMap.set(visit.isp, (ispMap.get(visit.isp) || 0) + 1);
      }
    });

    return {
      totalVisits: visits.length,
      uniqueVisitors: uniqueIps.size,
      countries: Array.from(countryMap.entries())
        .map(([country, data]) => ({ country, countryCode: data.countryCode, count: data.count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 10),
      cities: Array.from(cityMap.entries())
        .map(([city, data]) => ({ city, country: data.country, count: data.count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 10),
      devices: Array.from(deviceMap.entries())
        .map(([device, count]) => ({ device, count }))
        .sort((a, b) => b.count - a.count),
      browsers: Array.from(browserMap.entries())
        .map(([browser, count]) => ({ browser, count }))
        .sort((a, b) => b.count - a.count),
      osList: Array.from(osMap.entries())
        .map(([os, count]) => ({ os, count }))
        .sort((a, b) => b.count - a.count),
      screenResolutions: Array.from(resolutionMap.entries())
        .map(([resolution, count]) => ({ resolution, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 5),
      languages: Array.from(languageMap.entries())
        .map(([language, count]) => ({ language, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 5),
      isps: Array.from(ispMap.entries())
        .map(([isp, count]) => ({ isp, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 5),
    };
  } catch (error) {
    console.error('Error getting visit stats:', error);
    return {
      totalVisits: 0,
      uniqueVisitors: 0,
      countries: [],
      cities: [],
      devices: [],
      browsers: [],
      osList: [],
      screenResolutions: [],
      languages: [],
      isps: [],
    };
  }
};

// =====================================================
// Firebase Realtime Database - User Profile Storage
// =====================================================

/**
 * Generate a unique file ID
 */
const generateFileId = (): string => {
  return `${Date.now()}-${Math.random().toString(36).substring(2, 11)}`;
};

/**
 * Convert Blob to Base64 string
 */
const blobToBase64 = async (blob: Blob): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = reader.result as string;
      // Remove data URL prefix
      const base64 = result.split(',')[1];
      resolve(base64);
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
};

/**
 * Convert Base64 string to Blob
 */
const base64ToBlob = (base64: string, mimeType: string): Blob => {
  const byteCharacters = atob(base64);
  const byteNumbers = new Array(byteCharacters.length);
  for (let i = 0; i < byteCharacters.length; i++) {
    byteNumbers[i] = byteCharacters.charCodeAt(i);
  }
  const byteArray = new Uint8Array(byteNumbers);
  return new Blob([byteArray], { type: mimeType });
};

/**
 * Calculate simple hash for file integrity
 */
const calculateHash = async (data: string): Promise<string> => {
  const encoder = new TextEncoder();
  const dataBuffer = encoder.encode(data);
  const hashBuffer = await crypto.subtle.digest('SHA-256', dataBuffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('').substring(0, 16);
};

/**
 * Upload a file as chunks (1MB chunks)
 * This approach stores file chunks in Firebase Realtime Database
 */
export const uploadFileAsChunks = async (
  file: File,
  userId: string,
  onProgress?: UploadProgressCallback
): Promise<UploadResult> => {
  try {
    // Validate file size
    if (file.size > MAX_FILE_SIZE) {
      return {
        success: false,
        error: `File size exceeds maximum allowed size of ${MAX_FILE_SIZE / (1024 * 1024)}MB`,
      };
    }

    const fileId = generateFileId();
    const totalChunks = Math.ceil(file.size / CHUNK_SIZE);
    const fileHash = await calculateHash(`${file.name}-${file.size}-${Date.now()}`);

    // Create file metadata
    const metadata: FileMetadata = {
      id: fileId,
      name: file.name,
      size: file.size,
      type: file.type || 'application/octet-stream',
      uploadedAt: new Date(),
      updatedAt: new Date(),
      userId,
      path: `users/${userId}/files/${fileId}`,
      chunks: totalChunks,
      hash: fileHash,
    };

    // Upload chunks
    for (let chunkIndex = 0; chunkIndex < totalChunks; chunkIndex++) {
      const start = chunkIndex * CHUNK_SIZE;
      const end = Math.min(start + CHUNK_SIZE, file.size);
      const chunkBlob = file.slice(start, end);
      
      // Convert chunk to base64
      const chunkBase64 = await blobToBase64(chunkBlob);
      const chunkHash = await calculateHash(chunkBase64);

      const chunkData: ChunkData = {
        chunkIndex,
        totalChunks,
        data: chunkBase64,
        hash: chunkHash,
      };

      // Store chunk in database
      const chunkRef = ref(database, `users/${userId}/files/${fileId}/chunks/${chunkIndex}`);
      await set(chunkRef, chunkData);

      // Report progress
      if (onProgress) {
        const bytesTransferred = end;
        const progress = (bytesTransferred / file.size) * 100;
        onProgress(progress, bytesTransferred, file.size);
      }
    }

    // Store metadata
    const metadataRef = ref(database, `users/${userId}/files/${fileId}/metadata`);
    await set(metadataRef, {
      ...metadata,
      uploadedAt: metadata.uploadedAt.toISOString(),
      updatedAt: metadata.updatedAt.toISOString(),
    });

    // Update user profile storage stats
    const profileRef = ref(database, `users/${userId}/profile`);
    const profileSnapshot = await get(profileRef);
    if (profileSnapshot.exists()) {
      const profile = profileSnapshot.val();
      await update(profileRef, {
        storageUsed: (profile.storageUsed || 0) + file.size,
        fileCount: (profile.fileCount || 0) + 1,
        updatedAt: new Date().toISOString(),
      });
    }

    return { success: true, fileId };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Upload failed';
    return { success: false, error: errorMessage };
  }
};

/**
 * Get all files for a user
 */
export const getUserFiles = async (userId: string): Promise<FileMetadata[]> => {
  try {
    const filesRef = ref(database, `users/${userId}/files`);
    const snapshot = await get(filesRef);

    if (!snapshot.exists()) {
      return [];
    }

    const files: FileMetadata[] = [];
    snapshot.forEach((childSnapshot: DataSnapshot) => {
      const fileData = childSnapshot.val();
      if (fileData.metadata) {
        files.push({
          ...fileData.metadata,
          uploadedAt: new Date(fileData.metadata.uploadedAt),
          updatedAt: new Date(fileData.metadata.updatedAt),
        });
      }
    });

    // Sort by upload date, newest first
    return files.sort((a, b) => b.uploadedAt.getTime() - a.uploadedAt.getTime());
  } catch (error) {
    console.error('Error getting user files:', error);
    return [];
  }
};

/**
 * Get file data (metadata + content) for a specific file
 */
export const getFileData = async (userId: string, fileId: string): Promise<FileData | null> => {
  try {
    const fileRef = ref(database, `users/${userId}/files/${fileId}`);
    const snapshot = await get(fileRef);

    if (!snapshot.exists()) {
      return null;
    }

    const fileData = snapshot.val();
    const metadata: FileMetadata = {
      ...fileData.metadata,
      uploadedAt: new Date(fileData.metadata.uploadedAt),
      updatedAt: new Date(fileData.metadata.updatedAt),
    };

    // Reconstruct file from chunks
    const chunks: ChunkData[] = [];
    for (let i = 0; i < metadata.chunks; i++) {
      const chunk = fileData.chunks?.[i];
      if (chunk) {
        chunks.push(chunk);
      }
    }

    // Sort chunks by index and combine
    chunks.sort((a, b) => a.chunkIndex - b.chunkIndex);
    const combinedBase64 = chunks.map(c => c.data).join('');
    
    // Convert back to blob
    const content = base64ToBlob(combinedBase64, metadata.type);

    // Create download URL
    const downloadURL = URL.createObjectURL(content);

    return {
      metadata,
      content,
      downloadURL,
    };
  } catch (error) {
    console.error('Error getting file data:', error);
    return null;
  }
};

/**
 * Delete a file
 */
export const deleteFile = async (userId: string, fileId: string): Promise<boolean> => {
  try {
    // Get file metadata first to update storage stats
    const metadataRef = ref(database, `users/${userId}/files/${fileId}/metadata`);
    const metadataSnapshot = await get(metadataRef);

    let fileSize = 0;
    if (metadataSnapshot.exists()) {
      fileSize = metadataSnapshot.val().size || 0;
    }

    // Delete the file
    const fileRef = ref(database, `users/${userId}/files/${fileId}`);
    await remove(fileRef);

    // Update user profile storage stats
    const profileRef = ref(database, `users/${userId}/profile`);
    const profileSnapshot = await get(profileRef);
    if (profileSnapshot.exists()) {
      const profile = profileSnapshot.val();
      await update(profileRef, {
        storageUsed: Math.max(0, (profile.storageUsed || 0) - fileSize),
        fileCount: Math.max(0, (profile.fileCount || 0) - 1),
        updatedAt: new Date().toISOString(),
      });
    }

    return true;
  } catch (error) {
    console.error('Error deleting file:', error);
    return false;
  }
};

/**
 * Save user profile
 */
export const saveUserProfile = async (userId: string, profileData: Partial<Profile>): Promise<boolean> => {
  try {
    const profileRef = ref(database, `users/${userId}/profile`);
    
    // Get existing profile to merge
    const existingSnapshot = await get(profileRef);
    const existingProfile = existingSnapshot.exists() ? existingSnapshot.val() : {};

    const updatedProfile: Profile = {
      ...existingProfile,
      ...profileData,
      uid: userId,
      updatedAt: new Date(),
    };

    await set(profileRef, {
      ...updatedProfile,
      createdAt: updatedProfile.createdAt instanceof Date 
        ? updatedProfile.createdAt.toISOString() 
        : updatedProfile.createdAt || new Date().toISOString(),
      updatedAt: updatedProfile.updatedAt.toISOString(),
    });

    return true;
  } catch (error) {
    console.error('Error saving user profile:', error);
    return false;
  }
};

/**
 * Get user profile
 */
export const getUserProfile = async (userId: string): Promise<Profile | null> => {
  try {
    const profileRef = ref(database, `users/${userId}/profile`);
    const snapshot = await get(profileRef);

    if (!snapshot.exists()) {
      return null;
    }

    const data = snapshot.val();
    return {
      ...data,
      createdAt: new Date(data.createdAt),
      updatedAt: new Date(data.updatedAt),
    };
  } catch (error) {
    console.error('Error getting user profile:', error);
    return null;
  }
};

/**
 * Rename a file
 */
export const renameFile = async (
  userId: string, 
  fileId: string, 
  newName: string
): Promise<boolean> => {
  try {
    const metadataRef = ref(database, `users/${userId}/files/${fileId}/metadata`);
    await update(metadataRef, {
      name: newName,
      updatedAt: new Date().toISOString(),
    });
    return true;
  } catch (error) {
    console.error('Error renaming file:', error);
    return false;
  }
};

/**
 * Check if a file exists
 */
export const fileExists = async (userId: string, fileId: string): Promise<boolean> => {
  try {
    const fileRef = ref(database, `users/${userId}/files/${fileId}/metadata`);
    const snapshot = await get(fileRef);
    return snapshot.exists();
  } catch (error) {
    console.error('Error checking file existence:', error);
    return false;
  }
};

/**
 * Get storage usage for a user
 */
export const getStorageUsage = async (userId: string): Promise<{ used: number; fileCount: number }> => {
  try {
    const profileRef = ref(database, `users/${userId}/profile`);
    const snapshot = await get(profileRef);

    if (!snapshot.exists()) {
      return { used: 0, fileCount: 0 };
    }

    const profile = snapshot.val();
    return {
      used: profile.storageUsed || 0,
      fileCount: profile.fileCount || 0,
    };
  } catch (error) {
    console.error('Error getting storage usage:', error);
    return { used: 0, fileCount: 0 };
  }
};
