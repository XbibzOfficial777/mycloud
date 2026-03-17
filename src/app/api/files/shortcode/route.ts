import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function POST(request: NextRequest) {
  try {
    const { fileId, userId, shortCode } = await request.json();

    if (!fileId || !userId || !shortCode) {
      return NextResponse.json(
        { error: 'fileId, userId, and shortCode are required' },
        { status: 400 }
      );
    }

    // Validate shortCode format
    const validShortCode = /^[a-zA-Z0-9_-]{1,20}$/;
    if (!validShortCode.test(shortCode)) {
      return NextResponse.json(
        { error: 'Short code must be 1-20 characters and can only contain letters, numbers, hyphens, and underscores' },
        { status: 400 }
      );
    }

    // Check if file exists and belongs to user
    const file = await db.file.findFirst({
      where: { id: fileId, userId },
    });

    if (!file) {
      return NextResponse.json(
        { error: 'File not found' },
        { status: 404 }
      );
    }

    // Check if shortCode is already taken by another file
    const existingFile = await db.file.findUnique({
      where: { shortCode },
    });

    if (existingFile && existingFile.id !== fileId) {
      return NextResponse.json(
        { error: 'Short code is already taken' },
        { status: 409 }
      );
    }

    // Update shortCode
    const updatedFile = await db.file.update({
      where: { id: fileId },
      data: { shortCode },
    });

    return NextResponse.json({
      success: true,
      file: {
        id: updatedFile.id,
        shortCode: updatedFile.shortCode,
      },
    });
  } catch (error) {
    console.error('Update shortCode error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
