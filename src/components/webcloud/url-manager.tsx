'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft,
  Link2,
  Plus,
  Trash2,
  ExternalLink,
  Copy,
  Check,
  Globe,
  Monitor,
  Smartphone,
  Tablet,
  MapPin,
  Eye,
  MousePointerClick,
  Calendar,
  Loader2,
  Search,
  BarChart3,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { useAuth } from './auth-provider';
import { LottiePlayer, ANIMATIONS } from './lottie-player';
import { UrlStatsModal } from './url-stats-modal';

interface ShortUrl {
  id: string;
  originalUrl: string;
  shortCode: string;
  title: string | null;
  clicks: number;
  totalVisits: number;
  createdAt: Date;
  updatedAt: Date;
}

interface UrlStats {
  totalClicks: number;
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
}

interface Visit {
  id: string;
  ip: string | null;
  isp: string | null;
  org: string | null;
  as: string | null;
  country: string | null;
  countryCode: string | null;
  city: string | null;
  region: string | null;
  regionName: string | null;
  timezone: string | null;
  latitude: number | null;
  longitude: number | null;
  device: string | null;
  deviceBrand: string | null;
  deviceModel: string | null;
  browser: string | null;
  browserVersion: string | null;
  os: string | null;
  osVersion: string | null;
  screenResolution: string | null;
  language: string | null;
  referer: string | null;
  createdAt: Date;
}

interface UrlManagerProps {
  onBack: () => void;
}

