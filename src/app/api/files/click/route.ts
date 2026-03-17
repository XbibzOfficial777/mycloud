import { NextRequest, NextResponse } from 'next/server';
import { incrementFileClicks, getFileByShortCode } from '@/lib/firebase-db';

export async function POST(request: NextRequest) {
  try {
    const { shortCode } = await request.json();

    if (!shortCode) {
      return NextResponse.json(
        { error: 'shortCode is required' },
        { status: 400 }
      );
    }

    // Get file from Firebase
    const file = await getFileByShortCode(shortCode);

    if (!file) {
      return NextResponse.json(
        { error: 'File not found' },
        { status: 404 }
      );
    }

    // Increment clicks in Firebase
    await incrementFileClicks(shortCode);

    return NextResponse.json({
      success: true,
      url: file.url,
      name: file.name,
      type: file.type,
    });
  } catch (error) {
    console.error('Click tracking error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// GET for tracking when accessing file link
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

    // Get file from Firebase
    const file = await getFileByShortCode(shortCode);

    if (!file) {
      return NextResponse.json(
        { error: 'File not found' },
        { status: 404 }
      );
    }

    // Increment clicks in Firebase
    await incrementFileClicks(shortCode);

    // Redirect to actual file
    return NextResponse.redirect(file.url);
  } catch (error) {
    console.error('Click tracking error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
