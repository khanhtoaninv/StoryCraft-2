// Kết quả soát một bản soạn (SPEC §11.7): độ dài, "Còn thiếu", số liệu mâu thuẫn, nguồn lạc chủ đề, và từng câu với
// chữ không có trong tư liệu được tô, lý do ngắn, số nguồn cuối câu. Dùng ở bước 1 và ở "Thử" của Cài đặt.
import { ISSUE_NAME, missingList, type CodeCheck, type Review } from '../core/readingCompose';

/** Câu với các chữ cần tô. */
function marked(text: string, tokens: string[]) {
  if (!tokens.length) return text;
  const escaped = [...tokens]
    .sort((a, b) => b.length - a.length)
    .map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  return text
    .split(new RegExp(`(${escaped.join('|')})`, 'g'))
    .map((part, i) => (i % 2 ? <mark key={i}>{part}</mark> : part));
}

function List({ title, items, tid }: { title: string; items: string[]; tid: string }) {
  if (!items.length) return null;
  return (
    <div className="rd-check__list" data-testid={tid}>
      <b>{title}</b>
      <ul>
        {items.map((x) => (
          <li key={x}>{x}</li>
        ))}
      </ul>
    </div>
  );
}

export function ReadingCheck({
  code,
  review,
  missing,
  names,
  listOnly,
}: {
  code: CodeCheck;
  /** null: chưa soát bằng AI hoặc bản đã sửa sau khi soát. */
  review: Review | null;
  /** Thiếu tư liệu do AI viết báo. */
  missing: string[];
  /** Tên các nguồn đã dùng, theo số thứ tự. */
  names: string[];
  /** Màn soạn: chỉ các danh sách; câu có cảnh báo tô ngay trong bản đọc. */
  listOnly?: boolean;
}) {
  return (
    <div className="rd-check" data-testid="reading-check">
      <List title="Độ dài" items={code.length} tid="reading-check-length" />
      <List title="Còn thiếu" items={missingList(missing, review)} tid="reading-check-missing" />
      <List
        title="Số liệu mâu thuẫn giữa nguồn"
        items={review?.conflicts ?? []}
        tid="reading-check-conflicts"
      />
      <List
        title="Nguồn lạc chủ đề"
        items={(review?.offTopic ?? []).map((n) => `Nguồn ${n}: ${names[n - 1] ?? ''}`)}
        tid="reading-check-off"
      />
      <p className="acc-muted">
        {listOnly
          ? 'Câu có cảnh báo được tô trong "Xem đánh dấu".'
          : 'Chữ tô vàng là số, tên riêng không thấy trong tư liệu.'}{' '}
        Cảnh báo chỉ để trợ giúp, giáo viên là người duyệt.
      </p>
      <ol className="rd-check__text" hidden={listOnly}>
        {code.sentences.map((s, i) => {
          const tokens = code.unknown.filter((u) => u.sentence === i).map((u) => u.token);
          const issues = review?.issues.filter((x) => x.sentence === i) ?? [];
          const from = review?.from[i] ?? [];
          return (
            <li
              key={i}
              data-h={code.blocks[s.block].h}
              data-warn={tokens.length || issues.length ? '' : undefined}
            >
              {marked(s.text, tokens)}
              {from.length > 0 && <sup title="Lấy từ nguồn">[{from.join(', ')}]</sup>}
              {issues.map((x, k) => (
                <span key={k} className="rd-check__why">
                  {ISSUE_NAME[x.kind]}
                  {x.reason ? `: ${x.reason}` : ''}
                </span>
              ))}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
