// src/app/api/genkit/[...flow]/route.ts
import { nextHandler } from '@genkit-ai/next';
import { config } from 'dotenv';
config();

// Impor semua flow Anda di sini
import '@/ai/flows/generate-headline';
import '@/ai/flows/generate-text-block';

export const GET = nextHandler();
export const POST = nextHandler();
