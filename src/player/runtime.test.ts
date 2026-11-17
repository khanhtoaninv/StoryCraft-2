import { describe, expect, it } from 'vitest';
import { newCourse, newLayer, newLesson, newSlide, newTask } from '../core/courseOps';
import type { Course, Layer, Obj, Slide, Trigger } from '../core/types';
import { validateCourse } from '../core/validate';
import { DEFAULT_THEME } from '../lecture/theme';
import {
  basePaused,
  compare,
  mediaBadges,
  objAudio,
  Runtime,
  substVars,
  visibleLayers,
  type AudioRef,
  type Host,
} from './runtime';

const obj = (id: string, type: Obj['type'], extra: Partial<Obj> = {}): Obj => ({
  id,
  type,
  name: id,
  x: 0,
  y: 0,
  w: 100,
  h: 100,
  ...extra,
});
let n = 0;
const trig = (t: Omit<Trigger, 'id'>): Trigger => ({ id: `t${++n}`, conds: [], ...t });
const layer = (id: string, extra: Partial<Layer> = {}): Layer => ({
  ...newLayer(false, id),
  id,
  ...extra,
});

function setup(build: (slide: Slide, course: Course) => void) {
  const course = newCourse('Kiểm', '16:9', DEFAULT_THEME);
  const slide = course.scenes[0].slides[0];
  slide.id = 's1';
  const s2 = newSlide('Hai');
  s2.id = 's2';
  course.scenes[0].slides.push(s2);
  build(slide, course);
  const v = validateCourse(course);
  if (!v.ok) throw new Error(v.errors.join('; '));
  const log: string[] = [];
  const host: Host = {
    playAudio: (ref: AudioRef, src) =>
      log.push(`play:${typeof ref === 'string' ? ref : `tts:${ref.tts}`}:${src}`),
    stopAudio: () => log.push('stop'),
    openLink: (url) => log.push(`link:${url}`),
    emphasize: (id, name) => log.push(`fx:${id}:${name}`),
    emit: (name) => log.push(`emit:${name}`),
  };
  const rt = new Runtime(course, 's1', host);
  rt.start();
  return { rt, log, course };
}

describe('hàm thuần của trình dạy', () => {
  it('so sánh điều kiện: số so theo số, chữ so theo chữ', () => {
    expect(compare(3, '>=', 3)).toBe(true);
    expect(compare(2, '>=', 3)).toBe(false);
    expect(compare('10', '>', 9)).toBe(true);
    expect(compare('a', '==', 'a')).toBe(true);
    expect(compare(true, '==', true)).toBe(true);
    expect(compare(true, '!=', false)).toBe(true);
    expect(compare(1, '<', 2)).toBe(true);
    expect(compare(2, '<=', 2)).toBe(true);
  });
  it('thay %tên% bằng giá trị biến, tên lạ giữ nguyên', () => {
    expect(substVars('Điểm: %score% / %max%', { score: 3 })).toBe('Điểm: 3 / %max%');
    expect(substVars('100%', { score: 3 })).toBe('100%');
  });
  it('hideOthers: layer mở sau che các layer mở trước; đóng thì hiện lại', () => {
    const slide = newSlide('x');
    slide.layers.push(
      layer('a', { props: { hideOthers: false } }),
      layer('b', { props: { hideOthers: true } }),
      layer('c', { props: { hideOthers: false } }),
    );
    const ids = (open: string[]) => visibleLayers(slide, open).map((l) => l.id);
    expect(ids(['a', 'b'])).toEqual(['b']);
    expect(ids(['a', 'b', 'c'])).toEqual(['b', 'c']);
    expect(ids(['a', 'c'])).toEqual(['a', 'c']);
    expect(ids(['a'])).toEqual(['a']);
  });
  it('báo trước media: âm khi bấm, âm của hình, trigger phát âm, trigger mở layer Audio / Video', () => {
    const slide = newSlide('x');
    slide.layers.push(layer('la', { kind: 'audio' }), layer('lv', { kind: 'video' }));
    slide.layers[0].objects.push(
      obj('a', 'text', { audios: ['asset:x'] }),
      obj('b', 'image', {
        img: { items: [{ kind: 'color' }, { kind: 'color' }] },
        audios: [null, 'asset:x'],
      }),
      obj('c', 'button'),
      obj('d', 'button'),
      obj('e', 'button'),
      obj('f', 'button'),
      obj('g', 'audio'),
    );
    slide.triggers.push(
      trig({ event: 'click', source: 'c', action: 'playAudio', value: 'asset:x' }),
      trig({ event: 'click', source: 'd', action: 'showLayer', target: 'la' }),
      trig({ event: 'click', source: 'e', action: 'showLayer', target: 'lv' }),
      trig({ event: 'click', source: 'g', action: 'playAudio', target: 'g' }),
    );
    expect(mediaBadges(slide)).toEqual({
      a: 'audio',
      b: 'audio',
      c: 'audio',
      d: 'audio',
      e: 'video',
    });
  });
});

describe('vào slide', () => {
  it('layer phụ ẩn, đối tượng hidden ẩn, chạy trigger "vào slide"', () => {
    const { rt } = setup((s) => {
      s.layers.push(layer('l1'));
      s.vars = [{ name: 'score', type: 'number', value: 0 }];
      s.triggers.push(trig({ event: 'enterSlide', action: 'addVar', target: 'score', value: 2 }));
    });
    expect(rt.layers().map((l) => l.base)).toEqual([true]);
    expect(rt.run.vars.score).toBe(2);
  });
});

