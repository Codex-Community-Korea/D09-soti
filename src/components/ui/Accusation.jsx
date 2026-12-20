import { useEffect, useRef, useState } from 'react';
import EvidenceCards from './EvidenceCards.jsx';
import { discoveries } from '../../data/investigation.js';
import GameDialog from './GameDialog.jsx';
import { gameRequest } from '../../adapters/dataLoader.js';
import { soundEngine } from '../../services/soundEngine.js';

export default function Accusation({ episode, state, store, onClose, onReview }) {
  const [suspect, setSuspect] = useState('');
  const [line, setLine] = useState(null);
  const [motive, setMotive] = useState('');
  const [verdict, setVerdict] = useState(null);
  const [reading, setReading] = useState(false);
  const scene = useRef(null);
  const paragraphs = (state.ending?.text ?? verdict?.ending ?? '').split(/\n{2,}/);
  const stories = discoveries(state).filter(([,done]) => done).length;
  const [evidence, setEvidence] = useState('');
  const [feedback, setFeedback] = useState('');
  const [pending, setPending] = useState(false);
  const activeRequest = useRef(null);
  const feedbackRef = useRef(null);
  const { statements, suspectOptions } = episode.deduction;
  const clues = episode.clues.filter(item => item.isCore && state.collectedClues.includes(item.id));

  useEffect(() => () => activeRequest.current?.abort(), []);
  useEffect(() => {
    if (feedback && !pending) feedbackRef.current?.focus();
  }, [feedback, pending]);

  useEffect(() => {
    if (!verdict) return;
    scene.current?.focus();
    if (!state.ending) soundEngine.silenceScore(reading ? 6 : 3);
  }, [verdict, reading, state.ending]);

  function close() {
    activeRequest.current?.abort();
    onClose();
  }

  async function submit() {
    if (activeRequest.current || !state.lives) return;
    const controller = new AbortController();
    const generation = store.getGeneration();
    activeRequest.current = controller;
    setPending(true);
    setFeedback('');
    try {
      const result = await gameRequest('deduction', {
        culpritId: suspect, line, motiveId: motive, evidenceId: evidence, zoneId: state.currentZoneId,
        sealChallenged: state.sealChallenged, inspectedObjects: state.inspectedObjects,
        collectedClues: state.collectedClues, solvedPuzzles: state.solvedPuzzles, picarats: state.picarats,
      }, controller.signal);
      if (controller.signal.aborted || generation !== store.getGeneration()) return;
      if (result.correct) {
        if (episode.usingMock) setVerdict(result);
        else store.clearGame(result);
      } else {
        soundEngine.playSfx('wrong');
        store.loseLife(result.penalty);
        setFeedback(result.hint);
        setLine(null);
        setEvidence('');
        setMotive('');
      }
    } catch (error) {
      if (!controller.signal.aborted) setFeedback(error.message);
    } finally {
      activeRequest.current = null;
      if (!controller.signal.aborted) setPending(false);
    }
  }
  const title = state.ending ? '사건 기록 · 울리지 않은 종' : reading ? '열다섯 번째 낭독' : verdict ? '시계공의 대답' : '마지막 증언';
  return <GameDialog title={title} onClose={close} className={state.ending || verdict ? 'belfry-ending' : 'final-hearing'}>
    {state.ending ? <section className="case-ending" ref={scene} tabIndex={-1}>
      <div className="dawn" aria-hidden="true"><i/><i/><i/><i/><i/></div>
      <p className="last-voice">{paragraphs.at(-1)}</p>
      <strong>종결 당시 번뜩임 {state.ending.score ?? state.picarats} · {state.ending.rank} 등급
        {state.ending.found != null && ' · 마을의 사연 ' + state.ending.found + '/3'}</strong>
      <details><summary>사건의 전말 다시 읽기</summary>
        {paragraphs.map((paragraph,i) => <p key={i}>{paragraph}</p>)}
      </details>
      <button className="primary" onClick={close}>사건 기록 닫기</button>
    </section> : verdict ? <section className="case-ending" ref={scene} tabIndex={-1}>
      {reading ? <>
        {paragraphs.slice(2,-1).map((p,i) => <p key={i} className={i === 1 ? 'last-voice' : ''}>{p}</p>)}
        <button className="primary reply-to-roll" onClick={() => {
          soundEngine.silenceScore(4);
          soundEngine.playSfx('belfry');
          store.clearGame(verdict);
        }}>네. 제가 여기 있습니다.</button>
      </> : <>
        <p>{paragraphs[0]}</p><p>{paragraphs[1]}</p>
        <button className="primary" onClick={() => {
          setReading(true);
          soundEngine.playSfx('belfry');
        }}>종을 울린다</button>
      </>}
    </section> : <>
      <strong>탐정 라이프 {state.lives}/3 <span aria-hidden="true">{'♥'.repeat(state.lives)}{'♡'.repeat(3-state.lives)}</span></strong>
      {pending && <p role="status">추리 결과를 확인하는 중…</p>}
      {feedback && <p className="note-box" role="status" ref={feedbackRef} tabIndex={-1}>{feedback}</p>}
      {!state.lives ? <div className="dialog-actions">
        <button className="primary" onClick={() => {
          store.retry();
          onReview?.();
          setFeedback('');
          setSuspect('');
          setEvidence('');
          setMotive('');
        }}>수첩을 다시 보고 재도전</button>
      </div> : <fieldset className="accusation" disabled={pending}>
        <legend>누가 종을 멈췄습니까?</legend>
        {episode.usingMock && <p className="story-count">마을의 사연 {stories}/3 · S 등급은 100점과 사연 두 가지가 필요합니다.</p>}
        {suspectOptions.map(id => <button key={id} aria-pressed={suspect === id} onClick={() => {
          if (suspect === id) return;
          setSuspect(id);
          setLine(null);
          setEvidence('');
          setMotive('');
        }}>{episode.npcs.find(npc => npc.id === id)?.name}</button>)}
        {suspect && <div className="hearing-columns"><section>
          <h3>모순된 문장을 선택하세요</h3>
          {statements[suspect].map((sentence, index) =>
            <button className="statement" key={index} aria-pressed={line === index} onClick={() => {
              if (line === index) return;
              setLine(index);
              setEvidence('');
              setMotive('');
            }}>{sentence}</button>)}
        </section>
        <section>
          <h3>수첩에서 반박 증거 선택</h3>
          {line == null ? <p>먼저 증언에서 한 문장을 고르세요.</p> : <>
            {episode.usingMock ? <EvidenceCards clues={clues} selectedId={evidence} onChoose={id => { setEvidence(id); setMotive(''); }} /> :
              clues.map(item => <button key={item.id} aria-pressed={evidence === item.id}
                onClick={() => setEvidence(item.id)}>{item.title}</button>)}
            {evidence && <p className="lead-slip">{clues.find(item => item.id === evidence)?.description}</p>}
          </>}
        </section></div>}
        {line !== null && <>
          {episode.usingMock && evidence && <div>
            <h3>그는 왜 종을 멈췄을까요?</h3>
            {episode.deduction.motiveOptions.map(option =>
              <button key={option.id} aria-pressed={motive === option.id} onClick={() => setMotive(option.id)}>{option.label}</button>)}
          </div>}
          <button disabled={!evidence || (episode.usingMock && !motive)} className="primary" onClick={submit}>증언을 반박한다</button>
        </>}
      </fieldset>}
    </>}
  </GameDialog>;
}
