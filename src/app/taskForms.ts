// 20 dạng Task phổ thông (mốc 10 đợt 7; `docs/DE-XUAT-KE-HOACH-MOC-10.md` mục 5, 6, 7, C6, C9, C11).
// Mỗi dạng là một preset: cây đối tượng có sẵn (Text, Hình, Audio, Quiz Card, FreeQuiz, Icon Note) chia khối có
// vai trò (đổi bố cục được), ô thay (hộp "Điền nội dung" khi chèn), thẻ cố định và dấu vân tay (đợt 8 dùng để
// nhận dạng nội dung dán vào). Không thêm loại đối tượng mới (C11).
//
// Cách trình bày chung của mọi dạng (cho đồng bộ, dễ đọc trên máy chiếu): tiêu đề Task đậm cỡ L màu chính
// của theme; đề (lời dặn) nghiêng màu phụ; bài đọc / khung từ trên nền card của theme, bo góc; câu hỏi cỡ
// chữ mặc định. Mọi màu, cỡ lấy từ token theme (không mã màu cứng).
import { newTask } from '../core/courseOps';
import { newId } from '../core/ids';
import { textToQuestions, type QLike } from '../core/questionText';
import { initBlocks, type BlockRole } from '../core/taskBlocks';
import type {
  Course,
  Layer,
  Obj,
  ObjStyle,
  TaskData,
  TemplateSlot,
  TemplateTag,
} from '../core/types';
import type { FQuestion, FreeQuizConfig } from '../lecture/card/freeQuizLogic';
import type { QuizData } from '../lecture/card/quiz';
import { makeQuiz } from '../lecture/card/quizModel';

/** Dấu vân tay: hình dạng nội dung đầu vào để app nhận ra dạng (đợt 8 dùng). */
export interface FormSignature {
  /** Kiểu nội dung (khóa cho bộ nhận dạng). */
  shape: string;
  /** Dấu hiệu trong nội dung (A/B/C/D, `___`, `(a / b)`, `=`, T/F…). */
  marks: string[];
  /** Mô tả ngắn cho người soạn (hiện ở thư viện). */
  text: string;
}

export interface TaskForm {
  id: string;
  /** Số thứ tự trong bộ 20 dạng (kế hoạch mục 6). */
  n: number;
  label: string;
  hint: string;
  tags: TemplateTag[];
  signature: FormSignature;
  /** Bố cục đầu. */
  layout: string;
  build: (b: FormBuilder) => void;
}

// ---------- Kiểu trình bày chung (token theme) ----------

const TITLE: ObjStyle = { size: 'L', bold: true, color: 'token:color.primary' };
const PROMPT: ObjStyle = { italic: true, color: 'token:color.muted' };
const PASSAGE: ObjStyle = { fill: 'token:color.card', radius: 12 };
const CUES: ObjStyle = { fill: 'token:color.card', radius: 12 };

// ---------- Gợi ý cách viết ở hộp "Điền nội dung" ----------

const H = {
  choice:
    'Mỗi câu một khối, cách nhau một dòng trống. Dòng đầu là câu hỏi, mỗi dòng sau một đáp án; * ở đầu dòng = đáp án đúng.',
  tf: 'Dòng đầu là lời dặn; mỗi dòng sau một câu: T: … (đúng), F: … (sai), NG: … (không có thông tin).',
  write:
    'Mỗi câu một khối, cách nhau một dòng trống. Dòng đầu là câu hỏi; mỗi dòng "= …" là một đáp án được chấp nhận.',
  cloze: 'Mỗi câu một dòng trống cách nhau; chỗ trống trong ngoặc vuông: [đáp án/đáp án khác].',
  box: 'Đoạn văn có chỗ trống trong ngoặc vuông: [từ]. Khung từ lấy từ các chỗ trống.',
  choose: 'Mỗi câu một khối; chỗ chọn viết [đáp án đúng|lựa chọn sai].',
  fix: 'Mỗi câu một khối; chỗ sai viết [từ đúng|từ sai đang hiện].',
  pairs: 'Dòng đầu là lời dặn; mỗi dòng sau một cặp: vế trái = vế phải.',
  sort: 'Dòng đầu là lời dặn; mỗi dòng sau một nhóm: Tên nhóm: mục, mục, mục.',
  passage: 'Bài đọc dùng chung cho mọi câu; mỗi đoạn một dòng.',
} as const;

