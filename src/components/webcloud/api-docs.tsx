'use client';

import { motion } from 'framer-motion';
import { ArrowLeft, Code, Link2, AlertTriangle, Copy, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { LottiePlayer, ANIMATIONS } from './lottie-player';
import { useState } from 'react';

interface ApiDocsProps {
  onBack: () => void;
}

export function ApiDocs({ onBack }: ApiDocsProps) {
  const [copied, setCopied] = useState(false);

  const copyCode = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <motion.header
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="sticky top-0 z-50 glass border-b border-border/50"
      >
        <div className="container mx-auto px-4 py-3">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" onClick={onBack}>
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <h1 className="text-xl font-semibold">Dokumentasi API</h1>
          </div>
        </div>
      </motion.header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8 max-w-4xl">
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="space-y-8"
        >
          {/* Hero */}
          <Card className="glass border-border/50 p-8 text-center">
            <div className="w-24 h-24 mx-auto mb-6">
              <LottiePlayer src={ANIMATIONS.link} autoplay loop speed={0.8} />
            </div>
            <h2 className="text-2xl font-bold gradient-text mb-2">
              Direct Link API
            </h2>
            <p className="text-muted-foreground">
              Akses file secara langsung tanpa halaman viewer
            </p>
          </Card>

          {/* How it works */}
          <Card className="glass border-border/50 p-6">
            <h3 className="text-xl font-semibold mb-4 flex items-center gap-2">
              <Code className="w-5 h-5 text-primary" />
              Cara Kerja
            </h3>
            <ul className="space-y-3 text-muted-foreground">
              <li className="flex items-start gap-3">
                <span className="w-6 h-6 rounded-full gradient-primary text-white text-sm flex items-center justify-center flex-shrink-0">1</span>
                <span>Parameter <code className="bg-muted px-2 py-0.5 rounded text-sm">raw=true</code> membuat sistem bypass halaman preview</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="w-6 h-6 rounded-full gradient-primary text-white text-sm flex items-center justify-center flex-shrink-0">2</span>
                <span>Gambar dan video langsung ditampilkan, audio langsung diputar</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="w-6 h-6 rounded-full gradient-primary text-white text-sm flex items-center justify-center flex-shrink-0">3</span>
                <span>File lain akan otomatis ter-download</span>
              </li>
            </ul>
          </Card>

          {/* Endpoint */}
          <Card className="glass border-border/50 p-6">
            <h3 className="text-xl font-semibold mb-4 flex items-center gap-2">
              <Link2 className="w-5 h-5 text-primary" />
              Endpoint
            </h3>
            <div className="relative">
              <pre className="bg-muted p-4 rounded-lg overflow-x-auto text-sm font-mono">
                <code>
                  {`https://yourdomain.com/?view=`}
                  <span className="text-primary font-bold">FILE_ID</span>
                  {`&raw=true`}
                </code>
              </pre>
              <Button
                variant="ghost"
                size="icon"
                className="absolute top-2 right-2"
                onClick={() => copyCode('https://yourdomain.com/?view=FILE_ID&raw=true')}
              >
                {copied ? <Check className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4" />}
              </Button>
            </div>
          </Card>

          {/* Examples */}
          <Card className="glass border-border/50 p-6">
            <h3 className="text-xl font-semibold mb-4">Contoh Penggunaan</h3>
            <div className="space-y-4">
              <div>
                <p className="text-sm text-muted-foreground mb-2">HTML Image Tag:</p>
                <pre className="bg-muted p-4 rounded-lg overflow-x-auto text-sm font-mono">
                  <code>{`<img src="https://yourdomain.com/?view=ABC123&raw=true" alt="My Image" />`}</code>
                </pre>
              </div>
              <div>
                <p className="text-sm text-muted-foreground mb-2">HTML Video Tag:</p>
                <pre className="bg-muted p-4 rounded-lg overflow-x-auto text-sm font-mono">
                  <code>{`<video src="https://yourdomain.com/?view=ABC123&raw=true" controls />`}</code>
                </pre>
              </div>
              <div>
                <p className="text-sm text-muted-foreground mb-2">CSS Background:</p>
                <pre className="bg-muted p-4 rounded-lg overflow-x-auto text-sm font-mono">
                  <code>{`background-image: url('https://yourdomain.com/?view=ABC123&raw=true');`}</code>
                </pre>
              </div>
            </div>
          </Card>

          {/* Warning */}
          <Card className="glass border-amber-500/30 bg-amber-500/5 p-6">
            <div className="flex items-start gap-4">
              <AlertTriangle className="w-6 h-6 text-amber-500 flex-shrink-0" />
              <div>
                <h4 className="font-semibold text-amber-500 mb-2">Peringatan Penting</h4>
                <p className="text-sm text-muted-foreground">
                  Link ini bersifat <strong className="text-foreground">publik</strong>. Siapapun yang memiliki link dapat mengakses file Anda. 
                  Jangan bagikan link ke orang yang tidak dipercaya.
                </p>
              </div>
            </div>
          </Card>
        </motion.div>
      </main>
    </div>
  );
}
