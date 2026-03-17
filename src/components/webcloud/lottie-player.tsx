'use client';

import { useState, useEffect } from 'react';

interface LottiePlayerProps {
  src: string;
  autoplay?: boolean;
  loop?: boolean;
  style?: React.CSSProperties;
  className?: string;
}

export function LottiePlayer({
  src,
  autoplay = true,
  loop = true,
  style,
  className = '',
}: LottiePlayerProps) {
  const [mounted, setMounted] = useState(false);
  const [PlayerComponent, setPlayerComponent] = useState<React.ComponentType<{
    src: string;
    autoplay?: boolean;
    loop?: boolean;
    style?: React.CSSProperties;
  }> | null>(null);

  useEffect(() => {
    setMounted(true);
    
    // Dynamic import of the Player component
    import('@lottiefiles/react-lottie-player').then((mod) => {
      setPlayerComponent(() => mod.Player);
    }).catch((err) => {
      console.error('Failed to load Lottie player:', err);
    });
  }, []);

  if (!mounted || !PlayerComponent) {
    return (
      <div 
        className={`lottie-placeholder flex items-center justify-center ${className}`} 
        style={style}
      >
        <div className="w-full h-full animate-pulse bg-primary/20 rounded-lg flex items-center justify-center">
          <svg className="w-8 h-8 text-primary/50 animate-spin" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
        </div>
      </div>
    );
  }

  return (
    <div className={`lottie-container ${className}`} style={style}>
      <PlayerComponent
        src={src}
        autoplay={autoplay}
        loop={loop}
        style={{ width: '100%', height: '100%' }}
      />
    </div>
  );
}

// Predefined animations - using JSON format
export const ANIMATIONS = {
  loading: '/animations/loading.json',
  success: '/animations/success.json',
  error: '/animations/error.json',
  link: '/animations/link.json',
  maintenance: '/animations/maintenance.json',
} as const;