// ---------- Bộ dựng ----------

/** Dựng cây đối tượng của một dạng: thêm phần, khối, ô thay vào Task mới. */
export class FormBuilder {
  readonly task: Layer;
  readonly root: Obj;
  readonly title: Obj;
  readonly u: number;
  private order = 1;
  readonly roles: { obj: string; role: BlockRole }[] = [];
  readonly slots: TemplateSlot[] = [];

  constructor(lesson: Layer, frame: Course['frame'], name: string) {
    this.task = newTask(lesson, frame, name);
    [this.root, this.title] = this.task.objects;
    this.title.style = { ...TITLE };
    this.u = Math.min(frame.w, frame.h) / 1080;
    this.roles.push({ obj: this.title.id, role: 'title' });
    this.slot('Tiêu đề', this.title, 'text');
  }

  /** Thêm một đối tượng vào luồng của Block gốc (bố cục xếp lại vào màn). */
  add(type: Obj['type'], name: string, role: BlockRole, extra: Partial<Obj>): Obj {
    const o: Obj = {
      id: newId('o'),
      type,
      name,
      x: 0,
      y: 0,
      w: Math.round(600 * this.u),
      h: Math.round(400 * this.u),
      rot: 0,
      hidden: false,
      locked: false,
      group: null,
      parent: this.root.id,
      order: this.order++,
      sizing: { w: 'fill', h: 'fill' },
      ...extra,
    };
    this.task.objects.push(o);
    this.roles.push({ obj: o.id, role });
    return o;
  }
  /**
   * Đối tượng con trong luồng của `host` (một Block của dạng, không phải khối của bố cục). Mốc 10 đợt 8: dạng
   * trình bày dựng hàng / ô / bong bóng từ Block lồng nhau.
   */
  inner(host: Obj, type: Obj['type'], name: string, extra: Partial<Obj>): Obj {
    const n = this.task.objects.filter((o) => o.parent === host.id).length;
    const o: Obj = {
      id: newId('o'),
      type,
      name,
      x: 0,
      y: 0,
      w: Math.round(300 * this.u),
      h: Math.round(200 * this.u),
      rot: 0,
      hidden: false,
      locked: false,
      group: null,
      parent: host.id,
      order: n,
      sizing: { w: 'fill', h: 'hug' },
      ...extra,
    };
    this.task.objects.push(o);
    return o;
  }
  slot(label: string, o: Obj, field: string, kind: TemplateSlot['kind'] = 'text', hint?: string) {
    this.slots.push({
      id: `s${this.slots.length + 1}`,
      label,
      kind,
      target: { obj: o.id, field },
      ...(hint ? { hint } : {}),
    });
  }

