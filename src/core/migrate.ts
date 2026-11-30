// Chuyển dữ liệu course bản cũ lên bản định dạng hiện tại (CLAUDE.md: đổi cấu trúc thì viết hàm chuyển).
import { dedupeLibrary } from './assetHash';
import { FORMAT_VERSION } from './types';

type Raw = Record<string, unknown>;

/**
 * Bản 1 → 2 (12/11/2026): `sizing` thêm `wPct`, `hPct`, `grow`, `minH`, `maxH`; đối tượng thêm `groupName`,
 * `trashLayer`; `templates` có cấu trúc { id, name, kind, objects }. Dữ liệu bản 1 vẫn hợp lệ ở bản 2
 * nên chỉ cần nâng số bản; mẫu thiếu trường bắt buộc (bản 1 không ràng buộc) thì bỏ.
 */
function v1to2(data: Raw): Raw {
  const templates = Array.isArray(data.templates)
    ? data.templates.filter(
        (t) => t && typeof t === 'object' && 'id' in t && 'name' in t && 'kind' in t,
      )
    : data.templates;
  return { ...data, ...(templates !== undefined ? { templates } : {}), formatVersion: 2 };
}

const hasAudio = (v: unknown) =>
  typeof v === 'string' ? v !== '' : !!v && typeof v === 'object' && !Array.isArray(v);

/** Gom `audio` của đối tượng và `img.items[i].audio` thành danh sách `audios` (bản 3). */
export function audiosFromV2(o: Raw): Raw {
  const img = o.img as { items?: unknown } | undefined;
  const items = (Array.isArray(img?.items) ? img.items : []) as Raw[];
  const own = hasAudio(o.audio) ? o.audio : null;
  const perItem = items.map((it) => (it && hasAudio(it.audio) ? it.audio : null));
  // Bản 2: hình không có âm riêng thì phát âm của đối tượng, nên điền âm đó vào ô trống.
  let audios: unknown[] = perItem.some(Boolean) ? perItem.map((a) => a ?? own) : own ? [own] : [];
  while (audios.length && audios[audios.length - 1] == null) audios = audios.slice(0, -1);
  const next: Raw = { ...o };
  delete next.audio;
  if (items.some((it) => it && typeof it === 'object' && 'audio' in it))
    next.img = {
      ...img,
      items: items.map((it) => {
        const copy = { ...it };
        delete copy.audio;
        return copy;
      }),
    };
  if (audios.length) next.audios = audios;
  return next;
}

/**
 * Bản 2 → 3 (12/11/2026): âm của đối tượng lưu thành danh sách `audios` (âm n đi với hình / nội dung n,
 * một âm thì dùng chung), thay cho `audio` của đối tượng và `img.items[i].audio`.
 */
function v2to3(data: Raw): Raw {
  const objs = (list: unknown) =>
    Array.isArray(list)
      ? list.map((o) => (o && typeof o === 'object' ? audiosFromV2(o as Raw) : o))
      : list;
  const scenes = Array.isArray(data.scenes)
    ? (data.scenes as Raw[]).map((sc) => ({
        ...sc,
        slides: Array.isArray(sc?.slides)
          ? (sc.slides as Raw[]).map((sl) => ({
              ...sl,
              layers: Array.isArray(sl?.layers)
                ? (sl.layers as Raw[]).map((l) => ({ ...l, objects: objs(l?.objects) }))
                : sl?.layers,
              ...(sl && 'trash' in sl ? { trash: objs(sl.trash) } : {}),
            }))
          : sc?.slides,
      }))
    : data.scenes;
  const templates = Array.isArray(data.templates)
    ? (data.templates as Raw[]).map((t) =>
        t && 'objects' in t ? { ...t, objects: objs(t.objects) } : t,
      )
    : data.templates;
  return {
    ...data,
    scenes,
    ...(templates !== undefined ? { templates } : {}),
    formatVersion: 3,
  };
}

// ---------- Bản 3 → 4: Layer Bài học và Task theo kiến trúc H (SPEC §2.1, §6) ----------

const isRaw = (v: unknown): v is Raw => !!v && typeof v === 'object' && !Array.isArray(v);
const raws = (v: unknown): Raw[] => (Array.isArray(v) ? v.filter(isRaw) : []);
const str = (v: unknown): string => (typeof v === 'string' ? v : '');
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const escAttr = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;');

