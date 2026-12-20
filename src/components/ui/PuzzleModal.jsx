import { useEffect, useRef, useState } from 'react';
import CasePuzzle from './CasePuzzle.jsx';
import GameDialog from './GameDialog.jsx';
import { gameRequest } from '../../adapters/dataLoader.js';
import { soundEngine } from '../../services/soundEngine.js';

const categories = { logic: '논리', mechanism: '기계 장치', observation: '관찰', lateral_thinking: '발상의 전환' };

export default function PuzzleModal({ puzzle, npcId, store, state, onClue, onClose }) {
  const gear = puzzle.id === 'puz_004' && !npcId;
  const lock = gear || (puzzle.id === 'puz_005' && !npcId);
  const [answer, setAnswer] = useState(lock ? (gear ? '111' : '000') : '');
  function turn(index, delta) {
    const limit = gear ? 2 : 10;
    setAnswer(value => [...value].map((digit, i) => i === index ? (Number(digit) + delta + limit) % limit : digit).join(''));
  }
  const [feedback, setFeedback] = useState('');
  const [result, setResult] = useState(null);
  const [pending, setPending] = useState(false);
  const activeRequest = useRef(null);
  const primaryAction = useRef(null);
  const returnFocus = useRef(null);
  const hints = state.puzzleHints[puzzle.id] ?? [];
  const freeHint = !!puzzle.interaction && !hints.length;
  const diagram = puzzle.svgDiagram?.replace(/<svg\b(?![^>]*\bxmlns=)/i, '<svg xmlns="http://www.w3.org/2000/svg"');

  useEffect(() => () => activeRequest.current?.abort(), []);
  useEffect(() => {
    if (pending || !returnFocus.current) return;
    const previous = returnFocus.current;
    const target = !result && previous.isConnected && !previous.disabled ? previous : primaryAction.current;
    target?.focus();
    returnFocus.current = null;
  }, [pending, result]);

  function close() {
    activeRequest.current?.abort();
    onClose();
  }

  async function request(action, payload) {
    if (activeRequest.current) return;
    const controller = new AbortController();
    activeRequest.current = controller;
    returnFocus.current = document.activeElement;
    const generation = store.getGeneration();
    setPending(true);
    setFeedback('');
    try {
      const reply = await gameRequest(action, { puzzleId: puzzle.id, ...payload,
        collectedClues: state.collectedClues, inspectedObjects: state.inspectedObjects }, controller.signal);
      if (controller.signal.aborted || generation !== store.getGeneration()) return;
      if (action === 'hint') {
        if (store.openHint(puzzle.id, payload.index, reply)) soundEngine.playSfx('hint_open');
        else setFeedback(lock ? '힌트 코인이 필요합니다.' : '힌트를 열려면 번뜩임 3개가 필요합니다.');
      } else {
        const gained = store.solvePuzzle(puzzle.id, npcId, reply);
        soundEngine.playSfx(reply.correct ? 'correct' : 'wrong');
        if (gained) onClue(reply.clueId, 450);
        if (reply.correct) setResult(reply);
        else {
          const prompt = {
            manifest: '양쪽이 같은 줄은 빼고, 달라진 줄만 모두 표시해 보세요.',
            seal: '찢긴 칸은 제외하고 위아래 두 줄을 다시 맞춰 보세요.',
            music: '음표의 높이를 비교하고 종이 겹칠 자리를 골라 보세요.',
            watch: '시계가 실제보다 빠르면 기록된 시각에서 오차를 빼야 합니다.',
            arc: '가장 위의 첫 자국부터 번호를 따라가 보세요.',
          }[puzzle.interaction] ?? (gear ? '이웃한 톱니가 같은 방향을 보고 있나요?' : '다시 한번 살펴보세요.');
          setFeedback(prompt + '　번뜩임 −' + Math.min(state.picarats, reply.penalty));
        }
      }
    } catch (error) {
      if (!controller.signal.aborted) setFeedback(error.message);
    } finally {
      activeRequest.current = null;
      if (!controller.signal.aborted) setPending(false);
    }
  }

  return (
    <GameDialog title={puzzle.title} onClose={close} className="puzzle-dialog" onKeyDownCapture={event => {
      if (event.repeat && (event.key === 'Enter' || event.key === ' ' && event.target.closest('button, input[type="radio"]'))) {
        event.preventDefault();
      }
    }}>
      <div className="puzzle-meta">
        <span>수수께끼 {puzzle.id.slice(-3)}</span><span>{categories[puzzle.category] ?? puzzle.category}</span>
        <span>✦ {puzzle.picarats} 번뜩임</span>
      </div>
      {result ? (
        <div className="puzzle-success">
          <div aria-hidden="true" className="result-seal">✦</div>
          <h3>번뜩임!</h3>
          <p>{result.explanation}</p>
          <button type="button" ref={primaryAction} className="primary" onClick={close}>수사 계속하기</button>
        </div>
      ) : (
        <>
          <p className="puzzle-question">{puzzle.question}</p>
          {diagram && <img className="puzzle-diagram" alt={puzzle.diagramAlt ?? '수수께끼 도식'}
            src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(diagram)}`} />}
          <form onSubmit={event => {
            event.preventDefault();
            const submitted = new FormData(event.currentTarget).get('answer');
            if (typeof submitted === 'string' && submitted.trim()) request('puzzle', { answer: submitted });
          }}>
            {puzzle.interaction ? <CasePuzzle {...{ puzzle, answer, setAnswer, pending }} /> : lock ? <div className="mechanism">
              <input type="hidden" name="answer" value={answer} />
              {gear && <span role="img" aria-label="고정 기어 · 시계 방향">⚙ ↻</span>}
              {[...answer].map((digit, index) => <div key={index}>
                <button type="button" disabled={pending} aria-label={gear ?
                  `${index + 1}번 기어 전환 · ${digit === '1' ? '시계 방향' : '반시계 방향'}` : `${index + 1}번 자리 올리기`}
                  onClick={() => turn(index, 1)}>{gear ? <><b>⚙</b>{digit === '1' ? '↻' : '↺'}</> : '▲'}</button>
                {!gear && <><strong>{digit}</strong><button type="button" disabled={pending}
                  aria-label={`${index+1}번 자리 내리기`} onClick={() => turn(index, -1)}>▼</button></>}
              </div>)}
            </div> : puzzle.answerType === 'multiple_choice' ? (
              <fieldset className="choice-list">
                <legend>보기</legend>
                {puzzle.options?.map((option, i) => (
                  <label key={i} data-selected={answer === option}>
                    <input type="radio" name="answer" value={option} checked={answer === option}
                      onChange={() => setAnswer(option)} disabled={pending} />{option}
                  </label>
                ))}
              </fieldset>
            ) : (
              <label className="answer-field">정답
                <input name="answer" value={answer} maxLength={200} onChange={event => setAnswer(event.target.value)} disabled={pending} />
              </label>
            )}
            {feedback && <p className="status-error" role="status">{feedback}</p>}
            {pending && <p role="status">응답을 기다리는 중…</p>}
            <div className="dialog-actions">
              {hints.length < 3 && <button type="button" disabled={pending || (lock ? state.hintCoins < 1 : !freeHint && state.picarats < 3)}
                onClick={() => request('hint', { index: hints.length, hintCoins: state.hintCoins })}>
                {hints.length + 1}단계 {lock ? `힌트 코인 사용 · 보유 ${state.hintCoins}` : freeHint ? '힌트 · 무료' : '힌트 · 3 ✦'}</button>}
              <button type="submit" ref={primaryAction} className="primary" disabled={pending || !answer.trim()}>정답 제출</button>
            </div>
          </form>
          {hints.length > 0 && <ol className="hint-list">{hints.map((hint, index) => <li key={index}>{hint}</li>)}</ol>}
        </>
      )}
    </GameDialog>
  );
}
