'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Cloud,
  User,
  Code,
  LogOut,
  FileText,
  Search,
  LayoutGrid,
  List,
  FolderOpen,
  Link2,
  RefreshCw,
  Menu,
  X,
  ExternalLink,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { Sheet, SheetContent, SheetTrigger, SheetTitle } from '@/components/ui/sheet';
import { useAuth } from './auth-provider';
import { useAuthStore } from '@/lib/auth-store';
import { UploadSection } from './upload-section';
import { FileCard } from './file-card';
import { LottiePlayer, ANIMATIONS } from './lottie-player';
import { formatFileSize } from '@/lib/catbox';
import type { WebCloudFile } from '@/types/firebase';

interface DashboardProps {
  onNavigate: (page: 'profile' | 'api' | 'viewer' | 'url-manager', fileId?: string) => void;
}

export function Dashboard({ onNavigate }: DashboardProps) {
  const { user, profile } = useAuth();
  const { logout } = useAuthStore();
  const [files, setFiles] = useState<WebCloudFile[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [refreshKey, setRefreshKey] = useState(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const loadFiles = useCallback(async () => {
    if (!user?.uid) return;
    setLoading(true);
    try {
      const response = await fetch(`/api/files/list?userId=${user.uid}`);
      const result = await response.json();
      
      if (result.success) {
        setFiles(result.files.map((f: WebCloudFile) => ({
          ...f,
          createdAt: new Date(f.createdAt),
        })));
      }
    } catch (error) {
      console.error('Error loading files:', error);
    } finally {
      setLoading(false);
    }
  }, [user?.uid]);

  useEffect(() => {
    loadFiles();
  }, [loadFiles, refreshKey]);

  const handleDeleteFile = async (fileId: string) => {
    if (!user?.uid) return;
    
    try {
      const response = await fetch('/api/files/delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fileId, userId: user.uid }),
      });
      
      if (response.ok) {
        setRefreshKey(k => k + 1);
      }
    } catch (error) {
      console.error('Error deleting file:', error);
      alert('Gagal menghapus file');
    }
  };

  const handleCustomShortCode = async (fileId: string, shortCode: string): Promise<boolean> => {
    if (!user?.uid) return false;
    
    try {
      const response = await fetch('/api/files/shortcode', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fileId, userId: user.uid, shortCode }),
      });
      
      const result = await response.json();
      
      if (response.ok && result.success) {
        setRefreshKey(k => k + 1);
        return true;
      } else {
        alert(result.error || 'Gagal mengubah short code');
        return false;
      }
    } catch (error) {
      console.error('Error updating short code:', error);
      alert('Gagal mengubah short code');
      return false;
    }
  };

  const handleRenameFile = async (fileId: string, newName: string) => {
    if (!user?.uid) return;
    
    try {
      const response = await fetch('/api/files/rename', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fileId, userId: user.uid, newName }),
      });
      
      if (response.ok) {
        setRefreshKey(k => k + 1);
      }
    } catch (error) {
      console.error('Error renaming file:', error);
      alert('Gagal mengubah nama file');
    }
  };

  const handleLogout = async () => {
    try {
      await logout();
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  const filteredFiles = files.filter(file =>
    file.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const displayName = profile?.displayName || user?.email?.split('@')[0] || 'User';
  const initial = displayName.charAt(0).toUpperCase();
  
  // Calculate stats
  const totalSize = files.reduce((acc, f) => acc + f.size, 0);
  const totalClicks = files.reduce((acc, f) => acc + f.clicks, 0);

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <motion.header
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="sticky top-0 z-40 glass border-b border-border/50"
      >
        <div className="container mx-auto px-4 py-3">
          <div className="flex items-center justify-between">
            {/* Logo */}
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 gradient-primary rounded-xl flex items-center justify-center">
                <Cloud className="w-6 h-6 text-white" />
              </div>
              <span className="text-xl font-bold gradient-text hidden sm:block">WebCloud</span>
            </div>

            {/* Desktop User Info */}
            <div className="hidden md:flex items-center gap-3">
              <div className="flex items-center gap-3 glass px-4 py-2 rounded-full">
                <Avatar className="w-8 h-8">
                  <AvatarImage src={profile?.photoURL} />
                  <AvatarFallback className="gradient-primary text-white text-sm">
                    {initial}
                  </AvatarFallback>
                </Avatar>
                <span className="text-sm font-medium max-w-[120px] truncate">{displayName}</span>
              </div>

              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button variant="ghost" size="icon" onClick={() => onNavigate('profile')}>
                      <User className="w-5 h-5" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>Profil</TooltipContent>
                </Tooltip>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button variant="ghost" size="icon" onClick={() => onNavigate('url-manager')}>
                      <Link2 className="w-5 h-5" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>URL Shortener</TooltipContent>
                </Tooltip>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button variant="ghost" size="icon" onClick={() => onNavigate('api')}>
                      <Code className="w-5 h-5" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>API Docs</TooltipContent>
                </Tooltip>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button variant="ghost" size="icon" onClick={() => setRefreshKey(k => k + 1)}>
                      <RefreshCw className="w-5 h-5" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>Refresh</TooltipContent>
                </Tooltip>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button variant="ghost" size="icon" onClick={handleLogout} className="text-destructive hover:text-destructive">
                      <LogOut className="w-5 h-5" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>Logout</TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </div>

            {/* Mobile Menu */}
            <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="md:hidden">
                  <Menu className="w-5 h-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="right" className="w-72">
                <SheetTitle className="sr-only">Menu</SheetTitle>
                <div className="flex flex-col h-full">
                  {/* User Info */}
                  <div className="flex items-center gap-3 p-4 border-b border-border">
                    <Avatar className="w-12 h-12">
                      <AvatarImage src={profile?.photoURL} />
                      <AvatarFallback className="gradient-primary text-white">
                        {initial}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="font-semibold">{displayName}</p>
                      <p className="text-sm text-muted-foreground truncate max-w-[150px]">{user?.email}</p>
                    </div>
                  </div>
                  
                  {/* Stats */}
                  <div className="grid grid-cols-3 gap-2 p-4 border-b border-border">
                    <div className="text-center p-2 rounded-lg bg-muted/50">
                      <p className="text-lg font-bold">{files.length}</p>
                      <p className="text-xs text-muted-foreground">Files</p>
                    </div>
                    <div className="text-center p-2 rounded-lg bg-muted/50">
                      <p className="text-lg font-bold">{formatFileSize(totalSize)}</p>
                      <p className="text-xs text-muted-foreground">Size</p>
                    </div>
                    <div className="text-center p-2 rounded-lg bg-muted/50">
                      <p className="text-lg font-bold">{totalClicks}</p>
                      <p className="text-xs text-muted-foreground">Clicks</p>
                    </div>
                  </div>
                  
                  {/* Menu Items */}
                  <div className="flex-1 p-4 space-y-2">
                    <Button
                      variant="ghost"
                      className="w-full justify-start"
                      onClick={() => {
                        onNavigate('profile');
                        setMobileMenuOpen(false);
                      }}
                    >
                      <User className="w-5 h-5 mr-3" />
                      Profil
                    </Button>
                    <Button
                      variant="ghost"
                      className="w-full justify-start"
                      onClick={() => {
                        onNavigate('url-manager');
                        setMobileMenuOpen(false);
                      }}
                    >
                      <Link2 className="w-5 h-5 mr-3" />
                      URL Shortener
                    </Button>
                    <Button
                      variant="ghost"
                      className="w-full justify-start"
                      onClick={() => {
                        onNavigate('api');
                        setMobileMenuOpen(false);
                      }}
                    >
                      <Code className="w-5 h-5 mr-3" />
                      API Docs
                    </Button>
                    <Button
                      variant="ghost"
                      className="w-full justify-start"
                      onClick={() => {
                        setRefreshKey(k => k + 1);
                        setMobileMenuOpen(false);
                      }}
                    >
                      <RefreshCw className="w-5 h-5 mr-3" />
                      Refresh
                    </Button>
                  </div>
                  
                  {/* Logout */}
                  <div className="p-4 border-t border-border">
                    <Button
                      variant="ghost"
                      className="w-full justify-start text-destructive hover:text-destructive hover:bg-destructive/10"
                      onClick={() => {
                        handleLogout();
                        setMobileMenuOpen(false);
                      }}
                    >
                      <LogOut className="w-5 h-5 mr-3" />
                      Logout
                    </Button>
                  </div>
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </motion.header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-6 md:py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 md:gap-8">
          {/* Upload Section */}
          <div className="lg:col-span-1 order-1">
            <motion.div
              initial={{ x: -20, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              transition={{ delay: 0.1 }}
            >
              <UploadSection
                userId={user?.uid || ''}
                userEmail={user?.email || ''}
                userName={displayName}
                onUploadComplete={() => setRefreshKey(k => k + 1)}
              />
              
              {/* Stats Card - Desktop */}
              <div className="hidden lg:block mt-6">
                <motion.div
                  initial={{ y: 20, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ delay: 0.3 }}
                  className="glass rounded-xl p-6 border border-border/50"
                >
                  <h3 className="font-semibold mb-4">Statistics</h3>
                  <div className="grid grid-cols-3 gap-4">
                    <div className="text-center">
                      <p className="text-2xl font-bold gradient-text">{files.length}</p>
                      <p className="text-xs text-muted-foreground">Files</p>
                    </div>
                    <div className="text-center">
                      <p className="text-2xl font-bold gradient-text">{formatFileSize(totalSize)}</p>
                      <p className="text-xs text-muted-foreground">Total Size</p>
                    </div>
                    <div className="text-center">
                      <p className="text-2xl font-bold gradient-text">{totalClicks}</p>
                      <p className="text-xs text-muted-foreground">Total Clicks</p>
                    </div>
                  </div>
                </motion.div>
              </div>
            </motion.div>
          </div>

          {/* Files Section */}
          <div className="lg:col-span-2 order-2">
            <motion.div
              initial={{ x: 20, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              transition={{ delay: 0.2 }}
            >
              {/* Search & View Toggle */}
              <div className="flex items-center gap-3 mb-6">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    placeholder="Cari file..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10"
                  />
                </div>
                <div className="flex gap-1 glass p-1 rounded-lg">
                  <Button
                    variant={viewMode === 'grid' ? 'secondary' : 'ghost'}
                    size="icon"
                    onClick={() => setViewMode('grid')}
                  >
                    <LayoutGrid className="w-4 h-4" />
                  </Button>
                  <Button
                    variant={viewMode === 'list' ? 'secondary' : 'ghost'}
                    size="icon"
                    onClick={() => setViewMode('list')}
                  >
                    <List className="w-4 h-4" />
                  </Button>
                </div>
              </div>

              {/* Files List */}
              <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
                <FolderOpen className="w-5 h-5 text-primary" />
                File Saya ({filteredFiles.length})
              </h2>

              {loading ? (
                <div className="flex flex-col items-center justify-center py-16">
                  <div className="w-24 h-24 mb-4">
                    <LottiePlayer src={ANIMATIONS.link} autoplay loop />
                  </div>
                  <p className="text-muted-foreground">Memuat file...</p>
                </div>
              ) : filteredFiles.length === 0 ? (
                <motion.div
                  initial={{ scale: 0.9, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className="text-center py-16 glass rounded-2xl border border-dashed border-border"
                >
                  <FileText className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                  <p className="text-muted-foreground">
                    {searchQuery ? 'Tidak ada file yang cocok' : 'Belum ada file. Upload sekarang!'}
                  </p>
                </motion.div>
              ) : (
                <div className={viewMode === 'grid' 
                  ? 'grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4' 
                  : 'space-y-3'
                }>
                  <AnimatePresence>
                    {filteredFiles.map((file, index) => (
                      <FileCard
                        key={file.id}
                        file={file}
                        onDelete={handleDeleteFile}
                        onRename={handleRenameFile}
                        onCustomShortCode={handleCustomShortCode}
                        onView={(shortCode) => onNavigate('viewer', shortCode)}
                        index={index}
                        viewMode={viewMode}
                      />
                    ))}
                  </AnimatePresence>
                </div>
              )}
            </motion.div>
          </div>
        </div>
      </main>
    </div>
  );
}