/** Bỏ khóa `task` của đối tượng (bản 4 không còn: đối tượng của Task nằm trong layer Task). */
function dropTaskKey(list: unknown): unknown {
  if (!Array.isArray(list) || !list.some((o) => isRaw(o) && 'task' in o)) return list;
  return list.map((o) => {
    if (!isRaw(o) || !('task' in o)) return o;
    const copy = { ...o };
    delete copy.task;
    return copy;
  });
}

/**
 * Nội dung ghi chú bản 3 → nội dung kiểu blog như Note (src/lecture/doc.ts). Đã là thẻ khối thì giữ;
 * chữ thường thì đọc theo dòng: `#` / `##` thành tiêu đề (lùi một cấp vì tên ghi chú là H1), `- ` thành
 * danh sách, `!image(…)` / `!audio(…)` / `!video(…)` thành khối media, dòng khác thành đoạn.
 */
export function noteBodyToDoc(body: string): string {
  if (/<(h1|h2|h3|p|ul|ol|figure)[\s>]/.test(body)) return body;
  let out = '';
  let items: string[] = [];
  const flush = () => {
    if (items.length) out += `<ul>${items.map((i) => `<li>${i}</li>`).join('')}</ul>`;
    items = [];
  };
  for (const raw of body.split('\n')) {
    const line = raw.trim();
    const li = /^[-*]\s+(.*)$/.exec(line);
    if (li) {
      items.push(esc(li[1]));
      continue;
    }
    flush();
    if (!line) continue;
    const head = /^(#{1,6})\s+(.*)$/.exec(line);
    const fig = /^!(image|audio|video)\(([^|)]*)(?:\|[^)]*)?\)$/.exec(line);
    if (head)
      out += `<${head[1].length === 1 ? 'h2' : 'h3'}>${esc(head[2])}</${head[1].length === 1 ? 'h2' : 'h3'}>`;
    else if (fig)
      out += `<figure data-kind="${fig[1]}" data-src="${escAttr(fig[2].trim())}"></figure>`;
    else out += `<p>${esc(line)}</p>`;
  }
  flush();
  return out;
}

/** `lesson.notes` và `teacher.say / note` của các Task bản 3 gộp thành Lesson plan (`lesson.plan`). */
function planFromV3(lesson: Raw, tasks: Raw[]): string {
  let out = '';
  for (const n of raws(lesson.notes))
    out += `<h1>${esc(str(n.name) || 'Ghi chú')}</h1>${noteBodyToDoc(str(n.body))}`;
  tasks.forEach((t, i) => {
    const teacher = isRaw(t.teacher) ? t.teacher : {};
    const parts = [str(teacher.say), str(teacher.note)].filter((x) => x.trim());
    if (!parts.length) return;
    out += `<h1>Task ${i + 1} · ${esc(str(t.name))}</h1>`;
    for (const part of parts)
      for (const line of part.split('\n')) if (line.trim()) out += `<p>${esc(line.trim())}</p>`;
  });
  return out;
}

type Frame = { w: number; h: number };
type RawBox = { x: number; y: number; w: number; h: number };

