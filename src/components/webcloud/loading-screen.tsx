'use client';

import { LottiePlayer, ANIMATIONS } from './lottie-player';

interface LoadingScreenProps {
  message?: string;
}

export function LoadingScreen({ message = 'Memuat...' }: LoadingScreenProps) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-purple-900 via-violet-900 to-slate-900">
      <div className="text-center space-y-6 p-8">
        {/* Animated Logo */}
        <div className="relative">
          <div className="absolute inset-0 bg-purple-500/20 blur-3xl rounded-full animate-pulse" />
          <div className="relative w-32 h-32 mx-auto">
            <LottiePlayer
              src={ANIMATIONS.link}
              autoplay
              loop
            />
          </div>
        </div>
        
        {/* Loading Text with gradient */}
        <div className="space-y-2">
          <h1 className="text-2xl font-bold text-white">WebCloud</h1>
          <p className="text-purple-200 animate-pulse">{message}</p>
        </div>
        
        {/* Loading dots animation */}
        <div className="flex justify-center gap-2">
          <span className="w-2 h-2 bg-purple-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
          <span className="w-2 h-2 bg-purple-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
          <span className="w-2 h-2 bg-purple-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
        </div>
      </div>
    </div>
  );
}
