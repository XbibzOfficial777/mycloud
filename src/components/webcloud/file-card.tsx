'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  FileText,
  FileImage,
  FileVideo,
  FileAudio,
  FileArchive,
  FileSpreadsheet,
  Code,
  MoreVertical,
  Link2,
  Share2,
  Trash2,
  ExternalLink,
  Copy,
  Check,
  Eye,
  MousePointerClick,
  Pencil,
  Edit3,
  LucideIcon,
  Loader2,
} from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { formatFileSize, getPreviewType } from '@/lib/catbox';
import type { WebCloudFile } from '@/types/firebase';

interface FileCardProps {
  file: WebCloudFile;
  onDelete: (fileId: string) => void;
  onView: (shortCode: string) => void;
  onRename?: (fileId: string, newName: string) => void;
  onCustomShortCode?: (fileId: string, shortCode: string) => Promise<boolean>;
  index?: number;
  viewMode?: 'grid' | 'list';
}

// File icon mapping - defined outside component
const FILE_ICONS: Record<string, { icon: LucideIcon; color: string; bg: string }> = {
  image: { icon: FileImage, color: 'text-pink-500', bg: 'bg-pink-500/10' },
  video: { icon: FileVideo, color: 'text-red-500', bg: 'bg-red-500/10' },
  audio: { icon: FileAudio, color: 'text-amber-500', bg: 'bg-amber-500/10' },
  archive: { icon: FileArchive, color: 'text-yellow-600', bg: 'bg-yellow-500/10' },
  pdf: { icon: FileText, color: 'text-red-600', bg: 'bg-red-500/10' },
  document: { icon: FileSpreadsheet, color: 'text-green-600', bg: 'bg-green-500/10' },
  code: { icon: Code, color: 'text-blue-500', bg: 'bg-blue-500/10' },
  default: { icon: FileText, color: 'text-muted-foreground', bg: 'bg-muted' },
};

function getFileIconConfig(type: string): { icon: LucideIcon; color: string; bg: string } {
  const previewType = getPreviewType(type);
  return FILE_ICONS[previewType] || FILE_ICONS.default;
}

