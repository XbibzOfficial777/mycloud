import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { uploadToCatbox, calculateFileHash, generateShortCode, MAX_FILE_SIZE } from '@/lib/catbox';
import { saveFileUrl } from '@/lib/firebase-db';

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File;
    const userId = formData.get('userId') as string;
    const userEmail = formData.get('userEmail') as string || 'user@example.com';
    const userName = formData.get('userName') as string || 'User';

    if (!file || !userId) {
      return NextResponse.json(
        { error: 'File and userId are required' },
        { status: 400 }
      );
    }

    // Validate file size
    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: 'File size exceeds maximum allowed size of 50MB' },
        { status: 400 }
      );
    }

    // Ensure user exists in database
    await db.user.upsert({
      where: { id: userId },
      create: {
        id: userId,
        email: userEmail,
        name: userName,
      },
      update: {
        name: userName,
      },
    });

    // Calculate hash for duplicate detection
    const hash = await calculateFileHash(file);

    // Check for duplicate
    const existingFile = await db.file.findFirst({
      where: {
        userId,
        hash,
      },
    });

    if (existingFile) {
      return NextResponse.json(
        { 
          error: 'File already exists',
          duplicate: true,
          existingFile: {
            id: existingFile.id,
            name: existingFile.name,
            url: existingFile.catboxUrl,
          }
        },
        { status: 409 }
      );
    }

    // Upload to Catbox
    const uploadResult = await uploadToCatbox(file);

    if (!uploadResult.success || !uploadResult.url) {
      return NextResponse.json(
        { error: uploadResult.error || 'Upload failed' },
        { status: 500 }
      );
    }

    // Generate short code
    let shortCode = generateShortCode();
    let attempts = 0;
    while (attempts < 10) {
      const existing = await db.file.findUnique({
        where: { shortCode },
      });
      if (!existing) break;
      shortCode = generateShortCode();
      attempts++;
    }

    // Save to Prisma database
    const savedFile = await db.file.create({
      data: {
        name: file.name,
        originalName: file.name,
        size: file.size,
        type: file.type || 'application/octet-stream',
        hash,
        catboxUrl: uploadResult.url,
        shortCode,
        userId,
      },
    });

    // Save URL to Firebase Realtime Database
    await saveFileUrl({
      id: savedFile.id,
      name: savedFile.name,
      size: savedFile.size,
      type: savedFile.type,
      url: savedFile.catboxUrl,
      shortCode: savedFile.shortCode,
      userId: savedFile.userId,
      hash: savedFile.hash,
    });

    return NextResponse.json({
      success: true,
      file: {
        id: savedFile.id,
        name: savedFile.name,
        size: savedFile.size,
        type: savedFile.type,
        url: savedFile.catboxUrl,
        shortCode: savedFile.shortCode,
        clicks: savedFile.clicks,
        createdAt: savedFile.createdAt,
      },
    });
  } catch (error) {
    console.error('Upload error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
