const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-flash';

const ALLOWED_VERDICTS = ['FAKTA', 'HOAKS', 'DISINFORMASI', 'PERLU_KONTEKS'];

const analyzeClaimWithGemini = async ({ title, claimText, sourceUrl, categoryName }) => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return null;
  }

  const prompt = [
    'Kamu adalah asisten verifikasi fakta. Evaluasi klaim berikut secara objektif dan ringkas dalam bahasa Indonesia.',
    `Kategori: ${categoryName || '-'}`,
    `Judul: ${title}`,
    `Isi Klaim: ${claimText}`,
    `Sumber: ${sourceUrl || '-'}`,
    'Kembalikan HANYA JSON valid dengan struktur:',
    '{"verdict":"FAKTA|HOAKS|DISINFORMASI|PERLU_KONTEKS","confidenceScore":0.0,"explanation":"...","references":["..."]}',
  ].join('\n');

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);

  try {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: {
          responseMimeType: 'application/json',
          temperature: 0.2,
        },
      }),
    });

    if (!res.ok) {
      return null;
    }

    const data = await res.json();
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) {
      return null;
    }

    const parsed = JSON.parse(rawText);
    const verdict = ALLOWED_VERDICTS.includes(parsed.verdict)
      ? parsed.verdict
      : 'PERLU_KONTEKS';

    let confidenceScore = null;
    if (parsed.confidenceScore !== undefined && parsed.confidenceScore !== null) {
      const num = Number(parsed.confidenceScore);
      if (!Number.isNaN(num) && num >= 0 && num <= 1) {
        confidenceScore = num;
      }
    }

    return {
      verdict,
      confidenceScore,
      explanation: String(parsed.explanation || 'Analisis otomatis Gemini belum menyertakan penjelasan rinci.').trim(),
      referencesJson: Array.isArray(parsed.references) ? parsed.references.map(String) : null,
      verifiedByAdmin: false,
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
};

module.exports = { analyzeClaimWithGemini };