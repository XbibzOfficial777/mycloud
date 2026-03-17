import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { calculateFileHash } from '@/lib/catbox';

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File;
    const userId = formData.get('userId') as string;

    if (!file || !userId) {
      return NextResponse.json(
        { error: 'File and userId are required' },
        { status: 400 }
      );
    }

    // Calculate hash
    const hash = await calculateFileHash(file);

    // Check for duplicate
    const existingFile = await db.file.findFirst({
      where: {
        userId,
        hash,
      },
    });

    return NextResponse.json({
      isDuplicate: !!existingFile,
      existingFile: existingFile ? {
        id: existingFile.id,
        name: existingFile.name,
        url: existingFile.catboxUrl,
        uploadedAt: existingFile.createdAt,
      } : null,
    });
  } catch (error) {
    console.error('Check duplicate error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