/** Một layer bài học bản 3 → layer bài học bản 4 và các layer Task con (đặt ngay sau, theo thứ tự). */
function lessonV3to4(
  layer: Raw,
  slide: Raw,
  frame: Frame,
  uniq: (base: string) => string,
  claim: (id: string) => boolean,
): { layers: Raw[]; triggers: Raw[]; renamed: Map<string, string> } {
  const lesson = layer.lesson as Raw;
  const tasks = raws(lesson.tasks);
  const b = isRaw(layer.box) ? layer.box : null;
  const box: RawBox = b
    ? {
        x: Number(b.x) || 0,
        y: Number(b.y) || 0,
        w: Number(b.w) || frame.w,
        h: Number(b.h) || frame.h,
      }
    : { x: 0, y: 0, w: frame.w, h: frame.h };
  const objs = raws(layer.objects);
  const byId = new Map(objs.map((o) => [str(o.id), o]));
  const taskIds = new Set(tasks.map((t) => str(t.id)).filter(Boolean));
  // Task của một đối tượng = Task của tổ tiên ngoài cùng (cả cây con đi cùng nhau).
  const taskOf = (o: Raw): string | null => {
    let cur = o;
    for (let guard = 0; guard < 64; guard++) {
      const parent = cur.parent ? byId.get(str(cur.parent)) : undefined;
      if (!parent) break;
      cur = parent;
    }
    const t = str(cur.task);
    return taskIds.has(t) ? t : null;
  };
  const strip = (o: Raw): Raw => {
    const copy = { ...o };
    delete copy.task;
    return copy;
  };
  const u = Math.min(frame.w, frame.h) / 1080;
  const slideLayerIds = new Set(raws(slide.layers).map((l) => str(l.id)));
  const outLayers: Raw[] = [];
  const outTriggers: Raw[] = [];
  const renamed = new Map<string, string>();

  tasks.forEach((t, i) => {
    const tid = str(t.id);
    // Giữ id Task làm id layer để trigger "vào / rời / mở Task" bản 3 vẫn trỏ đúng; trùng thì đặt id mới.
    const layerId = tid && claim(tid) ? tid : uniq(`ly_${tid || 'task'}`);
    if (tid && layerId !== tid) renamed.set(tid, layerId);
    const mine = objs.filter((o) => taskOf(o) === tid).map(strip);
    const ids = new Set(mine.map((o) => str(o.id)));
    const tops = mine.filter((o) => !o.parent || !ids.has(str(o.parent)));
    const wanted = isRaw(t.layout) ? str(t.layout.root) : '';
    const found =
      tops.find((o) => o.id === wanted && o.type === 'block') ??
      tops.find((o) => o.type === 'block');
    // Block gốc: khóa vị trí, phủ đúng khung nội dung của bài học (SPEC §6.5).
    const root: Raw = found
      ? { ...found, x: box.x, y: box.y, w: box.w, h: box.h, locked: true }
      : {
          id: uniq(`${layerId}_root`),
          type: 'block',
          name: 'Block gốc',
          ...box,
          rot: 0,
          hidden: false,
          locked: true,
          group: null,
          clip: false,
          layout: {
            mode: 'flex',
            dir: 'column',
            wrap: false,
            gap: 'token:space.md',
            padding: 'token:space.md',
            justify: 'start',
            align: 'stretch',
          },
        };
    delete root.parent;
    delete root.order;
    delete root.free;
    let order = Math.max(
      -1,
      ...mine.filter((o) => o.parent === root.id).map((o) => Number(o.order) || 0),
    );
    // Đối tượng đặt thẳng trên layer (ngoài Block gốc) vào Block gốc ở dạng tự do, giữ vị trí.
    const rest = mine
      .filter((o) => o !== found)
      .map((o) => {
        if (!tops.includes(o)) return o;
        const stray: Raw = {
          ...o,
          parent: root.id,
          free: true,
          order: ++order,
          x: Math.round((Number(o.x) || 0) - box.x),
          y: Math.round((Number(o.y) || 0) - box.y),
        };
        delete stray.sizing;
        return stray;
      });
    const objects = [root, ...rest];
    // Task Quiz bản 3 (liên kết Quiz Card ngoài) → Task thường có một Nút mở layer chứa Quiz Card đó.
    const target = t.kind === 'quiz' && isRaw(t.quiz) ? str(t.quiz.target) : '';
    if (target && slideLayerIds.has(target)) {
      const btn = uniq(`${layerId}_open`);
      objects.push({
        id: btn,
        type: 'button',
        name: 'Mở quiz',
        x: 0,
        y: 0,
        w: Math.round(360 * u),
        h: Math.round(110 * u),
        rot: 0,
        hidden: false,
        locked: false,
        group: null,
        parent: root.id,
        order: ++order,
        text: 'Mở quiz',
      });
      outTriggers.push({
        id: uniq(`t_${layerId}_open`),
        event: 'click',
        source: btn,
        action: 'showLayer',
        target,
        conds: [],
      });
    }
    const grade = isRaw(t.grade) ? t.grade : {};
    const look = isRaw(t.look) ? t.look : {};
    const color = (v: unknown) => (typeof v === 'string' && v ? v : null);
    outLayers.push({
      id: layerId,
      name: str(t.name) || `Task ${i + 1}`,
      base: false,
      kind: 'task',
      parent: layer.id,
      media: { onRevisit: 'reset' },
      objects,
      task: {
        showAnswer: grade.showAnswer === true,
        look: { bg: color(look.bg), border: color(look.border) },
        hidden: t.hidden === true,
      },
    });
  });

  // Đối tượng chung (không thuộc Task nào) giữ trong layer bài học; mốc 7 không vẽ.
  const shared = objs.filter((o) => taskOf(o) === null).map(strip);
  const props = isRaw(layer.props) ? { ...layer.props } : undefined;
  if (props) delete props.closeButton; // nút ✕ của bài học luôn có
  const plan = planFromV3(lesson, tasks);
  const next: Raw = {
    ...layer,
    ...(props ? { props } : {}),
    box,
    objects: shared,
    lesson: {
      title: str(lesson.title),
      ...(typeof lesson.label === 'string' ? { label: lesson.label } : {}),
      ...(plan ? { plan } : {}),
    },
  };
  return { layers: [next, ...outLayers], triggers: outTriggers, renamed };
}

