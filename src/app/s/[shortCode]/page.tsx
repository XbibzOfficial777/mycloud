'use client';

import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { ExternalLink, AlertCircle, Loader2, MapPin } from 'lucide-react';
import { LottiePlayer, ANIMATIONS } from '@/components/webcloud/lottie-player';
import { Button } from '@/components/ui/button';
import { ThemeProvider } from 'next-themes';

export default function ShortUrlRedirect() {
  const params = useParams();
  const shortCode = params.shortCode as string;
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [originalUrl, setOriginalUrl] = useState('');
  const [visitorInfo, setVisitorInfo] = useState<{
    city?: string;
    country?: string;
    ip?: string;
  } | null>(null);

  useEffect(() => {
    const trackAndRedirect = async () => {
      try {
        // Collect comprehensive visitor data
        const visitorData: Record<string, unknown> = {
          shortCode,
        };

        // Get REAL public IP from browser (this bypasses sandbox/proxy IP)
        try {
          const ipResponse = await fetch('https://api.ipify.org?format=json', {
            signal: AbortSignal.timeout(3000),
          });
          if (ipResponse.ok) {
            const ipData = await ipResponse.json();
            visitorData.realPublicIP = ipData.ip;
            console.log('[Visitor] Real public IP:', ipData.ip);
          }
        } catch (ipError) {
          console.log('[Visitor] Could not fetch public IP:', ipError);
        }

        // Try to get GPS location with higher accuracy
        if (navigator.geolocation) {
          try {
            const position = await new Promise<GeolocationPosition>((resolve, reject) => {
              navigator.geolocation.getCurrentPosition(resolve, reject, {
                timeout: 5000,
                enableHighAccuracy: true,
                maximumAge: 0,
              });
            });
            visitorData.latitude = position.coords.latitude;
            visitorData.longitude = position.coords.longitude;
            visitorData.accuracy = position.coords.accuracy;
            console.log('[Visitor] GPS coordinates:', position.coords.latitude, position.coords.longitude);
          } catch {
            // User denied location or error, continue without GPS
            console.log('[Visitor] GPS not available or denied');
          }
        }

        // Capture screen information
        visitorData.screenWidth = window.screen.width;
        visitorData.screenHeight = window.screen.height;
        visitorData.devicePixelRatio = window.devicePixelRatio || 1;
        visitorData.colorDepth = window.screen.colorDepth;
        visitorData.orientation = window.screen.orientation?.type || 'unknown';

        // Capture browser language settings
        visitorData.language = navigator.language || navigator.userLanguage;
        visitorData.languages = navigator.languages?.join(',') || navigator.language;

        // Capture timezone
        try {
          visitorData.timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
        } catch {
          visitorData.timezone = new Date().getTimezoneOffset().toString();
        }

        // Capture connection info if available
        if ('connection' in navigator) {
          const conn = (navigator as Navigator & { connection?: { effectiveType?: string; downlink?: number; rtt?: number } }).connection;
          if (conn) {
            visitorData.connectionType = conn.effectiveType;
            visitorData.downlink = conn.downlink;
            visitorData.rtt = conn.rtt;
          }
        }

        // Capture memory info if available
        if ('deviceMemory' in navigator) {
          visitorData.deviceMemory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
        }

        // Capture CPU cores
        if ('hardwareConcurrency' in navigator) {
          visitorData.cpuCores = navigator.hardwareConcurrency;
        }

        // Capture platform
        visitorData.platform = navigator.platform;

        console.log('[Visitor] Sending visitor data:', JSON.stringify(visitorData, null, 2));

        // Track visit with all collected data
        const response = await fetch('/api/url/track', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(visitorData),
        });

        const result = await response.json();

        if (result.success && result.originalUrl) {
          setOriginalUrl(result.originalUrl);
          // Show visitor info if available
          if (result.visitorInfo) {
            setVisitorInfo(result.visitorInfo);
          }
          // Redirect after short delay
          setTimeout(() => {
            window.location.href = result.originalUrl;
          }, 2000);
        } else {
          setError(result.error || 'Link tidak ditemukan');
          setLoading(false);
        }
      } catch (err) {
        setError('Terjadi kesalahan');
        setLoading(false);
      }
    };

    trackAndRedirect();
  }, [shortCode]);

  return (
    <ThemeProvider attribute="class" defaultTheme="dark" enableSystem disableTransitionOnChange={false}>
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="text-center max-w-md"
        >
          {loading ? (
            <>
              <div className="w-32 h-32 mx-auto mb-6">
                <LottiePlayer src={ANIMATIONS.link} autoplay loop />
              </div>
              <h1 className="text-2xl font-bold gradient-text mb-2">Mengalihkan...</h1>
              <p className="text-muted-foreground mb-4">Mohon tunggu sebentar</p>
              
              {visitorInfo && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3 }}
                  className="flex items-center justify-center gap-2 text-sm text-muted-foreground mb-4"
                >
                  <MapPin className="w-4 h-4" />
                  <span>
                    {[visitorInfo.city, visitorInfo.country].filter(Boolean).join(', ') || 'Lokasi terdeteksi'}
                  </span>
                </motion.div>
              )}
              
              <div className="flex items-center justify-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-primary" />
                <span className="text-sm text-muted-foreground">Memproses redirect</span>
              </div>
            </>
          ) : error ? (
            <>
              <div className="w-24 h-24 mx-auto mb-6">
                <LottiePlayer src={ANIMATIONS.error} autoplay loop />
              </div>
              <AlertCircle className="w-16 h-16 text-destructive mx-auto mb-4" />
              <h1 className="text-2xl font-bold mb-2">Link Tidak Ditemukan</h1>
              <p className="text-muted-foreground mb-6">{error}</p>
              <Button onClick={() => window.location.href = '/'}>
                Kembali ke Beranda
              </Button>
            </>
          ) : (
            <>
              <div className="w-24 h-24 mx-auto mb-6">
                <LottiePlayer src={ANIMATIONS.success} autoplay loop={false} />
              </div>
              <h1 className="text-2xl font-bold gradient-text mb-2">Mengalihkan...</h1>
              <p className="text-muted-foreground mb-4 text-sm truncate max-w-full">
                {originalUrl}
              </p>
              {visitorInfo && (
                <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground mb-4">
                  <MapPin className="w-3 h-3" />
                  <span>{[visitorInfo.city, visitorInfo.country].filter(Boolean).join(', ')}</span>
                </div>
              )}
              <Button
                variant="outline"
                onClick={() => window.location.href = originalUrl}
                className="gap-2"
              >
                <ExternalLink className="w-4 h-4" />
                Klik jika tidak redirect otomatis
              </Button>
            </>
          )}
        </motion.div>
      </div>
    </ThemeProvider>
  );
}