describe('mỗi sự kiện có một kiểm (SPEC §2.6)', () => {
  const base = (s: Slide) => {
    s.layers.push(layer('l1'));
    s.layers[0].objects.push(obj('btn', 'button', { text: 'Go' }), obj('aud', 'audio'));
    s.vars = [{ name: 'n', type: 'number', value: 0 }];
  };
  for (const ev of ['click', 'dblclick', 'hold'] as const) {
    it(`${ev} trên đối tượng`, () => {
      const { rt } = setup((s) => {
        base(s);
        s.triggers.push(trig({ event: ev, source: 'btn', action: 'showLayer', target: 'l1' }));
      });
      expect(rt.handles(ev, 'btn')).toBe(true);
      rt.interact(ev, 'btn');
      expect(rt.run.open).toEqual(['l1']);
    });
  }
  for (const ev of ['correct', 'wrong', 'complete', 'mediaEnd']) {
    it(`${ev} ở một nguồn`, () => {
      const { rt } = setup((s) => {
        base(s);
        s.triggers.push(
          trig({ event: ev, source: 'aud', action: 'addVar', target: 'n', value: 1 }),
        );
      });
      rt.fire(ev, 'btn');
      expect(rt.run.vars.n).toBe(0);
      rt.fire(ev, 'aud');
      expect(rt.run.vars.n).toBe(1);
    });
  }
  it('biến thay đổi', () => {
    const { rt } = setup((s) => {
      base(s);
      s.triggers.push(trig({ event: 'varChange', source: 'n', action: 'showLayer', target: 'l1' }));
    });
    rt.setVar('n', 0);
    expect(rt.run.open).toEqual([]);
    rt.setVar('n', 5);
    expect(rt.run.open).toEqual(['l1']);
  });
  it('vào slide và rời slide', () => {
    const { rt, log } = setup((s) => {
      base(s);
      s.triggers.push(trig({ event: 'leaveSlide', action: 'emit', value: 'activity.complete' }));
    });
    rt.goSlide('next');
    expect(log).toContain('emit:activity.complete');
    expect(rt.getState().slideId).toBe('s2');
  });
  it('nhấn phím (đúng phím mới chạy; không nêu phím thì phím nào cũng chạy)', () => {
    const { rt } = setup((s) => {
      base(s);
      s.triggers.push(
        trig({ event: 'key', source: 'Enter', action: 'addVar', target: 'n', value: 1 }),
        trig({ event: 'key', source: null, action: 'addVar', target: 'n', value: 10 }),
      );
    });
    rt.fire('key', 'a');
    expect(rt.run.vars.n).toBe(10);
    rt.fire('key', 'enter');
    expect(rt.run.vars.n).toBe(21);
  });
  it('vào Task, rời Task: trigger không nguồn khớp mọi Task', () => {
    const { rt } = setup((s) => {
      base(s);
      s.triggers.push(
        trig({ event: 'enterTask', action: 'addVar', target: 'n', value: 1 }),
        trig({ event: 'leaveTask', action: 'addVar', target: 'n', value: 5 }),
      );
    });
    rt.fire('enterTask', 'tk1');
    rt.fire('leaveTask', 'tk1');
    expect(rt.run.vars.n).toBe(6);
  });
});

