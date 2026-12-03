// Trình chiếu của từng loại tài nguyên trong lớp xem đè: cùng thành phần với các đường `#/play`, `#/au`, `#/pf`…
import type { ItemKind } from '../core/serverLib';
import { Teach } from '../player/Teach';
import { eventSink, notes, storage } from './ctx';
import { HtmlPlay } from './HtmlPlay';
import { LinkPlay } from './LinkPlay';
import { MapTourPlay } from './MapTourPlay';
import { MediaFull } from './MediaFull';
import { PdfPlay } from './PdfPlay';
import { ReadingPlay } from './ReadingPlay';
import { themed } from './systemTheme';
import './account.css';

export function PlayBody({ kind, id, onExit }: { kind: ItemKind; id: string; onExit: () => void }) {
  if (kind === 'storyline') return <HtmlPlay id={id} onExit={onExit} />;
  if (kind === 'audio' || kind === 'video' || kind === 'image')
    return <MediaFull id={id} kind={kind} onExit={onExit} />;
  if (kind === 'reading') return <ReadingPlay id={id} onExit={onExit} />;
  if (kind === 'maptour') return <MapTourPlay id={id} onExit={onExit} />;
  if (kind === 'pdf') return <PdfPlay id={id} onExit={onExit} />;
  if (kind === 'link') return <LinkPlay id={id} onExit={onExit} />;
  return (
    <Teach
      id={id}
      storage={storage}
      notes={notes}
      events={eventSink}
      prepare={themed}
      onExit={onExit}
    />
  );
}