export function FileCard({ file, onDelete, onView, onRename, onCustomShortCode, index = 0, viewMode = 'grid' }: FileCardProps) {
  const [showShareModal, setShowShareModal] = useState(false);
  const [showRenameModal, setShowRenameModal] = useState(false);
  const [showShortCodeModal, setShowShortCodeModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [newName, setNewName] = useState(file.name);
  const [newShortCode, setNewShortCode] = useState(file.shortCode);
  const [copied, setCopied] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const iconConfig = getFileIconConfig(file.type);
  const IconComponent = iconConfig.icon;

  const formatDate = (date: Date) => {
    return new Intl.DateTimeFormat('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }).format(new Date(date));
  };

  const shareUrl = typeof window !== 'undefined' 
    ? `${window.location.origin}/f/${file.shortCode}`
    : '';
  const directUrl = file.url;

  const copyToClipboard = (text: string, type: string) => {
    navigator.clipboard.writeText(text);
    setCopied(type);
    setTimeout(() => setCopied(null), 2000);
  };

  const handleRename = () => {
    if (onRename && newName.trim() && newName !== file.name) {
      onRename(file.id, newName.trim());
      setShowRenameModal(false);
    }
  };

  const handleCustomShortCode = async () => {
    if (onCustomShortCode && newShortCode.trim() && newShortCode !== file.shortCode) {
      setIsLoading(true);
      const success = await onCustomShortCode(file.id, newShortCode.trim());
      setIsLoading(false);
      if (success) {
        setShowShortCodeModal(false);
      }
    }
  };

  const handleDelete = () => {
    onDelete(file.id);
    setShowDeleteModal(false);
  };

  if (viewMode === 'list') {
    return (
      <>
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: index * 0.03, duration: 0.2 }}
        >
          <Card className="group flex items-center gap-4 p-4 glass border-border/50 card-hover">
            <div className={`p-2 rounded-lg ${iconConfig.bg}`}>
              <IconComponent className={`w-5 h-5 ${iconConfig.color}`} />
            </div>
            
            <div className="flex-1 min-w-0">
              <h3 className="font-medium truncate">{file.name}</h3>
              <div className="flex items-center gap-3 text-sm text-muted-foreground">
                <span>{formatFileSize(file.size)}</span>
                <span>•</span>
                <span>{formatDate(file.createdAt)}</span>
              </div>
            </div>
            
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-1 text-sm text-muted-foreground">
                <MousePointerClick className="w-4 h-4" />
                <span>{file.clicks}</span>
              </div>
              
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" className="h-8 w-8">
                    <MoreVertical className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onClick={() => onView(file.shortCode)}>
                    <Eye className="mr-2 h-4 w-4" />
                    Preview
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setShowShareModal(true)}>
                    <Share2 className="mr-2 h-4 w-4" />
                    Bagikan
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => copyToClipboard(shareUrl, 'share')}>
                    <Link2 className="mr-2 h-4 w-4" />
                    Copy Short Link
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => setShowRenameModal(true)}>
                    <Pencil className="mr-2 h-4 w-4" />
                    Rename
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setShowShortCodeModal(true)}>
                    <Edit3 className="mr-2 h-4 w-4" />
                    Custom Short Link
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onClick={() => setShowDeleteModal(true)}
                    className="text-destructive focus:text-destructive"
                  >
                    <Trash2 className="mr-2 h-4 w-4" />
                    Hapus
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </Card>
        </motion.div>

        {/* Modals */}
        <ShareModal open={showShareModal} onOpenChange={setShowShareModal} file={file} copied={copied} onCopy={copyToClipboard} />
        <RenameModal open={showRenameModal} onOpenChange={setShowRenameModal} name={newName} onNameChange={setNewName} onRename={handleRename} />
        <ShortCodeModal open={showShortCodeModal} onOpenChange={setShowShortCodeModal} shortCode={newShortCode} onShortCodeChange={setNewShortCode} onSave={handleCustomShortCode} isLoading={isLoading} />
        <DeleteModal open={showDeleteModal} onOpenChange={setShowDeleteModal} fileName={file.name} onConfirm={handleDelete} />
      </>
    );
  }

  return (
    <>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: index * 0.05, duration: 0.3 }}
      >
        <Card className="group relative overflow-hidden card-hover glass border-border/50">
          {/* Gradient overlay on hover */}
          <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
          
          <div className="p-5 relative">
            {/* Header */}
            <div className="flex items-start justify-between mb-4">
              <div className={`p-3 rounded-xl ${iconConfig.bg}`}>
                <IconComponent className={`w-6 h-6 ${iconConfig.color}`} />
              </div>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" className="h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity">
                    <MoreVertical className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onClick={() => onView(file.shortCode)}>
                    <Eye className="mr-2 h-4 w-4" />
                    Preview
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setShowShareModal(true)}>
                    <Share2 className="mr-2 h-4 w-4" />
                    Bagikan
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => copyToClipboard(shareUrl, 'share')}>
                    <Link2 className="mr-2 h-4 w-4" />
                    Copy Short Link
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => setShowRenameModal(true)}>
                    <Pencil className="mr-2 h-4 w-4" />
                    Rename
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setShowShortCodeModal(true)}>
                    <Edit3 className="mr-2 h-4 w-4" />
                    Custom Short Link
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onClick={() => setShowDeleteModal(true)}
                    className="text-destructive focus:text-destructive"
                  >
                    <Trash2 className="mr-2 h-4 w-4" />
                    Hapus
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>

            {/* File Info */}
            <div className="space-y-1">
              <h3 className="font-semibold truncate" title={file.name}>
                {file.name}
              </h3>
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <span>{formatFileSize(file.size)}</span>
                <span>•</span>
                <span>{formatDate(file.createdAt)}</span>
              </div>
            </div>

            {/* Short Link Display */}
            <div className="mt-3 p-2 rounded-lg bg-muted/50 flex items-center gap-2">
              <Link2 className="w-4 h-4 text-primary flex-shrink-0" />
              <span className="text-xs font-mono text-muted-foreground truncate">
                /f/{file.shortCode}
              </span>
              <Button
                variant="ghost"
                size="icon"
                className="h-5 w-5 ml-auto flex-shrink-0"
                onClick={() => copyToClipboard(shareUrl, 'share')}
              >
                {copied === 'share' ? <Check className="h-3 w-3 text-green-500" /> : <Copy className="h-3 w-3" />}
              </Button>
            </div>

            {/* Click Counter */}
            <div className="flex items-center gap-1 mt-3 text-sm text-muted-foreground">
              <MousePointerClick className="w-4 h-4 text-primary" />
              <span>{file.clicks} clicks</span>
            </div>

            {/* Quick Actions */}
            <div className="flex gap-2 mt-4 pt-4 border-t border-border/50">
              <Button
                size="sm"
                variant="ghost"
                className="flex-1"
                onClick={() => onView(file.shortCode)}
              >
                <Eye className="w-4 h-4 mr-1" />
                Preview
              </Button>
              <Button
                size="sm"
                variant="ghost"
                className="flex-1"
                onClick={() => setShowShareModal(true)}
              >
                <Share2 className="w-4 h-4 mr-1" />
                Share
              </Button>
            </div>
          </div>
        </Card>
      </motion.div>

      {/* Modals */}
      <ShareModal open={showShareModal} onOpenChange={setShowShareModal} file={file} copied={copied} onCopy={copyToClipboard} />
      <RenameModal open={showRenameModal} onOpenChange={setShowRenameModal} name={newName} onNameChange={setNewName} onRename={handleRename} />
      <ShortCodeModal open={showShortCodeModal} onOpenChange={setShowShortCodeModal} shortCode={newShortCode} onShortCodeChange={setNewShortCode} onSave={handleCustomShortCode} isLoading={isLoading} />
      <DeleteModal open={showDeleteModal} onOpenChange={setShowDeleteModal} fileName={file.name} onConfirm={handleDelete} />
    </>
  );
}

