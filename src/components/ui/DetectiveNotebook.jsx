import { useState } from 'react';
import { discoveries, nextLead, records } from '../../data/investigation.js';
import EvidenceCards from './EvidenceCards.jsx';
import GameDialog from './GameDialog.jsx';
import { bartonWrist, towerWitness } from '../../data/fieldNotes.js';

const tabs = ['수집한 단서', '인물 수첩', '사건 개요 & 지도'];

export default function DetectiveNotebook({ mode, episode, state, coreCount, chooseEvidence, onPresent, onZoneChange, onClose }) {
  const [tab, setTab] = useState(mode === 'map' ? 2 : mode === 'browse' ? 1 : 0);
  const [selectedId, setSelectedId] = useState(state.collectedClues.at(-1));
  const clues = state.collectedClues.map(id => episode.clues.find(clue => clue.id === id)).filter(Boolean);
  const selected = clues.find(clue => clue.id === selectedId) ?? clues[0];
  const journal = state.inspectedObjects.map(id => ({
    id, title: episode.objects.find(item => item.id === id)?.label, note: state.fieldJournal?.[id],
  })).filter(entry => entry.note);
  const sawBarton = episode.usingMock && state.dialogueTurns.npc_barton?.dialogueTurn > 0;
  const sawTower = episode.usingMock && state.anomalySeen;
  return (
    <GameDialog title={mode === 'clues' ? '단서 목록' : mode === 'map' ? '전체 지도' : '수사 수첩'} onClose={onClose} className="notebook-dialog">
      {chooseEvidence && <p className="note-box">주민에게 제시할 단서를 선택하세요.</p>}
      {mode === 'browse' && <nav className="notebook-tabs" aria-label="수첩 분류">
        {tabs.map((label, index) => <button className="index-tab" type="button" key={label} aria-pressed={index === tab}
          onClick={() => setTab(index)}>{label}</button>)}
      </nav>}
      {tab === 0 && (
        <div className="notebook-content">
          {!chooseEvidence && episode.usingMock && <details className="note-box archive">
            <summary>현장 수첩 · {journal.length}곳　{state.sealChallenged && '아서의 증언'}</summary>
            {state.sealChallenged && <blockquote>아서 “그날 밤 저는 정지 레버를 한 번도 당기지 않았습니다.”</blockquote>}
            {journal.map(entry => <details key={entry.id}><summary>{entry.title}</summary><p>{entry.note}</p></details>)}
          </details>}
          {!chooseEvidence && (sawBarton || sawTower) && <section className="field-notes" aria-label="현장 관찰 기록">
            {sawBarton && <details className="note-box">
              <summary>{bartonWrist.title}</summary>
              <p>{bartonWrist.quote}</p>
              <p><strong>관찰</strong> · {bartonWrist.action}</p>
            </details>}
            {sawTower && <details className="note-box">
              <summary>{towerWitness.title}</summary>
              <p>{towerWitness.text}</p>
            </details>}
          </section>}
          {clues.length === 0 ? <p>기록된 단서가 없습니다. 주민과 대화하거나 현장을 조사하세요.</p> : (
            <>
              {episode.usingMock ? <EvidenceCards clues={clues} selectedId={selected.id} onChoose={setSelectedId} /> :
              <ul className="clue-list">
                {clues.map(clue => <li key={clue.id}><button type="button" aria-pressed={selected?.id === clue.id}
                  onClick={() => setSelectedId(clue.id)}>{clue.isCore ? '◈' : '◇'} {clue.title}</button></li>)}
              </ul>}
              <article className="note-box">
                <h3>{selected.title}</h3><p>{selected.description}</p>
                {onPresent && <button type="button" className="primary" onClick={() => onPresent(selected.id)}>이 단서 제시</button>}
              </article>
            </>
          )}
        </div>
      )}
      {tab === 1 && (
        <div className="notebook-content">
          {state.metNpcIds.length === 0 ? <p>주민을 만나면 이곳에 기록됩니다.</p> : episode.npcs
            .filter(npc => state.metNpcIds.includes(npc.id)).map(npc => {
              const secrets = clues.filter(clue => clue.npcId === npc.id || state.clueSources[clue.id] === npc.id);
              const trust = Math.round(state.npcTrustMap[npc.id]);
              return <article key={npc.id} className="note-box person-note">
                <h3>{npc.name} <small>{npc.role}</small></h3>
                <p>{npc.profile}</p>
                <label>신뢰도 {trust} / 100 <meter min="0" max="100" value={trust}>{trust}</meter></label>
                <h4>밝혀낸 비밀</h4>
                {secrets.length ? <ul>{secrets.map(clue => <li key={clue.id}>{clue.description}</li>)}</ul> : <p>기록 없음</p>}
              </article>;
            })}
        </div>
      )}
      {tab === 2 && (
        <div className="notebook-content">
          <h3>사건 개요</h3><p>{episode.objective}</p>
          {episode.usingMock && <>
            <p className="lead-slip">{nextLead(state)}</p>
            <h4>사고 기록</h4>
            {records.map(([id,label]) => <p key={id}>{state.inspectedObjects.includes(id) ? '✓' : '○'} {label}</p>)}
            <h4>마을의 사연 · S 등급은 100점 이상과 사연 두 가지</h4>
            {discoveries(state).map(([label,done]) => <p key={label}>{done ? '✓' : '○'} {label}</p>)}
          </>}
          <p>{state.gameCleared ? '사건 해결 완료' : state.isDeductionReady ?
            '시계탑 최상층에서 최종 추리를 시작하세요.' : `핵심 단서 ${coreCount} / 6`}</p>
          <ul className="notebook-map">
            {Object.entries(episode.zones).map(([id, zone]) => {
              const unlocked = state.unlockedZones.includes(id);
              return <li key={id}><span>{zone.mark} {zone.name}</span>
                {id === state.currentZoneId ? <strong>현재 위치</strong> : !unlocked ? <span>잠김</span> :
                  onZoneChange ? <button type="button" onClick={() => onZoneChange(id)}>이동</button> : <span>이동 가능</span>}
              </li>;
            })}
          </ul>
        </div>
      )}
    </GameDialog>
  );
}