/**
 * Bản 3 → 4 (15/11/2026, mốc 7): Task là layer con của Layer Bài học (`kind: "task"`, `parent`), không
 * còn là bản ghi trong `lesson.tasks`; đối tượng bỏ khóa `task`. Mỗi `lesson.tasks[i]` thành một layer
 * Task đặt ngay sau layer bài học: `name`, `hidden`, `look` giữ, `grade.showAnswer` → `task.showAnswer`,
 * `media.onRevisit` = `reset`; bỏ `grade.mode`, `tries`, `layout`, `startTask`, `menu`. `lesson.notes`
 * và `teacher.say / note` gộp thành `lesson.plan`. Task Quiz (liên kết Quiz Card ngoài) thành Task
 * thường có một Nút mở layer đó. Đối tượng chung giữ trong layer bài học. `owner` trỏ tới đối tượng
 * không còn thì gỡ (bản 4 kiểm luật này). Dữ liệu không có `lesson.tasks` thì chỉ nâng số bản.
 */
function v3to4(data: Raw): Raw {
  const frame: Frame = isRaw(data.frame)
    ? { w: Number(data.frame.w) || 1920, h: Number(data.frame.h) || 1080 }
    : { w: 1920, h: 1080 };
  // Mọi id đang dùng trong course, để id mới (layer Task, Block gốc, Nút, trigger) không trùng.
  const taken = new Set<string>();
  for (const sc of raws(data.scenes)) {
    taken.add(str(sc.id));
    for (const sl of raws(sc.slides)) {
      taken.add(str(sl.id));
      for (const t of raws(sl.triggers)) taken.add(str(t.id));
      for (const l of raws(sl.layers)) {
        taken.add(str(l.id));
        for (const o of raws(l.objects)) taken.add(str(o.id));
      }
    }
  }
  const claim = (id: string) => {
    if (taken.has(id)) return false;
    taken.add(id);
    return true;
  };
  const uniq = (base: string) => {
    let id = base;
    for (let n = 2; !claim(id); n++) id = `${base}_${n}`;
    return id;
  };

  const slideV3to4 = (sl: Raw): Raw => {
    if (!Array.isArray(sl.layers)) return sl;
    const layers: unknown[] = [];
    const added: Raw[] = [];
    const renamed = new Map<string, string>();
    for (const l of sl.layers as unknown[]) {
      if (!isRaw(l)) {
        layers.push(l);
        continue;
      }
      if (l.kind === 'lesson' && isRaw(l.lesson) && Array.isArray(l.lesson.tasks)) {
        const r = lessonV3to4(l, sl, frame, uniq, claim);
        layers.push(...r.layers);
        added.push(...r.triggers);
        r.renamed.forEach((v, k) => renamed.set(k, v));
      } else layers.push('objects' in l ? { ...l, objects: dropTaskKey(l.objects) } : l);
    }
    // `owner` phải trỏ tới đối tượng có thật trong slide (SPEC §6.4 luật 4).
    const objIds = new Set(
      layers.flatMap((l) => (isRaw(l) ? raws(l.objects).map((o) => str(o.id)) : [])),
    );
    const fixed = layers.map((l) =>
      isRaw(l) && typeof l.owner === 'string' && !objIds.has(l.owner) ? { ...l, owner: null } : l,
    );
    let triggers = sl.triggers;
    if (Array.isArray(triggers) && (added.length || renamed.size)) {
      triggers = [
        ...triggers.map((t) => {
          if (!isRaw(t) || !renamed.size) return t;
          const copy = { ...t };
          if ((t.event === 'enterTask' || t.event === 'leaveTask') && renamed.has(str(t.source)))
            copy.source = renamed.get(str(t.source));
          if (t.action === 'openTask' && renamed.has(str(t.target)))
            copy.target = renamed.get(str(t.target));
          return copy;
        }),
        ...added,
      ];
    }
    return {
      ...sl,
      layers: fixed,
      ...(triggers !== undefined ? { triggers } : {}),
      ...('trash' in sl ? { trash: dropTaskKey(sl.trash) } : {}),
    };
  };

  const scenes = Array.isArray(data.scenes)
    ? (data.scenes as unknown[]).map((sc) =>
        isRaw(sc) && Array.isArray(sc.slides)
          ? {
              ...sc,
              slides: (sc.slides as unknown[]).map((sl) => (isRaw(sl) ? slideV3to4(sl) : sl)),
            }
          : sc,
      )
    : data.scenes;
  const templates = Array.isArray(data.templates)
    ? (data.templates as unknown[]).map((t) =>
        isRaw(t) && 'objects' in t ? { ...t, objects: dropTaskKey(t.objects) } : t,
      )
    : data.templates;
  return {
    ...data,
    scenes,
    ...(templates !== undefined ? { templates } : {}),
    formatVersion: 4,
  };
}

