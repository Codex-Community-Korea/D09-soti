import { useEffect, useState } from 'react';
import { soundEngine } from '../../services/soundEngine.js';

function Wax({ cells }) {
  return <span className="wax-print" role="img" aria-label={cells.map(c => c || '찢김').join(' ')}>
    {cells.map((symbol, i) => <span key={i} aria-hidden="true">{symbol ?? '╱'}</span>)}
  </span>;
}

function MusicBox({ notes, answer, setAnswer, pending }) {
  const [beat, setBeat] = useState(-1);
  useEffect(() => {
    if (beat < 0) return;
    const timer = setTimeout(() => setBeat(beat + 1 === notes.length ? -1 : beat + 1), 520);
    return () => clearTimeout(timer);
  }, [beat, notes]);
  return <>
    <div className="music-roll" role="group" aria-label="종소리가 들어갈 자리">
      {notes.map((note, i) => <button type="button" key={i} disabled={pending} aria-pressed={answer === String(i+1)}
        data-playing={beat === i} onClick={() => setAnswer(String(i+1))}>
        <span className="note-pin" style={{bottom: 32 + (note.pitch - 72) * 7}}>{note.note}</span>
        <span>{i+1}번</span>
      </button>)}
    </div>
    <button type="button" disabled={beat >= 0 || pending} onClick={() => {setBeat(0); soundEngine.playMusicBox(notes);}}>
      {beat >= 0 ? '연주 중…' : '▷ 오르골 듣기'}
    </button>
    <small>　낮은 음은 악보 아래에 표시됩니다.</small>
  </>;
}

export default function CasePuzzle({ puzzle, answer, setAnswer, pending }) {
  const { interaction, options } = puzzle;
  const select = (value, content) => <button type="button" key={value} disabled={pending}
    aria-pressed={answer === value} onClick={() => setAnswer(value)}>{content}</button>;
  let body;
  if (interaction === 'manifest') {
    const selected = new Set(answer ? answer.split(',') : []);
    body = <div className="manifest">
      <div><span>대조 항목</span><strong>원본</strong><strong>낭독본</strong></div>
      {puzzle.rows.map(([name, left, right], i) => {
        const id = String(i);
        return <button type="button" disabled={pending} key={id} aria-pressed={selected.has(id)}
          onClick={() => {
            if (selected.has(id)) selected.delete(id); else selected.add(id);
            setAnswer([...selected].sort().join(','));
          }}>
          <span>{selected.has(id) ? '✓' : '□'} {name}</span><span>{left}</span><span>{right}</span>
        </button>;
      })}
    </div>;
  } else if (interaction === 'seal') {
    body = <div className="seal-desk">
      <div><Wax cells={puzzle.stamp} /><strong>오후 11시 · 기록지</strong><small>╱ 찢긴 자리</small></div>
      <div>{options.map((name,i) => select(name, <><Wax cells={puzzle.samples[i]} />{name}</>))}</div>
    </div>;
  } else if (interaction === 'music') {
    body = <MusicBox {...{notes:puzzle.notes, answer, setAnswer, pending}} />;
  } else if (interaction === 'watch') {
    body = <>
      <div className="watch-slip">
        <div>종실 출입표<strong>오후 11시 05분</strong></div>
        <div>손목시계 수리표<strong>바턴　+5분</strong></div>
      </div>
      <div className="case-answers">{options.map(option => select(option,option))}</div>
    </>;
  } else if (interaction === 'arc') {
    return <div className="trace-dial">
      <svg viewBox="0 0 230 156" role="img" aria-label="첫 점은 12시, 둘째 점은 3시, 마지막 점은 6시">
        <circle cx="105" cy="78" r="57" fill="#eed29b" stroke="#8b683c" strokeWidth="5"/>
        <circle cx="105" cy="78" r="47" stroke="#967645" strokeWidth="6" strokeDasharray="2 10.3" fill="none"/>
        <path d="M105 21A57 57 0 0 1 105 135" fill="none" stroke="#842d25" strokeWidth="5"/>
        <path d="M105 78V25M105 78V131" stroke="#6f4a2c" strokeWidth="5" strokeDasharray="5 3"/>
        <circle cx="105" cy="78" r="12" fill="#624125"/>
        {[[105,21],[162,78],[105,135]].map(([x,y],i) => <g key={x+y}><circle cx={x} cy={y} r="13" fill="#7a2e26"/>
          <text x={x} y={y+5} textAnchor="middle" fill="#fff3d6">{i+1}</text></g>)}
      </svg>
      <label>방향을 적거나 선택하세요<input name="answer" value={answer} disabled={pending} maxLength={80}
        onChange={event => setAnswer(event.target.value)}/></label>
      <div>{select('시계 방향', '↻ 시계 방향')} {select('반시계 방향', '↺ 반시계 방향')}</div>
    </div>;
  }
  return <div className="case-puzzle"><input type="hidden" name="answer" value={answer}/>{body}</div>;
}