// Share Modal Component
function ShareModal({ 
  open, 
  onOpenChange, 
  file, 
  copied, 
  onCopy 
}: { 
  open: boolean; 
  onOpenChange: (open: boolean) => void;
  file: WebCloudFile;
  copied: string | null;
  onCopy: (text: string, type: string) => void;
}) {
  const shareUrl = typeof window !== 'undefined' 
    ? `${window.location.origin}/f/${file.shortCode}`
    : '';
  const directUrl = file.url;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Bagikan File</DialogTitle>
          <DialogDescription>
            Salin link untuk membagikan file ini
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
            <label className="text-sm font-medium flex items-center gap-2">
              <Link2 className="w-4 h-4" />
              Short Link
            </label>
            <div className="flex gap-2">
              <Input value={shareUrl} readOnly className="flex-1 font-mono text-sm" />
              <Button
                variant="outline"
                size="icon"
                onClick={() => onCopy(shareUrl, 'short')}
              >
                {copied === 'short' ? <Check className="h-4 w-4 text-green-500" /> : <Copy className="h-4 w-4" />}
              </Button>
            </div>
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium flex items-center gap-2">
              <ExternalLink className="w-4 h-4" />
              Direct Link (Catbox)
            </label>
            <div className="flex gap-2">
              <Input value={directUrl} readOnly className="flex-1 font-mono text-sm" />
              <Button
                variant="outline"
                size="icon"
                onClick={() => onCopy(directUrl, 'direct')}
              >
                {copied === 'direct' ? <Check className="h-4 w-4 text-green-500" /> : <Copy className="h-4 w-4" />}
              </Button>
            </div>
          </div>
          <div className="pt-2 border-t border-border">
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Total Clicks:</span>
              <span className="font-semibold">{file.clicks}</span>
            </div>
          </div>
          <p className="text-xs text-muted-foreground">
            💡 Short link akan otomatis menampilkan preview file. Direct link akan mengarah langsung ke file.
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}

// Rename Modal Component
function RenameModal({
  open,
  onOpenChange,
  name,
  onNameChange,
  onRename,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  name: string;
  onNameChange: (name: string) => void;
  onRename: () => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Rename File</DialogTitle>
          <DialogDescription>
            Masukkan nama baru untuk file ini
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <Input
            value={name}
            onChange={(e) => onNameChange(e.target.value)}
            placeholder="Nama file baru"
          />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Batal
          </Button>
          <Button onClick={onRename} className="gradient-primary text-white">
            Simpan
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// Custom Short Code Modal
function ShortCodeModal({
  open,
  onOpenChange,
  shortCode,
  onShortCodeChange,
  onSave,
  isLoading,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  shortCode: string;
  onShortCodeChange: (code: string) => void;
  onSave: () => void;
  isLoading: boolean;
}) {
  const baseUrl = typeof window !== 'undefined' ? window.location.origin : '';
  
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Custom Short Link</DialogTitle>
          <DialogDescription>
            Buat short link kustom untuk file ini
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label>Short Code</Label>
            <div className="flex items-center gap-1">
              <span className="text-sm text-muted-foreground">{baseUrl}/f/</span>
              <Input
                value={shortCode}
                onChange={(e) => onShortCodeChange(e.target.value.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 20))}
                placeholder="kode-custom"
                className="flex-1 font-mono"
              />
            </div>
            <p className="text-xs text-muted-foreground">
              Hanya huruf, angka, tanda hubung (-), dan underscore (_). Maks 20 karakter.
            </p>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Batal
          </Button>
          <Button onClick={onSave} className="gradient-primary text-white" disabled={isLoading || !shortCode.trim()}>
            {isLoading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
            Simpan
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// Delete Confirmation Modal
function DeleteModal({
  open,
  onOpenChange,
  fileName,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  fileName: string;
  onConfirm: () => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Hapus File</DialogTitle>
          <DialogDescription>
            Apakah Anda yakin ingin menghapus file ini?
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="p-3 rounded-lg bg-destructive/10 border border-destructive/30">
            <p className="text-sm font-medium truncate">{fileName}</p>
            <p className="text-xs text-muted-foreground mt-1">
              Tindakan ini tidak dapat dibatalkan.
            </p>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Batal
          </Button>
          <Button variant="destructive" onClick={onConfirm}>
            <Trash2 className="w-4 h-4 mr-2" />
            Hapus
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