/**
 * Âm của đối tượng nhiều hình / nội dung ở bản 4: một âm thì dùng chung, ô trống thì dùng âm 1.
 * Bản 5 bỏ luật dùng chung (âm n chỉ đi với hình / nội dung n) nên điền sẵn âm 1 vào các ô trống
 * để bài cũ phát âm y như trước.
 */
export function audiosFromV4(o: Raw): Raw {
  if (!Array.isArray(o.audios) || !o.audios.length) return o;
  const img = o.img as { items?: unknown } | undefined;
  const count =
    o.type === 'image'
      ? Array.isArray(img?.items)
        ? img.items.length
        : 1
      : Array.isArray(o.text)
        ? o.text.length
        : 1;
  if (count <= 1) return o;
  const list = o.audios as unknown[];
  const first = list[0] ?? null;
  if (first == null) return o;
  const audios = Array.from({ length: Math.max(count, list.length) }, (_, i) => list[i] ?? first);
  return { ...o, audios };
}

/**
 * Bản 4 → 5 (16/11/2026, đợt dùng thử theo đối tượng): thêm khóa tùy chọn `style.shadowColor`,
 * `style.fillImage`, kiểu ô đáp án của Quiz Card (`look.opt*`), nội dung và kiểu đáp án của Quiz đối tượng
 * (`config.qContent`, `config.optContent`, `config.optStyle`, đáp án có `video`, `audio`). Âm của đối tượng:
 * bỏ luật "âm 1 dùng chung" (xem `audiosFromV4`). Dữ liệu khác giữ nguyên.
 */
function v4to5(data: Raw): Raw {
  const objs = (list: unknown) =>
    Array.isArray(list)
      ? list.map((o) => (o && typeof o === 'object' ? audiosFromV4(o as Raw) : o))
      : list;
  const scenes = Array.isArray(data.scenes)
    ? (data.scenes as Raw[]).map((sc) =>
        sc && typeof sc === 'object'
          ? {
              ...sc,
              slides: Array.isArray(sc.slides)
                ? (sc.slides as Raw[]).map((sl) =>
                    sl && typeof sl === 'object'
                      ? {
                          ...sl,
                          layers: Array.isArray(sl.layers)
                            ? (sl.layers as Raw[]).map((l) =>
                                l && typeof l === 'object' ? { ...l, objects: objs(l.objects) } : l,
                              )
                            : sl.layers,
                          ...('trash' in sl ? { trash: objs(sl.trash) } : {}),
                        }
                      : sl,
                  )
                : sc.slides,
            }
          : sc,
      )
    : data.scenes;
  const templates = Array.isArray(data.templates)
    ? (data.templates as Raw[]).map((t) =>
        t && typeof t === 'object' && 'objects' in t ? { ...t, objects: objs(t.objects) } : t,
      )
    : data.templates;
  return {
    ...data,
    scenes,
    ...(templates !== undefined ? { templates } : {}),
    formatVersion: 5,
  };
}

