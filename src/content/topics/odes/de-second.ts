/**
 * Differential equations 3.3 — Second-order linear ODEs: oscillators.
 */
import type { AnimationDef, Pt, Readout, SandboxDef, Scene, SceneItem, Topic } from '../../types';
import { anim, fmt, frame, range, scene } from '../../lib';
import { rk4Sys } from '../../ode';

const R = String.raw;

/** x(t) samples for x'' + 2ζω0 x' + ω0² x = F cos(ωt). */
function oscillate(w0: number, zeta: number, F: number, w: number, x0: number, v0: number, T: number, n = 800): Pt[] {
  const st = rk4Sys((t, y) => [y[1], F * Math.cos(w * t) - 2 * zeta * w0 * y[1] - w0 * w0 * y[0]], 0, [x0, v0], T, n);
  return st.map((y, i) => [(i * T) / n, y[0]] as Pt);
}

/** Settling time to within 2%, from a sampled path. */
function settle(path: Pt[], tol = 0.02): number {
  for (let i = path.length - 1; i >= 0; i--) if (Math.abs(path[i][1]) > tol) return path[Math.min(path.length - 1, i + 1)][0];
  return 0;
}

const spring = (yTop: number, yBot: number, x = 0): Pt[] => {
  const n = 12;
  return range(0, 1, n * 2 + 1).map((s, i) => [x + (i === 0 || i === n * 2 ? 0 : i % 2 ? 0.25 : -0.25), yTop + (yBot - yTop) * s] as Pt);
};

// ------------------------------------------------------------------ animations

function springAnim(): AnimationDef {
  const w = Math.PI / 2; // period 4
  const ts = [0, 1, 2, 3, 4, 6];
  const x = (t: number) => Math.cos(w * t);
  return anim(
    'spring',
    'A mass on a spring',
    ts.map((t) => {
      const y = x(t);
      const items: SceneItem[] = [
        { kind: 'segment', a: [-0.8, 2.4], b: [0.8, 2.4], role: 'muted', width: 4 },
        { kind: 'polyline', points: spring(2.4, y + 0.3), role: 'q-a', width: 2 },
        { kind: 'rect', x: -0.45, y: y - 0.3, w: 0.9, h: 0.6, role: 'q-x', opacity: 0.7 },
        { kind: 'segment', a: [-1, 0], b: [1, 0], role: 'muted', width: 1, dash: true },
        { kind: 'fn', f: (s) => x((s - 2) / 2), from: 2, to: 2 + 2 * t, role: 'q-x', width: 3 },
        { kind: 'segment', a: [2, 0], b: [14, 0], role: 'muted', width: 1 },
        { kind: 'point', at: [2 + 2 * t, y], role: 'q-x', r: 5 },
        { kind: 'segment', a: [0.5, y], b: [2 + 2 * t, y], role: 'muted', width: 0.8, dash: true },
      ];
      return frame(
        scene([-1.5, 14.5], [-1.6, 2.7], items, `Mass on a spring at time ${t}, with the displacement graph so far.`, { size: [640, 340], axes: false, grid: false }),
        t === 0
          ? 'Lift the mass 1 unit above its resting position and let go. The spring pulls it back with force minus k x.'
          : t === 6
            ? 'Without friction it oscillates forever: x of t equals cos of omega t, with omega equal to the square root of k over m. Here the period is 4 seconds.'
            : `t equals ${t}: displacement ${fmt(Math.abs(y) < 1e-9 ? 0 : y, 3)}. Newton’s law m x double prime equals minus k x turns position into a cosine wave.`,
        t === 6 ? { tex: R`mx''=-kx\ \Rightarrow\ x=\cos(\omega_0t),\ \ \omega_0=\sqrt{k/m}`, say: 'm x double prime equals minus k x gives x equals cos omega 0 t, with omega 0 equal to root k over m' } : undefined,
      );
    }),
  );
}

function dampingAnim(): AnimationDef {
  const cases: [number, string][] = [[0.1, 'Underdamped, ζ = 0.1: it oscillates while the amplitude decays like e to the minus ζ ω t.'], [1, 'Critically damped, ζ = 1: the fastest return without overshooting.'], [2.5, 'Overdamped, ζ = 2.5: no oscillation, but a slow creep back to rest.']];
  return anim(
    'damping',
    'Three kinds of damping',
    cases.map(([z, cap], k) =>
      frame(
        scene([0, 20], [-1.1, 1.1], [{ kind: 'hline', y: 0, role: 'muted', dash: true }, ...cases.slice(0, k + 1).map(([zz], i) => ({ kind: 'polyline' as const, points: oscillate(1, zz, 0, 0, 1, 0, 20, 400), role: (['q-x', 'done', 'q-h'] as const)[i], width: i === k ? 3.5 : 2 }))], `Displacement with damping ratio ${z}.`, { xLabel: 't', yLabel: 'x' }),
        cap,
        { tex: R`x''+2\zeta\omega_0x'+\omega_0^2x=0,\quad\zeta=${z}`, say: `x double prime plus 2 zeta omega 0 x prime plus omega 0 squared x equals 0, with zeta equal to ${z}` },
      ),
    ),
  );
}

