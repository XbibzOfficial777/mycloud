import { NextRequest, NextResponse } from 'next/server';
import { getUserUrlsFromFirebase } from '@/lib/firebase-db';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId');

    if (!userId) {
      return NextResponse.json(
        { error: 'userId is required' },
        { status: 400 }
      );
    }

    // Get URLs from Firebase Realtime Database
    const urls = await getUserUrlsFromFirebase(userId);

    return NextResponse.json({
      success: true,
      urls: urls.map(url => ({
        id: url.id,
        originalUrl: url.originalUrl,
        shortCode: url.shortCode,
        title: url.title,
        clicks: url.clicks,
        totalVisits: url.clicks, // For now, visits = clicks
        createdAt: url.createdAt,
        updatedAt: url.updatedAt,
      })),
    });
  } catch (error) {
    console.error('List URLs error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
