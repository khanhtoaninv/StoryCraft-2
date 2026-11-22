// Mốc 11 đợt 8: luật đồng ý (lần ghi gần nhất thắng; thiếu `interaction` → ẩn danh; ghi lớp cần cả lớp).
import { describe, expect, it } from 'vitest';
import {
  ANON_ACTOR,
  classRecording,
  cleanEvidence,
  eventActor,
  foldConsents,
  hasConsent,
} from './consentRules';

const row = (subject_id: string, kind: string, granted: number, at: number) => ({
  subject_id,
  kind,
  granted,
  at,
  recorded_by: 'u1',
  evidence: `e${at}`,
});

describe('foldConsents', () => {
  it('lấy lần ghi gần nhất theo học sinh và loại; bỏ loại lạ', () => {
    const m = foldConsents([
      row('s1', 'interaction', 1, 10),
      row('s1', 'interaction', 0, 20),
      row('s1', 'audio', 1, 15),
      row('s2', 'interaction', 1, 5),
      row('s2', 'video', 1, 30),
    ]);
    expect(m.get('s1')?.interaction).toEqual({ granted: false, at: 20, by: 'u1', evidence: 'e20' });
    expect(hasConsent(m.get('s1'), 'audio')).toBe(true);
    expect(hasConsent(m.get('s2'), 'interaction')).toBe(true);
    expect(Object.keys(m.get('s2')!)).toEqual(['interaction']);
  });

  it('cùng thời điểm thì dòng sau thắng', () => {
    const m = foldConsents([row('s1', 'photo', 1, 7), row('s1', 'photo', 0, 7)]);
    expect(hasConsent(m.get('s1'), 'photo')).toBe(false);
  });
});

describe('eventActor', () => {
  it('chưa ghi hoặc không đồng ý tương tác thì ẩn danh', () => {
    expect(eventActor('s1', undefined)).toBe(ANON_ACTOR);
    expect(eventActor('s1', foldConsents([row('s1', 'interaction', 0, 1)]).get('s1'))).toBe('anon');
    expect(eventActor('s1', foldConsents([row('s1', 'audio', 1, 1)]).get('s1'))).toBe('anon');
    expect(eventActor('s1', foldConsents([row('s1', 'interaction', 1, 1)]).get('s1'))).toBe('s1');
  });
});

describe('classRecording', () => {
  it('bật được khi mọi học sinh có đồng ý loại đó; lớp trống không bật', () => {
    const m = foldConsents([
      row('a', 'audio', 1, 1),
      row('b', 'audio', 1, 1),
      row('a', 'photo', 1, 1),
    ]);
    expect(classRecording(['a', 'b'], m)).toEqual({ audio: true, photo: false });
    expect(classRecording([], m)).toEqual({ audio: false, photo: false });
  });
});

describe('cleanEvidence', () => {
  it('bắt buộc, gọn khoảng trắng, giới hạn độ dài', () => {
    expect(cleanEvidence('  ').ok).toBe(false);
    expect(cleanEvidence(5).ok).toBe(false);
    expect(cleanEvidence(' Phiếu   số 3 ')).toEqual({ ok: true, text: 'Phiếu số 3' });
    expect(cleanEvidence('x'.repeat(501)).ok).toBe(false);
  });
});
