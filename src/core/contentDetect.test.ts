// Mốc 10 đợt 8: bộ nhận dạng nội dung (kế hoạch mục 8). Mỗi dấu vân tay nhận đúng dạng; đầu ra là giá trị ô thay
// đọc được bằng cùng bộ chuyển chữ ↔ câu hỏi của hộp "Điền nội dung".
import { describe, expect, it } from 'vitest';
import { detectContent, guessLevel, SLOT } from './contentDetect';
import { textToQuestions, type QLike } from './questionText';

const top = (text: string) => detectContent(text)[0];
const qs = (text: string, kind: string) =>
  textToQuestions(text, [{ id: 'q0', kind, prompt: '', options: [] } as QLike], kind);

describe('nhận dạng nội dung (đợt 8)', () => {
  it('rỗng → không gợi ý; tối đa 3 gợi ý, xếp theo điểm', () => {
    expect(detectContent('')).toEqual([]);
    expect(detectContent('   \n  ')).toEqual([]);
    const list = detectContent(
      'Choose the correct answer.\n1. What colour is the sky?\nA. blue*\nB. green\nC. red',
    );
    expect(list.length).toBeGreaterThan(0);
    expect(list.length).toBeLessThanOrEqual(3);
    for (let i = 1; i < list.length; i++)
      expect(list[i - 1].score).toBeGreaterThanOrEqual(list[i].score);
  });

  it('dạng 1: câu hỏi + A / B / C / D, đáp án đúng đánh * hoặc bảng đáp án', () => {
    const d = top(
      'Choose the correct answer.\n1. What colour is the sky?\nA. blue\nB. green\nC. red\n\n2. How many legs does a cat have?\nA. two\nB. four\nC. six\nAnswers: 1A 2B',
    );
    expect(d.form).toBe('choice-one');
    expect(d.values[SLOT.prompt]).toBe('Choose the correct answer.');
    const q = qs(d.values[SLOT.questions], 'one');
    expect(q).toHaveLength(2);
    expect(q[0].options).toHaveLength(3);
    expect(q[1].answer).toEqual([q[1].options![1].id]);
  });

  it('đáp án trên cùng một dòng: "A. x B. y C. z"', () => {
    const d = top('Which animal can fly?\nA. fish B. bird* C. cat D. dog');
    expect(d.form).toBe('choice-one');
    const q = qs(d.values[SLOT.questions], 'one');
    expect(q[0].options!.map((o) => o.text)).toEqual(['fish', 'bird', 'cat', 'dog']);
    expect(q[0].answer).toEqual([q[0].options![1].id]);
  });

  it('dạng 2: nhiều đáp án đúng → Chọn nhiều', () => {
    const d = top('Which are fruits?\nA. apple*\nB. carrot\nC. banana*');
    expect(d.form).toBe('choice-many');
  });

  it('dạng 17: có Listen → Nghe và chọn', () => {
    const d = top('Listen and choose.\nWhat does Mai have?\nA. cat*\nB. dog\nC. bird');
    expect(d.form).toBe('listen-choose');
  });

  it('dạng 3: câu T / F / NG (đầu hoặc cuối dòng), có bài đọc thì tách ra', () => {
    const d = top(
      'Read and decide.\nBen has a small dog called Max. Max is brown and white. Every morning, Ben walks Max in the park.\n1. Ben has a dog. T\n2. Max is black. F\n3. Max is three years old. NG',
    );
    expect(d.form).toBe('tf-ng');
    expect(d.values[SLOT.passage]).toContain('Ben has a small dog');
    const q = qs(d.values[SLOT.questions], 'tf');
    expect(q[0].options).toHaveLength(3);
    expect(q[0].labels).toEqual(['True', 'False', 'Not Given']);
  });

  it('dạng 7: câu có ___ → Điền chỗ trống; dạng 6: ghi chú "Nhãn: ___"', () => {
    const gap = top('Complete with am, is or are.\nI ___ ten years old.\nShe ___ my friend.');
    expect(gap.form).toBe('gap-type');
    expect(gap.values[SLOT.questions]).toContain('[___]');
    const notes = top('Name: ___\nAge: ___\nHome town: ___');
    expect(notes.form).toBe('notes');
  });

  it('dạng 8: khung từ + đoạn có chỗ trống → mỗi chỗ trống lấy một từ của khung', () => {
    const d = top('seven, brush, breakfast\nI get up at ___ o’clock. I ___ my teeth and have ___.');
    expect(d.form).toBe('word-box');
    expect(d.values[SLOT.questions]).toContain('[seven]');
    expect(d.values[SLOT.questions]).toContain('[breakfast]');
  });

  it('dạng 9: câu có (a / b) → Khoanh từ đúng', () => {
    const d = top(
      'Choose the correct word.\nI (have / has) a new bike.\nShe (don’t / doesn’t) like milk.',
    );
    expect(d.form).toBe('circle-word');
    expect(d.values[SLOT.questions]).toContain('[have|has]');
  });

  it('dạng 10: hai cột "a = b" / "a - b" → Nối cặp', () => {
    const d = top('Match.\napple - quả táo\nbook - quyển sách\nchair - cái ghế');
    expect(d.form).toBe('match-pairs');
    const q = qs(d.values[SLOT.questions], 'dnd-pairs');
    expect(q[0].pairs).toHaveLength(3);
  });

  it('dạng 5: đoạn A, B… + tiêu đề i, ii… → Nối tiêu đề với đoạn', () => {
    const d = top(
      'A Giant pandas live in the mountains of central China. The forests are cool.\nB Pandas eat bamboo for about twelve hours a day, every day.\ni. Where pandas live\nii. What pandas eat',
    );
    expect(d.form).toBe('headings');
    expect(d.values[SLOT.passage]).toContain('<b>A</b>');
    expect(d.values[SLOT.questions]).toContain('A = Where pandas live');
  });

  it('dạng 11: "Nhóm: a, b, c" → Phân loại', () => {
    const d = top('Food: rice, bread, noodles\nDrinks: milk, juice, water');
    expect(d.form).toBe('sort-groups');
  });

  it('dạng 4: câu hỏi + "= đáp án" → Trả lời ngắn; dạng 18: có Listen → Chép chính tả', () => {
    const d = top("What is the dog's name?\n= Max\n\nWhere does Ben walk Max?\n= in the park");
    expect(d.form).toBe('short-answer');
    const q = qs(d.values[SLOT.questions], 'write');
    expect(q[0].accept).toEqual(['Max']);
    expect(top('Listen and write.\nSentence 1\n= I have a red bike.').form).toBe('dictation');
  });

  it('dạng 12: câu sai → câu đúng (khác một từ) → Tìm và sửa lỗi; dạng 13: viết lại câu', () => {
    const fix = top('She go to school by bus. → She goes to school by bus.');
    expect(fix.form).toBe('find-fix');
    expect(fix.values[SLOT.questions]).toContain('[goes|go]');
    const rew = top('I like apples. (He) → He likes apples.');
    expect(rew.form).toBe('rewrite');
    expect(rew.values[SLOT.questions]).toContain('= He likes apples.');
  });

  it('dạng 14: một câu → Sắp từ; dạng 15: các câu đánh số → Sắp câu; dạng 16: từ đơn → Sắp chữ', () => {
    expect(top('I go to school by bike.').form).toBe('order-words');
    const st = top(
      '1. Tom woke up late.\n2. He ran to the bus stop.\n3. The bus had already left.',
    );
    expect(st.form).toBe('order-sentences');
    expect(st.values[SLOT.lines].split('\n')).toHaveLength(3);
    const w = top('rabbit\norange');
    expect(w.form).toBe('order-letters');
    expect(w.values['Từ 1']).toBe('rabbit');
  });

  it('dạng 19: gợi ý gạch đầu dòng + Talk → Nói; dạng 20: Write + Useful words → Viết', () => {
    expect(top('Talk about your town.\n• Where is it?\n• What can you do there?').form).toBe(
      'speaking',
    );
    const w = top('Write about your best friend.\nUseful words: kind, funny, tall');
    expect(w.form).toBe('writing');
    expect(w.values[SLOT.words]).toContain('Useful words');
  });

  it('cấp ước lượng theo độ dài câu / từ', () => {
    expect(guessLevel('I have a cat. It is big.')).toBe('Tiểu học');
    expect(
      guessLevel(
        'Notwithstanding considerable environmental fluctuations, contemporary agricultural methodologies demonstrate remarkable resilience across heterogeneous landscapes.',
      ),
    ).toBe('IELTS');
  });
});