describe('mỗi hành động có một kiểm (SPEC §2.6)', () => {
  const base = (s: Slide) => {
    s.layers.push(layer('l1'), layer('l2'));
    s.layers[0].objects.push(
      obj('btn', 'button', { text: 'Go' }),
      obj('box', 'text', { text: ['Một', 'Hai', 'Ba'], hidden: true }),
      obj('pic', 'image', {
        img: { items: [{ kind: 'color' }, { kind: 'color' }, { kind: 'color' }] },
      }),
      obj('aud', 'audio', { config: { src: 'asset:a1' } }),
    );
    s.layers[1].objects.push(obj('inner', 'button', { text: 'Đóng' }));
    s.vars = [
      { name: 'n', type: 'number', value: 0 },
      { name: 'on', type: 'bool', value: false },
      { name: 'name', type: 'text', value: '' },
    ];
  };
  const click = (t: Omit<Trigger, 'id' | 'event' | 'source'>, more: Trigger[] = []) => {
    const r = setup((s, c) => {
      base(s);
      c.library.a1 = { name: 'a.mp3', type: 'audio', src: 'data:audio/wav;base64,AA==' };
      s.triggers.push(trig({ event: 'click', source: 'btn', ...t }), ...more);
    });
    r.rt.interact('click', 'btn');
    return r;
  };

  it('hiện layer, ẩn layer, bật / tắt layer', () => {
    const { rt } = click({ action: 'showLayer', target: 'l1' }, [
      trig({ event: 'click', source: 'inner', action: 'hideLayer', target: null }),
      trig({ event: 'dblclick', source: 'btn', action: 'toggleLayer', target: 'l2' }),
    ]);
    expect(rt.run.open).toEqual(['l1']);
    rt.interact('click', 'inner'); // không nêu đích: ẩn layer chứa đối tượng
    expect(rt.run.open).toEqual([]);
    rt.interact('dblclick', 'btn');
    expect(rt.run.open).toEqual(['l2']);
    rt.interact('dblclick', 'btn');
    expect(rt.run.open).toEqual([]);
  });
  it('đổi trạng thái; đối tượng Disabled không nhận bấm', () => {
    const { rt } = click({ action: 'setState', target: 'pic', value: 'selected' }, [
      trig({
        event: 'dblclick',
        source: 'btn',
        action: 'setState',
        target: 'btn',
        value: 'disabled',
      }),
    ]);
    expect(rt.stateOf('pic')).toBe('selected');
    rt.interact('dblclick', 'btn');
    expect(rt.stateOf('btn')).toBe('disabled');
    rt.setVar('n', 0);
    rt.interact('click', 'btn');
    expect(rt.stateOf('pic')).toBe('selected');
  });
  it('hiện / ẩn đối tượng', () => {
    const { rt } = click({ action: 'showObj', target: 'box' }, [
      trig({ event: 'dblclick', source: 'btn', action: 'hideObj', target: 'box' }),
    ]);
    expect(rt.run.vis.box).toBe(true);
    rt.interact('dblclick', 'btn');
    expect(rt.run.vis.box).toBe(false);
  });
  it('chuyển tới slide (theo id và theo hướng)', () => {
    const a = click({ action: 'goSlide', target: 's2' });
    expect(a.rt.getState().slideId).toBe('s2');
    const b = click({ action: 'goSlide', target: null, value: 'next' });
    expect(b.rt.getState().slideId).toBe('s2');
    b.rt.goSlide('prev');
    expect(b.rt.getState().slideId).toBe('s1');
  });
  it('phát âm (tệp hoặc đối tượng Audio) và dừng âm', () => {
    const a = click({ action: 'playAudio', value: 'asset:a1' }, [
      trig({ event: 'dblclick', source: 'btn', action: 'stopAudio' }),
      trig({ event: 'hold', source: 'btn', action: 'playAudio', target: 'aud' }),
    ]);
    expect(a.log).toContain('play:asset:a1:null');
    a.rt.interact('hold', 'btn');
    expect(a.log).toContain('play:asset:a1:aud');
    const stops = a.log.filter((x) => x === 'stop').length;
    a.rt.interact('dblclick', 'btn');
    expect(a.log.filter((x) => x === 'stop').length).toBe(stops + 1);
  });
  it('mở link', () => {
    const { log } = click({ action: 'openLink', value: 'https://example.com' });
    expect(log).toContain('link:https://example.com');
  });
  it('hình / chữ kế tiếp; xem hết các hình thì phát "hoàn thành" một lần', () => {
    const { rt } = click({ action: 'nextImage', target: 'pic' }, [
      trig({ event: 'complete', source: 'pic', action: 'addVar', target: 'n', value: 1 }),
      trig({ event: 'dblclick', source: 'btn', action: 'nextImage', target: 'box' }),
    ]);
    expect(rt.run.shown.pic).toBe(1);
    expect(rt.run.vars.n).toBe(0);
    rt.interact('click', 'btn');
    expect(rt.run.shown.pic).toBe(2);
    expect(rt.run.vars.n).toBe(1);
    rt.interact('click', 'btn'); // quay vòng về hình đầu
    expect(rt.run.shown.pic).toBe(0);
    rt.interact('click', 'btn');
    expect(rt.run.vars.n).toBe(1);
    rt.interact('dblclick', 'btn');
    expect(rt.run.shown.box).toBe(1);
  });
  it('đổi hình / chữ theo thứ tự', () => {
    const { rt } = click({ action: 'setImage', target: 'box', value: 2 });
    expect(rt.run.shown.box).toBe(2);
  });
  it('phóng to ảnh toàn màn hình', () => {
    const { rt } = click({ action: 'zoomObj', target: 'pic' });
    expect(rt.getState().zoom).toBe('pic');
    rt.closeZoom();
    expect(rt.getState().zoom).toBeNull();
  });
  it('đặt biến, cộng biến, đảo biến', () => {
    const { rt } = click({ action: 'setVar', target: 'name', value: 'Lan' }, [
      trig({ event: 'click', source: 'btn', action: 'addVar', target: 'n', value: 2 }),
      trig({ event: 'click', source: 'btn', action: 'toggleVar', target: 'on' }),
    ]);
    expect(rt.run.vars).toEqual({ n: 2, on: true, name: 'Lan' });
    rt.interact('click', 'btn');
    expect(rt.run.vars).toEqual({ n: 4, on: false, name: 'Lan' });
  });
  it('phát hiệu ứng nhấn mạnh', () => {
    const { log } = click({ action: 'fx', target: 'pic', value: 'shake' }, [
      trig({ event: 'click', source: 'btn', action: 'fx', target: null, value: null }),
    ]);
    expect(log).toContain('fx:pic:shake');
    expect(log).toContain('fx:btn:theme');
  });
  it('phát sự kiện ra ngoài; celebrate bắn pháo giấy', () => {
    const { rt, log } = click({ action: 'emit', value: 'celebrate' }, [
      trig({ event: 'click', source: 'btn', action: 'emit', value: 'answer.correct' }),
    ]);
    expect(log).toEqual(expect.arrayContaining(['emit:celebrate', 'emit:answer.correct']));
    expect(rt.getState().celebrate).toBe(1);
  });
});

describe('biến và điều kiện', () => {
  it('cộng biến rồi điều kiện >= chạy đúng', () => {
    const { rt } = setup((s) => {
      s.layers.push(layer('win'));
      s.layers[0].objects.push(obj('btn', 'button'));
      s.vars = [{ name: 'score', type: 'number', value: 0 }];
      s.triggers.push(
        trig({ event: 'click', source: 'btn', action: 'addVar', target: 'score', value: 1 }),
        trig({
          event: 'varChange',
          source: 'score',
          action: 'showLayer',
          target: 'win',
          conds: [{ var: 'score', op: '>=', value: 3 }],
        }),
      );
    });
    rt.interact('click', 'btn');
    rt.interact('click', 'btn');
    expect(rt.run.open).toEqual([]);
    rt.interact('click', 'btn');
    expect(rt.run.vars.score).toBe(3);
    expect(rt.run.open).toEqual(['win']);
  });
  it('trigger tự gọi vòng không làm treo', () => {
    const { rt } = setup((s) => {
      s.vars = [{ name: 'n', type: 'number', value: 0 }];
      s.triggers.push(trig({ event: 'varChange', action: 'addVar', target: 'n', value: 1 }));
    });
    rt.setVar('n', 1);
    expect(Number(rt.run.vars.n)).toBeGreaterThan(1);
  });
});

describe('quay lại slide (onRevisit)', () => {
  const build = (mode: 'reset' | 'keep') => (s: Slide) => {
    s.settings = { ...s.settings, onRevisit: mode };
    s.layers.push(layer('l1'));
    s.layers[0].objects.push(obj('btn', 'button'));
    s.vars = [{ name: 'n', type: 'number', value: 0 }];
    s.triggers.push(
      trig({ event: 'click', source: 'btn', action: 'addVar', target: 'n', value: 1 }),
      trig({ event: 'click', source: 'btn', action: 'showLayer', target: 'l1' }),
    );
  };
  it('reset: đặt lại từ đầu', () => {
    const { rt } = setup(build('reset'));
    rt.interact('click', 'btn');
    rt.goSlide('next');
    rt.goSlide('prev');
    expect(rt.run.vars.n).toBe(0);
    expect(rt.run.open).toEqual([]);
  });
  it('keep: giữ nguyên trạng thái', () => {
    const { rt } = setup(build('keep'));
    rt.interact('click', 'btn');
    rt.goSlide('next');
    rt.goSlide('prev');
    expect(rt.run.vars.n).toBe(1);
    expect(rt.run.open).toEqual(['l1']);
  });
});

