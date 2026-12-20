import { useEffect, useImperativeHandle, useRef, useState } from 'react';
import GameDialog from './GameDialog.jsx';
import Portrait from './Portrait.jsx';
import { soundEngine } from '../../services/soundEngine.js';
import { bartonWrist } from '../../data/fieldNotes.js';

function Observation({ cue }) {
  return (
    <aside style={{ background: '#fff5dc', color: '#39291b', padding: '.6rem .85rem', borderLeft: '3px solid #865627' }}>
      <strong>관찰</strong> · {cue.action}
    </aside>
  );
}

export function TypewrittenLine({ text, ref, cue, onReveal }) {
  const [count, setCount] = useState(0);
  const timer = useRef(null);
  const revealButton = useRef(null);
  const characters = typeof Intl.Segmenter === 'function' ?
    Array.from(new Intl.Segmenter('ko').segment(text), part => part.segment) : Array.from(text);
  const length = characters.length;
  useEffect(() => {
    if (!length || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setCount(length);
      return;
    }
    let next = 0;
    timer.current = setInterval(() => {
      next += 1;
      setCount(next);
      soundEngine.playSfx('typewriter');
      if (next >= length) {
        clearInterval(timer.current);
        if (document.activeElement === revealButton.current) onReveal?.();
      }
    }, 26);
    return () => clearInterval(timer.current);
  }, [text, length]);
  function reveal() {
    if (count >= length) return false;
    clearInterval(timer.current);
    setCount(length);
    return true;
  }
  useImperativeHandle(ref, () => ({ reveal }));
  const complete = count >= length;
  const visible = cue && (complete || count >= cue.at);
  return (
    <>
      {complete ? <p className="dialogue-line">{text}</p> : (
        <div className="typing-line">
          <p className="sr-only">{text}</p>
          <p className="dialogue-line" aria-hidden="true">{characters.slice(0, count).join('')}<span className="typing-caret">▌</span></p>
          <button type="button" ref={revealButton} onClick={() => { reveal(); onReveal?.(); }} className="text-button">전체 보기</button>
        </div>
      )}
      {cue && <div role="status" aria-atomic="true">
        {visible && <>
          <style>{`
            .track-game:has(dialog[open].observing-wrist) [data-focus=true] .tilt-floor { filter:brightness(.62) saturate(.72) blur(1px) }
            .track-game:has(dialog[open].observing-wrist) [data-focus=true] .scenery { filter:brightness(.7) }
          `}</style>
          <Observation cue={cue} />
        </>}
      </div>}
    </>
  );
}

export default function DialogueBox({
  npc, reply, pending, error, puzzleId, canPresent, onTalk, onChooseEvidence, onPuzzle, onClose, useLocalSprite, canReviewOpening,
}) {
  const line = useRef(null);
  const nextButton = useRef(null);
  const barton = useLocalSprite && npc.id === 'npc_barton';
  const cue = barton && reply?.laterDialogue === false && reply.dialogueTurn === 1 ? bartonWrist : null;
  const reviewOpening = barton && canReviewOpening && !pending && !error && !cue;
  useEffect(() => {
    nextButton.current?.focus({ preventScroll: true });
  }, []);
  const ended = reply?.dialogueEnded && !error;
  function advance() {
    if (pending || line.current?.reveal()) return;
    if (ended) onClose();
    else onTalk();
  }
  function handleKeyDown(event) {
    if (event.repeat && (event.key === ' ' || event.key === 'Enter')) {
      event.preventDefault();
      return;
    }
    if (event.target.closest('button, summary')) return;
    if (event.key !== ' ' || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    advance();
  }
  return (
    <GameDialog title={npc.name} onClose={onClose} className={cue ? 'dialogue-dialog observing-wrist' : 'dialogue-dialog'} onKeyDownCapture={handleKeyDown}>
      <div className="dialogue-stage">
        <Portrait id="npc_detective" name="탐정" useLocalSprite={useLocalSprite} />
        <div className="dialogue-paper">
          <p className="field-label">{npc.role ?? '마을 주민'} · {reply?.emotion === 'happy' ? '미소' : reply?.emotion === 'nervous' ? '동요' : '차분함'}</p>
          {!pending && reply?.soundEffect === 'shock' && <strong className="objection">잠깐의 침묵</strong>}
          {pending ? <p role="status">이야기를 듣는 중…</p> : reply
            ? <TypewrittenLine ref={line} key={reply.key} text={reply.dialogue} cue={cue}
                onReveal={() => nextButton.current?.focus()} /> : null}
          {!pending && !cue && reply?.action && <p className="witness-motion">{reply.action}</p>}
          {!pending && reply?.lead && <p className="lead-slip">수사 메모 · {reply.lead}</p>}
        </div>
        <Portrait key={`${npc.id}-${reply?.emotion}`} id={npc.id} name={npc.name} emotion={reply?.emotion}
          useLocalSprite={useLocalSprite} />
      </div>
      {reviewOpening && <details style={{ marginBlock: '.6rem' }}>
        <summary style={{ cursor: 'pointer', fontWeight: 700 }}>관찰 다시 읽기 · 출입표</summary>
        <p className="dialogue-line">{bartonWrist.quote}</p>
        <Observation cue={bartonWrist} />
      </details>}
      {error && <p className="status-error" role="alert">{error}</p>}
      <div className="dialog-actions">
        <button type="button" ref={nextButton} aria-disabled={pending} onClick={advance}>{error ? '다시 듣기' : ended ? '대화 마치기' : '다음 대사'} · Space</button>
        {canPresent && <button type="button" disabled={pending} onClick={onChooseEvidence}>◇ 증거 제시</button>}
        {puzzleId && <button type="button" className="primary" disabled={pending} onClick={() => onPuzzle(puzzleId)}>{puzzleId === 'puz_007' ? '봉인 대조' : '수수께끼 도전'}</button>}
      </div>
    </GameDialog>
  );
}
