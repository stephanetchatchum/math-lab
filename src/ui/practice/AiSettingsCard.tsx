import { useState } from 'react';
import { AI_DEFAULTS, askTeacher, loadAi, saveAi, type AiSettings } from '../../engine/ai';

/** Settings card for the optional AI teacher. Stored separately from progress (never exported). */
export function AiSettingsCard() {
  const [s, setS] = useState<AiSettings>(loadAi);
  const [msg, setMsg] = useState('');
  const set = (patch: Partial<AiSettings>) => {
    const next = { ...s, ...patch };
    setS(next);
    saveAi(next);
  };
  const test = async () => {
    setMsg('Testing…');
    try {
      const r = await askTeacher(s, {
        problem: 'Differentiate f(x) = x^2.',
        expected: "f'(x) = 2x",
        solution: "f'(x) = 2x   [power rule]",
        working: "f'(x) = 2x",
        skills: [{ id: 'calc-rules.power', name: 'Power rule' }],
      });
      setMsg(`Connected. Test verdict: ${r.verdict}.`);
    } catch (e) {
      setMsg((e as Error).message);
    }
  };
  return (
    <section className="card" data-testid="ai-settings">
      <h2>AI teacher (optional)</h2>
      <p className="small dim">
        Reads your typed working or a photo of your handwriting for a practice exercise and marks each step. Automatic answer checking works without it.
      </p>
      <div className="row" role="radiogroup" aria-label="AI teacher">
        {(
          [
            ['none', 'Off'],
            ['gemini', 'Gemini (online, free tier)'],
            ['ollama', 'Ollama (offline, on this computer)'],
          ] as const
        ).map(([v, l]) => (
          <button key={v} role="radio" aria-checked={s.provider === v} className={`btn ${s.provider === v ? 'on' : ''}`} onClick={() => set({ provider: v })} data-testid={`ai-${v}`}>
            {l}
          </button>
        ))}
      </div>
      {s.provider === 'gemini' && (
        <div className="ai-fields">
          <label>
            API key{' '}
            <input type="password" value={s.geminiKey} onChange={(e) => set({ geminiKey: e.target.value.trim() })} placeholder="from Google AI Studio" autoComplete="off" />
          </label>
          <label>
            Model <input value={s.geminiModel} onChange={(e) => set({ geminiModel: e.target.value.trim() || AI_DEFAULTS.geminiModel })} />
          </label>
          <p className="faint small">
            Create a free key in Google AI Studio (aistudio.google.com). The free tier has low rate limits and Google may use free-tier inputs to improve its products;
            don’t send anything private. The key is kept only in this browser and is not included in progress exports. If the model name stops working, copy a current
            one that accepts images from Google’s model list.
          </p>
        </div>
      )}
      {s.provider === 'ollama' && (
        <div className="ai-fields">
          <label>
            Ollama address <input value={s.ollamaUrl} onChange={(e) => set({ ollamaUrl: e.target.value.trim() || AI_DEFAULTS.ollamaUrl })} />
          </label>
          <label>
            Model <input value={s.ollamaModel} onChange={(e) => set({ ollamaModel: e.target.value.trim() || AI_DEFAULTS.ollamaModel })} />
          </label>
          <p className="faint small">
            Install Ollama, then run <code>ollama pull {s.ollamaModel}</code> once. Start it with this site allowed, for example{' '}
            <code>OLLAMA_ORIGINS="{location.origin}" ollama serve</code>. Everything stays on your computer; it needs a reasonably strong machine and can misread
            handwriting.
          </p>
        </div>
      )}
      {s.provider !== 'none' && (
        <div className="row">
          <button className="btn small" onClick={() => void test()}>
            Test the connection
          </button>
          {msg && <span className="small">{msg}</span>}
        </div>
      )}
    </section>
  );
}
