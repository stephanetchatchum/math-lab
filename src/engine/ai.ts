/**
 * The optional AI teacher. It reads a learner's written working (typed, or a photo) for one exercise
 * and returns step-by-step feedback. Two providers:
 *   - Google Gemini (online; the learner's own API key; a free tier exists),
 *   - Ollama on the learner's own computer (offline; a local vision model).
 * Settings live in their own localStorage key so the API key is never written into progress exports.
 */

export interface AiSettings {
  provider: 'none' | 'gemini' | 'ollama';
  geminiKey: string;
  geminiModel: string;
  ollamaUrl: string;
  ollamaModel: string;
}
export const AI_DEFAULTS: AiSettings = {
  provider: 'none',
  geminiKey: '',
  geminiModel: 'gemini-3.5-flash-lite',
  ollamaUrl: 'http://localhost:11434',
  ollamaModel: 'qwen3-vl:8b',
};
const KEY = 'mathlab.ai.v1';

export function loadAi(storage: Storage = localStorage): AiSettings {
  try {
    return { ...AI_DEFAULTS, ...(JSON.parse(storage.getItem(KEY) ?? '{}') as Partial<AiSettings>) };
  } catch {
    return { ...AI_DEFAULTS };
  }
}
export function saveAi(s: AiSettings, storage: Storage = localStorage) {
  storage.setItem(KEY, JSON.stringify(s));
}

export interface TeacherRequest {
  problem: string; // plain text / LaTeX of the exercise
  expected: string; // the correct final answer
  solution: string; // reference worked solution, one line per step
  working: string; // what the learner typed (may be empty if a photo is sent)
  image?: { mime: string; base64: string };
  skills: { id: string; name: string }[]; // skills of this topic, for tagging weaknesses
}
export interface TeacherStep {
  text: string;
  status: 'ok' | 'error' | 'unclear';
  comment: string;
}
export interface TeacherReply {
  verdict: 'correct' | 'partly' | 'incorrect' | 'unreadable';
  steps: TeacherStep[];
  summary: string;
  weakSkills: string[];
  advice: string;
}

export function buildPrompt(r: TeacherRequest): string {
  return [
    'You are a careful, encouraging mathematics teacher marking one student solution.',
    'Compare the student’s working with the reference solution. Different valid methods are fine: judge correctness, not similarity.',
    'Go through the student’s steps in order. For each step say whether it is correct, contains an error, or cannot be read.',
    'Be specific about any error: say exactly what is wrong and what the correct step would be. Do not invent steps the student did not write.',
    r.image ? 'The student’s working is in the attached photo (handwriting). First transcribe each step, then judge it.' : '',
    '',
    `PROBLEM:\n${r.problem}`,
    `CORRECT FINAL ANSWER:\n${r.expected}`,
    `REFERENCE SOLUTION:\n${r.solution}`,
    `STUDENT WORKING:\n${r.working.trim() || (r.image ? '(see photo)' : '(none)')}`,
    '',
    `SKILLS IN THIS TOPIC (id: name):\n${r.skills.map((s) => `${s.id}: ${s.name}`).join('\n')}`,
    '',
    'Reply with JSON only, exactly in this shape:',
    '{"verdict":"correct|partly|incorrect|unreadable","steps":[{"text":"the student step","status":"ok|error|unclear","comment":"short feedback"}],"summary":"one or two sentences","weakSkills":["skill ids from the list above that the errors show need practice"],"advice":"one concrete next thing to practise"}',
  ]
    .filter((l) => l !== '')
    .join('\n');
}

/** Extract the JSON object from a model reply (tolerates code fences and stray text). */
export function parseReply(text: string, validSkills: string[]): TeacherReply {
  const start = text.indexOf('{'), end = text.lastIndexOf('}');
  if (start < 0 || end <= start) throw new Error('The teacher did not reply in the expected format.');
  const o = JSON.parse(text.slice(start, end + 1)) as Partial<TeacherReply>;
  const verdicts = ['correct', 'partly', 'incorrect', 'unreadable'] as const;
  return {
    verdict: verdicts.includes(o.verdict as (typeof verdicts)[number]) ? (o.verdict as TeacherReply['verdict']) : 'unreadable',
    steps: Array.isArray(o.steps)
      ? o.steps.map((s) => ({ text: String(s?.text ?? ''), status: s?.status === 'ok' || s?.status === 'error' ? s.status : 'unclear', comment: String(s?.comment ?? '') }))
      : [],
    summary: String(o.summary ?? ''),
    weakSkills: Array.isArray(o.weakSkills) ? o.weakSkills.map(String).filter((s) => validSkills.includes(s)) : [],
    advice: String(o.advice ?? ''),
  };
}

export async function askTeacher(s: AiSettings, r: TeacherRequest, fetcher: typeof fetch = fetch): Promise<TeacherReply> {
  const prompt = buildPrompt(r);
  const valid = r.skills.map((k) => k.id);
  if (s.provider === 'gemini') {
    if (!s.geminiKey) throw new Error('Add your Gemini API key in Settings first.');
    const parts: unknown[] = [{ text: prompt }];
    if (r.image) parts.push({ inline_data: { mime_type: r.image.mime, data: r.image.base64 } });
    const res = await fetcher(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(s.geminiModel)}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': s.geminiKey },
      body: JSON.stringify({ contents: [{ role: 'user', parts }], generationConfig: { responseMimeType: 'application/json', temperature: 0.2 } }),
    });
    if (!res.ok) throw new Error(`Gemini returned ${res.status}: ${(await res.text()).slice(0, 300)}`);
    const j = (await res.json()) as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
    const text = j.candidates?.[0]?.content?.parts?.map((p) => p.text ?? '').join('') ?? '';
    return parseReply(text, valid);
  }
  if (s.provider === 'ollama') {
    let res: Response;
    try {
      res = await fetcher(`${s.ollamaUrl.replace(/\/$/, '')}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ model: s.ollamaModel, stream: false, format: 'json', messages: [{ role: 'user', content: prompt, ...(r.image ? { images: [r.image.base64] } : {}) }] }),
      });
    } catch {
      throw new Error(`Could not reach Ollama at ${s.ollamaUrl}. Is it running, and does OLLAMA_ORIGINS allow this site? (See Settings.)`);
    }
    if (!res.ok) throw new Error(`Ollama returned ${res.status}: ${(await res.text()).slice(0, 300)}`);
    const j = (await res.json()) as { message?: { content?: string } };
    return parseReply(j.message?.content ?? '', valid);
  }
  throw new Error('Choose an AI teacher in Settings first.');
}

/** Shrink a photo to at most `max` pixels on its longer side and return base64 JPEG. */
export async function photoToBase64(file: File, max = 1600): Promise<{ mime: string; base64: string }> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((ok, bad) => {
      const i = new Image();
      i.onload = () => ok(i);
      i.onerror = () => bad(new Error('Could not read that image.'));
      i.src = url;
    });
    const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement('canvas');
    c.width = Math.round(img.naturalWidth * k);
    c.height = Math.round(img.naturalHeight * k);
    c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
    const data = c.toDataURL('image/jpeg', 0.85);
    return { mime: 'image/jpeg', base64: data.slice(data.indexOf(',') + 1) };
  } finally {
    URL.revokeObjectURL(url);
  }
}
