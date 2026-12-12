/**
 * Helpers for building exercise text: TeX + spoken forms, polynomials, fractions.
 * Expressions are produced in three parallel forms:
 *   tex  — for display,
 *   expr — for the browser checker (x^2, sqrt(x), sin(x), e^x, log(x) is ln),
 *   py   — for sympy in verify (x**2, sqrt(x), exp(x), log(x)).
 */
import type { WorkedLine } from '../content/types';

const WORDS: [RegExp, string][] = [
  [/\\lim_\{([a-z])\s*\\to\s*([^}]*)\}/g, ' the limit as $1 tends to $2 of '],
  [/\\int_\{([^}]*)\}\^\{([^}]*)\}/g, ' the integral from $1 to $2 of '],
  [/\\int_([0-9a-z])\^([0-9a-z])/g, ' the integral from $1 to $2 of '],
  [/\\iint/g, ' the double integral of '],
  [/\\int/g, ' the integral of '],
  [/\\sum_\{([^}]*)\}\^\{([^}]*)\}/g, ' the sum from $1 to $2 of '],
  [/\\sum/g, ' the sum of '],
  [/\\frac\{d\}\{d([a-z])\}/g, ' the derivative with respect to $1 of '],
  [/\\frac\{\\partial ([a-z])\}\{\\partial ([a-z])\}/g, ' partial $1 partial $2 '],
  [/\\frac\{d([a-z])\}\{d([a-z])\}/g, ' d $1 d $2 '],
  [/\\tfrac|\\dfrac/g, '\\frac'],
  [/\\sqrt\{([^{}]*)\}/g, ' root of $1 '],
  [/\^\{2\}|\^2(?![0-9])/g, ' squared '],
  [/\^\{3\}|\^3(?![0-9])/g, ' cubed '],
  [/\^\{-1\}/g, ' inverse '],
  [/\^\{([^{}]*)\}/g, ' to the $1 '],
  [/\^([0-9a-z])/g, ' to the $1 '],
  [/_\{([^{}]*)\}/g, ' $1 '],
  [/_([0-9a-z])/g, ' $1 '],
  [/\\cdot|\\times/g, ' times '],
  [/\\div/g, ' divided by '],
  [/\\pm/g, ' plus or minus '],
  [/\\le(q)?(?![a-z])/g, ' at most '],
  [/\\ge(q)?(?![a-z])/g, ' at least '],
  [/\\ne(q)?(?![a-z])/g, ' is not '],
  [/\\approx/g, ' about '],
  [/\\to/g, ' tends to '],
  [/\\infty/g, ' infinity '],
  [/\\Rightarrow|\\implies/g, ', so '],
  [/\\iff/g, ' exactly when '],
  [/\\circ/g, ' composed with '],
  [/\\cup/g, ' union '],
  [/\\cap/g, ' intersect '],
  [/\\in(?![a-z])/g, ' in '],
  [/\\neg/g, ' not '],
  [/\\land|\\wedge/g, ' and '],
  [/\\lor|\\vee/g, ' or '],
  [/\\partial/g, ' partial '],
  [/\\nabla/g, ' grad '],
  [/\\lvert|\\rvert|\\left|\\right|\\big|\\Big/g, ' '],
  [/\\sin/g, ' sine '],
  [/\\cos/g, ' cosine '],
  [/\\tan/g, ' tangent '],
  [/\\arctan/g, ' arc tangent '],
  [/\\ln/g, ' log '],
  [/\\log/g, ' log '],
  [/\\exp/g, ' exp '],
  [/\\pi/g, ' pi '],
  [/\\theta/g, ' theta '],
  [/\\alpha/g, ' alpha '],
  [/\\lambda/g, ' lambda '],
  [/\\mathbf\{([^}]*)\}/g, ' $1 '],
  [/\\text\{([^}]*)\}/g, ' $1 '],
  [/\\(,|;|!|quad|qquad)/g, ' '],
];

