// Khung xem của loại có màn chạy riêng (PDF, Bài app; SPEC §11.8): nhúng đúng màn đó trong một khung, giữa màn xem
// và "Toàn màn hình". Màn trong khung tự lo phím và thoát của nó.
export function HashStage({ at, id, title }: { at: 'pf' | 'play'; id: string; title: string }) {
  return (
    <iframe
      className="rview__hash"
      title={title}
      src={`${location.pathname}#/${at}/${encodeURIComponent(id)}`}
      allow="autoplay; fullscreen"
      data-testid={`hash-stage-${at}`}
    />
  );
}
