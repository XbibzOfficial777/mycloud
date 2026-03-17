'use client';

import { motion } from 'framer-motion';
import {
  Globe,
  Monitor,
  Smartphone,
  Tablet,
  MapPin,
  Eye,
  MousePointerClick,
  Users,
  Wifi,
  MonitorSmartphone,
  Languages,
  Clock,
  ExternalLink,
  Building2,
  Cpu,
  Copy,
  Check,
  Activity,
  Navigation,
  Flag,
  Server,
  Fingerprint,
  Calendar,
  RotateCcw,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { useState } from 'react';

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

interface UrlStatsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  selectedUrl: { originalUrl: string; shortCode: string } | null;
  urlStats: UrlStats | null;
  urlVisits: Visit[];
  onResetStats?: () => Promise<void>;
}

// Country code to flag emoji
const getCountryFlag = (countryCode: string | null): string => {
  if (!countryCode) return '🌍';
  const codePoints = countryCode
    .toUpperCase()
    .split('')
    .map(char => 127397 + char.charCodeAt(0));
  return String.fromCodePoint(...codePoints);
};

// Device type icon
const getDeviceIcon = (device: string | null) => {
  if (!device) return <Monitor className="w-4 h-4" />;
  switch (device.toLowerCase()) {
    case 'mobile': return <Smartphone className="w-4 h-4 text-green-500" />;
    case 'tablet': return <Tablet className="w-4 h-4 text-blue-500" />;
    case 'bot': return <Cpu className="w-4 h-4 text-red-500" />;
    default: return <Monitor className="w-4 h-4 text-purple-500" />;
  }
};

// Browser icon color
const getBrowserColor = (browser: string | null): string => {
  if (!browser) return 'text-gray-500';
  switch (browser.toLowerCase()) {
    case 'google chrome': return 'text-yellow-500';
    case 'mozilla firefox': return 'text-orange-500';
    case 'apple safari': return 'text-blue-400';
    case 'microsoft edge': return 'text-blue-600';
    case 'opera': return 'text-red-500';
    default: return 'text-gray-500';
  }
};

// Get OS icon
const getOsEmoji = (os: string | null): string => {
  if (!os) return '💻';
  const osLower = os.toLowerCase();
  if (osLower.includes('windows')) return '🪟';
  if (osLower.includes('mac')) return '🍎';
  if (osLower.includes('linux')) return '🐧';
  if (osLower.includes('android')) return '🤖';
  if (osLower.includes('ios')) return '📱';
  return '💻';
};

// Format date
const formatDate = (date: Date) => {
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
};

// Format relative time
const formatRelativeTime = (date: Date) => {
  const now = new Date();
  const diff = now.getTime() - date.getTime();
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);
  
  if (minutes < 1) return 'Baru saja';
  if (minutes < 60) return `${minutes} menit lalu`;
  if (hours < 24) return `${hours} jam lalu`;
  if (days < 7) return `${days} hari lalu`;
  return formatDate(date);
};

// Stats card component
function StatCard({ icon: Icon, label, value, color, subValue }: {
  icon: React.ElementType;
  label: string;
  value: string | number;
  color: string;
  subValue?: string;
}) {
  return (
    <Card className="relative overflow-hidden p-4 glass border-0 bg-gradient-to-br from-background to-muted/30">
      <div className="absolute top-0 right-0 w-20 h-20 opacity-10">
        <Icon className="w-full h-full" />
      </div>
      <div className="relative z-10">
        <div className={`inline-flex p-2 rounded-lg ${color} bg-opacity-20 mb-2`}>
          <Icon className={`w-5 h-5 ${color.replace('bg-', 'text-')}`} />
        </div>
        <p className="text-2xl font-bold">{value}</p>
        <p className="text-xs text-muted-foreground">{label}</p>
        {subValue && <p className="text-xs text-muted-foreground mt-1">{subValue}</p>}
      </div>
    </Card>
  );
}