function resonanceAnim(): AnimationDef {
  const T = 60;
  const ws = [0.5, 0.9, 1];
  return anim(
    'resonance',
    'Pushing at the natural frequency',
    ws.map((w) => {
      const path = oscillate(1, 0, 0.1, w, 0, 0, T, 1200);
      const amp = Math.max(...path.map((p) => Math.abs(p[1])));
      return frame(
        scene([0, T], [-3.2, 3.2], [{ kind: 'polyline', points: path, role: w === 1 ? 'error' : 'q-x', width: 2.5 }], `Undamped oscillator pushed at frequency ${w}.`, { xLabel: 't', yLabel: 'x' }),
        w === 1
          ? `Push at exactly the natural frequency and every push adds to the swing: the amplitude grows steadily, like t over 2 times the forcing. After 60 seconds it reaches ${fmt(amp, 3)}. That is resonance.`
          : `A gentle periodic push at frequency ${w}, natural frequency 1. The response stays small (largest swing ${fmt(amp, 3)}), beating between the two frequencies.`,
        { tex: R`x''+x=0.1\cos(${w}t)`, say: `x double prime plus x equals 0.1 cos of ${w} t` },
      );
    }),
  );
}

function settleReveal(): AnimationDef {
  const zs = [1, 2, 3];
  return anim(
    'over-damping',
    'More damping, slower return',
    zs.map((z, k) => {
      const paths = zs.slice(0, k + 1).map((zz) => oscillate(1, zz, 0, 0, 1, 0, 30, 600));
      const ts = settle(paths[k]);
      return frame(
        scene([0, 30], [-0.1, 1.05], [
          { kind: 'hline', y: 0.02, role: 'muted', dash: true, label: '2%' },
          ...paths.map((p, i) => ({ kind: 'polyline' as const, points: p, role: (i === k ? (z === 1 ? 'done' : 'error') : 'muted') as SceneItem['role'], width: i === k ? 3.5 : 1.5 })),
          { kind: 'vline', x: ts, role: z === 1 ? 'done' : 'error', dash: true },
        ], `Return to rest with damping ratio ${z}.`, { xLabel: 't', yLabel: 'x' }),
        z === 1
          ? `Critical damping (ζ = 1): within 2 percent of rest after about ${fmt(ts, 3)} seconds.`
          : `ζ = ${z}: it takes ${fmt(ts, 3)} seconds. The heavier damping resists the motion back towards rest too: one slow mode with rate about ζ minus the square root of ζ squared minus 1 dominates.`,
      );
    }),
  );
}

// ------------------------------------------------------------------ sandbox

const oscLab: SandboxDef = {
  id: 'oscillator-lab',
  title: 'Damped, driven oscillator',
  intro: R`{{x''+2\zeta\omega_0x'+\omega_0^2x=F\cos(\omega t)|x double prime plus 2 zeta omega 0 x prime plus omega 0 squared x equals F cos omega t}}, starting at rest at {{x=1|x equals 1}}. Change the damping and the driving force and watch the response settle into its steady oscillation.`,
  sliders: [
    { id: 'w0', label: 'natural frequency ω₀', min: 0.5, max: 3, step: 0.05, init: 1, role: 'q-x' },
    { id: 'zeta', label: 'damping ratio ζ', min: 0, max: 3, step: 0.01, init: 0.1, role: 'q-a' },
    { id: 'F', label: 'forcing amplitude F', min: 0, max: 2, step: 0.05, init: 0.3, role: 'error' },
    { id: 'w', label: 'forcing frequency ω', min: 0.1, max: 3, step: 0.01, init: 0.8, role: 'error' },
  ],
  render: (s) => {
    const { w0, zeta, F, w } = s.values;
    const T = 60;
    const path = oscillate(w0, zeta, F, w, 1, 0, T, 1200);
    const A = F / Math.sqrt((w0 * w0 - w * w) ** 2 + (2 * zeta * w0 * w) ** 2);
    const late = path.filter((p) => p[0] > 40);
    const observed = Math.max(...late.map((p) => Math.abs(p[1])));
    const lim = Math.max(1.2, Math.min(20, observed * 1.2, Math.max(...path.map((p) => Math.abs(p[1]))) * 1.1));
    const kind = zeta === 0 ? 'undamped' : zeta < 1 ? 'underdamped' : zeta === 1 ? 'critically damped' : 'overdamped';
    const readouts: Readout[] = [
      { label: 'type', value: kind, role: 'q-a' },
      { label: 'steady amplitude (formula)', value: Number.isFinite(A) ? fmt(A, 4) : '∞ (resonance)', role: 'error' },
      { label: 'largest swing for t > 40', value: fmt(observed, 4), role: 'q-x' },
    ];
    return {
      scene: scene([0, T], [-lim, lim], [{ kind: 'polyline', points: path.map((p) => [p[0], Math.max(-lim * 1.5, Math.min(lim * 1.5, p[1]))] as Pt), role: 'q-x', width: 2.5 }, { kind: 'hline', y: 0, role: 'muted', dash: true }], `Oscillator response with damping ratio ${zeta} driven at ${w}.`, { xLabel: 't', yLabel: 'x' }),
      readouts,
    };
  },
  tryThis: [
    'Set F = 0 and sweep ζ from 0 to 3. Which value returns to rest fastest without overshoot?',
    'With ζ = 0.1, move ω across ω₀. Where is the steady amplitude largest?',
    'Set ζ = 0 and ω = ω₀ exactly. Why does the readout say ∞?',
  ],
};

// ------------------------------------------------------------------ topic