/** Âm phản hồi của quiz: `feedback.sound` (bật / tắt) → `soundCorrect` / `soundWrong`. */
function feedbackFromV5(o: Raw): Raw {
  const quiz = o.quiz;
  if (!quiz || typeof quiz !== 'object') return o;
  const fb = (quiz as Raw).feedback;
  if (!fb || typeof fb !== 'object' || !('sound' in (fb as Raw))) return o;
  const { sound, ...rest } = fb as Raw;
  const next: Raw = { ...rest };
  // Tắt âm: tắt cả hai. Bật (mặc định): theo theme, không cần lưu gì.
  if (sound === false) {
    next.soundCorrect ??= 'off';
    next.soundWrong ??= 'off';
  }
  return { ...o, quiz: { ...(quiz as Raw), feedback: next } };
}

/**
 * Bản 5 → 6 (16/11/2026, đợt D–L 4): âm phản hồi của Quiz Card chọn được cho từng trường hợp
 * (`feedback.soundCorrect`, `feedback.soundWrong`: `theme` | `off` | `sfx:<tên>` | `asset:<id>`), thay cho
 * công tắc `feedback.sound`. Dữ liệu khác giữ nguyên.
 */
function v5to6(data: Raw): Raw {
  const objs = (list: unknown) =>
    Array.isArray(list)
      ? list.map((o) => (o && typeof o === 'object' ? feedbackFromV5(o as Raw) : o))
      : list;
  const scenes = Array.isArray(data.scenes)
    ? (data.scenes as Raw[]).map((sc) =>
        sc && typeof sc === 'object'
          ? {
              ...sc,
              slides: Array.isArray(sc.slides)
                ? (sc.slides as Raw[]).map((sl) =>
                    sl && typeof sl === 'object'
                      ? {
                          ...sl,
                          layers: Array.isArray(sl.layers)
                            ? (sl.layers as Raw[]).map((l) =>
                                l && typeof l === 'object' ? { ...l, objects: objs(l.objects) } : l,
                              )
                            : sl.layers,
                          ...('trash' in sl ? { trash: objs(sl.trash) } : {}),
                        }
                      : sl,
                  )
                : sc.slides,
            }
          : sc,
      )
    : data.scenes;
  const templates = Array.isArray(data.templates)
    ? (data.templates as Raw[]).map((t) =>
        t && typeof t === 'object' && 'objects' in t ? { ...t, objects: objs(t.objects) } : t,
      )
    : data.templates;
  return {
    ...data,
    scenes,
    ...(templates !== undefined ? { templates } : {}),
    formatVersion: 6,
  };
}

/** Áp `fn` cho mọi đối tượng của course (layer, Trash, mẫu). */
function mapAllObjects(data: Raw, fn: (o: Raw) => Raw): Raw {
  const objs = (list: unknown) =>
    Array.isArray(list) ? list.map((o) => (o && typeof o === 'object' ? fn(o as Raw) : o)) : list;
  const scenes = Array.isArray(data.scenes)
    ? (data.scenes as Raw[]).map((sc) =>
        sc && typeof sc === 'object' && Array.isArray(sc.slides)
          ? {
              ...sc,
              slides: (sc.slides as Raw[]).map((sl) =>
                sl && typeof sl === 'object'
                  ? {
                      ...sl,
                      layers: Array.isArray(sl.layers)
                        ? (sl.layers as Raw[]).map((l) =>
                            l && typeof l === 'object' ? { ...l, objects: objs(l.objects) } : l,
                          )
                        : sl.layers,
                      ...('trash' in sl ? { trash: objs(sl.trash) } : {}),
                    }
                  : sl,
              ),
            }
          : sc,
      )
    : data.scenes;
  const templates = Array.isArray(data.templates)
    ? (data.templates as Raw[]).map((t) =>
        t && typeof t === 'object' && 'objects' in t ? { ...t, objects: objs(t.objects) } : t,
      )
    : data.templates;
  return { ...data, scenes, ...(templates !== undefined ? { templates } : {}) };
}

/**
 * Hình bản 6 → 7: bỏ `kind` (Màu đặc / Ảnh / Ảnh mẫu) và `shape` riêng từng hình. Có ảnh thì ảnh phủ khối,
 * không có thì khối tô màu nền. Màu của hình "Màu đặc" chuyển thành màu nền riêng của khối đó
 * (`looks[n].fill`); ảnh mẫu bỏ (khối màu nền theo theme); dạng lấy theo Hình 1 (`img.shape`).
 */
