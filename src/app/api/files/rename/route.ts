import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { renameFileInFirebase } from '@/lib/firebase-db';

export async function POST(request: NextRequest) {
  try {
    const { fileId, userId, newName } = await request.json();

    if (!fileId || !userId || !newName) {
      return NextResponse.json(
        { error: 'fileId, userId, and newName are required' },
        { status: 400 }
      );
    }

    // Find and update file in Prisma
    const file = await db.file.findFirst({
      where: { id: fileId, userId },
    });

    if (!file) {
      return NextResponse.json(
        { error: 'File not found' },
        { status: 404 }
      );
    }

    const updatedFile = await db.file.update({
      where: { id: fileId },
      data: { name: newName },
    });

    // Update in Firebase Realtime Database
    await renameFileInFirebase(file.shortCode, newName);

    return NextResponse.json({
      success: true,
      file: {
        id: updatedFile.id,
        name: updatedFile.name,
      },
    });
  } catch (error) {
    console.error('Rename error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
