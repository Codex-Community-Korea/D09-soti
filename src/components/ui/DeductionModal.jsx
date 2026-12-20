import { useEffect, useRef, useState } from 'react';
import GameDialog from './GameDialog.jsx';
import { gameRequest } from '../../adapters/dataLoader.js';
import { soundEngine } from '../../services/soundEngine.js';

const stages = ['진범 지목', '결정적 증거 선택', '범행 동기 추리'];

export default function DeductionModal({ episode, state, store, onClose }) {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState(['', '', '']);
  const [hint, setHint] = useState('');
  const [pending, setPending] = useState(false);
  const activeRequest = useRef(null);
  const deduction = episode.deduction;
  const options = step === 0 ? deduction.suspectOptions.map(id => ({
    id, label: episode.npcs.find(npc => npc.id === id)?.name ?? id,
  })) : step === 1 ? deduction.evidenceOptions.filter(id => state.collectedClues.includes(id)).map(id => ({
    id, label: episode.clues.find(clue => clue.id === id)?.title ?? id,
  })) : deduction.motiveOptions;

  useEffect(() => () => activeRequest.current?.abort(), []);

  function close() {
    activeRequest.current?.abort();
    onClose();
  }

  async function submit(event) {
    event.preventDefault();
    if (activeRequest.current || !answers[step]) return;
    if (step < 2) {
      setStep(step + 1);
      return;
    }
    const controller = new AbortController();
    activeRequest.current = controller;
    setPending(true);
    setHint('');
    const generation = store.getGeneration();
    try {
      const [culpritId, evidenceId, motiveId] = answers;
      const result = await gameRequest('deduction', {
        culpritId, evidenceId, motiveId, zoneId: state.currentZoneId, collectedClues: state.collectedClues, picarats: state.picarats,
      }, controller.signal);
      if (controller.signal.aborted || generation !== store.getGeneration()) return;
      soundEngine.playSfx(result.correct ? 'correct' : 'wrong');
      if (result.correct) store.clearGame(result);
      else {
        setHint(result.hint);
        setStep(0);
      }
    } catch (error) {
      if (!controller.signal.aborted) setHint(error.message);
    } finally {
      activeRequest.current = null;
      if (!controller.signal.aborted) setPending(false);
    }
  }

  return (
    <GameDialog title="최종 추리" onClose={close} className="deduction-dialog">
      {state.ending ? (
        <div className="puzzle-success">
          <div className="result-seal" aria-label="최종 랭크">{state.ending.rank}</div>
          <h3>진엔딩 · True Ending</h3>
          <p>{state.ending.text}</p>
          <p>최종 번뜩임 {state.picarats} · {state.ending.rank} 랭크</p>
          <button type="button" className="primary" autoFocus onClick={close}>사건 기록 닫기</button>
        </div>
      ) : (
        <form onSubmit={submit}>
          <ol className="deduction-steps">{stages.map((stage, index) => <li key={stage}
            aria-current={index === step ? 'step' : undefined}>{stage}</li>)}</ol>
          {hint && <p className="note-box" role="status">{hint}</p>}
          {pending && <p role="status">추리 결과를 확인하는 중…</p>}
          <fieldset className="choice-list">
            <legend>{stages[step]}</legend>
            {options.map(option => <label key={option.id} data-selected={answers[step] === option.id}>
              <input type="radio" name={`deduction-${step}`} checked={answers[step] === option.id} disabled={pending}
                onChange={() => setAnswers(values => values.map((value, i) => i === step ? option.id : value))} />{option.label}
            </label>)}
          </fieldset>
          <div className="dialog-actions">
            {step > 0 && <button type="button" disabled={pending} onClick={() => setStep(step - 1)}>이전</button>}
            <button type="submit" className="primary" disabled={!answers[step] || pending}>{step === 2 ? '추리 확정' : '다음'}</button>
          </div>
        </form>
      )}
    </GameDialog>
  );
}