export function imageFromV6(o: Raw): Raw {
  if (o.type !== 'image' || !o.img || typeof o.img !== 'object') return o;
  const img = o.img as Raw;
  const items = Array.isArray(img.items) ? (img.items as Raw[]) : [];
  if (!items.length) return o;
  const looks: Raw[] = [];
  let anyLook = false;
  const next = items.map((it, i) => {
    const { kind, color, shape: _shape, ...rest } = (it ?? {}) as Raw;
    void _shape;
    const look: Raw = {};
    if (kind === 'color' && typeof color === 'string') {
      look.fill = color;
      anyLook = true;
    }
    looks[i] = look;
    // Mục không có `kind` mà có ảnh (dữ liệu đã ở dạng bản 7) giữ nguyên ảnh.
    const keepImg = kind === 'image' || (kind === undefined && typeof rest.src === 'string');
    if (!keepImg) delete rest.src;
    if (!keepImg) delete rest.crop;
    return rest;
  });
  const shape = (items[0] as Raw | undefined)?.shape === 'circle' ? 'circle' : undefined;
  const out: Raw = { ...o, img: { ...img, items: next, ...(shape ? { shape } : {}) } };
  // Hình 1 lấy kiểu chung (`style`), nên màu riêng của Hình 1 ghi thẳng vào style.fill.
  if (anyLook) {
    const first = looks[0];
    if (first && 'fill' in first) {
      out.style = { ...((o.style as Raw | undefined) ?? {}), fill: first.fill };
      looks[0] = {};
    }
    if (looks.some((l) => Object.keys(l).length)) out.looks = looks.map((l) => l ?? {});
  }
  return out;
}

/**
 * Bản 6 → 7 (17/11/2026, đồng bộ 10): khối Hình / Text có kiểu riêng từng khối (`looks[n]`, đè lên `style`);
 * Hình bỏ `kind` / `shape` riêng (xem `imageFromV6`); Layer Bài học thêm tùy chọn `shell.pad`, `shell.gap`.
 */
function v6to7(data: Raw): Raw {
  const out = mapAllObjects(data, imageFromV6);
  return { ...out, scenes: rootsFromV6(out), formatVersion: 7 };
}

/**
 * Block gốc của Task bản 6 phủ khung bài học trừ dải trên 88 cho menu Task. Bản 7 đặt nội dung trong khung,
 * cách 4 cạnh một lề 20 (đơn vị theo cạnh ngắn 1080); menu Task nổi đè góc phải trên.
 */
function rootsFromV6(data: Raw): unknown {
  const frame = (data.frame ?? {}) as { w?: number; h?: number };
  const fw = Number(frame.w) || 1920;
  const fh = Number(frame.h) || 1080;
  const p = Math.round((20 * Math.min(fw, fh)) / 1080);
  if (!Array.isArray(data.scenes)) return data.scenes;
  return (data.scenes as Raw[]).map((sc) =>
    sc && Array.isArray(sc.slides)
      ? {
          ...sc,
          slides: (sc.slides as Raw[]).map((sl) => {
            if (!sl || !Array.isArray(sl.layers)) return sl;
            const layers = sl.layers as Raw[];
            const boxOf = new Map<string, { x: number; y: number; w: number; h: number }>();
            for (const l of layers) {
              if (l?.kind !== 'lesson') continue;
              const b = (l.box as { x: number; y: number; w: number; h: number } | null) ?? {
                x: 0,
                y: 0,
                w: fw,
                h: fh,
              };
              if (b.w - 2 * p < p || b.h - 2 * p < p) continue;
              boxOf.set(String(l.id), { x: b.x + p, y: b.y + p, w: b.w - 2 * p, h: b.h - 2 * p });
            }
            if (!boxOf.size) return sl;
            return {
              ...sl,
              layers: layers.map((l) => {
                const box = l?.kind === 'task' ? boxOf.get(String(l.parent)) : undefined;
                if (!box || !Array.isArray(l.objects)) return l;
                const objs = l.objects as Raw[];
                const i = objs.findIndex((o) => o && !o.parent && o.type === 'block');
                if (i < 0) return l;
                const next = [...objs];
                next[i] = { ...objs[i], ...box };
                return { ...l, objects: next };
              }),
            };
          }),
        }
      : sc,
  );
}