describe('layer lồng nhiều cấp', () => {
  it('đóng lùi từng cấp, layer bị che hiện lại', () => {
    const { rt } = setup((s) => {
      s.layers.push(layer('a'), layer('b'), layer('c'));
      for (const l of s.layers) l.props = { ...l.props, hideOthers: true };
    });
    rt.showLayer('a');
    rt.showLayer('b');
    rt.showLayer('c');
    const seen = () =>
      rt
        .layers()
        .map((l) => l.id)
        .slice(1);
    expect(seen()).toEqual(['c']);
    rt.closeLayer('c');
    expect(seen()).toEqual(['b']);
    rt.closeLayer('b');
    expect(seen()).toEqual(['a']);
    rt.closeLayer('a');
    expect(seen()).toEqual([]);
  });
});

describe('âm của đối tượng', () => {
  it('bấm đối tượng không phát âm riêng; bấm biểu tượng âm mới phát; Audio vẫn phát khi bấm', () => {
    const { rt, log } = setup((s) => {
      s.layers[0].objects.push(
        obj('t', 'text', { audios: ['asset:x'] }),
        obj('a', 'audio', { config: { src: 'asset:y' } }),
        obj('v', 'text', { audios: [{ tts: 'hello' }] }),
        obj('plain', 'text'),
      );
    });
    expect(rt.handles('click', 'plain')).toBe(false);
    // Đối tượng có âm nhưng không có trigger: bấm vào thân không làm gì.
    expect(rt.handles('click', 't')).toBe(false);
    rt.interact('click', 't');
    expect(log.filter((x) => x.startsWith('play:'))).toEqual([]);
    expect(rt.handles('click', 'a')).toBe(true);
    rt.interact('click', 'a');
    rt.badge('t');
    rt.badge('v');
    rt.badge('plain'); // không có âm: không phát
    expect(log.filter((x) => x.startsWith('play:'))).toEqual([
      'play:asset:y:a',
      'play:asset:x:t',
      'play:tts:hello:v',
    ]);
  });
  it('âm n đi với hình / nội dung n; ô trống hoặc thiếu thì không có âm (bản 5: bỏ âm dùng chung)', () => {
    const img = (audios: Obj['audios']) =>
      obj('i', 'image', {
        img: { items: [{ kind: 'color' }, { kind: 'color' }, { kind: 'color' }] },
        audios,
      });
    expect([0, 1, 2].map((i) => objAudio(img(['asset:a']), i))).toEqual(['asset:a', null, null]);
    expect([0, 1, 2].map((i) => objAudio(img(['asset:a', 'asset:b']), i))).toEqual([
      'asset:a',
      'asset:b',
      null,
    ]);
    expect([0, 1, 2].map((i) => objAudio(img(['asset:a', null, 'asset:c']), i))).toEqual([
      'asset:a',
      null,
      'asset:c',
    ]);
    expect(objAudio(img(undefined), 0)).toBeNull();
    const txt = obj('t', 'text', { text: ['một', 'hai'], audios: ['asset:a', { tts: 'two' }] });
    expect(objAudio(txt, 1)).toEqual({ tts: 'two' });
    // Audio / Video tự phát: không có âm kiểu này. Block không có âm (đợt dùng thử B1-04).
    expect(objAudio(obj('a', 'audio', { audios: ['asset:a'] }), 0)).toBeNull();
    expect(objAudio(obj('b', 'block', { audios: ['asset:a'] }), 0)).toBeNull();
  });
  it('biểu tượng âm phát âm của hình đang hiện; đối tượng Disabled thì không phát', () => {
    const { rt, log } = setup((s) => {
      s.layers[0].objects.push(
        obj('i', 'image', {
          img: { items: [{ kind: 'color' }, { kind: 'color' }] },
          audios: ['asset:a', 'asset:b'],
        }),
      );
      s.triggers.push(trig({ event: 'click', source: 'i', action: 'nextImage', target: 'i' }));
    });
    rt.badge('i');
    rt.interact('click', 'i'); // việc của hình: sang hình kế, không phát âm
    rt.badge('i');
    expect(log.filter((x) => x.startsWith('play:'))).toEqual(['play:asset:a:i', 'play:asset:b:i']);
  });
});

describe('pauseBase', () => {
  it('layer nền tạm dừng khi layer phụ đang thấy có pauseBase, chạy lại khi đóng', () => {
    const { rt } = setup((s) => {
      s.layers.push(
        layer('a', { props: { pauseBase: true } }),
        layer('b', { props: { pauseBase: false } }),
      );
    });
    expect(basePaused(rt.layers())).toBe(false);
    rt.showLayer('b');
    expect(basePaused(rt.layers())).toBe(false);
    rt.showLayer('a');
    expect(basePaused(rt.layers())).toBe(true);
    rt.closeLayer('a');
    expect(basePaused(rt.layers())).toBe(false);
  });
});

