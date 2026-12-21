import assert from 'node:assert/strict';
import test from 'node:test';
import { categories, commonQuestions, budgetRanges } from '../src/components/contact-r4/flow.ts';
import { R4_LABELS } from '../../backend/src/contact/contact-labels.ts';
import { R4_BUDGET_CATALOG } from '../../backend/src/contact/contact-budget.ts';

test('backend dashboard and email labels match the approved frontend script', () => {
  for (const category of categories) {
    assert.deepEqual(R4_LABELS.categories[category.id], category.label);
  }
  for (const question of [...categories.flatMap(category => category.questions), ...commonQuestions]) {
    const label = R4_LABELS.questions[question.id];
    assert.deepEqual(label.label, question.label);
    assert.deepEqual(label.options, Object.fromEntries((question.options ?? []).map(option => [option.id, option.label])));
  }
});

test('backend validation labels match each approved category and currency range', () => {
  for (const category of categories) for (const currency of ['CLP', 'USD']) {
    assert.deepEqual(
      R4_BUDGET_CATALOG[category.id][currency].map(({ id, es, en }) => ({ id, label: { es, en } })),
      budgetRanges[category.id][currency].map(({ id, label }) => ({ id, label })),
    );
  }
});