/** Bản 7 → 8 (phiên 19): thêm loại FreeQuiz (`type: "freequiz"`) và ô trống trong Text; dữ liệu cũ không đổi. */
function v7to8(data: Raw): Raw {
  return { ...data, formatVersion: 8 };
}

/** Đổi `type: "freedom"` thành `"freequiz"` ở mọi nơi trong dữ liệu (layer, mẫu, đối tượng lồng nhau). */
function renameFreedom(v: unknown): unknown {
  if (Array.isArray(v)) return v.map(renameFreedom);
  if (v && typeof v === 'object') {
    const out: Raw = {};
    for (const [k, x] of Object.entries(v as Raw)) {
      out[k] = k === 'type' && x === 'freedom' ? 'freequiz' : renameFreedom(x);
    }
    return out;
  }
  return v;
}

/** Bản 8 → 9 (phiên 20): Freedom đổi tên thành FreeQuiz (`type: "freequiz"`); phần còn lại không đổi. */
function v8to9(data: Raw): Raw {
  return { ...(renameFreedom(data) as Raw), formatVersion: 9 };
}

/**
 * Bản 9 → 10 (mốc 10): `layout.colW` / `layout.rowH` (0.10.1, tay nắm chia vùng) và các khóa tùy chọn của mốc 10
 * (mẫu, Task chung, chấm có biến thể…; 0.10.4) đều vắng mặt ở bản 9 = hành vi cũ. Tài nguyên được ghi `hash`
 * (SHA-256 nội dung) và tài nguyên trùng nội dung gộp về một id (`docs/DE-XUAT-KE-HOACH-MOC-10.md` mục 9.5, Q4).
 */
function v9to10(data: Raw, report?: MigrateReport): Raw {
  const { data: out, merged } = dedupeLibrary(data);
  if (report) report.mergedAssets += merged;
  return { ...out, formatVersion: 10 };
}

/**
 * Bản 10 → 11 (SPEC §11.7): thêm loại đối tượng `audioBar`, `script` và khóa `scroll`, `nav` của Quiz Card; bản
 * 10 không có các phần này nên chỉ đổi số.
 */
function v10to11(data: Raw): Raw {
  return { ...data, formatVersion: 11 };
}

/** Bản 11 → 12 (SPEC §11.7): thêm loại đối tượng `stageVideo`; bản 11 không có nên chỉ đổi số. */
function v11to12(data: Raw): Raw {
  return { ...data, formatVersion: 12 };
}

/** Bản 12 → 13 (SPEC §11.7): thêm loại đối tượng `imageStage`; bản 12 không có nên chỉ đổi số. */
function v12to13(data: Raw): Raw {
  return { ...data, formatVersion: 13 };
}

/** Bản 13 → 14 (SPEC §11.7 "Map tour"): thêm loại đối tượng `mapTour`; bản 13 không có nên chỉ đổi số. */
function v13to14(data: Raw): Raw {
  return { ...data, formatVersion: 14 };
}

/** Điều hàm chuyển làm được, để báo người dùng lúc mở bài (Q4: số tài nguyên trùng đã gộp). */
export interface MigrateReport {
  mergedAssets: number;
}

const STEPS: Record<number, (d: Raw, report?: MigrateReport) => Raw> = {
  1: v1to2,
  2: v2to3,
  3: v3to4,
  4: v4to5,
  5: v5to6,
  6: v6to7,
  7: v7to8,
  8: v8to9,
  9: v9to10,
  10: v10to11,
  11: v11to12,
  12: v12to13,
  13: v13to14,
};

/** Trả về dữ liệu đã nâng lên bản hiện tại; bản lạ (mới hơn hoặc không phải số) thì trả nguyên để bước kiểm báo lỗi. */
export function migrateCourse(data: unknown, report?: MigrateReport): unknown {
  if (typeof data !== 'object' || data === null || Array.isArray(data)) return data;
  let cur = data as Raw;
  while (typeof cur.formatVersion === 'number' && cur.formatVersion < FORMAT_VERSION) {
    const step = STEPS[cur.formatVersion];
    if (!step) return data;
    cur = step(cur, report);
  }
  return cur;
}
