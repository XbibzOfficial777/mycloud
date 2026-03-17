'use client';

import { useParams } from 'next/navigation';
import { ThemeProvider } from 'next-themes';
import { FileViewer } from '@/components/webcloud/file-viewer';

function ShortLinkContent() {
  const params = useParams();
  const shortCode = params.shortCode as string;

  return (
    <FileViewer
      fileId={shortCode}
      onBack={() => window.location.href = '/'}
    />
  );
}

export default function ShortLinkPage() {
  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="dark"
      enableSystem
      disableTransitionOnChange={false}
    >
      <ShortLinkContent />
    </ThemeProvider>
  );
}
