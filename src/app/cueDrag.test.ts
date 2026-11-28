import { describe, expect, it } from 'vitest';
import { dropTarget } from './cueDrag';

const lines = [
  { t0: 0, t1: 2, html: 'một.' },
  { t0: 2, t1: 4, html: 'hai,' },
  { t0: 4, t1: 6, html: 'ba.' },
  { t0: 0, t1: 0, html: 'không giờ' },
];

describe('Kéo mốc ở khung Script', () => {
  it('thả vào dòng nào thì mốc về cuối câu chứa dòng đó', () => {
    expect(dropTarget(lines, [2, 6], 0)).toEqual({ at: 2, line: 0 });
    expect(dropTarget(lines, [2, 6], 1)).toEqual({ at: 6, line: 2 });
  });

  it('dòng không có thời gian, hoặc sau câu cuối, thì không thả được', () => {
    expect(dropTarget(lines, [2, 6], 3)).toBeNull();
    expect(dropTarget(lines, [2], 2)).toBeNull();
    expect(dropTarget(lines, [2, 6], 9)).toBeNull();
  });
});