// Progress bar component
function ProgressBar({ value, max, color = 'bg-primary' }: { value: number; max: number; color?: string }) {
  const percentage = max > 0 ? (value / max) * 100 : 0;
  return (
    <div className="h-2 bg-muted rounded-full overflow-hidden">
      <motion.div
        initial={{ width: 0 }}
        animate={{ width: `${percentage}%` }}
        transition={{ duration: 0.5, ease: 'easeOut' }}
        className={`h-full ${color} rounded-full`}
      />
    </div>
  );
}

// Stat list item
function StatListItem({ label, count, total, icon, color = 'bg-primary' }: { 
  label: React.ReactNode; 
  count: number; 
  total: number; 
  icon?: React.ReactNode;
  color?: string;
}) {
  const percentage = total > 0 ? ((count / total) * 100).toFixed(1) : '0';
  
  return (
    <div className="flex items-center gap-3 py-2">
      {icon}
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between mb-1">
          <span className="text-sm font-medium truncate">{label}</span>
          <div className="flex items-center gap-2">
            <Badge variant="secondary" className="text-xs">{percentage}%</Badge>
            <span className="text-sm font-semibold tabular-nums">{count}</span>
          </div>
        </div>
        <ProgressBar value={count} max={total} color={color} />
      </div>
    </div>
  );
}

