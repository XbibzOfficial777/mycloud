'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  Download,
  FileText,
  FileAudio,
  AlertCircle,
  ExternalLink,
  MousePointerClick,
  Copy,
  Check,
  FileSpreadsheet,
  Code,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { LottiePlayer, ANIMATIONS } from './lottie-player';
import { formatFileSize, getPreviewType } from '@/lib/catbox';
import type { WebCloudFile } from '@/types/firebase';

interface FileViewerProps {
  fileId: string;
  isRaw?: boolean;
  onBack: () => void;
}

export function FileViewer({ fileId, isRaw = false, onBack }: FileViewerProps) {
  const [file, setFile] = useState<WebCloudFile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const loadFile = async () => {
      try {
        // Try to get file info by short code or ID
        const response = await fetch(`/api/files/info?shortCode=${fileId}`);
        const result = await response.json();
        
        if (result.success && result.file) {
          setFile({
            id: result.file.id,
            name: result.file.name,
            size: result.file.size,
            type: result.file.type,
            url: result.file.url,
            shortCode: result.file.shortCode,
            clicks: result.file.clicks,
            createdAt: new Date(result.file.createdAt),
          });
          
          // Track click
          fetch('/api/files/click', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ shortCode: result.file.shortCode }),
          }).catch(() => {});
        } else {
          setError('File tidak ditemukan');
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Gagal memuat file');
      } finally {
        setLoading(false);
      }
    };

    loadFile();
  }, [fileId]);

  const formatDate = (date: Date) => {
    return new Intl.DateTimeFormat('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(date));
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const renderPreview = () => {
    if (!file) return null;

    const previewType = getPreviewType(file.type);
    const fileUrl = file.url;

    switch (previewType) {
      case 'image':
        return (
          <motion.img
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            src={fileUrl}
            alt={file.name}
            className="max-w-full max-h-[60vh] rounded-lg shadow-lg object-contain"
          />
        );

      case 'video':
        return (
          <motion.video
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            src={fileUrl}
            controls
            autoPlay
            className="max-w-full max-h-[60vh] rounded-lg shadow-lg"
          />
        );

      case 'audio':
        return (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center"
          >
            <FileAudio className="w-24 h-24 mx-auto text-primary mb-4 animate-pulse-slow" />
            <audio src={fileUrl} controls autoPlay className="w-full max-w-md" />
          </motion.div>
        );

      case 'pdf':
        return (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="w-full"
          >
            <iframe
              src={fileUrl}
              className="w-full h-[60vh] rounded-lg border border-border"
              title={file.name}
            />
          </motion.div>
        );

      case 'document':
        // For DOCX, XLSX, PPTX - use Google Docs Viewer or Office Online
        return (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="w-full"
          >
            <iframe
              src={`https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(fileUrl)}`}
              className="w-full h-[60vh] rounded-lg border border-border"
              title={file.name}
            />
          </motion.div>
        );

      case 'code':
        return (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center py-12"
          >
            <Code className="w-24 h-24 mx-auto text-blue-500 mb-4" />
            <p className="text-muted-foreground mb-4">Preview tidak tersedia untuk file code</p>
            <Button asChild>
              <a href={fileUrl} target="_blank" rel="noopener noreferrer">
                <ExternalLink className="w-4 h-4 mr-2" />
                Buka File
              </a>
            </Button>
          </motion.div>
        );

      default:
        return (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center py-12"
          >
            <FileText className="w-24 h-24 mx-auto text-muted-foreground mb-4" />
            <p className="text-muted-foreground">Preview tidak tersedia untuk tipe file ini</p>
            <p className="text-sm text-muted-foreground mt-2">Silakan download untuk melihat</p>
          </motion.div>
        );
    }
  };

  // Raw mode - directly show file
  if (isRaw && file) {
    const previewType = getPreviewType(file.type);
    
    return (
      <div className="min-h-screen bg-black flex items-center justify-center p-4">
        {previewType === 'image' && (
          <img
            src={file.url}
            alt={file.name}
            className="max-w-full max-h-screen object-contain"
          />
        )}
        {previewType === 'video' && (
          <video
            src={file.url}
            controls
            autoPlay
            className="w-full h-screen"
          />
        )}
        {previewType === 'audio' && (
          <div className="text-center text-white">
            <FileAudio className="w-24 h-24 mx-auto mb-8 text-purple-500" />
            <audio src={file.url} controls autoPlay />
          </div>
        )}
        {previewType !== 'image' && previewType !== 'video' && previewType !== 'audio' && (
          <div className="text-white text-center">
            <p>Downloading {file.name}...</p>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <motion.header
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="sticky top-0 z-50 glass border-b border-border/50"
      >
        <div className="container mx-auto px-4 py-3">
          <div className="flex items-center justify-between">
            <Button variant="ghost" size="icon" onClick={onBack}>
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <h1 className="text-lg font-semibold truncate max-w-[50%]">
              {file?.name || 'File Viewer'}
            </h1>
            {file && (
              <Button asChild>
                <a href={file.url} download={file.name} target="_blank" rel="noopener noreferrer">
                  <Download className="w-4 h-4 mr-2" />
                  Download
                </a>
              </Button>
            )}
          </div>
        </div>
      </motion.header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20">
            <div className="w-32 h-32 mb-6">
              <LottiePlayer src={ANIMATIONS.link} autoplay loop />
            </div>
            <p className="text-muted-foreground mt-4">Memuat file...</p>
          </div>
        ) : error ? (
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="max-w-md mx-auto text-center"
          >
            <Card className="glass border-destructive/30 p-8">
              <div className="w-20 h-20 mx-auto mb-4">
                <LottiePlayer src={ANIMATIONS.error} autoplay loop />
              </div>
              <AlertCircle className="w-12 h-12 text-destructive mx-auto mb-4" />
              <h2 className="text-xl font-semibold mb-2">Error</h2>
              <p className="text-muted-foreground mb-4">{error}</p>
              <Button variant="outline" onClick={onBack}>
                <ArrowLeft className="w-4 h-4 mr-2" />
                Kembali
              </Button>
            </Card>
          </motion.div>
        ) : file ? (
          <motion.div
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            className="max-w-4xl mx-auto"
          >
            {/* Preview */}
            <Card className="glass border-border/50 overflow-hidden mb-6">
              <div className="p-6 flex items-center justify-center bg-muted/30 min-h-[300px]">
                {renderPreview()}
              </div>
            </Card>

            {/* File Details */}
            <Card className="glass border-border/50 p-6">
              <h2 className="text-xl font-semibold mb-4">{file.name}</h2>
              
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm mb-6">
                <div>
                  <p className="text-muted-foreground">Tipe File</p>
                  <p className="font-medium truncate">{file.type || 'Unknown'}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Ukuran</p>
                  <p className="font-medium">{formatFileSize(file.size)}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Diupload</p>
                  <p className="font-medium">{formatDate(file.createdAt)}</p>
                </div>
                <div>
                  <p className="text-muted-foreground flex items-center gap-1">
                    <MousePointerClick className="w-3 h-3" />
                    Clicks
                  </p>
                  <p className="font-medium">{file.clicks}</p>
                </div>
              </div>

              {/* Share Link */}
              <div className="mb-6 p-4 rounded-lg bg-muted/50">
                <label className="text-sm font-medium mb-2 block">Share Link</label>
                <div className="flex gap-2">
                  <Input 
                    value={`${typeof window !== 'undefined' ? window.location.origin : ''}/f/${file.shortCode}`} 
                    readOnly 
                    className="flex-1 font-mono text-sm" 
                  />
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => copyToClipboard(`${typeof window !== 'undefined' ? window.location.origin : ''}/f/${file.shortCode}`)}
                  >
                    {copied ? <Check className="h-4 w-4 text-green-500" /> : <Copy className="h-4 w-4" />}
                  </Button>
                </div>
              </div>

              <div className="flex flex-wrap gap-3">
                <Button asChild className="flex-1 gradient-primary text-white">
                  <a href={file.url} download={file.name} target="_blank" rel="noopener noreferrer">
                    <Download className="w-4 h-4 mr-2" />
                    Download File
                  </a>
                </Button>
                <Button
                  variant="outline"
                  onClick={() => window.open(file.url, '_blank')}
                >
                  <ExternalLink className="w-4 h-4 mr-2" />
                  Open in New Tab
                </Button>
              </div>
            </Card>
          </motion.div>
        ) : null}
      </main>
    </div>
  );
}