  /** Ảnh toàn bài (Hình chưa có ảnh). `ask` = hỏi ảnh ở hộp điền (dạng có ảnh ở bố cục đầu). */
  image(ask = false) {
    const o = this.add('image', 'Ảnh', 'image', { img: { ratio: '4:3', items: [{}] } });
    if (ask) this.slot('Ảnh', o, 'img.items.0.src', 'image');
    return o;
  }
  /** Đề (lời dặn) của Task. */
  prompt(text: string) {
    const o = this.add('text', 'Đề', 'prompt', {
      text,
      style: { ...PROMPT },
      sizing: { w: 'fill', h: 'hug' },
    });
    this.slot('Đề', o, 'text');
    return o;
  }
  /** Bài đọc / khung từ / gợi ý dùng chung (Text trên nền card). */
  passage(name: string, html: string, label = 'Bài đọc', style: ObjStyle = PASSAGE) {
    const o = this.add('text', name, 'passage', {
      text: html,
      style: { ...style },
      sizing: { w: 'fill', h: 'hug' },
    });
    this.slot(label, o, 'text', 'text', label === 'Bài đọc' ? H.passage : undefined);
    return o;
  }
  /** Nút Audio của bài nghe (một tệp cho cả bài). */
  audio() {
    const s = Math.round(72 * this.u);
    const o = this.add('audio', 'Audio', 'audio', {
      w: s,
      h: s,
      config: { src: null },
      sizing: { w: 'fixed', h: 'fixed' },
    });
    this.slot('Tệp âm', o, 'config.src', 'audio');
    return o;
  }
  /**
   * Quiz Card theo mẫu, câu hỏi viết bằng chữ (`questionText.ts`, cùng cách viết với hộp điền). `patch` sửa
   * thêm từng câu (kiểu ô trống, cách chấm) và quiz.
   */
  quiz(
    preset: string,
    content: string,
    hint: string,
    patch?: { q?: Partial<QLike>; quiz?: Partial<QuizData> },
  ) {
    const quiz = makeQuiz(preset);
    const base = quiz.questions.map((q) => ({ ...q, ...(patch?.q ?? {}) })) as unknown as QLike[];
    quiz.questions = textToQuestions(
      content,
      base,
      base[0]?.kind,
    ) as unknown as QuizData['questions'];
    Object.assign(quiz, patch?.quiz ?? {});
    const o = this.add('quizCard', 'Quiz Card', 'questions', {
      quiz: quiz as unknown as Record<string, unknown>,
    });
    this.slot('Các câu hỏi', o, 'quiz.questions', 'answers', hint);
    return o;
  }
  /** Text làm nội dung của câu FreeQuiz (Sắp xếp theo từ / ký tự / dòng): cao cố định để đủ chỗ hai hàng thẻ. */
  orderText(name: string, text: string, lines = 1) {
    const o = this.add('text', name, 'questions', {
      text,
      h: Math.round((lines > 1 ? 100 + 80 * lines : 190) * this.u),
      sizing: { w: 'fill', h: 'fixed' },
    });
    this.slot(name, o, 'text');
    return o;
  }
  /** FreeQuiz một nút Submit chung (đặt cuối, canh phải). */
  freeQuiz(questions: FQuestion[]) {
    const config: FreeQuizConfig = { submit: 'page', retry: true, hideAnswer: true, questions };
    return this.add('freequiz', 'FreeQuiz', 'questions', {
      w: Math.round(240 * this.u),
      h: Math.round(60 * this.u),
      config: config as unknown as Record<string, unknown>,
      sizing: { w: 'fixed', h: 'fixed' },
      style: { alignSelf: 'end' },
    });
  }
  /** Icon Note (bài mẫu / gợi ý mở khi cần). */
  note(title: string, body: string) {
    const s = Math.round(72 * this.u);
    const o = this.add('icon', title, 'extra', {
      w: s,
      h: s,
      config: { icon: 'note', shape: 'circle', note: { title, body, view: 'popup' } },
      sizing: { w: 'fixed', h: 'fixed' },
    });
    this.slot(title, o, 'config.note.body');
    return o;
  }
  setTask(patch: Partial<TaskData>) {
    this.task.task = { ...(this.task.task ?? {}), ...patch };
  }
}

/** Câu Sắp xếp của FreeQuiz trỏ một Text. */
const orderQ = (obj: Obj, unit: 'word' | 'char' | 'line'): FQuestion => ({
  id: newId('fq'),
  kind: 'order',
  unit,
  shuffle: true,
  tries: 2,
  points: 1,
  items: [{ obj: obj.id }],
});

const skill = (value: string): TemplateTag => ({ group: 'skill', value });
const form = (value: string): TemplateTag => ({ group: 'form', value });
const stage = (value: string): TemplateTag => ({ group: 'stage', value });
const PRACTICE = stage('Practice');

const BEN =
  'Ben has a small dog called Max. Max is brown and white. Every morning, Ben walks Max in the park near his house. Max loves playing with a red ball.';
// Text chỉ hiểu thẻ chữ (<b>, <i>…); xuống dòng bằng \n (không dùng <p>).
const PANDA = [
  '<b>A</b> Giant pandas live in the mountains of central China. The forests there are cool and wet.',
  '<b>B</b> Pandas eat bamboo for about twelve hours a day. An adult panda can eat 12 kilograms of it.',
  '<b>C</b> A baby panda is very small. At birth, it is pink and has no fur.',
].join('\n');

// ---------- 20 dạng (kế hoạch mục 6) ----------

