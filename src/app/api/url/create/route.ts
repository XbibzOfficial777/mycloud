import { NextRequest, NextResponse } from 'next/server';
import { 
  saveShortenedUrl, 
  checkShortCodeExists 
} from '@/lib/firebase-db';

// Generate random short code
function generateShortCode(length: number = 6): string {
  const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let result = '';
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

// Generate unique ID
function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).substring(2, 11)}`;
}

// Validate URL
function isValidUrl(string: string): boolean {
  try {
    const url = new URL(string);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

export async function POST(request: NextRequest) {
  try {
    const { url, userId, customCode } = await request.json();

    if (!url || !userId) {
      return NextResponse.json(
        { error: 'URL and userId are required' },
        { status: 400 }
      );
    }

    // Validate URL
    if (!isValidUrl(url)) {
      return NextResponse.json(
        { error: 'Invalid URL format' },
        { status: 400 }
      );
    }

    // Check for dangerous URLs (basic check)
    const suspiciousPatterns = [
      /localhost/i,
      /127\.0\.0\.1/i,
      /192\.168\./i,
      /10\.\d+\.\d+\.\d+/i,
      /172\.(1[6-9]|2\d|3[01])\./i,
    ];

    const urlObj = new URL(url);
    const isSuspicious = suspiciousPatterns.some(pattern => pattern.test(urlObj.hostname));
    
    if (isSuspicious) {
      return NextResponse.json(
        { error: 'Cannot shorten local/internal URLs' },
        { status: 400 }
      );
    }

    // Use custom code or generate one
    let shortCode = customCode || generateShortCode();

    // Validate custom code
    if (customCode) {
      if (!/^[a-zA-Z0-9_-]{3,20}$/.test(customCode)) {
        return NextResponse.json(
          { error: 'Custom code must be 3-20 characters and can only contain letters, numbers, hyphens, and underscores' },
          { status: 400 }
        );
      }

      // Check if custom code is taken (in Firebase)
      const exists = await checkShortCodeExists(customCode);
      if (exists) {
        return NextResponse.json(
          { error: 'Custom code is already taken' },
          { status: 409 }
        );
      }
    } else {
      // Ensure generated code is unique (in Firebase)
      let attempts = 0;
      while (attempts < 10) {
        const exists = await checkShortCodeExists(shortCode);
        if (!exists) break;
        shortCode = generateShortCode();
        attempts++;
      }
    }

    // Generate ID
    const id = generateId();

    // Save to Firebase Realtime Database
    await saveShortenedUrl({
      id,
      originalUrl: url,
      shortCode,
      userId,
      title: urlObj.hostname,
    });

    return NextResponse.json({
      success: true,
      url: {
        id,
        originalUrl: url,
        shortCode,
        shortUrl: `${process.env.NEXT_PUBLIC_BASE_URL || ''}/s/${shortCode}`,
        clicks: 0,
        createdAt: new Date(),
      },
    });
  } catch (error) {
    console.error('Create short URL error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