const hookScene: Scene = scene([0, 20], [-1.1, 1.1], [
  { kind: 'polyline', points: oscillate(1, 0.08, 0, 0, 1, 0, 20, 400), role: 'error', width: 2.5 },
  { kind: 'polyline', points: oscillate(1, 1, 0, 0, 1, 0, 20, 400), role: 'done', width: 3.5 },
  { kind: 'polyline', points: oscillate(1, 4, 0, 0, 1, 0, 20, 400), role: 'q-a', width: 2.5 },
  { kind: 'label', at: [10, 0.85], text: 'too soft, just right, too stiff', role: 'active', anchor: 'middle', hand: true, size: 20 },
], 'Three car-suspension responses after a bump: bouncy, just right, and sluggish.', { xLabel: 't', yLabel: 'height' });

const topic: Topic = {
  id: 'de-second',
  course: 'odes',
  number: '3.3',
  title: 'Second-order linear ODEs',
  blurb: 'Oscillators: damping, forcing, resonance.',
  icon: '∿',
  prereqs: ['de-first'],
  glossary: [
    { id: 'harmonic-oscillator', term: 'Harmonic oscillator', def: 'A system obeying {{mx\'\'+cx\'+kx=F(t)|m x double prime plus c x prime plus k x equals F of t}}: a mass on a spring, a pendulum at small angles, an LC circuit.' },
    { id: 'char-equation-ode', term: 'Characteristic equation', def: 'Substituting {{x=e^{rt}|x equals e to the r t}} into {{ax\'\'+bx\'+cx=0|a x double prime plus b x prime plus c x equals 0}} gives {{ar^2+br+c=0|a r squared plus b r plus c equals 0}}; its roots give the solutions.' },
    { id: 'natural-frequency', term: 'Natural frequency', def: '{{\\omega_0=\\sqrt{k/m}|omega 0 equals root k over m}}: the angular frequency at which an undamped oscillator vibrates on its own.' },
    { id: 'damping-ratio', term: 'Damping ratio', def: '{{\\zeta=\\frac{c}{2\\sqrt{mk}}|zeta equals c over 2 root m k}}: below 1 underdamped (oscillates), 1 critical, above 1 overdamped.' },
    { id: 'critical-damping', term: 'Critical damping', def: 'ζ = 1: the boundary between oscillating and creeping, giving the fastest return to rest without overshoot.' },
    { id: 'resonance', term: 'Resonance', def: 'Large response when a system is driven near its natural frequency. With no damping the amplitude grows without bound.' },
    { id: 'undetermined-coefficients', term: 'Undetermined coefficients', def: 'Finding a particular solution by guessing its form (for {{\\cos\\omega t|cos omega t}} forcing: {{A\\cos\\omega t+B\\sin\\omega t|A cos plus B sine}}) and solving for the constants.' },
  ],
  formulas: [
    { name: 'Oscillator', tex: R`mx''+cx'+kx=F(t)`, say: 'm x double prime plus c x prime plus k x equals F of t' },
    { name: 'Standard form', tex: R`x''+2\zeta\omega_0x'+\omega_0^2x=f(t),\quad\omega_0=\sqrt{\frac km},\ \zeta=\frac{c}{2\sqrt{mk}}`, say: 'x double prime plus 2 zeta omega 0 x prime plus omega 0 squared x equals f, with omega 0 equal to root k over m and zeta equal to c over 2 root m k' },
    { name: 'Characteristic roots', tex: R`r=\omega_0\left(-\zeta\pm\sqrt{\zeta^2-1}\right)`, say: 'r equals omega 0 times minus zeta plus or minus root of zeta squared minus 1' },
    { name: 'Underdamped solution', tex: R`x=e^{-\zeta\omega_0t}\big(A\cos\omega_dt+B\sin\omega_dt\big),\ \ \omega_d=\omega_0\sqrt{1-\zeta^2}`, say: 'x equals e to the minus zeta omega 0 t times A cos omega d t plus B sine omega d t, where omega d equals omega 0 root 1 minus zeta squared' },
    { name: 'Steady-state amplitude', tex: R`A(\omega)=\frac{F}{\sqrt{(\omega_0^2-\omega^2)^2+(2\zeta\omega_0\omega)^2}}`, say: 'the steady amplitude equals F over root of omega 0 squared minus omega squared, squared, plus 2 zeta omega 0 omega, squared' },
    { name: 'Energy', tex: R`E=\tfrac12mx'^2+\tfrac12kx^2,\qquad E'=-cx'^2\le0`, say: 'E equals one half m x prime squared plus one half k x squared; damping makes E decrease at rate c x prime squared' },
  ],
  steps: [
    {
      id: 'hook',
      kind: 'hook',
      question: 'A car hits a bump. With weak shock absorbers it bounces for seconds; with very stiff ones it creeps back slowly. Is there a best setting?',
      scene: hookScene,
      teaser: R`Yes: [[critical-damping|critical damping]], the green curve, which returns fastest without bouncing. The suspension is a [[harmonic-oscillator|harmonic oscillator]], described by a second-order linear ODE. The same equation governs swings, guitar strings, electrical circuits, buildings in earthquakes, and the wobbling of a bridge in the wind; [[resonance]] is what can bring that bridge down.`,
    },
    {
      id: 'learn-1',
      kind: 'learn',
      title: 'Learn: free oscillations',
      part: 1,
      partCount: 3,
      sections: [
        {
          id: 'fits',
          title: 'Where this fits',
          blocks: [
            { type: 'p', text: 'First-order equations (3.2) describe things that grow or relax. Add inertia, so that force changes velocity, and you get second-order equations: things that overshoot and oscillate.' },
            { type: 'p', text: 'This needs 3.2 and complex exponentials help (Course 5). It leads to systems and phase portraits (3.4), the wave equation (3.8) and vibration analysis in physics (Course 7).' },
            { type: 'note', kind: 'compsci', text: 'Structural engineers compute natural frequencies of buildings and bridges and keep them away from the frequencies of wind, footsteps and earthquakes.' },
          ],
        },
        {
          id: 'newton',
          title: 'From Newton’s law',
          blocks: [
            { type: 'p', text: R`A mass m on a spring of stiffness k, with friction proportional to velocity (coefficient c), and an outside force {{F(t)|F of t}}:` },
            { type: 'eq', eq: { tex: R`mx''+cx'+kx=F(t)`, say: 'm x double prime plus c x prime plus k x equals F of t', label: 'damped, driven oscillator' } },
            { type: 'p', text: R`Second order, so two initial conditions: position {{x(0)|x of 0}} and velocity {{x'(0)|x prime of 0}}. Dividing by m and naming {{\omega_0=\sqrt{k/m}|omega 0 equals root k over m}} ([[natural-frequency|natural frequency]]) and {{\zeta=c/(2\sqrt{mk})|zeta equals c over 2 root m k}} ([[damping-ratio|damping ratio]]) gives the standard form {{x''+2\zeta\omega_0x'+\omega_0^2x=f(t)|x double prime plus 2 zeta omega 0 x prime plus omega 0 squared x equals f}}.` },
          ],
        },
        {
          id: 'char',
          title: 'Try an exponential',
          blocks: [
            { type: 'p', text: R`For the unforced equation {{ax''+bx'+cx=0|a x double prime plus b x prime plus c x equals 0}}, try {{x=e^{rt}|x equals e to the r t}}. Every derivative brings down a factor r, giving the [[char-equation-ode|characteristic equation]]:` },
            { type: 'eq', eq: { tex: R`ar^2+br+c=0`, say: 'a r squared plus b r plus c equals 0', label: 'characteristic equation' } },
            { type: 'p', text: R`Two real roots {{r_1,r_2|r 1, r 2}}: {{x=C_1e^{r_1t}+C_2e^{r_2t}|x equals C 1 e to the r 1 t plus C 2 e to the r 2 t}}. A repeated root r: {{x=(C_1+C_2t)e^{rt}|x equals C 1 plus C 2 t, times e to the r t}}. Complex roots {{\alpha\pm i\beta|alpha plus or minus i beta}}: {{x=e^{\alpha t}(C_1\cos\beta t+C_2\sin\beta t)|x equals e to the alpha t times C 1 cos beta t plus C 2 sine beta t}}.` },
          ],
        },
        {
          id: 'cases',
          title: 'Three kinds of damping',
          blocks: [
            { type: 'p', text: R`The roots are {{r=\omega_0(-\zeta\pm\sqrt{\zeta^2-1})|r equals omega 0 times minus zeta plus or minus root of zeta squared minus 1}}.` },
            {
              type: 'list',
              items: [
                R`{{\zeta<1|zeta less than 1}}, underdamped: complex roots, decaying oscillation at {{\omega_d=\omega_0\sqrt{1-\zeta^2}|omega d equals omega 0 root 1 minus zeta squared}}.`,
                R`{{\zeta=1|zeta equals 1}}, critically damped: a repeated root, fastest return without overshoot.`,
                R`{{\zeta>1|zeta greater than 1}}, overdamped: two negative real roots, a slow creep with no oscillation.`,
                R`{{\zeta=0|zeta equals 0}}: undamped, {{x=A\cos(\omega_0t)+B\sin(\omega_0t)|x equals A cos omega 0 t plus B sine omega 0 t}} forever.`,
              ],
            },
          ],
        },
      ],
    },
    { id: 'watch', kind: 'watch', intro: 'Three animations: a mass on a spring drawing its cosine, the three kinds of damping, and resonance building up.', anims: [springAnim(), dampingAnim(), resonanceAnim()] },
    {
      id: 'recall',
      kind: 'recall',
      questions: [
        { id: 'rc-w0', prompt: R`A 2 kg mass on a spring with {{k=50|k equals 50}} N/m. What is {{\omega_0|omega 0}} (rad/s)?`, answer: { kind: 'numeric', value: 5, absTol: 1e-9 }, explain: '√(50/2) = 5.' },
        { id: 'rc-roots', prompt: R`What is the smaller root of {{r^2+3r+2=0|r squared plus 3 r plus 2 equals 0}}?`, answer: { kind: 'numeric', value: -2, absTol: 1e-9 }, explain: '(r + 1)(r + 2) = 0: roots −1 and −2. Both real: overdamped.' },
        { id: 'rc-kind', prompt: 'Complex characteristic roots with negative real part mean the motion is…', answer: { kind: 'mc', options: ['Growing exponentially', 'A decaying oscillation', 'A slow creep', 'Constant'], correct: 1 }, explain: 'e^(αt) with α < 0 times sines and cosines.' },
      ],
    },
    {
      id: 'learn-2',
      kind: 'learn',
      title: 'Learn: forcing and resonance',
      part: 2,
      partCount: 3,
      sections: [
        {
          id: 'structure',
          title: 'Homogeneous plus particular',
          blocks: [
            { type: 'p', text: R`With forcing, the general solution is a solution of the unforced equation (the transient, which decays if there is damping) plus any one particular solution of the forced equation (the steady response). Same structure as 3.2 and 2.3.` },
          ],
        },
        {
          id: 'uc',
          title: 'A particular solution',
          blocks: [
            { type: 'p', text: R`For {{f(t)=F\cos\omega t|f of t equals F cos omega t}}, guess {{x_p=A\cos\omega t+B\sin\omega t|x p equals A cos omega t plus B sine omega t}} and match coefficients ([[undetermined-coefficients|undetermined coefficients]]). The result is an oscillation at the driving frequency ω with amplitude` },
            { type: 'eq', eq: { tex: R`A(\omega)=\frac{F}{\sqrt{(\omega_0^2-\omega^2)^2+(2\zeta\omega_0\omega)^2}}`, say: 'A of omega equals F over the root of omega 0 squared minus omega squared, squared, plus 2 zeta omega 0 omega, squared', label: 'response amplitude' } },
            { type: 'p', text: 'After the transient dies, the system forgets its initial conditions and simply follows the drive, with this amplitude and a phase lag.' },
          ],
        },
        {
          id: 'res',
          title: 'Resonance',
          blocks: [
            { type: 'p', text: R`When {{\omega\approx\omega_0|omega is close to omega 0}} the first term in the root nearly vanishes and the amplitude is limited only by damping: about {{F/(2\zeta\omega_0^2)|F over 2 zeta omega 0 squared}}. With no damping and {{\omega=\omega_0|omega equals omega 0}} exactly, the particular solution is {{\frac{F}{2\omega_0}t\sin\omega_0t|F over 2 omega 0 times t sine omega 0 t}}: it grows forever. That is [[resonance]].` },
            { type: 'p', text: 'Resonance is useful (radio tuning, MRI, musical instruments) and dangerous (bridges under marching soldiers or wind, rotating machinery passing through critical speeds).' },
          ],
        },
        {
          id: 'energy',
          title: 'Energy',
          blocks: [
            { type: 'p', text: R`Multiply the unforced equation by {{x'|x prime}}: {{\frac{d}{dt}\big(\tfrac12mx'^2+\tfrac12kx^2\big)=-cx'^2|the rate of change of kinetic plus potential energy equals minus c x prime squared}}. Without damping energy is conserved; with damping it drains away. A numerical method for oscillators should respect that (section 3).` },
          ],
        },
      ],
    },
    { id: 'play', kind: 'play', sandbox: oscLab },
    {
      id: 'predict',
      kind: 'predict',
      question: 'A door closer is critically damped (ζ = 1). You fit a damper three times stronger (ζ = 3). The door returns to within 2% of closed…',
      answer: { kind: 'mc', options: ['Three times faster', 'A bit faster', 'Slower', 'With a bounce'], correct: 2 },
      reveal: settleReveal(),
      explain: R`Overdamping slows things down. One characteristic root, {{\omega_0(-\zeta+\sqrt{\zeta^2-1})|omega 0 times minus zeta plus root of zeta squared minus 1}}, shrinks towards 0 as ζ grows (about {{-1/(2\zeta)|minus 1 over 2 zeta}}), so the return creeps: about 23 seconds at ζ = 3 versus 5.8 at ζ = 1 (with ω₀ = 1).`,
    },
    {
      id: 'learn-3',
      kind: 'learn',
      title: 'Learn: computing it',
      part: 3,
      partCount: 3,
      sections: [
        {
          id: 'numerics',
          title: 'Second order as a first-order system',
          blocks: [
            { type: 'p', text: R`Solvers take first-order systems. Introduce the velocity {{v=x'|v equals x prime}}: then {{x'=v|x prime equals v}} and {{v'=(F-cv-kx)/m|v prime equals F minus c v minus k x, over m}}. Any n-th order equation becomes n first-order ones this way.` },
            { type: 'p', text: 'Explicit Euler applied to an undamped oscillator makes the energy grow by a factor 1 + (hω₀)² every step: the orbit spirals outward. Symplectic Euler (update v first, then x with the new v) keeps the energy bounded, which is why it and its relatives are used for long simulations of orbits and molecules (6.11).' },
            { type: 'note', kind: 'compsci', text: 'For damped oscillators any decent adaptive solver works. For long undamped runs, check energy conservation: drift is a sign of the wrong method.' },
          ],
        },
        {
          id: 'python',
          title: 'Doing it in Python',
          blocks: [
            { type: 'code', code: "import numpy as np\nfrom scipy.integrate import solve_ivp\n\nm, c, k = 1.0, 2.0, 5.0                     # zeta = 2/(2*sqrt(5)) ~ 0.447\ndef f(t, y):\n    x, v = y\n    return [v, -(c * v + k * x) / m]\n\nsol = solve_ivp(f, (0, 3), [1.0, 0.0], t_eval=[0, 1, 2, 3], rtol=1e-10)\nexact = lambda t: np.exp(-t) * (np.cos(2*t) + 0.5*np.sin(2*t))\nprint(np.round(sol.y[0], 6))\nprint(np.round(exact(np.array([0, 1, 2, 3.0])), 6))   # the same\n\nprint(np.roots([m, c, k]))                  # [-1.+2.j -1.-2.j]", say: 'solve i v p with the state x and v reproduces the exact solution e to the minus t times cos 2 t plus one half sine 2 t at t equals 0, 1, 2 and 3. np roots of m, c, k gives the characteristic roots minus 1 plus or minus 2 i.' },
            { type: 'note', kind: 'python', text: 'np.roots([a, b, c]) returns the characteristic roots; complex roots come back as complex numbers.' },
          ],
        },
        {
          id: 'mistakes',
          title: 'Common mistakes',
          blocks: [
            {
              type: 'list',
              items: [
                'Giving only one initial condition for a second-order equation.',
                'Forgetting the factor t for a repeated characteristic root.',
                'Assuming more damping always means faster settling.',
                'Expecting the steady response at the natural frequency; it follows the drive’s frequency.',
                'Integrating long undamped motion with explicit Euler and trusting the growing energy.',
              ],
            },
          ],
        },
        {
          id: 'compsci',
          title: 'In computational science',
          blocks: [
            { type: 'p', text: 'Modal analysis of structures solves for natural frequencies and mode shapes, then treats each mode as an independent damped oscillator.' },
            { type: 'p', text: 'Circuit simulators model RLC circuits with exactly this equation (L for m, R for c, 1/C for k).' },
            { type: 'p', text: 'Vibration isolation (for telescopes and lithography machines) is designed from the response-amplitude curve, placing ω₀ far below the disturbing frequencies.' },
          ],
        },
        {
          id: 'summary',
          title: 'Summary',
          blocks: [
            {
              type: 'list',
              items: [
                R`{{mx''+cx'+kx=F|m x double prime plus c x prime plus k x equals F}}; try {{e^{rt}|e to the r t}} to get the characteristic equation.`,
                'ζ < 1 oscillates, ζ = 1 is fastest without overshoot, ζ > 1 creeps.',
                'Forced response = transient + steady oscillation at the driving frequency.',
                'Resonance near ω₀: amplitude limited only by damping.',
                'Solve numerically as a first-order system; watch energy for long runs.',
              ],
            },
          ],
        },
      ],
    },
    {
      id: 'worked',
      kind: 'worked',
      problem: R`Solve {{x''+2x'+5x=0|x double prime plus 2 x prime plus 5 x equals 0}} with {{x(0)=1|x of 0 equals 1}}, {{x'(0)=0|x prime of 0 equals 0}}.`,
      lines: [
        { tex: R`r^2+2r+5=0\ \Rightarrow\ r=-1\pm2i`, say: 'r squared plus 2 r plus 5 equals 0, so r equals minus 1 plus or minus 2 i', why: 'Quadratic formula: (−2 ± √(4 − 20))/2.' },
        { tex: R`x=e^{-t}(A\cos2t+B\sin2t)`, say: 'x equals e to the minus t times A cos 2 t plus B sine 2 t', why: 'Complex roots α ± iβ with α = −1, β = 2.' },
        { tex: R`x(0)=A=1`, say: 'x of 0 equals A, which is 1', why: 'First initial condition.' },
        { tex: R`x'(0)=-A+2B=0\Rightarrow B=\tfrac12`, say: 'x prime of 0 equals minus A plus 2 B equals 0, so B is one half', why: 'Second initial condition (product rule).' },
        { tex: R`x(t)=e^{-t}\big(\cos2t+\tfrac12\sin2t\big)`, say: 'x of t equals e to the minus t times cos 2 t plus one half sine 2 t', why: 'Underdamped: ζ = 1/√5 ≈ 0.45.' },
      ],
      takeaway: 'Characteristic roots give the form; the two initial conditions fix the two constants.',
    },
    {
      id: 'your-turn',
      kind: 'yourTurn',
      problems: [
        {
          id: 'yt-w0',
          prompt: R`A 2 kg mass hangs on a spring with {{k=50|k equals 50}} N/m. What is its natural frequency {{\omega_0|omega 0}} in rad/s?`,
          answer: { kind: 'numeric', value: 5, relTol: 1e-9 },
          hints: [R`{{\omega_0=\sqrt{k/m}|omega 0 equals root k over m}}.`, '50 / 2 = 25.', '√25.'],
          solution: [{ tex: R`\omega_0=\sqrt{50/2}=5`, say: 'root 25, which is 5', why: 'Period 2π/5 ≈ 1.26 s.' }],
          solutionFinal: '5',
          truth: 'sqrt(Rational(50, 2))',
        },
        {
          id: 'yt-zeta',
          prompt: R`Find the damping ratio for {{m=1|m equals 1}}, {{c=2|c equals 2}}, {{k=4|k equals 4}}.`,
          answer: { kind: 'numeric', value: 0.5, relTol: 1e-9 },
          hints: [R`{{\zeta=\frac{c}{2\sqrt{mk}}|zeta equals c over 2 root m k}}.`, R`{{\sqrt{mk}=2|root m k equals 2}}.`, '2 / (2·2).'],
          solution: [{ tex: R`\zeta=\frac{2}{2\cdot2}=0.5`, say: 'zeta equals one half', why: 'Underdamped: it oscillates as it decays.' }],
          solutionFinal: '1/2',
          truth: '2 / (2*sqrt(1*4))',
        },
        {
          id: 'yt-crit',
          prompt: R`For {{m=1|m equals 1}} and {{k=9|k equals 9}}, what damping coefficient c gives critical damping?`,
          answer: { kind: 'numeric', value: 6, relTol: 1e-9 },
          hints: ['Critical means ζ = 1.', R`{{c=2\sqrt{mk}|c equals 2 root m k}}.`, '2·√9.'],
          solution: [{ tex: R`c=2\sqrt{1\cdot9}=6`, say: 'c equals 6', why: 'The characteristic equation r² + 6r + 9 = (r + 3)² has a double root.' }],
          solutionFinal: '6',
          truth: '2*sqrt(9)',
        },
        {
          id: 'yt-period',
          prompt: R`What is the period of the solutions of {{x''+4x=0|x double prime plus 4 x equals 0}}?`,
          answer: { kind: 'numeric', value: Math.PI, relTol: 1e-6 },
          hints: [R`{{\omega_0=\sqrt4=2|omega 0 equals 2}}.`, R`Period {{=2\pi/\omega_0|equals 2 pi over omega 0}}.`, 'π.'],
          solution: [{ tex: R`T=\frac{2\pi}{2}=\pi\approx3.14`, say: 'the period is pi, about 3.14', why: 'Solutions A cos 2t + B sin 2t.' }],
          solutionFinal: 'pi',
          truth: '2*pi/2',
        },
        {
          id: 'yt-kind',
          prompt: R`Classify {{x''+6x'+5x=0|x double prime plus 6 x prime plus 5 x equals 0}}.`,
          answer: { kind: 'mc', options: ['Undamped', 'Underdamped', 'Critically damped', 'Overdamped'], correct: 3 },
          hints: [R`{{\omega_0=\sqrt5|omega 0 equals root 5}}, {{2\zeta\omega_0=6|2 zeta omega 0 equals 6}}.`, R`{{\zeta=3/\sqrt5\approx1.34|zeta equals 3 over root 5, about 1.34}}.`, 'Or: roots −1 and −5 are real and distinct.'],
          solution: [{ tex: R`r^2+6r+5=(r+1)(r+5)`, say: 'r squared plus 6 r plus 5 factors as r plus 1 times r plus 5', why: 'Two negative real roots: overdamped.' }],
          solutionFinal: '3',
        },
      ],
    },
    {
      id: 'compute',
      kind: 'compute',
      problem: {
        id: 'cp-spring',
        title: 'Simulate a damped spring',
        prompt: 'Write `spring(m, c, k, x0, v0, T, n)` using the classic RK4 method on the system x′ = v, v′ = −(c v + k x)/m with n steps from 0 to T. Return the list of x values (length n + 1).',
        starter: 'def spring(m, c, k, x0, v0, T, n):\n    h = T / n\n    xs, x, v = [x0], x0, v0\n    for _ in range(n):\n        x, v = x + h * v, v - h * (c * v + k * x) / m\n        xs.append(x)\n    return xs\n',
        solution:
          'def spring(m, c, k, x0, v0, T, n):\n    h = T / n\n    f = lambda x, v: (v, -(c * v + k * x) / m)\n    xs, x, v = [x0], x0, v0\n    for _ in range(n):\n        k1 = f(x, v)\n        k2 = f(x + h / 2 * k1[0], v + h / 2 * k1[1])\n        k3 = f(x + h / 2 * k2[0], v + h / 2 * k2[1])\n        k4 = f(x + h * k3[0], v + h * k3[1])\n        x += h / 6 * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0])\n        v += h / 6 * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1])\n        xs.append(x)\n    return xs\n',
        tests: [
          'import math',
          'def test_underdamped():',
          '    xs = spring(1, 2, 5, 1, 0, 3, 300)',
          '    exact = math.exp(-3) * (math.cos(6) + 0.5 * math.sin(6))',
          '    assert len(xs) == 301 and abs(xs[-1] - exact) < 1e-8',
          'def test_undamped_period():',
          '    xs = spring(1, 0, 1, 1, 0, 2 * math.pi, 1000)',
          '    assert abs(xs[-1] - 1) < 1e-9',
        ].join('\n'),
        hints: ['Write the right-hand side as a function of (x, v) returning (x′, v′).', 'RK4: k1 at the start, k2 and k3 at the half step, k4 at the end.', 'Combine with weights 1, 2, 2, 1 over 6.'],
      },
    },
    {
      id: 'fill',
      kind: 'fillGap',
      mode: 'code',
      intro: 'Fill the gaps: write the oscillator as a first-order system for solve_ivp.',
      template: 'from scipy.integrate import solve_ivp\nm, c, k = 1.0, 2.0, 5.0\ndef f(t, y):\n    x, v = y\n    return [⟦dx⟧, -(c * v + k * x) / m]\nsol = solve_ivp(f, (0, 3), [1.0, ⟦v0⟧], rtol=1e-10, atol=1e-12)\n',
      blanks: [
        { id: 'dx', answers: ['v'], check: 'exact', width: 3, hint: 'x′ equals the velocity.' },
        { id: 'v0', answers: ['0.0', '0'], check: 'exact', width: 4, hint: 'Released from rest.' },
      ],
      tests: ['import math', 'def test_end():', '    assert abs(sol.y[0, -1] - math.exp(-3) * (math.cos(6) + 0.5 * math.sin(6))) < 1e-8'].join('\n'),
    },
    {
      id: 'used',
      kind: 'used',
      items: [
        { field: 'Automotive', title: 'Suspension tuning', text: 'Damping ratios of about 0.2–0.4 trade comfort against control; racing cars run stiffer.' },
        { field: 'Civil engineering', title: 'Tuned mass dampers', text: 'Skyscrapers carry huge pendulums tuned to their natural frequency to soak up wind and earthquake motion.' },
        { field: 'Electronics', title: 'RLC circuits', text: 'Radio tuners select a station by resonance of an inductor–capacitor circuit.' },
        { field: 'Medical imaging', title: 'MRI', text: 'Nuclear spins resonate at a frequency set by the magnetic field; the signal comes from driving them at exactly that frequency.' },
      ],
    },
    {
      id: 'problems',
      kind: 'problems',
      problems: [
        {
          id: 'pb-classify',
          title: 'Classify the damping',
          difficulty: 'easy',
          prompt: 'Write `damping_type(m, c, k)` returning "undamped", "underdamped", "critical" or "overdamped" (compare c² with 4mk; use exact comparisons).',
          starter: 'def damping_type(m, c, k):\n    return "underdamped"\n',
          solution: 'def damping_type(m, c, k):\n    if c == 0:\n        return "undamped"\n    d = c * c - 4 * m * k\n    if d < 0:\n        return "underdamped"\n    if d == 0:\n        return "critical"\n    return "overdamped"\n',
          tests: ['def test_cases():', '    assert damping_type(1, 0, 4) == "undamped"', '    assert damping_type(1, 2, 5) == "underdamped"', '    assert damping_type(1, 6, 9) == "critical"', '    assert damping_type(1, 6, 5) == "overdamped"'].join('\n'),
          hints: ['The discriminant of m r² + c r + k is c² − 4mk.', 'Negative: complex roots.', 'Zero: repeated root.'],
        },
        {
          id: 'pb-amp',
          title: 'Response amplitude',
          difficulty: 'easy',
          prompt: 'Write `amplitude(F, w0, zeta, w)` returning the steady-state amplitude F / √((ω₀² − ω²)² + (2ζω₀ω)²). Return float("inf") when the denominator is 0.',
          starter: 'def amplitude(F, w0, zeta, w):\n    return F\n',
          solution: 'import math\n\ndef amplitude(F, w0, zeta, w):\n    d = math.sqrt((w0 * w0 - w * w) ** 2 + (2 * zeta * w0 * w) ** 2)\n    return float("inf") if d == 0 else F / d\n',
          tests: ['def test_values():', '    assert abs(amplitude(1, 1, 0.1, 1) - 5) < 1e-12', '    assert amplitude(1, 1, 0, 1) == float("inf")', '    assert abs(amplitude(2, 1, 0, 0) - 2) < 1e-12'].join('\n'),
          hints: ['Compute the denominator first.', 'At resonance with ζ = 0 it is exactly 0.', 'Return F divided by it.'],
        },
        {
          id: 'pb-symp',
          title: 'Energy-preserving stepping',
          difficulty: 'medium',
          prompt: 'For x″ = −x, write `symplectic(x0, v0, h, n)` using symplectic Euler: v ← v − h x, then x ← x + h v (with the new v). Return the final (x, v). Its energy (x² + v²)/2 stays close to the start, unlike explicit Euler.',
          starter: 'def symplectic(x0, v0, h, n):\n    x, v = x0, v0\n    for _ in range(n):\n        x, v = x + h * v, v - h * x\n    return x, v\n',
          solution: 'def symplectic(x0, v0, h, n):\n    x, v = x0, v0\n    for _ in range(n):\n        v = v - h * x\n        x = x + h * v\n    return x, v\n',
          tests: ['def test_energy_bounded():', '    x, v = symplectic(1.0, 0.0, 0.1, 10000)', '    assert abs((x * x + v * v) / 2 - 0.5) < 0.03', 'def test_order():', '    x, v = symplectic(1.0, 0.0, 0.1, 1)', '    assert abs(v + 0.1) < 1e-12 and abs(x - 0.99) < 1e-12'].join('\n'),
          hints: ['Update v first using the old x.', 'Then update x using the NEW v.', 'Explicit Euler uses old values for both, and its energy grows by (1 + h²) every step.'],
        },
      ],
      outside: [
        { source: 'Paul’s Online Math Notes', item: 'Differential Equations → Second Order DE: "Real Roots", "Complex Roots", "Repeated Roots", "Undetermined Coefficients", "Mechanical Vibrations"', why: 'Worked examples for each case, including forced vibrations.' },
        { source: 'MIT OpenCourseWare 18.03SC', item: 'Unit II "Second Order Constant Coefficient Linear Equations": damped harmonic oscillators, exponential response, resonance', why: 'Lectures, problem sets and solutions.' },
        { source: 'Khan Academy', item: 'Differential equations → "Second order linear equations" (characteristic equation, complex and repeated roots, undetermined coefficients)', why: 'Short exercises with hints.' },
      ],
    },
    {
      id: 'recap',
      kind: 'recap',
      prompt: 'In three to five sentences: how do the characteristic roots decide how an oscillator moves, what is critical damping, and what happens at resonance? Use the words "damping ratio", "natural frequency" and "steady state".',
      quiz: [
        { id: 'qz-wd', prompt: R`For {{x''+2x'+5x=0|x double prime plus 2 x prime plus 5 x equals 0}}, at what angular frequency does it oscillate?`, answer: { kind: 'numeric', value: 2, absTol: 1e-9 }, explain: 'Roots −1 ± 2i: oscillation at 2 rad/s.' },
        { id: 'qz-ic', prompt: 'How many initial conditions does a second-order ODE need?', answer: { kind: 'numeric', value: 2, absTol: 1e-9 }, explain: 'Position and velocity.' },
        { id: 'qz-freq', prompt: 'After transients die out, a damped oscillator driven at ω vibrates at…', answer: { kind: 'mc', options: ['Its natural frequency ω₀', 'The driving frequency ω', 'ω + ω₀', 'It stops'], correct: 1 }, explain: 'The steady response follows the drive.' },
      ],
    },
  ],
};

export default topic;