export const TASK_FORMS: TaskForm[] = [
  {
    id: 'choice-one',
    n: 1,
    label: 'Trắc nghiệm một đáp án',
    hint: 'Câu hỏi + A / B / C / D, một đáp án đúng',
    tags: [form('Trắc nghiệm'), PRACTICE],
    signature: {
      shape: 'question+options',
      marks: ['A/B/C/D', 'một đáp án'],
      text: 'Câu hỏi kèm A / B / C / D',
    },
    layout: 'text',
    build: (b) => {
      b.image();
      b.prompt('Choose the correct answer.');
      b.quiz(
        'choice-abcd',
        'What colour is the sky?\n*blue\ngreen\nred\nyellow\n\nHow many legs does a cat have?\ntwo\n*four\nsix\neight\n\nWhich animal can fly?\nfish\n*bird\ncat\ndog',
        H.choice,
      );
    },
  },
  {
    id: 'choice-many',
    n: 2,
    label: 'Chọn nhiều đáp án',
    hint: 'Câu hỏi + nhiều dòng, nhiều đáp án đúng',
    tags: [form('Trắc nghiệm'), PRACTICE],
    signature: {
      shape: 'question+options',
      marks: ['nhiều đáp án đúng'],
      text: 'Câu hỏi kèm nhiều đáp án đúng',
    },
    layout: 'text',
    build: (b) => {
      b.image();
      b.prompt('Choose all the correct answers.');
      b.quiz(
        'choice-many',
        'Which of these are fruits?\n*apple\ncarrot\n*banana\n*mango\n\nWhich of these can swim?\n*fish\n*duck\ncat\nbird',
        H.choice,
      );
    },
  },
  {
    id: 'tf-ng',
    n: 3,
    label: 'Đúng / Sai / Không có thông tin',
    hint: 'Bài đọc + danh sách câu T / F / NG',
    tags: [skill('Đọc'), form('Đúng / Sai'), PRACTICE],
    signature: {
      shape: 'statements+tf',
      marks: ['T/F', 'NG'],
      text: 'Danh sách câu đánh dấu T / F (NG)',
    },
    layout: 'read',
    build: (b) => {
      b.image();
      b.prompt('Read the text. Choose True, False or Not Given.');
      b.passage('Bài đọc', BEN);
      b.quiz(
        'tf-list',
        'True, False or Not Given?\nT: Ben has a dog.\nF: Max is black.\nNG: Max is three years old.\nT: Ben walks Max every morning.',
        H.tf,
        { q: { labels: ['True', 'False', 'Not Given'] } },
      );
    },
  },
  {
    id: 'short-answer',
    n: 4,
    label: 'Trả lời câu hỏi ngắn',
    hint: 'Câu hỏi + đáp án mẫu, chấp nhận biến thể',
    tags: [skill('Đọc'), form('Trả lời ngắn'), PRACTICE],
    signature: { shape: 'question+answer', marks: ['= đáp án'], text: 'Câu hỏi kèm đáp án mẫu' },
    layout: 'read',
    build: (b) => {
      b.image();
      b.prompt('Read the text again. Answer the questions.');
      b.passage('Bài đọc', BEN);
      b.quiz(
        'fill-line-below',
        "What is the dog's name?\n= Max\n= It's Max.\n= His name is Max.\n\nWhere does Ben walk Max?\n= in the park\n= in the park near his house\n\nWhat does Max love playing with?\n= a red ball\n= a ball",
        H.write,
        { q: { kind: 'write', grade: { ignore: { punct: true } } } },
      );
    },
  },
  {
    id: 'headings',
    n: 5,
    label: 'Nối tiêu đề với đoạn',
    hint: 'Bài đọc có đoạn A, B, C… + danh sách tiêu đề',
    tags: [skill('Đọc'), form('Nối cặp'), PRACTICE],
    signature: {
      shape: 'paragraphs+headings',
      marks: ['A, B, C…', 'i, ii…'],
      text: 'Đoạn A, B… và tiêu đề',
    },
    layout: 'read',
    build: (b) => {
      b.image();
      b.prompt('Read the text. Match each paragraph (A–C) with a heading.');
      b.passage('Bài đọc', PANDA);
      b.quiz(
        'match-pairs',
        'Match the paragraphs with the headings.\nA = Where pandas live\nB = What pandas eat\nC = Baby pandas',
        H.pairs,
      );
    },
  },
  {
    id: 'notes',
    n: 6,
    label: 'Hoàn thành ghi chú / bảng',
    hint: 'Ghi chú hoặc bảng có chỗ trống',
    tags: [skill('Đọc'), form('Điền chỗ trống'), PRACTICE],
    signature: { shape: 'notes+blanks', marks: ['Nhãn: ___'], text: 'Ghi chú / bảng có ___' },
    layout: 'read',
    build: (b) => {
      b.image();
      b.prompt('Read about Lan. Complete the notes.');
      b.passage(
        'Bài đọc',
        "Hi! My name's Lan. I'm eleven years old and I live in Da Nang. My favourite subject is English. After school, I play badminton with my brother.",
      );
      b.quiz(
        'fill-cloze',
        'Name: [Lan]\nAge: [eleven/11]\nHome town: [Da Nang]\nFavourite subject: [English]\nAfter school: plays [badminton]',
        H.cloze,
      );
    },
  },
  {
    id: 'gap-type',
    n: 7,
    label: 'Điền chỗ trống gõ tay',
    hint: 'Câu có chỗ trống, học sinh gõ từ',
    tags: [skill('Ngữ pháp'), form('Điền chỗ trống'), PRACTICE],
    signature: { shape: 'sentences+blanks', marks: ['___'], text: 'Câu có ___' },
    layout: 'text',
    build: (b) => {
      b.image();
      b.prompt('Complete the sentences with am, is or are.');
      b.quiz(
        'fill-line-inline',
        'I [am] ten years old.\n\nShe [is] my best friend.\n\nThey [are] in the classroom.\n\nMy cat [is] very cute.',
        H.cloze,
      );
    },
  },
  {
    id: 'word-box',
    n: 8,
    label: 'Điền từ trong khung',
    hint: 'Khung từ + đoạn văn có chỗ trống, kéo từ vào',
    tags: [skill('Từ vựng'), form('Điền chỗ trống'), PRACTICE],
    signature: {
      shape: 'wordbox+text',
      marks: ['khung từ', '___'],
      text: 'Khung từ và đoạn có ___',
    },
    layout: 'text',
    build: (b) => {
      b.image();
      b.prompt('Complete the text with the words in the box.');
      b.quiz(
        'match-words',
        "Every day I get up at [seven] o'clock. I [brush] my teeth and have [breakfast] with my family. Then I [walk] to school.",
        H.box,
      );
    },
  },
  {
    id: 'circle-word',
    n: 9,
    label: 'Khoanh từ đúng trong câu',
    hint: 'Câu có (a / b), chọn từ đúng',
    tags: [skill('Ngữ pháp'), form('Trắc nghiệm'), PRACTICE],
    signature: { shape: 'sentences+choices', marks: ['(a / b)'], text: 'Câu có (a / b)' },
    layout: 'text',
    build: (b) => {
      b.image();
      b.prompt('Choose the correct word.');
      b.quiz(
        'fill-cloze',
        "I [have|has] a new bike.\n\nShe [doesn't|don't] like milk.\n\nThey [were|was] at home yesterday.",
        H.choose,
        { q: { blankKind: 'choose' } },
      );
    },
  },
  {
    id: 'match-pairs',
    n: 10,
    label: 'Nối cặp',
    hint: 'Hai cột, nối mỗi ô trái với một ô phải',
    tags: [skill('Từ vựng'), form('Nối cặp'), PRACTICE],
    signature: { shape: 'two-columns', marks: ['a = b'], text: 'Hai cột ghép cặp' },
    layout: 'text',
    build: (b) => {
      b.image();
      b.prompt('Match the words with their meanings.');
      b.quiz(
        'match-link',
        'Match.\napple = quả táo\nbook = quyển sách\nchair = cái ghế\npencil = bút chì',
        H.pairs,
      );
    },
  },
  {
    id: 'sort-groups',
    n: 11,
    label: 'Phân loại vào nhóm',
    hint: 'Danh sách mục + tên nhóm',
    tags: [skill('Từ vựng'), form('Phân loại'), PRACTICE],
    signature: { shape: 'groups+items', marks: ['Nhóm: a, b, c'], text: 'Tên nhóm kèm các mục' },
    layout: 'text',
    build: (b) => {
      b.image();
      b.prompt('Put the words into the correct group.');
      b.quiz(
        'match-sort',
        'Sort the words.\nFood: rice, bread, noodles\nDrinks: milk, juice, water\nAnimals: cat, rabbit, horse',
        H.sort,
      );
    },
  },
  {
    id: 'find-fix',
    n: 12,
    label: 'Tìm và sửa lỗi',
    hint: 'Câu có một từ sai; bấm từ sai rồi gõ lại',
    tags: [skill('Ngữ pháp'), form('Sửa lỗi'), PRACTICE],
    signature: { shape: 'wrong+right', marks: ['câu sai → câu đúng'], text: 'Câu sai và câu đúng' },
    layout: 'text',
    build: (b) => {
      b.image();
      b.prompt('Each sentence has one mistake. Click it and correct it.');
      b.quiz(
        'fill-cloze',
        'She [goes|go] to school by bus.\n\nI [am|is] a student.\n\nThey [play|plays] football on Sundays.',
        H.fix,
        { q: { blankKind: 'fix' } },
      );
    },
  },
  {
    id: 'rewrite',
    n: 13,
    label: 'Viết lại / hoàn thành câu',
    hint: 'Câu gốc → câu đích, chấp nhận biến thể',
    tags: [skill('Ngữ pháp'), form('Viết lại câu'), PRACTICE],
    signature: {
      shape: 'source→target',
      marks: ['câu gốc', '= câu đích'],
      text: 'Câu gốc kèm câu đích',
    },
    layout: 'text',
    build: (b) => {
      b.image();
      b.prompt('Rewrite the sentences. Use the word in brackets.');
      b.quiz(
        'fill-line-below',
        "I like apples. (He)\n= He likes apples.\n\nShe is tall. (They)\n= They are tall.\n\nWe don't have a car. (My uncle)\n= My uncle doesn't have a car.",
        H.write,
        { q: { kind: 'write', grade: { ignore: { punct: true } } } },
      );
    },
  },
  {
    id: 'order-words',
    n: 14,
    label: 'Sắp từ thành câu',
    hint: 'Một câu đúng; app xáo từ thành thẻ',
    tags: [skill('Ngữ pháp'), form('Sắp xếp'), PRACTICE],
    signature: { shape: 'sentence', marks: ['một câu'], text: 'Một câu đúng (app xáo từ)' },
    layout: 'text',
    build: (b) => {
      b.image();
      b.prompt('Put the words in the correct order.');
      const a = b.orderText('Câu 1', 'I go to school by bike.');
      const c = b.orderText('Câu 2', 'My brother likes playing football.');
      b.freeQuiz([orderQ(a, 'word'), orderQ(c, 'word')]);
    },
  },
  {
    id: 'order-sentences',
    n: 15,
    label: 'Sắp câu thành đoạn',
    hint: 'Các câu theo đúng thứ tự, mỗi dòng một câu',
    tags: [skill('Đọc'), form('Sắp xếp'), PRACTICE],
    signature: { shape: 'numbered-sentences', marks: ['1. 2. 3.'], text: 'Các câu đánh số' },
    layout: 'text',
    build: (b) => {
      b.image();
      b.prompt('Put the sentences in order to make a story.');
      const t = b.orderText(
        'Các câu',
        'Tom woke up late.\nHe ran to the bus stop.\nThe bus had already left.\nSo he walked to school.',
        4,
      );
      b.freeQuiz([orderQ(t, 'line')]);
    },
  },
  {
    id: 'order-letters',
    n: 16,
    label: 'Sắp chữ cái thành từ',
    hint: 'Một từ; app xáo chữ cái thành thẻ',
    tags: [skill('Từ vựng'), form('Sắp xếp'), PRACTICE],
    signature: { shape: 'word', marks: ['một từ'], text: 'Một từ (app xáo chữ cái)' },
    layout: 'left',
    build: (b) => {
      b.image(true);
      b.prompt('Look and put the letters in order.');
      const a = b.orderText('Từ 1', 'rabbit');
      const c = b.orderText('Từ 2', 'orange');
      b.freeQuiz([orderQ(a, 'char'), orderQ(c, 'char')]);
    },
  },
  {
    id: 'listen-choose',
    n: 17,
    label: 'Nghe và chọn hình',
    hint: 'Audio + hình hoặc từ để chọn',
    tags: [skill('Nghe'), form('Trắc nghiệm'), PRACTICE],
    signature: { shape: 'audio+options', marks: ['Audio'], text: 'Bài nghe kèm hình / từ' },
    layout: 'text',
    build: (b) => {
      b.image();
      b.prompt('Listen and choose the correct picture.');
      b.audio();
      b.quiz('choice-image', 'What does Mai have?\n*cat\ndog\nbird\nfish', H.choice);
    },
  },
  {
    id: 'dictation',
    n: 18,
    label: 'Nghe và chép chính tả',
    hint: 'Audio + câu chuẩn, chấm đúng từng chữ',
    tags: [skill('Nghe'), skill('Viết'), form('Chính tả'), PRACTICE],
    signature: {
      shape: 'audio+sentence',
      marks: ['Audio', 'câu chuẩn'],
      text: 'Bài nghe kèm câu chuẩn',
    },
    layout: 'text',
    build: (b) => {
      b.image();
      b.prompt('Listen and write what you hear.');
      b.audio();
      b.quiz(
        'fill-type',
        'Sentence 1\n= I have a red bike.\n\nSentence 2\n= We play football after school.',
        H.write,
        {
          // Chính tả: không bỏ qua dấu câu (chấm đúng), chỉ bỏ hoa / thường và khoảng trắng thừa.
          q: {
            kind: 'write',
            grade: { ignore: { case: true, space: true, punct: false, quotes: true } },
          },
        },
      );
    },
  },
  {
    id: 'speaking',
    n: 19,
    label: 'Nói theo gợi ý',
    hint: 'Tranh + gợi ý, nói khoảng 1 phút',
    tags: [skill('Nói'), form('Nói'), stage('Apply')],
    signature: {
      shape: 'picture+cues',
      marks: ['tranh', 'gợi ý'],
      text: 'Tranh hoặc gợi ý để nói',
    },
    layout: 'left',
    build: (b) => {
      b.image(true);
      b.prompt('Look at the picture. Talk about it for one minute.');
      b.passage(
        'Gợi ý',
        '• What can you see in the picture?\n• Where are the people?\n• What are they doing?\n• Do you like this place? Why?',
        'Gợi ý',
        CUES,
      );
      // Đồng hồ Task đã bỏ (0.10.12): sau này thuộc công cụ Trình chiếu.
    },
  },
  {
    id: 'writing',
    n: 20,
    label: 'Viết đoạn theo đề',
    hint: 'Đề + từ gợi ý + bài mẫu (Icon Note)',
    tags: [skill('Viết'), form('Viết đoạn'), stage('Apply')],
    signature: {
      shape: 'topic+cues+model',
      marks: ['đề', 'từ gợi ý', 'bài mẫu'],
      text: 'Đề, từ gợi ý và bài mẫu',
    },
    layout: 'text',
    build: (b) => {
      b.image();
      b.prompt('Write a short paragraph (40–50 words) about your best friend.');
      b.passage(
        'Từ gợi ý',
        '<b>Useful words:</b> name, age, looks like, kind, funny, likes, together, every weekend',
        'Từ gợi ý',
        CUES,
      );
      b.note(
        'Bài mẫu',
        'My best friend is Nam. He is eleven years old. He is tall and has short black hair. Nam is kind and very funny. He likes reading comics and playing chess. We play together every weekend.',
      );
    },
  },
];

export const taskForm = (id: string) => TASK_FORMS.find((f) => f.id === id) ?? null;

/** Kết quả dựng một dạng: cây đối tượng, khối / bố cục / đồng hồ của Task, ô thay. */
export interface BuiltForm {
  objects: Obj[];
  task: Partial<TaskData>;
  slots: TemplateSlot[];
}
export function buildForm(
  id: string,
  lesson: Layer,
  frame: Course['frame'],
  name: string,
): BuiltForm | null {
  const f = taskForm(id);
  if (!f) return null;
  const b = new FormBuilder(lesson, frame, name);
  f.build(b);
  initBlocks(b.task, b.roles, f.layout);
  const t = b.task.task ?? {};
  return {
    objects: b.task.objects,
    task: {
      blocks: t.blocks,
      layout: t.layout,
      ...(t.timer ? { timer: t.timer } : {}),
    },
    slots: b.slots,
  };
}
