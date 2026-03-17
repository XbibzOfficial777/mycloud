'use client';

import { useState, useMemo, useCallback } from 'react';
import { useSearchParams } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { ThemeProvider } from 'next-themes';
import { AuthProvider, useAuth } from '@/components/webcloud/auth-provider';
import { ThemeToggle } from '@/components/webcloud/theme-toggle';
import { LoadingScreen } from '@/components/webcloud/loading-screen';
import { LoginForm, RegisterForm } from '@/components/webcloud/auth-forms';
import { Dashboard } from '@/components/webcloud/dashboard';
import { ProfilePage } from '@/components/webcloud/profile-page';
import { FileViewer } from '@/components/webcloud/file-viewer';
import { ApiDocs } from '@/components/webcloud/api-docs';
import { UrlManager } from '@/components/webcloud/url-manager';

type PageType = 'auth' | 'dashboard' | 'profile' | 'api' | 'viewer' | 'url-manager';

function AppContent() {
  const { user, loading, initialized } = useAuth();
  const searchParams = useSearchParams();
  
  // Get URL params
  const urlViewParam = searchParams.get('view');
  const urlRawParam = searchParams.get('raw') === 'true';
  const shortCodeParam = searchParams.get('f');
  
  // Local state for navigation
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [navTarget, setNavTarget] = useState<{ page: PageType; fileId?: string } | null>(null);

  // Derive viewFileId from URL or navigation
  const viewFileId = useMemo(() => {
    // Short link takes priority
    if (shortCodeParam) return shortCodeParam;
    // Then URL view param
    if (urlViewParam) return urlViewParam;
    // Then nav target
    if (navTarget?.page === 'viewer') return navTarget.fileId;
    return null;
  }, [urlViewParam, navTarget, shortCodeParam]);

  const isRaw = useMemo(() => {
    return urlRawParam || false;
  }, [urlRawParam]);

  // Derive current page from URL, auth state, and navigation
  const currentPage = useMemo<PageType>(() => {
    // Short link takes priority
    if (shortCodeParam) return 'viewer';
    // URL viewer takes priority
    if (urlViewParam) return 'viewer';
    // Navigation target
    if (navTarget) return navTarget.page;
    // Auth-based routing
    if (!initialized || loading) return 'auth';
    if (user) return 'dashboard';
    return 'auth';
  }, [urlViewParam, navTarget, initialized, loading, user, shortCodeParam]);

  // Navigation handlers
  const handleNavigate = useCallback((page: 'profile' | 'api' | 'viewer' | 'url-manager', fileId?: string) => {
    setNavTarget({ page, fileId });
  }, []);

  const handleBack = useCallback(() => {
    setNavTarget(null);
  }, []);

  const handleAuthSuccess = useCallback(() => {
    // Auth state change will trigger re-render via currentPage memo
  }, []);

  const handleSwitchToRegister = useCallback(() => {
    setAuthMode('register');
  }, []);

  const handleSwitchToLogin = useCallback(() => {
    setAuthMode('login');
  }, []);

  // Show loading screen while initializing
  if (!initialized || loading) {
    return <LoadingScreen message="Menghubungkan..." />;
  }

  return (
    <div className="relative min-h-screen bg-background">
      {/* Theme Toggle - Fixed Position - Below header */}
      {currentPage !== 'viewer' && (
        <div className="fixed top-4 right-4 z-50">
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.5, type: 'spring' }}
            className="glass rounded-full p-1"
          >
            <ThemeToggle />
          </motion.div>
        </div>
      )}

      {/* Background Pattern */}
      <div className="fixed inset-0 bg-pattern pointer-events-none" />

      {/* Main Content */}
      <AnimatePresence mode="wait">
        {currentPage === 'auth' && !user && (
          <motion.div
            key="auth"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="min-h-screen flex items-center justify-center p-4 pt-16"
          >
            <div className="w-full max-w-md">
              {authMode === 'login' ? (
                <LoginForm onSuccess={handleAuthSuccess} />
              ) : (
                <RegisterForm
                  onSuccess={handleAuthSuccess}
                  onSwitchToLogin={handleSwitchToLogin}
                />
              )}
              
              {authMode === 'login' && (
                <p className="text-center text-sm text-muted-foreground mt-6">
                  Belum punya akun?{' '}
                  <button
                    onClick={handleSwitchToRegister}
                    className="text-primary hover:underline font-medium"
                  >
                    Daftar di sini
                  </button>
                </p>
              )}
            </div>
          </motion.div>
        )}

        {currentPage === 'dashboard' && user && (
          <motion.div
            key="dashboard"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <Dashboard onNavigate={handleNavigate} />
          </motion.div>
        )}

        {currentPage === 'profile' && user && (
          <motion.div
            key="profile"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <ProfilePage onBack={handleBack} />
          </motion.div>
        )}

        {currentPage === 'api' && (
          <motion.div
            key="api"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <ApiDocs onBack={handleBack} />
          </motion.div>
        )}

        {currentPage === 'url-manager' && (
          <motion.div
            key="url-manager"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <UrlManager onBack={handleBack} />
          </motion.div>
        )}

        {currentPage === 'viewer' && viewFileId && (
          <motion.div
            key="viewer"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <FileViewer
              fileId={viewFileId}
              isRaw={isRaw}
              onBack={handleBack}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function Page() {
  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="dark"
      enableSystem
      disableTransitionOnChange={false}
    >
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </ThemeProvider>
  );
}
