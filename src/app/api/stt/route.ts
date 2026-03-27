import { NextRequest, NextResponse } from 'next/server';

// ─── Types ─────────────────────────────────────────────────────────────────────

interface SarvamSTTResponse {
  transcript: string;
  language_code?: string;
  /** Present when request fails */
  error?: string;
}

// ─── Route ─────────────────────────────────────────────────────────────────────

/**
 * POST /api/stt
 *
 * Accepts:  multipart/form-data { file: Blob, language_code?: string }
 * Returns:  { transcript: string, language_code?: string }
 *
 * Proxies audio to Sarvam AI saaras:v3 model.
 * The SARVAM_API_KEY is kept server-side — never exposed to the browser.
 */
export async function POST(req: NextRequest) {
  const apiKey = process.env.SARVAM_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: 'SARVAM_API_KEY is not configured.' },
      { status: 500 },
    );
  }

  // ── Parse incoming multipart form ──────────────────────────────────────────
  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return NextResponse.json(
      { error: 'Invalid multipart form data.' },
      { status: 400 },
    );
  }

  const audioFile    = formData.get('file') as File | null;
  const languageCode = (formData.get('language_code') as string | null) ?? 'en-IN';

  if (!audioFile) {
    return NextResponse.json(
      { error: 'No audio file provided. Send field name: "file".' },
      { status: 400 },
    );
  }

  // ── Build Sarvam request ───────────────────────────────────────────────────
  const sarvamForm = new FormData();
  sarvamForm.append('file',          audioFile, audioFile.name || 'recording.webm');
  sarvamForm.append('model',         'saaras:v3');
  sarvamForm.append('mode',          'transcribe');
  sarvamForm.append('language_code', languageCode);

  // ── Call Sarvam API ────────────────────────────────────────────────────────
  let sarvamRes: Response;
  try {
    sarvamRes = await fetch('https://api.sarvam.ai/speech-to-text', {
      method: 'POST',
      headers: {
        'api-subscription-key': apiKey,
        // Note: do NOT set Content-Type — fetch sets it automatically with boundary
      },
      body: sarvamForm,
    });
  } catch (networkErr) {
    console.error('[/api/stt] Network error reaching Sarvam:', networkErr);
    return NextResponse.json(
      { error: 'Failed to reach Sarvam STT service.' },
      { status: 502 },
    );
  }

  if (!sarvamRes.ok) {
    const body = await sarvamRes.text().catch(() => '');
    console.error(`[/api/stt] Sarvam error ${sarvamRes.status}:`, body);
    return NextResponse.json(
      { error: `Sarvam API error: ${sarvamRes.status}` },
      { status: sarvamRes.status },
    );
  }

  // ── Return transcript ──────────────────────────────────────────────────────
  const data = (await sarvamRes.json()) as SarvamSTTResponse;

  return NextResponse.json({
    transcript:    data.transcript ?? '',
    language_code: data.language_code,
  });
}