// Location card component for displaying city + country together
function LocationCard({ visit, copied, onCopy }: { 
  visit: Visit; 
  copied: string | null;
  onCopy: (text: string, id: string) => void;
}) {
  const hasLocation = visit.city || visit.regionName || visit.country;
  const locationParts = [visit.city, visit.regionName, visit.country].filter(Boolean);
  
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="p-4 rounded-xl bg-gradient-to-br from-muted/50 to-muted/30 border border-border/50 hover:border-primary/30 transition-all duration-300"
    >
      {/* Header with Time */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Calendar className="w-3 h-3" />
          <span>{formatRelativeTime(new Date(visit.createdAt))}</span>
        </div>
        <div className="flex items-center gap-1">
          {getDeviceIcon(visit.device)}
          <span className="text-xs text-muted-foreground">{visit.device || 'Desktop'}</span>
        </div>
      </div>

      {/* Location Section - Highlighted */}
      {hasLocation && (
        <div className="mb-3 p-3 rounded-lg bg-gradient-to-r from-primary/10 to-primary/5 border border-primary/20">
          <div className="flex items-center gap-2 mb-2">
            <Flag className="w-4 h-4 text-primary" />
            <span className="text-xs font-semibold text-primary uppercase tracking-wide">Lokasi</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-2xl">{getCountryFlag(visit.countryCode)}</span>
            <div>
              <p className="font-semibold text-sm">{visit.city || 'Unknown City'}</p>
              <p className="text-xs text-muted-foreground">{locationParts.join(' → ')}</p>
            </div>
          </div>
        </div>
      )}

      {/* IP & ISP Section */}
      <div className="grid grid-cols-2 gap-3 mb-3">
        {visit.ip && (
          <div className="p-2 rounded-lg bg-background/50">
            <div className="flex items-center gap-1 text-xs text-muted-foreground mb-1">
              <Server className="w-3 h-3" />
              <span>IP Address</span>
            </div>
            <div className="flex items-center gap-1">
              <span className="font-mono text-sm font-medium">{visit.ip}</span>
              <button
                onClick={() => onCopy(visit.ip!, `ip-${visit.id}`)}
                className="p-1 hover:bg-muted rounded transition-colors"
              >
                {copied === `ip-${visit.id}` ? (
                  <Check className="w-3 h-3 text-green-500" />
                ) : (
                  <Copy className="w-3 h-3 text-muted-foreground" />
                )}
              </button>
            </div>
          </div>
        )}
        
        {visit.isp && (
          <div className="p-2 rounded-lg bg-background/50">
            <div className="flex items-center gap-1 text-xs text-muted-foreground mb-1">
              <Wifi className="w-3 h-3" />
              <span>Provider</span>
            </div>
            <p className="text-sm font-medium truncate" title={visit.isp}>{visit.isp}</p>
          </div>
        )}
      </div>

      {/* Browser & OS Section */}
      <div className="flex flex-wrap gap-2 mb-3">
        <Badge variant="outline" className="gap-1">
          <span className={getBrowserColor(visit.browser)}>🌐</span>
          {visit.browser || 'Unknown'}
          {visit.browserVersion && <span className="text-muted-foreground">v{visit.browserVersion}</span>}
        </Badge>
        <Badge variant="outline" className="gap-1">
          {getOsEmoji(visit.os)}
          {visit.os || 'Unknown OS'}
          {visit.osVersion && <span className="text-muted-foreground">{visit.osVersion}</span>}
        </Badge>
        {visit.deviceBrand && (
          <Badge variant="outline" className="gap-1">
            <Smartphone className="w-3 h-3" />
            {visit.deviceBrand}
            {visit.deviceModel && <span className="text-muted-foreground">{visit.deviceModel}</span>}
          </Badge>
        )}
      </div>

      {/* Coordinates Section */}
      {visit.latitude && visit.longitude && (
        <div className="flex items-center justify-between p-2 rounded-lg bg-background/50">
          <div className="flex items-center gap-2">
            <Navigation className="w-4 h-4 text-primary" />
            <span className="font-mono text-xs">
              {visit.latitude.toFixed(4)}, {visit.longitude.toFixed(4)}
            </span>
          </div>
          <a
            href={`https://www.google.com/maps?q=${visit.latitude},${visit.longitude}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1 text-xs text-primary hover:underline"
          >
            <ExternalLink className="w-3 h-3" />
            Maps
          </a>
        </div>
      )}

      {/* Additional Info */}
      {(visit.timezone || visit.screenResolution || visit.language) && (
        <div className="mt-2 pt-2 border-t border-border/30 flex flex-wrap gap-3 text-xs text-muted-foreground">
          {visit.timezone && (
            <span className="flex items-center gap-1">
              <Clock className="w-3 h-3" />
              {visit.timezone}
            </span>
          )}
          {visit.screenResolution && (
            <span className="flex items-center gap-1">
              <Monitor className="w-3 h-3" />
              {visit.screenResolution}
            </span>
          )}
          {visit.language && (
            <span className="flex items-center gap-1">
              <Languages className="w-3 h-3" />
              {visit.language}
            </span>
          )}
        </div>
      )}
    </motion.div>
  );
}

export function UrlStatsModal({ open, onOpenChange, selectedUrl, urlStats, urlVisits, onResetStats }: UrlStatsModalProps) {
  const [copied, setCopied] = useState<string | null>(null);
  const [isResetting, setIsResetting] = useState(false);

  const handleResetStats = async () => {
    if (!onResetStats || !confirm('Apakah Anda yakin ingin mereset semua statistik? Data tidak dapat dikembalikan.')) {
      return;
    }
    setIsResetting(true);
    try {
      await onResetStats();
    } finally {
      setIsResetting(false);
    }
  };

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopied(id);
    setTimeout(() => setCopied(null), 2000);
  };

  const totalForPercentage = urlStats?.totalVisits || 1;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-5xl max-h-[95vh] p-0 gap-0 overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-primary/10 via-primary/5 to-transparent p-6 border-b border-border/50">
          <DialogHeader>
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-primary/20">
                <Activity className="w-6 h-6 text-primary" />
              </div>
              <div>
                <DialogTitle className="text-xl">Statistik Link</DialogTitle>
                <DialogDescription className="text-sm truncate max-w-lg">
                  {selectedUrl?.originalUrl}
                </DialogDescription>
              </div>
              {onResetStats && (
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={handleResetStats}
                  disabled={isResetting}
                  className="ml-auto"
                >
                  <RotateCcw className="w-4 h-4 mr-2" />
                  {isResetting ? 'Meriset...' : 'Reset Statistik'}
                </Button>
              )}
            </div>
          </DialogHeader>
        </div>

        <ScrollArea className="max-h-[calc(95vh-100px)]">
          <div className="p-6 space-y-6">
            {/* Overview Stats */}
            {urlStats && (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <StatCard
                  icon={MousePointerClick}
                  label="Total Klik"
                  value={urlStats.totalClicks}
                  color="bg-purple-500"
                />
                <StatCard
                  icon={Eye}
                  label="Total Kunjungan"
                  value={urlStats.totalVisits}
                  color="bg-blue-500"
                />
                <StatCard
                  icon={Users}
                  label="Pengunjung Unik"
                  value={urlStats.uniqueVisitors}
                  color="bg-green-500"
                  subValue={`${urlStats.totalVisits > 0 ? ((urlStats.uniqueVisitors / urlStats.totalVisits) * 100).toFixed(0) : 0}% dari total`}
                />
                <StatCard
                  icon={Globe}
                  label="Negara"
                  value={urlStats.countries.length}
                  color="bg-amber-500"
                  subValue={urlStats.countries[0]?.country || 'Belum ada data'}
                />
              </div>
            )}

            {/* Location Stats - Countries & Cities Combined */}
            {(urlStats?.countries?.length > 0 || urlStats?.cities?.length > 0) && (
              <Card className="p-5 glass border-border/50">
                <div className="flex items-center gap-2 mb-4">
                  <MapPin className="w-5 h-5 text-primary" />
                  <h3 className="font-semibold text-lg">Lokasi Pengunjung</h3>
                </div>
                
                <div className="grid md:grid-cols-2 gap-6">
                  {/* Countries */}
                  {urlStats?.countries && urlStats.countries.length > 0 && (
                    <div>
                      <h4 className="text-sm font-medium text-muted-foreground mb-3 flex items-center gap-2">
                        <Flag className="w-4 h-4" />
                        Negara
                      </h4>
                      <div className="space-y-1">
                        {urlStats.countries.slice(0, 6).map((c, i) => (
                          <StatListItem
                            key={i}
                            icon={<span className="text-xl">{getCountryFlag(c.countryCode)}</span>}
                            label={<span className="font-medium">{c.country}</span>}
                            count={c.count}
                            total={totalForPercentage}
                            color="bg-amber-500"
                          />
                        ))}
                        {urlStats.countries.length > 6 && (
                          <p className="text-xs text-muted-foreground text-center pt-2">
                            +{urlStats.countries.length - 6} negara lainnya
                          </p>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Cities with Country */}
                  {urlStats?.cities && urlStats.cities.length > 0 && (
                    <div>
                      <h4 className="text-sm font-medium text-muted-foreground mb-3 flex items-center gap-2">
                        <Building2 className="w-4 h-4" />
                        Kota
                      </h4>
                      <div className="space-y-1">
                        {urlStats.cities.slice(0, 6).map((c, i) => (
                          <StatListItem
                            key={i}
                            icon={<span className="text-lg">📍</span>}
                            label={
                              <span className="flex items-center gap-2">
                                <span className="font-medium">{c.city}</span>
                                {c.country && (
                                  <span className="text-xs text-muted-foreground bg-muted px-1.5 py-0.5 rounded">
                                    {c.country}
                                  </span>
                                )}
                              </span>
                            }
                            count={c.count}
                            total={totalForPercentage}
                            color="bg-blue-500"
                          />
                        ))}
                        {urlStats.cities.length > 6 && (
                          <p className="text-xs text-muted-foreground text-center pt-2">
                            +{urlStats.cities.length - 6} kota lainnya
                          </p>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </Card>
            )}

            {/* Device & Browser Stats */}
            <div className="grid md:grid-cols-2 gap-6">
              {/* Devices */}
              {urlStats?.devices && urlStats.devices.length > 0 && (
                <Card className="p-4 glass border-border/50">
                  <div className="flex items-center gap-2 mb-4">
                    <MonitorSmartphone className="w-5 h-5 text-primary" />
                    <h3 className="font-semibold">Perangkat</h3>
                  </div>
                  <div className="space-y-1">
                    {urlStats.devices.map((d, i) => (
                      <StatListItem
                        key={i}
                        icon={getDeviceIcon(d.device)}
                        label={<span className="font-medium">{d.device}</span>}
                        count={d.count}
                        total={totalForPercentage}
                        color="bg-green-500"
                      />
                    ))}
                  </div>
                </Card>
              )}

              {/* Browsers */}
              {urlStats?.browsers && urlStats.browsers.length > 0 && (
                <Card className="p-4 glass border-border/50">
                  <div className="flex items-center gap-2 mb-4">
                    <Monitor className="w-5 h-5 text-primary" />
                    <h3 className="font-semibold">Browser</h3>
                  </div>
                  <div className="space-y-1">
                    {urlStats.browsers.map((b, i) => (
                      <StatListItem
                        key={i}
                        icon={<span className={getBrowserColor(b.browser)}>🌐</span>}
                        label={<span className={`font-medium ${getBrowserColor(b.browser)}`}>{b.browser}</span>}
                        count={b.count}
                        total={totalForPercentage}
                        color="bg-yellow-500"
                      />
                    ))}
                  </div>
                </Card>
              )}

              {/* OS */}
              {urlStats?.osList && urlStats.osList.length > 0 && (
                <Card className="p-4 glass border-border/50">
                  <div className="flex items-center gap-2 mb-4">
                    <Cpu className="w-5 h-5 text-primary" />
                    <h3 className="font-semibold">Sistem Operasi</h3>
                  </div>
                  <div className="space-y-1">
                    {urlStats.osList.map((o, i) => (
                      <StatListItem
                        key={i}
                        icon={<span className="text-lg">{getOsEmoji(o.os)}</span>}
                        label={<span className="font-medium">{o.os}</span>}
                        count={o.count}
                        total={totalForPercentage}
                        color="bg-purple-500"
                      />
                    ))}
                  </div>
                </Card>
              )}

              {/* ISPs */}
              {urlStats?.isps && urlStats.isps.length > 0 && (
                <Card className="p-4 glass border-border/50">
                  <div className="flex items-center gap-2 mb-4">
                    <Wifi className="w-5 h-5 text-primary" />
                    <h3 className="font-semibold">Provider Internet</h3>
                  </div>
                  <div className="space-y-1">
                    {urlStats.isps.map((isp, i) => (
                      <StatListItem
                        key={i}
                        label={<span className="font-medium truncate max-w-[150px] block">{isp.isp}</span>}
                        count={isp.count}
                        total={totalForPercentage}
                        color="bg-cyan-500"
                      />
                    ))}
                  </div>
                </Card>
              )}
            </div>

            {/* Recent Visits - Detailed Cards */}
            {urlVisits && urlVisits.length > 0 && (
              <Card className="p-5 glass border-border/50">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <Fingerprint className="w-5 h-5 text-primary" />
                    <h3 className="font-semibold text-lg">Kunjungan Terbaru</h3>
                  </div>
                  <span className="text-xs text-muted-foreground bg-muted px-2 py-1 rounded-full">
                    {urlVisits.length} kunjungan tercatat
                  </span>
                </div>
                
                <div className="grid md:grid-cols-2 gap-4 max-h-[600px] overflow-y-auto pr-2">
                  {urlVisits.slice(0, 20).map((visit, i) => (
                    <LocationCard 
                      key={visit.id || i} 
                      visit={visit} 
                      copied={copied}
                      onCopy={copyToClipboard}
                    />
                  ))}
                </div>
                
                {urlVisits.length > 20 && (
                  <p className="text-center text-xs text-muted-foreground mt-4">
                    Menampilkan 20 dari {urlVisits.length} kunjungan
                  </p>
                )}
              </Card>
            )}

            {/* Empty State */}
            {(!urlVisits || urlVisits.length === 0) && (
              <div className="text-center py-12">
                <div className="w-20 h-20 mx-auto mb-4 rounded-full bg-muted flex items-center justify-center">
                  <Eye className="w-10 h-10 text-muted-foreground" />
                </div>
                <p className="text-muted-foreground font-medium">Belum ada kunjungan tercatat</p>
                <p className="text-sm text-muted-foreground mt-1">
                  Kunjungan akan muncul di sini setelah link diklik
                </p>
              </div>
            )}
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}
