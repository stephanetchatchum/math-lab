import { test, expect, type Page } from '@playwright/test';
import { SKILL_BY_ID, skillsOfTopic } from '../../src/practice';
import { makeRand } from '../../src/practice/rand';
import { SHOTS, fresh, watchErrors } from './helpers';

// Math.random is fixed in the page, so every fresh exercise uses this seed and the test can compute the answer.
const SEED = Math.floor(0.5 * 1e9) + 1;
const fixRandom = (page: Page) => page.addInitScript(() => (Math.random = () => 0.5));

async function answer(page: Page, skillId: string, correct: boolean) {
  const ex = SKILL_BY_ID.get(skillId)!.gen(makeRand(SEED));
  const card = page.getByTestId('exercise');
  await expect(card).toHaveAttribute('data-skill', skillId);
  if (ex.answer.kind === 'mc') {
    const i = correct ? ex.answer.correct : (ex.answer.correct + 1) % ex.answer.options.length;
    await card.getByTestId(`opt-${i}`).click();
  } else {
    await card.getByTestId('answer-input').fill(correct ? ex.typed : '123456');
    await card.getByTestId('answer-check').click();
  }
  await expect(card.getByTestId('feedback')).toBeVisible();
  return ex;
}

test('diagnostic → report → path: per-skill results and a path starting with the missed skill', async ({ page }) => {
  const errs = watchErrors(page);
  await fixRandom(page);
  await fresh(page);
  await page.goto('./#/practice');
  await expect(page.getByTestId('practice-foundations')).toBeVisible();
  await page.goto('./#/practice/diagnostic/f-algebra');
  const skills = skillsOfTopic('f-algebra');
  // right on the first skill, wrong twice on the second, then finish early
  await answer(page, skills[0].id, true);
  await page.getByTestId('diag-next').click();
  await answer(page, skills[1].id, false);
  await page.getByTestId('diag-next').click(); // second question on the same skill
  await answer(page, skills[1].id, false);
  await page.getByTestId('diag-next').click();
  await page.getByTestId('exercise').getByTestId('dont-know').click();
  await page.getByTestId('diag-next').click();
  await answer(page, skills[2].id, false);
  await page.getByTestId('diag-finish').click();
  await expect(page.getByTestId('report')).toBeVisible();
  await expect(page.getByTestId('report-score')).toHaveText('1/5');
  await expect(page.locator('p', { hasText: 'Needs work:' })).toContainText(skills[1].name);
  await page.screenshot({ path: `${SHOTS}/60-diagnostic-report.png`, fullPage: true });
  // the path starts with a weak skill
  await page.getByTestId('report-start').click();
  await expect(page.getByTestId('exercise')).toHaveAttribute('data-skill', new RegExp(`${skills[1].id}|${skills[2].id}`));
  expect(errs).toEqual([]);
});

test('practice: targeted feedback for a typical mistake, mastery after three right answers', async ({ page }) => {
  const errs = watchErrors(page);
  await fixRandom(page);
  await fresh(page);
  await page.goto('./#/practice/go/calc-rules.chain');
  const ex = SKILL_BY_ID.get('calc-rules.chain')!.gen(makeRand(SEED));
  const mk = ex.mistakes![0];
  const card = page.getByTestId('exercise');
  await card.getByTestId('answer-input').fill(mk.expr!);
  await card.getByTestId('answer-check').click();
  await expect(card.getByTestId('mistake')).toContainText('inner');
  await expect(card.getByTestId('wline').first()).toBeVisible(); // worked solution shown
  await page.screenshot({ path: `${SHOTS}/61-practice-mistake.png`, fullPage: true });
  for (let i = 0; i < 3; i++) {
    await page.getByTestId('practice-next').click();
    await answer(page, 'calc-rules.chain', true);
  }
  await expect(page.getByTestId('mastered')).toBeVisible();
  await expect(page.getByTestId('session-tally')).toHaveText('3/4');
  expect(errs).toEqual([]);
});

test('AI teacher: typed working is sent to Gemini and step feedback is shown', async ({ page }) => {
  const errs = watchErrors(page);
  await fixRandom(page);
  await fresh(page);
  await page.evaluate(() => localStorage.setItem('mathlab.ai.v1', JSON.stringify({ provider: 'gemini', geminiKey: 'test-key' })));
  let sent = '';
  await page.route('https://generativelanguage.googleapis.com/**', async (route) => {
    sent = route.request().postData() ?? '';
    const reply = {
      verdict: 'partly',
      steps: [
        { text: "f'(x) = 4(3x+1)^3", status: 'error', comment: 'Missing the factor 3 from the inner derivative.' },
      ],
      summary: 'The outer derivative is right but the chain rule factor is missing.',
      weakSkills: ['calc-rules.chain', 'not-a-skill'],
      advice: 'Practise the chain rule.',
    };
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify(reply) }] } }] }) });
  });
  await page.goto('./#/practice/go/calc-rules.power');
  const t = page.getByTestId('teacher');
  await t.getByRole('button', { name: /Check my written working/ }).click();
  await t.getByTestId('working').fill("f'(x) = 4(3x+1)^3");
  await t.getByTestId('teacher-send').click();
  await expect(t.getByTestId('teacher-reply')).toContainText('Partly right');
  await expect(t.getByTestId('teacher-reply')).toContainText('Missing the factor 3');
  expect(sent).toContain('STUDENT WORKING');
  expect(sent).not.toContain('test-key'); // the key travels in a header, not the body
  await page.screenshot({ path: `${SHOTS}/62-ai-teacher.png`, fullPage: true });
  expect(errs).toEqual([]);
});
