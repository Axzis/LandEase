// src/app/api/imagekit/auth/route.ts
import { NextResponse } from 'next/server';
import ImageKit from 'imagekit';

// Caching the ImageKit instance
let imagekit: ImageKit | null = null;

function getImageKitInstance() {
  if (imagekit) {
    return imagekit;
  }
  
  if (
    !process.env.IMAGEKIT_PUBLIC_KEY ||
    !process.env.IMAGEKIT_PRIVATE_KEY ||
    !process.env.IMAGEKIT_URL_ENDPOINT
  ) {
    throw new Error('ImageKit environment variables are not configured');
  }

  imagekit = new ImageKit({
    publicKey: process.env.IMAGEKIT_PUBLIC_KEY,
    privateKey: process.env.IMAGEKIT_PRIVATE_KEY,
    urlEndpoint: process.env.IMAGEKIT_URL_ENDPOINT,
  });

  return imagekit;
}

export async function GET() {
  try {
    const ik = getImageKitInstance();
    const authenticationParameters = ik.getAuthenticationParameters();
    return NextResponse.json(authenticationParameters);
  } catch (error) {
    console.error('[IMAGEKIT AUTH ERROR]', error);
    const message = error instanceof Error ? error.message : 'An unknown error occurred';
    return NextResponse.json({ error: 'Failed to get ImageKit auth params', details: message }, { status: 500 });
  }
}
