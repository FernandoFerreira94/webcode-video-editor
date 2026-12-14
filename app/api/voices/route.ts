import { NextResponse } from 'next/server';
import { listVoices } from '../../../src/audio/elevenlabs';

export const dynamic = 'force-dynamic';

/** Vozes da sua conta ElevenLabs (só leitura, não gasta créditos). */
export async function GET() {
  if (!process.env.ELEVENLABS_API_KEY) return NextResponse.json({ available: false, voices: [] });
  try {
    return NextResponse.json({ available: true, voices: await listVoices() });
  } catch (e) {
    return NextResponse.json({ available: false, voices: [], error: e instanceof Error ? e.message : String(e) });
  }
}
