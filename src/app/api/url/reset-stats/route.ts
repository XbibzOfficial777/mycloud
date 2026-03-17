import { NextRequest, NextResponse } from 'next/server';
import { getShortenedUrl, resetVisitsForUrl } from '@/lib/firebase-db';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { shortCode, userId } = body;

    if (!shortCode || !userId) {
      return NextResponse.json(
        { error: 'shortCode and userId are required' },
        { status: 400 }
      );
    }

    // Get URL from Firebase Realtime Database
    const url = await getShortenedUrl(shortCode);

    if (!url) {
      return NextResponse.json(
        { error: 'URL not found' },
        { status: 404 }
      );
    }

    // Verify ownership
    if (url.userId !== userId) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 403 }
      );
    }

    // Reset all visits/statistics for this URL
    const success = await resetVisitsForUrl(shortCode);

    if (success) {
      return NextResponse.json({
        success: true,
        message: 'Statistics reset successfully',
      });
    } else {
      return NextResponse.json(
        { error: 'Failed to reset statistics' },
        { status: 500 }
      );
    }
  } catch (error) {
    console.error('Reset stats error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
