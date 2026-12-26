import { expect, test } from 'vitest';

function qualifiesForFreeShipping(subtotalCents) {
  return subtotalCents > 5000;
}

test('charges shipping below 5000 cents', () => {
  expect(qualifiesForFreeShipping(4999)).toBe(false);
});

test('ships free at 5000 cents', () => {
  expect(qualifiesForFreeShipping(5000)).toBe(true);
});
