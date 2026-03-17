'use client';

import { useState, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Upload, File, X, Check, AlertCircle, AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Card } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { LottiePlayer, ANIMATIONS } from './lottie-player';
import { formatFileSize, calculateFileHash, MAX_FILE_SIZE } from '@/lib/catbox';
import type { WebCloudFile } from '@/types/firebase';

interface UploadSectionProps {
  userId: string;
  userEmail?: string;
  userName?: string;
  onUploadComplete: () => void;
}

export function UploadSection({ userId, userEmail, userName, onUploadComplete }: UploadSectionProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState<'idle' | 'checking' | 'uploading' | 'success' | 'error' | 'duplicate'>('idle');
  const [errorMessage, setErrorMessage] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [duplicateFile, setDuplicateFile] = useState<WebCloudFile | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > MAX_FILE_SIZE) {
        setErrorMessage('Ukuran file maksimal 50MB');
        setStatus('error');
        return;
      }
      setSelectedFile(file);
      setStatus('idle');
      setProgress(0);
      setDuplicateFile(null);
      
      // Check for duplicate
      await checkDuplicate(file);
    }
  };

  const checkDuplicate = async (file: File) => {
    setStatus('checking');
    try {
      const hash = await calculateFileHash(file);
      const response = await fetch('/api/files/check', {
        method: 'POST',
        body: (() => {
          const formData = new FormData();
          formData.append('file', file);
          formData.append('userId', userId);
          return formData;
        })(),
      });
      
      const result = await response.json();
      
      if (result.isDuplicate && result.existingFile) {
        setDuplicateFile({
          id: result.existingFile.id,
          name: result.existingFile.name,
          url: result.existingFile.url,
          size: file.size,
          type: file.type,
          shortCode: '',
          clicks: 0,
          createdAt: new Date(result.existingFile.uploadedAt),
        });
        setStatus('duplicate');
      } else {
        setStatus('idle');
      }
    } catch (error) {
      console.error('Error checking duplicate:', error);
      setStatus('idle');
    }
  };

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback(async (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) {
      if (file.size > MAX_FILE_SIZE) {
        setErrorMessage('Ukuran file maksimal 50MB');
        setStatus('error');
        return;
      }
      setSelectedFile(file);
      setStatus('idle');
      setProgress(0);
      setDuplicateFile(null);
      await checkDuplicate(file);
    }
  }, [userId]);

  const handleUpload = async () => {
    if (!selectedFile) return;

    setUploading(true);
    setStatus('uploading');
    setProgress(0);

    try {
      const formData = new FormData();
      formData.append('file', selectedFile);
      formData.append('userId', userId);
      formData.append('userEmail', userEmail || '');
      formData.append('userName', userName || '');

      // Simulate progress
      const progressInterval = setInterval(() => {
        setProgress(prev => Math.min(prev + 10, 90));
      }, 200);

      const response = await fetch('/api/files/upload', {
        method: 'POST',
        body: formData,
      });

      clearInterval(progressInterval);
      const result = await response.json();

      if (response.ok && result.success) {
        setProgress(100);
        setStatus('success');
        setSelectedFile(null);
        if (fileInputRef.current) {
          fileInputRef.current.value = '';
        }
        onUploadComplete();
        setTimeout(() => {
          setStatus('idle');
          setProgress(0);
        }, 3000);
      } else if (result.duplicate) {
        setStatus('duplicate');
        setDuplicateFile(result.existingFile);
      } else {
        throw new Error(result.error || 'Upload gagal');
      }
    } catch (err) {
      setStatus('error');
      setErrorMessage(err instanceof Error ? err.message : 'Upload gagal');
    } finally {
      setUploading(false);
    }
  };

  const clearFile = () => {
    setSelectedFile(null);
    setStatus('idle');
    setProgress(0);
    setDuplicateFile(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const forceUpload = async () => {
    setDuplicateFile(null);
    setStatus('idle');
    // Wait a tick then start upload
    setTimeout(() => handleUpload(), 100);
  };

  return (
    <>
      <Card className="glass border-border/50 overflow-hidden">
        <div className="p-6">
          <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
            <Upload className="w-5 h-5 text-primary" />
            Upload File
          </h2>

          {/* Drop Zone */}
          <div
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`
              relative border-2 border-dashed rounded-xl p-8 text-center cursor-pointer
              transition-all duration-300
              ${isDragging 
                ? 'border-primary bg-primary/10 scale-[1.02]' 
                : 'border-border hover:border-primary/50 hover:bg-muted/30'
              }
            `}
          >
            <input
              ref={fileInputRef}
              type="file"
              onChange={handleFileSelect}
              className="hidden"
            />
            
            <AnimatePresence mode="wait">
              {status === 'success' ? (
                <motion.div
                  key="success"
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.8, opacity: 0 }}
                  className="flex flex-col items-center"
                >
                  <div className="w-20 h-20 mb-4">
                    <LottiePlayer
                      src={ANIMATIONS.success}
                      autoplay
                      loop={false}
                    />
                  </div>
                  <p className="text-green-500 font-medium">Upload Berhasil!</p>
                </motion.div>
              ) : status === 'error' ? (
                <motion.div
                  key="error"
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.8, opacity: 0 }}
                  className="flex flex-col items-center"
                >
                  <AlertCircle className="w-12 h-12 text-destructive mb-4" />
                  <p className="text-destructive font-medium">{errorMessage}</p>
                  <Button variant="outline" size="sm" className="mt-4" onClick={clearFile}>
                    Coba Lagi
                  </Button>
                </motion.div>
              ) : status === 'duplicate' ? (
                <motion.div
                  key="duplicate"
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.8, opacity: 0 }}
                  className="flex flex-col items-center"
                >
                  <AlertTriangle className="w-12 h-12 text-amber-500 mb-4" />
                  <p className="text-amber-500 font-medium mb-2">File Duplikat Terdeteksi!</p>
                  <p className="text-sm text-muted-foreground mb-4">
                    File "{duplicateFile?.name}" sudah ada
                  </p>
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" onClick={clearFile}>
                      Batal
                    </Button>
                    <Button size="sm" onClick={forceUpload} className="gradient-primary text-white">
                      Upload Tetap
                    </Button>
                  </div>
                </motion.div>
              ) : status === 'checking' ? (
                <motion.div
                  key="checking"
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.8, opacity: 0 }}
                  className="flex flex-col items-center"
                >
                  <motion.div
                    animate={{ rotate: 360 }}
                    transition={{ repeat: Infinity, duration: 1, ease: 'linear' }}
                    className="w-12 h-12 border-3 border-primary/30 border-t-primary rounded-full mb-4"
                  />
                  <p className="text-muted-foreground">Memeriksa duplikat...</p>
                </motion.div>
              ) : selectedFile ? (
                <motion.div
                  key="selected"
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.8, opacity: 0 }}
                  className="flex flex-col items-center"
                >
                  <div className="w-16 h-16 mb-4 p-4 rounded-xl bg-primary/10 flex items-center justify-center">
                    <File className="w-8 h-8 text-primary" />
                  </div>
                  <p className="font-medium truncate max-w-[200px]">{selectedFile.name}</p>
                  <p className="text-sm text-muted-foreground">{formatFileSize(selectedFile.size)}</p>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="mt-2 text-muted-foreground"
                    onClick={(e) => {
                      e.stopPropagation();
                      clearFile();
                    }}
                  >
                    <X className="w-4 h-4 mr-1" /> Batal
                  </Button>
                </motion.div>
              ) : (
                <motion.div
                  key="empty"
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.8, opacity: 0 }}
                  className="flex flex-col items-center"
                >
                  <div className="w-20 h-20 mb-4">
                    <LottiePlayer
                      src={ANIMATIONS.link}
                      autoplay
                      loop
                    />
                  </div>
                  <p className="text-muted-foreground">
                    Drag & drop file di sini atau <span className="text-primary font-medium">pilih file</span>
                  </p>
                  <p className="text-xs text-muted-foreground mt-2">Maks. 50MB</p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Progress Bar */}
          <AnimatePresence>
            {status === 'uploading' && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="mt-4 space-y-2 overflow-hidden"
              >
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Mengupload ke Catbox...</span>
                  <span className="font-medium">{progress}%</span>
                </div>
                <Progress value={progress} className="h-2" />
              </motion.div>
            )}
          </AnimatePresence>

          {/* Upload Button */}
          {selectedFile && status !== 'uploading' && status !== 'success' && status !== 'duplicate' && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-4"
            >
              <Button
                onClick={handleUpload}
                disabled={uploading}
                className="w-full gradient-primary text-white"
              >
                {uploading ? (
                  <motion.div
                    animate={{ rotate: 360 }}
                    transition={{ repeat: Infinity, duration: 1, ease: 'linear' }}
                    className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full mr-2"
                  />
                ) : (
                  <Upload className="w-4 h-4 mr-2" />
                )}
                Upload ke Catbox
              </Button>
            </motion.div>
          )}
        </div>
      </Card>
    </>
  );
}