export function UrlManager({ onBack }: UrlManagerProps) {
  const { user } = useAuth();
  const [urls, setUrls] = useState<ShortUrl[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showStatsModal, setShowStatsModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedUrl, setSelectedUrl] = useState<ShortUrl | null>(null);
  const [urlStats, setUrlStats] = useState<UrlStats | null>(null);
  const [urlVisits, setUrlVisits] = useState<Visit[]>([]);
  const [newUrl, setNewUrl] = useState('');
  const [customCode, setCustomCode] = useState('');
  const [creating, setCreating] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const loadUrls = useCallback(async () => {
    if (!user?.uid) return;
    setLoading(true);
    try {
      const response = await fetch(`/api/url/list?userId=${user.uid}`);
      const result = await response.json();
      if (result.success) {
        setUrls(result.urls.map((u: ShortUrl) => ({
          ...u,
          createdAt: new Date(u.createdAt),
          updatedAt: new Date(u.updatedAt),
        })));
      }
    } catch (error) {
      console.error('Error loading URLs:', error);
    } finally {
      setLoading(false);
    }
  }, [user?.uid]);

  useEffect(() => {
    loadUrls();
  }, [loadUrls, refreshKey]);

  const handleCreateUrl = async () => {
    if (!newUrl || !user?.uid) return;
    setCreating(true);
    try {
      const response = await fetch('/api/url/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          url: newUrl,
          userId: user.uid,
          customCode: customCode || undefined,
        }),
      });
      const result = await response.json();
      if (result.success) {
        setNewUrl('');
        setCustomCode('');
        setShowCreateModal(false);
        setRefreshKey(k => k + 1);
      } else {
        alert(result.error || 'Gagal membuat short URL');
      }
    } catch (error) {
      console.error('Error creating URL:', error);
      alert('Gagal membuat short URL');
    } finally {
      setCreating(false);
    }
  };

  const handleDeleteUrl = async () => {
    if (!selectedUrl || !user?.uid) return;
    try {
      const response = await fetch('/api/url/delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ shortCode: selectedUrl.shortCode, userId: user.uid }),
      });
      if (response.ok) {
        setShowDeleteModal(false);
        setSelectedUrl(null);
        setRefreshKey(k => k + 1);
      }
    } catch (error) {
      console.error('Error deleting URL:', error);
    }
  };

  const handleViewStats = async (url: ShortUrl) => {
    setSelectedUrl(url);
    try {
      const response = await fetch(`/api/url/stats?shortCode=${url.shortCode}&userId=${user?.uid}`);
      const result = await response.json();
      if (result.success) {
        setUrlStats(result.stats);
        setUrlVisits(result.visits.map((v: Visit) => ({ ...v, createdAt: new Date(v.createdAt) })));
        setShowStatsModal(true);
      }
    } catch (error) {
      console.error('Error loading stats:', error);
    }
  };

  const handleResetStats = async () => {
    if (!selectedUrl || !user?.uid) return;
    try {
      const response = await fetch('/api/url/reset-stats', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ shortCode: selectedUrl.shortCode, userId: user.uid }),
      });
      const result = await response.json();
      if (result.success) {
        // Reset local state
        setUrlStats(null);
        setUrlVisits([]);
        // Refresh the URL list to update click counts
        loadUrls();
      }
    } catch (error) {
      console.error('Error resetting stats:', error);
    }
  };

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopied(id);
    setTimeout(() => setCopied(null), 2000);
  };

  const formatDate = (date: Date) => {
    return new Intl.DateTimeFormat('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }).format(date);
  };

  const getDeviceIcon = (device: string | null) => {
    if (!device) return <Monitor className="w-4 h-4" />;
    switch (device.toLowerCase()) {
      case 'mobile': return <Smartphone className="w-4 h-4" />;
      case 'tablet': return <Tablet className="w-4 h-4" />;
      default: return <Monitor className="w-4 h-4" />;
    }
  };

  const filteredUrls = urls.filter(url =>
    url.originalUrl.toLowerCase().includes(searchQuery.toLowerCase()) ||
    url.shortCode.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const baseUrl = typeof window !== 'undefined' ? window.location.origin : '';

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
            <div className="flex items-center gap-3">
              <Button variant="ghost" size="icon" onClick={onBack}>
                <ArrowLeft className="w-5 h-5" />
              </Button>
              <div className="flex items-center gap-2">
                <Link2 className="w-6 h-6 text-primary" />
                <h1 className="text-xl font-bold">URL Shortener</h1>
              </div>
            </div>
            <Button onClick={() => setShowCreateModal(true)} className="gradient-primary text-white">
              <Plus className="w-4 h-4 mr-2" />
              Buat Short Link
            </Button>
          </div>
        </div>
      </motion.header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        {/* Stats Overview */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <Card className="glass p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-primary/10">
                <Link2 className="w-5 h-5 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold">{urls.length}</p>
                <p className="text-xs text-muted-foreground">Total Links</p>
              </div>
            </div>
          </Card>
          <Card className="glass p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-green-500/10">
                <MousePointerClick className="w-5 h-5 text-green-500" />
              </div>
              <div>
                <p className="text-2xl font-bold">{urls.reduce((a, u) => a + u.clicks, 0)}</p>
                <p className="text-xs text-muted-foreground">Total Clicks</p>
              </div>
            </div>
          </Card>
          <Card className="glass p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-blue-500/10">
                <Eye className="w-5 h-5 text-blue-500" />
              </div>
              <div>
                <p className="text-2xl font-bold">{urls.reduce((a, u) => a + u.totalVisits, 0)}</p>
                <p className="text-xs text-muted-foreground">Total Visits</p>
              </div>
            </div>
          </Card>
          <Card className="glass p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-amber-500/10">
                <Globe className="w-5 h-5 text-amber-500" />
              </div>
              <div>
                <p className="text-2xl font-bold">{urls.filter(u => u.clicks > 0).length}</p>
                <p className="text-xs text-muted-foreground">Active Links</p>
              </div>
            </div>
          </Card>
        </div>

        {/* Search */}
        <div className="relative mb-6">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Cari URL..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>

        {/* URL List */}
        {loading ? (
          <div className="flex flex-col items-center justify-center py-16">
            <div className="w-24 h-24 mb-4">
              <LottiePlayer src={ANIMATIONS.link} autoplay loop />
            </div>
            <p className="text-muted-foreground">Memuat URL...</p>
          </div>
        ) : filteredUrls.length === 0 ? (
          <div className="text-center py-16 glass rounded-2xl border border-dashed border-border">
            <Link2 className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
            <p className="text-muted-foreground">
              {searchQuery ? 'Tidak ada URL yang cocok' : 'Belum ada short URL. Buat sekarang!'}
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            <AnimatePresence>
              {filteredUrls.map((url, index) => (
                <motion.div
                  key={url.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  transition={{ delay: index * 0.05 }}
                >
                  <Card className="glass p-4 card-hover">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-2">
                          <Link2 className="w-4 h-4 text-primary flex-shrink-0" />
                          <span className="font-mono text-sm font-semibold text-primary truncate">
                            {baseUrl}/s/{url.shortCode}
                          </span>
                          <TooltipProvider>
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-6 w-6"
                                  onClick={() => copyToClipboard(`${baseUrl}/s/${url.shortCode}`, url.id)}
                                >
                                  {copied === url.id ? (
                                    <Check className="w-3 h-3 text-green-500" />
                                  ) : (
                                    <Copy className="w-3 h-3" />
                                  )}
                                </Button>
                              </TooltipTrigger>
                              <TooltipContent>Copy</TooltipContent>
                            </Tooltip>
                          </TooltipProvider>
                        </div>
                        <p className="text-sm text-muted-foreground truncate mb-2" title={url.originalUrl}>
                          {url.originalUrl}
                        </p>
                        <div className="flex items-center gap-4 text-xs text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <MousePointerClick className="w-3 h-3" />
                            {url.clicks} clicks
                          </span>
                          <span className="flex items-center gap-1">
                            <Eye className="w-3 h-3" />
                            {url.totalVisits} visits
                          </span>
                          <span className="flex items-center gap-1">
                            <Calendar className="w-3 h-3" />
                            {formatDate(url.createdAt)}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <TooltipProvider>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => handleViewStats(url)}
                              >
                                <BarChart3 className="w-4 h-4" />
                              </Button>
                            </TooltipTrigger>
                            <TooltipContent>Statistics</TooltipContent>
                          </Tooltip>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => window.open(url.originalUrl, '_blank')}
                              >
                                <ExternalLink className="w-4 h-4" />
                              </Button>
                            </TooltipTrigger>
                            <TooltipContent>Open Original</TooltipContent>
                          </Tooltip>
                        </TooltipProvider>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="text-destructive hover:text-destructive"
                          onClick={() => {
                            setSelectedUrl(url);
                            setShowDeleteModal(true);
                          }}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  </Card>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </main>

      {/* Create URL Modal */}
      <Dialog open={showCreateModal} onOpenChange={setShowCreateModal}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Buat Short URL</DialogTitle>
            <DialogDescription>
              Masukkan URL panjang untuk dipendekan
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>URL</Label>
              <Input
                value={newUrl}
                onChange={(e) => setNewUrl(e.target.value)}
                placeholder="https://www.tiktok.com/..."
              />
            </div>
            <div className="space-y-2">
              <Label>Custom Code (opsional)</Label>
              <div className="flex items-center gap-1">
                <span className="text-sm text-muted-foreground">{baseUrl}/s/</span>
                <Input
                  value={customCode}
                  onChange={(e) => setCustomCode(e.target.value.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 20))}
                  placeholder="kode-custom"
                  className="flex-1 font-mono"
                />
              </div>
              <p className="text-xs text-muted-foreground">
                Biarkan kosong untuk kode otomatis
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCreateModal(false)}>
              Batal
            </Button>
            <Button onClick={handleCreateUrl} className="gradient-primary text-white" disabled={creating || !newUrl}>
              {creating && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Buat
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Stats Modal - Beautiful Redesigned */}
      <UrlStatsModal
        open={showStatsModal}
        onOpenChange={setShowStatsModal}
        selectedUrl={selectedUrl}
        urlStats={urlStats}
        urlVisits={urlVisits}
        onResetStats={handleResetStats}
      />

      {/* Delete Modal */}
      <Dialog open={showDeleteModal} onOpenChange={setShowDeleteModal}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Hapus Short URL</DialogTitle>
            <DialogDescription>
              Apakah Anda yakin ingin menghapus short URL ini?
            </DialogDescription>
          </DialogHeader>
          <div className="p-3 rounded-lg bg-destructive/10 border border-destructive/30">
            <p className="text-sm font-mono truncate">{selectedUrl?.originalUrl}</p>
            <p className="text-xs text-muted-foreground mt-1">
              Semua data statistik akan ikut terhapus.
            </p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDeleteModal(false)}>
              Batal
            </Button>
            <Button variant="destructive" onClick={handleDeleteUrl}>
              <Trash2 className="w-4 h-4 mr-2" />
              Hapus
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
