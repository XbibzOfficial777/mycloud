import { NextRequest, NextResponse } from 'next/server';
import { deleteShortenedUrl, getShortenedUrl } from '@/lib/firebase-db';

export async function POST(request: NextRequest) {
  try {
    const { shortCode, userId } = await request.json();

    if (!shortCode || !userId) {
      return NextResponse.json(
        { error: 'shortCode and userId are required' },
        { status: 400 }
      );
    }

    // Check if URL exists and belongs to user (in Firebase)
    const url = await getShortenedUrl(shortCode);

    if (!url) {
      return NextResponse.json(
        { error: 'URL not found' },
        { status: 404 }
      );
    }

    if (url.userId !== userId) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 403 }
      );
    }

    // Delete from Firebase
    await deleteShortenedUrl(shortCode);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Delete URL error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
