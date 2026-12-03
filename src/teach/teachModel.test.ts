// Mốc 13a: mô hình trạng thái màn dạy: ghi chú theo trang, hoàn tác, Xóa hết có hỏi, lưu / nạp theo buổi,
// hẹn giờ, Esc từng tầng, điểm hai đội.
import { describe, expect, it } from 'vitest';
import { MemoryTeachStore } from './inkStore';
import { TeachModel } from './teachModel';

const make = (store = new MemoryTeachStore()) => {
  const m = new TeachModel('s1', store);
  m.setContent('item1', { id: 'p1', at: 0, count: 3, name: 'Mở đầu' });
  return { m, store };
};
const addStroke = (m: TeachModel) => {
  m.ink().strokes.push({
    t: 'p',
    c: '#000',
    w: 4,
    p: [
      [0, 0],
      [10, 10],
    ],
  });
  m.commit();
};

describe('ghi chú theo trang', () => {
  it('mỗi trang một ghi chú: đổi trang thì ẩn, quay lại thì hiện', () => {
    const { m } = make();
    addStroke(m);
    expect(m.count()).toBe(1);
    m.setContent('item1', { id: 'p2', at: 1, count: 3, name: 'Từ mới' });
    expect(m.count()).toBe(0);
    m.setContent('item1', { id: 'p1', at: 0, count: 3, name: 'Mở đầu' });
    expect(m.count()).toBe(1);
  });

  it('hoàn tác và làm lại từng thao tác của trang', () => {
    const { m } = make();
    addStroke(m);
    addStroke(m);
    m.undo();
    expect(m.count()).toBe(1);
    m.redo();
    expect(m.count()).toBe(2);
    m.undo();
    m.undo();
    expect(m.count()).toBe(0);
    m.undo();
    expect(m.hint).toMatch(/Không còn gì để hoàn tác/);
  });

  it('Xóa hết: trang trống thì báo, ít đối tượng thì xóa ngay, nhiều hơn 3 thì hỏi', () => {
    const { m } = make();
    m.clearPage();
    expect(m.hint).toMatch(/chưa có gì để xóa/);
    addStroke(m);
    m.clearPage();
    expect(m.count()).toBe(0);
    expect(m.dialog).toBeNull();
    for (let i = 0; i < 4; i++) addStroke(m);
    m.clearPage();
    expect(m.dialog?.ok).toBe('Xóa hết');
    expect(m.count()).toBe(4);
    m.dialog!.fn();
    expect(m.count()).toBe(0);
    m.undo();
    expect(m.count()).toBe(4);
  });

  it('bảng trắng toàn màn hình có khóa riêng; + Bảng thêm trang', () => {
    const { m } = make();
    m.board = 1;
    expect(m.key()).toBe('b1');
    m.addBoard();
    expect(m.board).toBe(2);
    expect(m.key()).toBe('b2');
    m.nav(-1);
    expect(m.board).toBe(1);
  });
});

describe('lưu theo buổi', () => {
  it('nét, chữ, ô che, bảng nhỏ và điểm hai đội còn sau khi nạp lại', async () => {
    const { m, store } = make();
    addStroke(m);
    m.ink().texts.push({ x: 1, y: 1, t: 'Hi', c: '#000', z: 54 });
    m.setMini({ on: true });
    m.addScore(0, 2, ['A', 'B']);
    m.flushSave();
    await new Promise((r) => setTimeout(r, 5));
    const again = new TeachModel('s1', store);
    again.setContent('item1', { id: 'p1', at: 0, count: 3, name: 'Mở đầu' });
    await again.hydrate();
    expect(again.count()).toBe(2);
    expect(again.score[0]).toBe(2);
    const other = new TeachModel('s2', store);
    await other.hydrate();
    expect(other.score[0]).toBe(0);
  });
});

describe('hẹn giờ, Esc, điểm', () => {
  it('tạm dừng giữ nguyên thời gian còn lại, tiếp tục thì chạy lại', () => {
    const { m } = make();
    m.setTimer(1);
    const left = m.timerLeft();
    expect(left).toBeGreaterThan(59_000);
    m.pauseTimer();
    const frozen = m.timerLeft();
    expect(m.timer?.paused).toBeDefined();
    expect(m.timerLeft()).toBe(frozen);
    m.pauseTimer();
    expect(m.timer?.paused).toBeUndefined();
    m.stopTimer();
    expect(m.timer).toBeNull();
  });

  it('Esc lùi từng tầng: hộp thoại, đồng hồ lớn, màn đen, phóng to, thanh, hộp phụ, công cụ', () => {
    const { m } = make();
    m.tool = 'pen';
    m.open = true;
    m.pop = 'ink';
    m.zoom = [0, 0, 2];
    m.screen = 'black';
    m.tbig = true;
    m.ask('t', 'b', 'ok', () => undefined);
    const steps: string[] = [];
    while (m.escape()) {
      steps.push(
        m.dialog
          ? 'dlg'
          : m.tbig
            ? 'tbig'
            : m.screen
              ? 'screen'
              : m.zoom
                ? 'zoom'
                : m.open
                  ? 'open'
                  : m.pop
                    ? 'pop'
                    : m.tool,
      );
    }
    expect(steps).toEqual(['tbig', 'screen', 'zoom', 'open', 'pen', 'cur']);
    expect(m.escape()).toBe(false);
  });

  it('điểm đội không xuống dưới 0 và ghi nhật ký; tắt hiệu ứng thì không có thẻ nổi', () => {
    const { m } = make();
    m.addScore(1, -1, ['A', 'B']);
    expect(m.score[1]).toBe(0);
    expect(m.log.at(-1)).toContain('-1');
    m.fx = null;
    m.fxOn = false;
    m.addScore(0, 5, ['A', 'B']);
    expect(m.fx).toBeNull();
    m.fxOn = true;
    m.negFx = false;
    m.addScore(0, -1, ['A', 'B']);
    expect(m.fx).toBeNull();
    m.addScore(0, 1, ['A', 'B']);
    expect((m.fx as { pos: boolean } | null)?.pos).toBe(true);
  });
});
