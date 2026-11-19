// Mốc 10 đợt 5 (0.10.8): chấm chữ gõ có biến thể.
import { describe, expect, it } from 'vitest';
import { suggestVariants, textMatches } from './gradeText';

describe('chấm có biến thể', () => {
  it('không có grade: như cũ (bỏ khoảng trắng thừa, hoa thường theo caseSensitive)', () => {
    expect(textMatches('  A   cat ', ['a cat'])).toBe(true);
    expect(textMatches('A cat', ['a cat'], undefined, true)).toBe(false);
    expect(textMatches('', [''])).toBe(false);
    expect(textMatches('a cat.', ['a cat'])).toBe(false);
  });

  it('đáp án thêm trong grade.accept', () => {
    expect(textMatches('kitten', ['cat'], { accept: ['kitten'] })).toBe(true);
  });

  it('bỏ qua dấu câu, nháy cong = nháy thẳng; khoảng trắng tắt thì phải khớp', () => {
    expect(textMatches("It's a cat!", ['its a cat'], { ignore: { punct: true } })).toBe(true);
    expect(textMatches('It’s a cat', ["It's a cat"])).toBe(false);
    expect(textMatches('It’s a cat', ["It's a cat"], { ignore: { quotes: true } })).toBe(true);
    expect(textMatches('a  cat', ['a cat'], { ignore: { space: false } })).toBe(false);
    expect(textMatches('A cat', ['a cat'], { ignore: { case: false } })).toBe(false);
  });

  it('từ khóa: đủ tất cả hoặc ít nhất n; khớp nguyên từ, nhóm có biến thể', () => {
    const g = { keywords: [['cave', 'caves'], ['dark']] };
    expect(textMatches('They live in dark caves.', ['x'], g)).toBe(true);
    expect(textMatches('They live in caves.', ['x'], g)).toBe(false);
    expect(textMatches('They live in caves.', ['x'], { ...g, need: 1 })).toBe(true);
    expect(textMatches('cavern darkness', ['x'], { ...g, need: 1 })).toBe(false);
  });

  it('gợi ý biến thể: rút gọn, số', () => {
    expect(suggestVariants("I'm 3 years old")).toEqual(
      expect.arrayContaining(['I am 3 years old', "I'm three years old"]),
    );
    expect(suggestVariants('do not run')).toContain("don't run");
    expect(suggestVariants('cat')).toEqual([]);
  });
});