describe('quiz khi dạy (SPEC §5, mốc 6)', () => {
  const quizCard = (id: string, extra: Record<string, unknown> = {}): Obj =>
    obj(id, 'quizCard', {
      quiz: {
        form: 'choice',
        preset: 'choice-abcd',
        questions: [
          {
            id: 'q1',
            kind: 'one',
            prompt: 'Cat?',
            options: [
              { id: 'a', text: 'cat' },
              { id: 'b', text: 'dog' },
            ],
            answer: ['a'],
            points: 1,
          },
        ],
        tries: 2,
        passPct: 80,
        shuffle: false,
        feedback: { mode: 'bar', sound: true, confetti: true },
        ...extra,
      },
    } as Partial<Obj>);

  it('trả lời đúng: phát correct rồi complete cho trigger; có âm và pháo giấy', () => {
    const sounds: string[] = [];
    const { rt } = setup((slide) => {
      slide.vars = [{ name: 'score', type: 'number', value: 0 }];
      slide.layers[0].objects.push(quizCard('qz'));
      slide.layers.push(layer('ok'));
      slide.triggers.push(
        trig({ event: 'correct', source: 'qz', action: 'addVar', target: 'score', value: 1 }),
        trig({ event: 'complete', source: 'qz', action: 'showLayer', target: 'ok' }),
      );
    });
    // @ts-expect-error -- gắn thêm âm phản hồi vào host của kiểm
    rt.host.quizSound = (kind: string) => sounds.push(kind);
    rt.quizAct('qz', { t: 'set', q: 'q1', resp: ['a'] });
    rt.quizAct('qz', { t: 'submit', q: 'q1' });
    expect(rt.run.quiz.qz).toMatchObject({ complete: true, score: 1, passed: true });
    expect(rt.run.vars.score).toBe(1);
    expect(rt.run.open).toEqual(['ok']);
    expect(rt.getState().celebrate).toBe(1);
    expect(sounds).toEqual(['ok']);
  });
  it('trả lời sai: phát wrong; hết lượt thì complete nhưng không đạt', () => {
    const { rt } = setup((slide) => {
      slide.vars = [{ name: 'miss', type: 'number', value: 0 }];
      slide.layers[0].objects.push(quizCard('qz'));
      slide.triggers.push(
        trig({ event: 'wrong', source: 'qz', action: 'addVar', target: 'miss', value: 1 }),
      );
    });
    rt.quizAct('qz', { t: 'set', q: 'q1', resp: ['b'] });
    rt.quizAct('qz', { t: 'submit', q: 'q1' });
    expect(rt.run.vars.miss).toBe(1);
    expect(rt.run.quiz.qz.complete).toBe(false);
    rt.quizAct('qz', { t: 'submit', q: 'q1' });
    expect(rt.run.vars.miss).toBe(2);
    expect(rt.run.quiz.qz).toMatchObject({ complete: true, passed: false, score: 0 });
  });
  it('vào lại slide: reset thì quiz về đầu, keep thì giữ kết quả', () => {
    for (const mode of ['reset', 'keep'] as const) {
      const { rt } = setup((slide) => {
        slide.settings = { onRevisit: mode };
        slide.layers[0].objects.push(quizCard('qz'));
      });
      rt.quizAct('qz', { t: 'set', q: 'q1', resp: ['a'] });
      rt.quizAct('qz', { t: 'submit', q: 'q1' });
      rt.goSlide('next');
      rt.goSlide('prev');
      expect(rt.run.quiz.qz.complete).toBe(mode === 'keep');
    }
  });
  it('Quiz vùng bấm: bấm Hotspot là trả lời; đúng vùng thì correct', () => {
    const { rt } = setup((slide) => {
      slide.vars = [{ name: 'ok', type: 'bool', value: false }];
      slide.layers[0].objects.push(
        obj('h1', 'hotspot', { config: { shape: 'rect' } }),
        obj('h2', 'hotspot', { config: { shape: 'rect' } }),
        obj('hq', 'hotspotQuiz', {
          config: { zones: ['h1', 'h2'], correct: ['h2'], tries: 2, points: 1, prompt: 'Bấm' },
        }),
      );
      slide.triggers.push(
        trig({ event: 'correct', source: 'hq', action: 'setVar', target: 'ok', value: true }),
      );
    });
    expect(rt.handles('click', 'h1')).toBe(true);
    rt.interact('click', 'h1');
    expect(rt.run.quiz.hq.qs.q).toMatchObject({ tries: 1, done: false, last: 'no' });
    rt.interact('click', 'h2');
    expect(rt.run.quiz.hq).toMatchObject({ complete: true, passed: true });
    expect(rt.run.vars.ok).toBe(true);
    expect(rt.handles('click', 'h1')).toBe(false); // quiz xong: vùng thôi nhận bấm
  });
  it('Quiz Freedom: bấm đối tượng là chọn đáp án (sau trigger); bấm thành viên nhóm là chọn nhóm', () => {
    const { rt } = setup((slide) => {
      slide.vars = [{ name: 'n', type: 'number', value: 0 }];
      slide.layers[0].objects.push(
        obj('a', 'text'),
        obj('m1', 'text', { group: 'g1' }),
        obj('m2', 'text', { group: 'g1' }),
        obj('fd', 'freedom', {
          config: {
            submit: 'question',
            questions: [
              { id: 'q1', kind: 'pickOne', options: [{ obj: 'a' }, { group: 'g1' }], correct: [1] },
            ],
          },
        }),
      );
      slide.triggers.push(trig({ event: 'click', source: 'a', action: 'addVar', target: 'n' }));
    });
    expect(rt.handles('click', 'm2')).toBe(true);
    rt.interact('click', 'a');
    expect(rt.run.vars.n).toBe(1);
    expect(rt.run.quiz.fd.qs.q1.resp).toEqual(['a']);
    rt.interact('click', 'm2');
    expect(rt.run.quiz.fd.qs.q1.resp).toEqual(['g:g1']);
    rt.quizAct('fd', { t: 'submit', q: 'q1' });
    expect(rt.run.quiz.fd).toMatchObject({ complete: true, passed: true });
    expect(rt.handles('click', 'm1')).toBe(false); // câu xong: đáp án thôi nhận bấm
  });
  it('Quiz đối tượng Nhập chữ: gõ đúng thì complete', () => {
    const { rt } = setup((slide) => {
      slide.layers[0].objects.push(
        obj('te', 'textEntry', { config: { prompt: '🍎 = ?', answers: ['apple'], tries: 3 } }),
      );
    });
    rt.quizAct('te', { t: 'set', q: 'q', resp: ['Apple '] });
    rt.quizAct('te', { t: 'submit', q: 'q' });
    expect(rt.run.quiz.te).toMatchObject({ complete: true, passed: true });
  });
});

