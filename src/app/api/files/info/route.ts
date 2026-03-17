import { NextRequest, NextResponse } from 'next/server';
import { getFileByShortCode } from '@/lib/firebase-db';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const shortCode = searchParams.get('shortCode');

    if (!shortCode) {
      return NextResponse.json(
        { error: 'shortCode is required' },
        { status: 400 }
      );
    }

    // Get file from Firebase Realtime Database
    const file = await getFileByShortCode(shortCode);

    if (!file) {
      return NextResponse.json(
        { error: 'File not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      file: {
        id: file.id,
        name: file.name,
        size: file.size,
        type: file.type,
        url: file.url,
        shortCode: file.shortCode,
        clicks: file.clicks,
        createdAt: file.createdAt,
      },
    });
  } catch (error) {
    console.error('Get file info error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
