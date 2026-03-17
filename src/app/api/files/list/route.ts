import { NextRequest, NextResponse } from 'next/server';
import { getUserFilesFromFirebase } from '@/lib/firebase-db';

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

    // Get files from Firebase Realtime Database
    const files = await getUserFilesFromFirebase(userId);

    return NextResponse.json({
      success: true,
      files: files.map(file => ({
        id: file.id,
        name: file.name,
        size: file.size,
        type: file.type,
        url: file.url,
        shortCode: file.shortCode,
        clicks: file.clicks,
        createdAt: file.createdAt,
        updatedAt: file.updatedAt,
      })),
    });
  } catch (error) {
    console.error('List files error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