/** A readable spoken form of simple TeX (fractions read as "a over b"). */
export function sayTex(tex: string): string {
  let s = tex;
  for (const [re, w] of WORDS) s = s.replace(re, w);
  // fractions, innermost first
  for (let i = 0; i < 6; i++) s = s.replace(/\\frac\{([^{}]*)\}\{([^{}]*)\}/g, ' $1 over $2 ');
  s = s
    .replace(/'/g, ' prime ')
    .replace(/=/g, ' equals ')
    .replace(/\+/g, ' plus ')
    .replace(/(^|[\s(])-/g, '$1minus ')
    .replace(/-/g, ' minus ')
    .replace(/</g, ' less than ')
    .replace(/>/g, ' greater than ')
    .replace(/[\\{}^_|]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return s || 'expression';
}

/** Inline maths for RichText: {{tex|spoken}}. */
export const m = (tex: string) => `{{${tex}|${sayTex(tex).replace(/\|/g, ' ')}}}`;
/** A worked-solution line with an automatic spoken form. */
export const wl = (tex: string, why: string): WorkedLine => ({ tex, say: sayTex(tex), why });

// ------------------------------------------------------------------ numbers

export const gcd = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcd(b, a % b));

/** Reduced fraction p/q in TeX, plain text and python. */
export function frac(p: number, q: number): { tex: string; text: string; py: string; value: number } {
  if (q < 0) { p = -p; q = -q; }
  const g = gcd(p, q) || 1;
  p /= g; q /= g;
  if (q === 1) return { tex: `${p}`, text: `${p}`, py: `${p}`, value: p };
  const tex = p < 0 ? `-\\frac{${-p}}{${q}}` : `\\frac{${p}}{${q}}`;
  return { tex, text: `${p}/${q}`, py: `Rational(${p}, ${q})`, value: p / q };
}

/** Number in TeX, with brackets when negative and `paren` is set. */
export const n = (v: number, paren = false) => (v < 0 && paren ? `(${v})` : `${v}`);

// ------------------------------------------------------------------ polynomials

export type Term = [coef: number, power: number];

/** Polynomial Σ c·x^p (terms in the given order, zero terms dropped). */
export function poly(terms: Term[], x = 'x'): { tex: string; expr: string; py: string } {
  const ts = terms.filter(([c]) => c !== 0);
  if (!ts.length) return { tex: '0', expr: '0', py: '0' };
  const parts = ts.map(([c, p], i) => {
    const a = Math.abs(c);
    const sign = c < 0 ? (i === 0 ? '-' : ' - ') : i === 0 ? '' : ' + ';
    const coefTex = a === 1 && p !== 0 ? '' : `${a}`;
    const varTex = p === 0 ? '' : p === 1 ? x : `${x}^{${p}}`;
    const coefE = a === 1 && p !== 0 ? '' : `${a}${p !== 0 ? '*' : ''}`;
    const varE = p === 0 ? '' : p === 1 ? x : `${x}^${p < 0 ? `(${p})` : p}`;
    const varP = p === 0 ? '' : p === 1 ? x : `${x}**${p < 0 ? `(${p})` : p}`;
    return { tex: sign + coefTex + varTex, expr: sign + coefE + varE, py: sign + coefE + varP };
  });
  return { tex: parts.map((q) => q.tex).join(''), expr: parts.map((q) => q.expr).join(''), py: parts.map((q) => q.py).join('') };
}
/** Derivative of a polynomial term list. */
export const dpoly = (terms: Term[]): Term[] => terms.filter(([, p]) => p !== 0).map(([c, p]) => [c * p, p - 1]);
/** Evaluate a polynomial. */
export const evalPoly = (terms: Term[], x: number) => terms.reduce((s, [c, p]) => s + c * x ** p, 0);

/** "(x - a)" with sign handled: a=3 → x - 3, a=-2 → x + 2. */
export function shift(x: string, a: number): string {
  return a === 0 ? x : a > 0 ? `${x} - ${a}` : `${x} + ${-a}`;
}
/** Linear expression a x + b in TeX/expr/py. */
export function lin(a: number, b: number, x = 'x') {
  return poly([[a, 1], [b, 0]], x);
}

/** a·u + b·v in TeX (two different variables). */
export function lin2(a: number, u: string, b: number, v: string): string {
  const first = poly([[a, 1]], u).tex;
  if (b === 0) return first;
  const coef = Math.abs(b) === 1 ? '' : `${Math.abs(b)}`;
  if (a === 0) return `${b < 0 ? '-' : ''}${coef}${v}`;
  return `${first}${b < 0 ? ' - ' : ' + '}${coef}${v}`;
}
