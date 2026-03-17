import { User as FirebaseUser } from 'firebase/auth';

/**
 * Extended User interface for WebCloud application
 */
export interface User {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
  emailVerified: boolean;
  createdAt: Date;
  lastLoginAt: Date | null;
}

/**
 * File metadata interface for uploaded files
 */
export interface FileMetadata {
  id: string;
  name: string;
  size: number;
  type: string;
  uploadedAt: Date;
  updatedAt: Date;
  userId: string;
  path: string;
  chunks: number;
  hash?: string;
}

/**
 * WebCloud File interface for Catbox storage
 */
export interface WebCloudFile {
  id: string;
  name: string;
  size: number;
  type: string;
  url: string;
  shortCode: string;
  clicks: number;
  createdAt: Date;
  updatedAt?: Date;
}

/**
 * User profile interface for additional user information
 */
export interface Profile {
  uid: string;
  displayName: string;
  email: string;
  photoURL?: string;
  bio?: string;
  createdAt: Date;
  updatedAt: Date;
  storageUsed: number;
  fileCount: number;
}

/**
 * File data interface for file content retrieval
 */
export interface FileData {
  metadata: FileMetadata;
  content: Blob;
  downloadURL?: string;
}

/**
 * Upload progress callback type
 */
export type UploadProgressCallback = (progress: number, bytesTransferred: number, totalBytes: number) => void;

/**
 * Auth state interface for Zustand store
 */
export interface AuthState {
  user: User | null;
  firebaseUser: FirebaseUser | null;
  loading: boolean;
  error: string | null;
  initialized: boolean;
}

/**
 * Auth actions interface for Zustand store
 */
export interface AuthActions {
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, displayName?: string) => Promise<void>;
  logout: () => Promise<void>;
  loginWithGoogle: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  setUser: (user: User | null) => void;
  setFirebaseUser: (user: FirebaseUser | null) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  clearError: () => void;
}

/**
 * Combined auth store type
 */
export type AuthStore = AuthState & AuthActions;

/**
 * Chunk data interface for file uploads
 */
export interface ChunkData {
  chunkIndex: number;
  totalChunks: number;
  data: string; // Base64 encoded chunk data
  hash?: string;
}

/**
 * Upload result interface
 */
export interface UploadResult {
  success: boolean;
  fileId?: string;
  file?: WebCloudFile;
  error?: string;
  duplicate?: boolean;
  existingFile?: {
    id: string;
    name: string;
    url: string;
  };
}

/**
 * Duplicate check result
 */
export interface DuplicateCheckResult {
  isDuplicate: boolean;
  existingFile: {
    id: string;
    name: string;
    url: string;
    uploadedAt: Date;
  } | null;
}
