// Mốc 11 đợt 5: bộ kiểm schema của Worker (`server/src/gen/courseCheck.js`) sinh từ schema course. Đổi
// schema mà quên chạy `npm run gen:server` thì máy chủ kiểm theo schema cũ: kiểm này báo đỏ.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
// @ts-expect-error -- tệp .mjs của Node, không có kiểu
import { genCourseCheck, OUT } from '../server/scripts/gen-course-check.mjs';
import check from '../server/src/gen/courseCheck.js';
import sample from '../docs/vi-du/course-mau.json';
import { validateWith } from './core/validateRules';
import { validateCourse } from './core/validate';

describe('bộ kiểm schema sinh sẵn cho máy chủ', () => {
  it('tệp sinh ra khớp schema hiện tại', () => {
    // Windows có thể lấy tệp ra với CRLF.
    const lf = (s: string) => s.split(/\r?\n/).join('|');
    expect(lf(readFileSync(OUT, 'utf8'))).toBe(lf(genCourseCheck()));
  });
  it('cho cùng kết quả với bộ kiểm của app', () => {
    expect(validateWith(check, sample).ok).toBe(true);
    const bad = { ...structuredClone(sample), frame: { ratio: '2:1', w: 1, h: 1 } };
    expect(validateWith(check, bad).ok).toBe(false);
    expect(validateCourse(bad).ok).toBe(false);
  });
});
