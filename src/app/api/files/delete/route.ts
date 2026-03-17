import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { deleteFromCatbox } from '@/lib/catbox';
import { deleteFileFromFirebase, getFileByShortCode } from '@/lib/firebase-db';

export async function POST(request: NextRequest) {
  try {
    const { fileId, userId, shortCode } = await request.json();

    if (!fileId || !userId) {
      return NextResponse.json(
        { error: 'fileId and userId are required' },
        { status: 400 }
      );
    }

    // Find file in Prisma for catbox deletion
    const file = await db.file.findFirst({
      where: { id: fileId, userId },
    });

    if (!file) {
      return NextResponse.json(
        { error: 'File not found' },
        { status: 404 }
      );
    }

    // Delete from Catbox
    await deleteFromCatbox(file.catboxUrl);

    // Delete from Prisma database
    await db.file.delete({
      where: { id: fileId },
    });

    // Delete from Firebase Realtime Database
    await deleteFileFromFirebase(file.shortCode);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Delete error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