describe('layer phụ: mặc định và khi mở lại (bản 0.6.9)', () => {
  it('layer mới không che layer mở trước (hideOthers tắt sẵn)', () => {
    const { rt } = setup((slide) => {
      slide.layers.push(layer('a'), layer('b'));
    });
    rt.showLayer('a');
    rt.showLayer('b');
    expect(rt.layers().map((l) => l.id)).toEqual([rt.slide.layers[0].id, 'a', 'b']);
  });
  it('"Khi mở lại: Đặt lại" đưa đối tượng của layer về đầu; mặc định thì giữ nguyên', () => {
    const { rt } = setup((slide) => {
      slide.layers.push(
        layer('keep', { objects: [obj('k1', 'text')] }),
        layer('reset', { objects: [obj('r1', 'text')], media: { onRevisit: 'reset' } }),
      );
      slide.triggers.push(
        trig({ event: 'click', source: 'k1', action: 'hideObj', target: 'k1' }),
        trig({ event: 'click', source: 'r1', action: 'hideObj', target: 'r1' }),
      );
    });
    for (const [l, o] of [
      ['keep', 'k1'],
      ['reset', 'r1'],
    ]) {
      rt.showLayer(l);
      rt.interact('click', o);
      rt.closeLayer(l);
      rt.showLayer(l);
    }
    expect(rt.run.vis.k1).toBe(false);
    expect(rt.run.vis.r1).toBeUndefined();
  });
  it('đổi sang hình khác thì báo dừng âm của đối tượng đó', () => {
    const stopped: string[] = [];
    const { rt } = setup((slide) => {
      slide.layers[0].objects.push(
        obj('pic', 'image', { img: { items: [{ kind: 'color' }, { kind: 'color' }] } }),
      );
    });
    // @ts-expect-error -- gắn thêm hàm dừng âm vào host của kiểm
    rt.host.stopAudioOf = (id: string) => stopped.push(id);
    rt.setShown('pic', 1);
    rt.setShown('pic', 1);
    expect(stopped).toEqual(['pic']);
  });
});

