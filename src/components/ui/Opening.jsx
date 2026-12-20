import { useLayoutEffect, useRef, useState } from 'react';
import TitleLogo from './TitleLogo.jsx';
import { createDirector, ease } from '../../prologue/director.js';
import { createRenderer } from '../../prologue/renderer.js';
import { createScore } from '../../prologue/score.js';
import { soundEngine } from '../../services/soundEngine.js';
import { lightweightScenery } from '../../adapters/Atmosphere.jsx';
import '../../styles/opening.css';

function Caption({ id, beat, row }) {
  if (id === 'title') return <div className="prologue-reveal" key={beat}>
    {beat === 0 ? <p>{row.text}</p> : <TitleLogo />}
  </div>;
  if (!row.text) return null;
  return <div key={id + beat} className="prologue-caption">
    <div className="prologue-credit" aria-hidden="true">{row.speaker && <span>{row.speaker}</span>}</div>
    <p aria-hidden="true">{row.text.slice(0, row.count)}<span>{row.text.slice(row.count)}</span></p>
    <span className="sr-only" role="status">{row.speaker} {row.text}</span>
  </div>;
}

export default function Opening({ setPhase, camera }) {
  const surface = useRef(null);
  const canvas = useRef(null);
  const confirm = useRef(null);
  const progress = useRef(null);
  const director = useRef(null);
  if (!director.current) director.current = createDirector(() => setPhase('game'));
  const { frame, advance, dialogue } = director.current;
  const [auto, setAuto] = useState(frame.auto);
  const [shot, setShot] = useState(() => ({ cut: frame.cut, beat: 0, row: dialogue() }));
  const { cut, beat, row } = shot;

  function togglePace() {
    frame.auto = !frame.auto;
    setAuto(frame.auto);
    surface.current.focus({ preventScroll: true });
  }
  function ask() {
    if (!confirm.current.open) confirm.current.showModal();
  }
  function cancel() {
    confirm.current.close();
    surface.current.focus({ preventScroll: true });
  }

  useLayoutEffect(() => {
    const root = surface.current;
    const modal = confirm.current;
    root.focus({ preventScroll: true });
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const light = lightweightScenery();
    const renderer = createRenderer(canvas.current, light);
    const score = createScore(soundEngine);
    let last = performance.now(), painted = -Infinity, previous, request;
    function play(now, manual = false) {
      const seconds = Math.min(.65, Math.max(0, now - last) / 1000);
      last = now;
      const paused = document.hidden || modal.open;
      score.pause(paused);
      if (!paused) {
        if (manual) advance();
        else director.current.tick(seconds);
        if (frame.done) return;
        const { cut, beat, t } = frame;
        const landing = cut.id === 'landing';
        camera.current = landing && !reduced.matches ? 1 - ease(.38, 4.12, t) : 0;
        const line = dialogue();
        const changed = previous?.cut !== cut || previous?.beat !== beat;
        if (changed || previous.row.count !== line.count) {
          if (landing && changed) setPhase('landing');
          previous = { cut, beat, row: line };
          setShot(previous);
        }
        if (changed || now - painted >= (light ? 64 : 30)) {
          renderer.paint(frame, reduced.matches);
          painted = now;
        }
        score.play(frame);
      }
      if (!manual) request = requestAnimationFrame(play);
    }
    // Refresh the caption on the input itself, even while the first WebGL frame is loading.
    progress.current = () => play(performance.now(), true);
    function input(event) {
      if (event.altKey || event.metaKey || event.ctrlKey) return;
      const escape = event.key === 'Escape';
      if (!escape && event.key !== ' ' && event.key !== 'Enter') return;
      event.preventDefault();
      event.stopImmediatePropagation();
      if (event.repeat) return;
      if (escape) return modal.open ? cancel() : ask();
      if (event.target instanceof HTMLButtonElement && root.contains(event.target)) event.target.click();
      else if (!modal.open) progress.current();
    }
    function visibility() {
      last = performance.now();
      score.pause(document.hidden || modal.open);
    }
    window.addEventListener('keydown', input, true);
    document.addEventListener('visibilitychange', visibility);
    play(last);
    return () => {
      cancelAnimationFrame(request);
      progress.current = null;
      window.removeEventListener('keydown', input, true);
      document.removeEventListener('visibilitychange', visibility);
      camera.current = 0;
      renderer.dispose();
      score.dispose();
    };
  }, [camera, setPhase, frame, dialogue, advance]);

  return <section className="opening-scene" aria-label="서막" tabIndex={-1} ref={surface}
    data-scene={cut.id} data-line={beat} data-typing={row.count < row.text.length}
    onClick={event => {
      if (!event.target.closest('button, dialog, nav') && !confirm.current.open) progress.current?.();
    }}>
    <canvas ref={canvas} role="img" aria-label={cut.description} />
    <div className="prologue-shade" aria-hidden="true" />
    <Caption id={cut.id} beat={beat} row={row} />
    <nav className="prologue-controls" aria-label="서막 조작">
      <button type="button" className="prologue-skip" onClick={ask}><kbd>ESC</kbd> 건너뛰기</button>
      {cut.id !== 'landing' && <button type="button" className="prologue-pace" aria-pressed={auto}
        onClick={togglePace}>{auto ? 'Ⅱ　자동 진행' : '▷　직접 진행'}</button>}
      <button type="button" className="prologue-next" aria-keyshortcuts="Space Enter"
        onClick={() => progress.current?.()}><kbd>SPACE</kbd> 계속 <i aria-hidden="true" /></button>
    </nav>
    <dialog className="prologue-confirm" aria-labelledby="skip-title" ref={confirm}
      onCancel={event => { event.preventDefault(); cancel(); }}>
      <h2 id="skip-title">서막을 건너뛸까요?</h2>
      <div>
        <button type="button" onClick={cancel}>계속 보기</button>
        <button type="button" onClick={() => setPhase('game')}>건너뛰기</button>
      </div>
    </dialog>
  </section>;
}