describe('Layer Bài học và Task khi dạy (SPEC §6.11, mốc 7)', () => {
  const quizCard = (id: string): Obj =>
    obj(id, 'quizCard', {
      quiz: {
        form: 'choice',
        preset: 'choice-abcd',
        exam: false,
        questions: [
          {
            id: 'q1',
            kind: 'one',
            prompt: 'Cat?',
            options: [
              { id: 'a', text: 'cat' },
              { id: 'b', text: 'dog' },
            ],
            answer: ['a'],
            points: 1,
          },
        ],
        tries: 2,
        shuffle: false,
        feedback: { mode: 'bar', sound: false, confetti: false },
      },
    } as Partial<Obj>);
  /**
   * Bài học `les` có 3 Task `tk1`–`tk3` (và `tk0` ẩn đứng đầu nếu `hidden`). `tk1` có nút `hint` mở
   * layer phụ `sub` (có hình `subpic`), hình `pic`, video `vid`; `tk2` có quiz `qz`, đặt `revisit`.
   */
  function lesson(
    s: Slide,
    c: Course,
    opt: { revisit1?: 'keep' | 'reset'; hidden?: boolean } = {},
  ) {
    const les = { ...newLesson(c.frame), id: 'les' };
    const task = (id: string, objs: Obj[] = []): Layer => {
      const t = { ...newTask(les, c.frame, id), id };
      const root = t.objects[0];
      t.objects.push(...objs.map((o, i) => ({ ...o, parent: root.id, order: i + 1 })));
      return t;
    };
    const pics: Obj['img'] = { items: [{ kind: 'color' }, { kind: 'color' }] };
    const tk1 = task('tk1', [
      obj('hint', 'button'),
      obj('pic', 'image', { img: pics }),
      obj('vid', 'video', { config: { src: 'asset:v' } }),
    ]);
    if (opt.revisit1) tk1.media = { onRevisit: opt.revisit1 };
    const tk2 = task('tk2', [quizCard('qz')]);
    tk2.task = { ...tk2.task, showAnswer: true };
    const tk3 = task('tk3');
    const sub = layer('sub', { owner: 'hint', objects: [obj('subpic', 'image', { img: pics })] });
    s.layers[0].objects.push(obj('go3', 'button'), obj('start', 'button'));
    s.layers.push(les);
    if (opt.hidden) {
      const tk0 = task('tk0');
      tk0.task = { ...tk0.task, hidden: true };
      s.layers.push(tk0);
    }
    s.layers.push(tk1, tk2, tk3, sub);
    s.vars = [{ name: 'log', type: 'text', value: '' }];
    s.triggers.push(
      trig({ event: 'click', source: 'go3', action: 'openTask', target: 'tk3' }),
      trig({ event: 'click', source: 'start', action: 'showLayer', target: 'les' }),
      trig({ event: 'click', source: 'hint', action: 'showLayer', target: 'sub' }),
    );
  }
  const ids = (rt: Runtime) => rt.layers().map((l) => l.id);

  it('1. mở Task 3 bằng trigger khi bài học đóng: bài học mở, vào Task 3', () => {
    const { rt } = setup((s, c) => lesson(s, c));
    expect(ids(rt)).toHaveLength(1);
    rt.interact('click', 'go3');
    expect(rt.run.open).toEqual(['les']);
    expect(rt.run.cur).toEqual({ les: 'tk3' });
    expect(ids(rt).slice(1)).toEqual(['les', 'tk3']);
    expect(rt.curTask()?.id).toBe('tk3');
  });

  it('2. mở Task 1 rồi Task 2: chỉ Task 2 hiện, không chồng', () => {
    const { rt } = setup((s, c) => lesson(s, c));
    rt.interact('click', 'start');
    expect(ids(rt).slice(1)).toEqual(['les', 'tk1']);
    rt.showLayer('tk2');
    expect(ids(rt).slice(1)).toEqual(['les', 'tk2']);
    expect(rt.run.open).toEqual(['les']);
    // Hàm thuần: Task hiện hành đứng ngay sau layer bài học, dưới layer phụ mở sau.
    expect(visibleLayers(rt.slide, ['les', 'sub'], { les: 'tk1' }).map((l) => l.id)).toEqual([
      'les',
      'tk1',
      'sub',
    ]);
    expect(visibleLayers(rt.slide, ['les'], {}).map((l) => l.id)).toEqual(['les']);
  });

  it('ẩn layer / đảo hiện ẩn tới Task không làm gì', () => {
    const { rt } = setup((s, c) => {
      lesson(s, c);
      s.triggers.push(
        trig({ event: 'key', source: 'h', action: 'hideLayer', target: 'tk1' }),
        trig({ event: 'key', source: 't', action: 'toggleLayer', target: 'tk2' }),
        trig({ event: 'key', source: 'o', action: 'openTask', target: 'sub' }),
      );
    });
    rt.interact('click', 'start');
    rt.fire('key', 'h');
    rt.fire('key', 't');
    rt.fire('key', 'o');
    expect(ids(rt).slice(1)).toEqual(['les', 'tk1']);
  });

  it('3. đổi Task khi layer phụ và khung nổi đang mở: cả hai đóng, không tự mở lại', () => {
    const { rt, log } = setup((s, c) => lesson(s, c, { revisit1: 'keep' }));
    rt.interact('click', 'start');
    rt.interact('click', 'hint');
    rt.interact('click', 'vid');
    expect(ids(rt).slice(1)).toEqual(['les', 'tk1', 'sub']);
    expect(rt.getState().quick).toBe('vid');
    const gen = rt.getState().floatGen;
    log.length = 0;
    rt.showLayer('tk2');
    expect(ids(rt).slice(1)).toEqual(['les', 'tk2']);
    expect(rt.getState().quick).toBeNull();
    expect(rt.getState().floatGen).toBe(gen + 1);
    expect(log).toContain('stop');
    rt.showLayer('tk1');
    expect(ids(rt).slice(1)).toEqual(['les', 'tk1']);
    expect(rt.getState().quick).toBeNull();
  });

  it('4. ✕ (đóng bài học) khi khung nổi mở: về layer nền, khung nổi và layer phụ đóng', () => {
    const { rt } = setup((s, c) => {
      lesson(s, c);
      s.triggers.push(
        trig({ event: 'click', source: 'pic', action: 'zoomObj', target: 'pic' }),
        trig({ event: 'leaveTask', source: 'tk1', action: 'setVar', target: 'log', value: 'rời' }),
      );
    });
    rt.interact('click', 'start');
    rt.interact('click', 'hint');
    rt.interact('click', 'pic');
    expect(rt.getState().zoom).toBe('pic');
    rt.closeLayer('les');
    expect(ids(rt)).toHaveLength(1);
    expect(rt.run.open).toEqual([]);
    expect(rt.run.cur).toEqual({});
    expect(rt.getState().zoom).toBeNull();
    expect(rt.run.vars.log).toBe('rời');
    expect(rt.curTask()).toBeNull();
  });

  it('5. quay về Task: reset thì về đầu (cả layer phụ), keep thì giữ; khung nổi vẫn đóng', () => {
    for (const mode of ['reset', 'keep'] as const) {
      const { rt } = setup((s, c) => lesson(s, c, { revisit1: mode }));
      rt.interact('click', 'start');
      rt.setShown('pic', 1);
      rt.interact('click', 'hint');
      rt.setShown('subpic', 1);
      rt.showLayer('tk2');
      rt.showLayer('tk1');
      expect(rt.run.shown.pic ?? 0).toBe(mode === 'keep' ? 1 : 0);
      expect(rt.run.shown.subpic ?? 0).toBe(mode === 'keep' ? 1 : 0);
      expect(ids(rt).slice(1)).toEqual(['les', 'tk1']);
    }
    // Mặc định của Task (chưa đặt) là Đặt lại; bài làm của quiz cũng về đầu.
    const { rt } = setup((s, c) => lesson(s, c));
    rt.interact('click', 'start');
    rt.showLayer('tk2');
    rt.quizAct('qz', { t: 'set', q: 'q1', resp: ['a'] });
    rt.quizAct('qz', { t: 'submit', q: 'q1' });
    expect(rt.run.quiz.qz.complete).toBe(true);
    rt.showLayer('tk3');
    rt.showLayer('tk2');
    expect(rt.run.quiz.qz.complete).toBe(false);
  });

  it('6. enterTask / leaveTask đúng nguồn và đúng thứ tự', () => {
    const { rt } = setup((s, c) => {
      lesson(s, c);
      s.vars = [
        { name: 'log', type: 'text', value: '' },
        { name: 'any', type: 'number', value: 0 },
        { name: 'in2', type: 'number', value: 0 },
        { name: 'out1', type: 'number', value: 0 },
        { name: 'order', type: 'number', value: 0 },
      ];
      s.triggers.push(
        trig({ event: 'enterTask', action: 'addVar', target: 'any', value: 1 }),
        trig({ event: 'enterTask', source: 'tk2', action: 'addVar', target: 'in2', value: 1 }),
        trig({ event: 'leaveTask', source: 'tk1', action: 'addVar', target: 'out1', value: 1 }),
        // Rời Task 1 đặt 5, vào Task 2 nhân đôi bằng cách cộng chính nó: 10 nếu rời chạy trước.
        trig({ event: 'leaveTask', source: 'tk1', action: 'setVar', target: 'order', value: 5 }),
        trig({ event: 'enterTask', source: 'tk2', action: 'addVar', target: 'order', value: 5 }),
        trig({ event: 'leaveTask', source: 'tk1', action: 'setVar', target: 'log', value: 'x' }),
      );
    });
    rt.interact('click', 'start');
    expect(rt.run.vars).toMatchObject({ any: 1, in2: 0, out1: 0 });
    rt.showLayer('tk2');
    expect(rt.run.vars).toMatchObject({ any: 2, in2: 1, out1: 1, order: 10 });
    rt.showLayer('tk2'); // đang ở Task 2: không phát lại
    expect(rt.run.vars).toMatchObject({ any: 2, in2: 1 });
    rt.showLayer('tk3');
    expect(rt.run.vars).toMatchObject({ any: 3, in2: 1, out1: 1 });
  });

  it('7. Hiện đáp án và Làm lại; mở lại bài học vào Task 1, bỏ qua Task ẩn', () => {
    const { rt } = setup((s, c) => lesson(s, c, { hidden: true }));
    rt.interact('click', 'start');
    expect(rt.curTask()?.id).toBe('tk1'); // tk0 ẩn bị bỏ qua
    expect(rt.taskCommands().map((x) => x.id)).toEqual(['retry']);
    rt.showLayer('tk2');
    expect(rt.taskCommands().map((x) => x.id)).toEqual(['showAnswer', 'retry']);
    expect(rt.quizReveal()).toEqual({});
    rt.runTaskCommand('showAnswer');
    expect(rt.quizReveal()).toEqual({ qz: true });
    expect(rt.taskCommands()[0].active?.(rt, rt.curTask()!)).toBe(true);
    rt.quizAct('qz', { t: 'set', q: 'q1', resp: ['a'] });
    rt.quizAct('qz', { t: 'submit', q: 'q1' });
    expect(rt.run.quiz.qz.complete).toBe(true);
    rt.runTaskCommand('retry');
    expect(rt.run.quiz.qz.complete).toBe(false);
    expect(rt.quizReveal()).toEqual({});
    // Lệnh không có ở Task thì bỏ qua.
    rt.showLayer('tk3');
    rt.runTaskCommand('showAnswer');
    expect(rt.quizReveal()).toEqual({});
    // Đóng rồi mở lại bài học: vào Task 1.
    rt.closeLayer('les');
    rt.interact('click', 'start');
    expect(ids(rt).slice(1)).toEqual(['les', 'tk1']);
    // Task ẩn vẫn mở được bằng trigger.
    rt.showLayer('tk0');
    expect(rt.curTask()?.id).toBe('tk0');
  });
  it('8. layer phụ của Task là khung nổi: không che bài học dù bật "Ẩn layer khác"; Esc đóng cái trên cùng', () => {
    const { rt } = setup((s, c) => {
      lesson(s, c);
      const sub = s.layers.find((l) => l.id === 'sub')!;
      sub.props = { ...sub.props, hideOthers: true };
    });
    rt.interact('click', 'start');
    rt.interact('click', 'hint');
    expect(ids(rt).slice(1)).toEqual(['les', 'tk1', 'sub']);
    expect(rt.taskFloats().map((l) => l.id)).toEqual(['sub']);
    expect(rt.hostLesson('subpic')?.id).toBe('les');
    expect(rt.hostLesson('pic')?.id).toBe('les');
    expect(rt.hostLesson('start')).toBeNull();
    expect(rt.closeTopFloat()).toBe(true);
    expect(ids(rt).slice(1)).toEqual(['les', 'tk1']);
    expect(rt.closeTopFloat()).toBe(false);
  });

  it('9. Focus: bật sẵn theo Khung chung, bật / tắt, đóng bài học thì bỏ', () => {
    const { rt } = setup((s, c) => {
      lesson(s, c);
      const les = s.layers.find((l) => l.id === 'les')!;
      les.lesson = { ...les.lesson!, shell: { focus: { default: true, dim: 0.6 } } };
    });
    expect(rt.curLesson()).toBeNull();
    rt.setFocus('les', true);
    expect(rt.focusOn('les')).toBe(false);
    rt.interact('click', 'start');
    expect(rt.curLesson()?.id).toBe('les');
    expect(rt.focusOn('les')).toBe(true);
    rt.setFocus('les', false);
    expect(rt.focusOn('les')).toBe(false);
    rt.showLayer('tk2');
    expect(rt.focusOn('les')).toBe(false);
    rt.setFocus('les', true);
    rt.closeLayer('les');
    expect(rt.run.focus).toEqual({});
    rt.interact('click', 'start');
    expect(rt.focusOn('les')).toBe(true);
  });

  it('10. Task thông tin: hiện thì đóng khung nổi, Task vẫn là Task hiện hành; đổi Task hoặc đóng bài học thì rời', () => {
    const { rt } = setup((s, c) => lesson(s, c));
    rt.interact('click', 'start');
    rt.interact('click', 'hint');
    rt.interact('click', 'vid');
    const gen = rt.getState().floatGen;
    rt.setInfo('les', 'plan');
    expect(rt.infoOf('les')).toBe('plan');
    expect(rt.curTask()?.id).toBe('tk1');
    expect(ids(rt).slice(1)).toEqual(['les', 'tk1']);
    expect(rt.getState().quick).toBeNull();
    expect(rt.getState().floatGen).toBe(gen + 1);
    rt.setInfo('les', null);
    expect(rt.infoOf('les')).toBeNull();
    rt.setInfo('les', 'plan');
    rt.showLayer('tk2');
    expect(rt.infoOf('les')).toBeNull();
    rt.setInfo('les', 'note');
    rt.closeLayer('les');
    expect(rt.run.info).toEqual({});
  });

  it('11. Alt + ↑ / ↓: Task trước / sau, bỏ Task ẩn, không quay vòng', () => {
    const { rt } = setup((s, c) => lesson(s, c, { hidden: true }));
    rt.stepTask(1);
    expect(rt.curTask()).toBeNull();
    rt.interact('click', 'start');
    expect(rt.curTask()?.id).toBe('tk1');
    rt.stepTask(-1);
    expect(rt.curTask()?.id).toBe('tk1');
    rt.stepTask(1);
    expect(rt.curTask()?.id).toBe('tk2');
    rt.stepTask(1);
    rt.stepTask(1);
    expect(rt.curTask()?.id).toBe('tk3');
    rt.showLayer('tk0');
    expect(rt.curTask()?.id).toBe('tk0');
    rt.stepTask(1);
    expect(rt.curTask()?.id).toBe('tk1');
  });
});
