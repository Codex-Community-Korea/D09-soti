import { Component, Suspense, useEffect, useRef, useState } from 'react';
import { FallbackMapViewer, WorldMapViewer, gameRequest, loadEpisode, requestNpcDialogue } from './adapters/dataLoader.js';
import { createGameStore, useGameStore } from './store/useGameStore.js';
import { soundEngine } from './services/soundEngine.js';
import { FieldHud, TitleScreen, VillageAtlas } from './components/ui/FieldHud.jsx';
import Opening from './components/ui/Opening.jsx';
import Portrait from './components/ui/Portrait.jsx';
import DialogueBox from './components/ui/DialogueBox.jsx';
import PuzzleModal from './components/ui/PuzzleModal.jsx';
import DetectiveNotebook from './components/ui/DetectiveNotebook.jsx';
import DeductionModal from './components/ui/DeductionModal.jsx';
import { rooms } from './adapters/villageLayout.js';
import field from './data/field.json' with { type: 'json' };
import { nextLead } from './data/investigation.js';
import { towerWitness } from './data/fieldNotes.js';
import Accusation from './components/ui/Accusation.jsx';

import './styles/expansion.css';
import GameDialog, { GameNotice } from './components/ui/GameDialog.jsx';

class MapBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? this.props.fallback : this.props.children; }
}

function SoundControls() {
  const [muted, setMuted] = useState(soundEngine.muted);
  const [music, setMusic] = useState(soundEngine.bgmEnabled);
  const [volume, setVolume] = useState(soundEngine.volume);
  return (
    <div className="sound-controls">
      <button type="button" aria-pressed={muted} onClick={() => {
        soundEngine.setMuted(!muted);
        setMuted(!muted);
      }}>{muted ? '음소거 중' : '음소거'}</button>
      <button type="button" aria-pressed={music} onClick={() => setMusic(soundEngine.toggleBgm())}>
        BGM {music ? '켜짐' : '꺼짐'}
      </button>
      <label>볼륨 <input type="range" min="0" max="100" value={Math.round(volume * 100)}
        onChange={event => {
          const value = Number(event.target.value) / 100;
          soundEngine.setVolume(value);
          setVolume(value);
        }} /></label>
    </div>
  );
}

function Game({ episode, store, startInOpening, onNewGame }) {
  const state = useGameStore(store);
  const [activeNpcId, setActiveNpcId] = useState(null);
  const [openPuzzleId, setOpenPuzzleId] = useState(null);
  const [notebook, setNotebook] = useState(null);
  const [deduction, setDeduction] = useState(false);
  const [reset, setReset] = useState(false);
  const [reply, setReply] = useState(null);
  const [pending, setPending] = useState(false);
  const [useAI, setUseAI] = useState(false);
  const [lastDelivery, setLastDelivery] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [observation, setObservation] = useState('');
  const [neighborhood, setNeighborhood] = useState('');
  const dialogueRequest = useRef(null);
  const inspectRequest = useRef(null);
  const replyKey = useRef(0);
  const noticeTimer = useRef(null);
  const activeNpc = episode.npcs.find(npc => npc.id === activeNpcId);
  const puzzle = episode.puzzles.find(entry => entry.id === openPuzzleId);
  const coreCount = store.coreCount(state);
  const [phase, setPhase] = useState(startInOpening ? 'opening' : 'title');
  const started = phase === 'game';
  const landing = phase === 'landing';
  const openingCamera = useRef(0);
  const resume = Boolean(coreCount || state.solvedPuzzles.length || state.metNpcIds.length ||
    state.inspectedObjects.length || state.foundCoins.length || state.anomalySeen ||
    state.indoors || state.currentZoneId !== 'zone_plaza');
  const navigation = useRef(null);
  const [anomaly, setAnomaly] = useState(null);
  useEffect(() => {
    if (anomaly === 'silence') {
      soundEngine.silenceScore(1.5);
      const pause = setTimeout(() => setAnomaly('rupture'), 1500);
      return () => clearTimeout(pause);
    }
    if (anomaly !== 'rupture') return;
    soundEngine.playSfx('belfry');
    const timer = setTimeout(() => {
      store.rememberAnomaly();
      setAnomaly('witness');
    }, 1550);
    return () => clearTimeout(timer);
  }, [anomaly, store]);
  function finishAnomaly() {
    setAnomaly(null);
    notify('시계탑 목격담을 기록했습니다. 단서 목록(I)에서 다시 읽을 수 있습니다.');
  }
  const blocked = Boolean(anomaly || !started || observation || activeNpc || puzzle || notebook || deduction || reset);

  function notify(message) {
    clearTimeout(noticeTimer.current);
    setNotice(message);
    noticeTimer.current = setTimeout(() => setNotice(''), 3900);
  }

  useEffect(() => {
    soundEngine.setBgmMood(startInOpening ? 'prologue' : 'title');
    void soundEngine.unlock(false);
    const unlock = async () => {
      if (await soundEngine.unlock()) {
        window.removeEventListener('pointerdown', unlock, true);
        window.removeEventListener('keydown', unlock, true);
      }
    };
    window.addEventListener('pointerdown', unlock, true);
    window.addEventListener('keydown', unlock, true);
    return () => {
      window.removeEventListener('pointerdown', unlock, true);
      window.removeEventListener('keydown', unlock, true);
      clearTimeout(noticeTimer.current);
      soundEngine.stopIntro();
      soundEngine.stopMusic();
      dialogueRequest.current?.abort();
      inspectRequest.current?.abort();
    };
  }, []);

  useEffect(() => {
    const keydown = event => {
      if (event.defaultPrevented || event.ctrlKey || event.altKey || event.metaKey || event.repeat) return;
      const target = event.target;
      if (target instanceof Element && target.closest('input, textarea, select, [contenteditable]')) return;
      if (!started || event.shiftKey) return;
      const key = event.key.toLowerCase();
      if (anomaly === 'witness' && key === 'e') {
        event.preventDefault();
        finishAnomaly();
        return;
      }
      if (observation && key === 'e') {
        event.preventDefault();
        setObservation('');
        return;
      }
      const mode = ({ n: 'browse', i: 'clues', m: 'map', escape: 'settings' })[key];
      if (!mode || (blocked && !notebook && !(activeNpc && !puzzle && ['browse','clues'].includes(mode)))) return;
      if (notebook && key === 'escape') {
        event.preventDefault();
        setNotebook(null);
        return;
      }
      event.preventDefault();
      setNotebook(current => current === mode ? null : mode);
    };
    window.addEventListener('keydown', keydown);
    return () => window.removeEventListener('keydown', keydown);
  }, [blocked, anomaly, started, observation, activeNpc, puzzle, notebook]);

  useEffect(() => {
    const mood = phase === 'title' ? 'title' : phase === 'opening' ? 'prologue' :
      deduction ? 'deduction' : puzzle ? 'puzzle' : 'mystery_town';
    soundEngine.setBgmMood(mood, landing ? 3.8 : undefined);
  }, [phase, landing, deduction, puzzle]);

  function onClue(id, delay = 0, showNotice = true) {
    const generation = store.getGeneration();
    if (delay) setTimeout(() => {
      if (generation === store.getGeneration()) soundEngine.playSfx('clue_get');
    }, delay);
    else soundEngine.playSfx('clue_get');
    if (showNotice) {
      const clue = episode.clues.find(item => item.id === id);
      if (clue) notify(`새 단서 · ${clue.title}`);
    }
  }

  function onZoneChange(id) {
    if (store.changeZone(id)) {
      inspectRequest.current?.abort();
      inspectRequest.current = null;
      setObservation('');
    }
  }

  function onInteractNPC(id) {
    const npc = episode.npcs.find(item => item.id === id && item.zoneId === store.getState().currentZoneId);
    if (!npc || blocked) return;
    store.meetNpc(id);
    setError('');
    setReply(null);
    setActiveNpcId(id);
    speak('talk', null, npc);
  }

  async function speak(mode, clueId = null, npc = activeNpc) {
    if (!npc || dialogueRequest.current) return;
    const controller = new AbortController();
    dialogueRequest.current = controller;
    const current = store.getState();
    const generation = store.getGeneration();
    setPending(true);
    setError('');
    try {
      const result = await requestNpcDialogue({
        episodeId: current.episodeId, npcId: npc.id, mode, playerMessage: '', presentedClueId: clueId,
        useAI: useAI && mode === 'interrogate',
        ...current.dialogueTurns[npc.id],
        gameState: {
          trustScore: current.npcTrustMap[npc.id],
          collectedClues: current.collectedClues, solvedPuzzles: current.solvedPuzzles,
          inspectedObjects: current.inspectedObjects,
        },
      }, controller.signal);
      if (controller.signal.aborted || generation !== store.getGeneration()) return;
      if (mode === 'interrogate') setLastDelivery(result.source);
      const gained = store.applyDialogue(npc.id, mode, clueId, result);
      if (result.soundEffect) soundEngine.playSfx(result.soundEffect);
      if (result.recordedDenial) notify('아서의 증언을 수첩에 기록했습니다.');
      if (gained) onClue(result.unlockedClueId, result.soundEffect ? 330 : 0);
      setReply({ ...result, key: ++replyKey.current });
    } catch (failure) {
      if (!controller.signal.aborted) setError(failure.message);
    } finally {
      if (dialogueRequest.current === controller) {
        dialogueRequest.current = null;
        setPending(false);
      }
    }
  }

  function closeDialogue() {
    dialogueRequest.current?.abort();
    dialogueRequest.current = null;
    setPending(false);
    setActiveNpcId(null);
  }

  async function onCoin(item) {
    const generation = store.getGeneration();
    try {
      const reply = await gameRequest('coin', { id: item.id, room: sceneId, found: state.foundCoins });
      if (generation === store.getGeneration() && store.collectCoin(item.id, reply.amount)) {
        soundEngine.playSfx('hint_open');
        notify(item.label + ' · 힌트 코인 +1');
      }
    } catch (failure) {
      if (generation === store.getGeneration()) notify(failure.message);
    }
  }

  function openPuzzle(id) {
    soundEngine.playSfx('puzzle_start');
    setOpenPuzzleId(id);
  }

  async function onInspectObject(id) {
    if (blocked || inspectRequest.current) return;
    const current = store.getState();
    if (episode.usingMock && id === 'obj_mansion_04' && !current.solvedPuzzles.includes('puz_005')) {
      openPuzzle('puz_005');
      return;
    }
    if (episode.usingMock && id === 'obj_bell_01') {
      if (current.isDeductionReady) setDeduction(true);
      else notify(nextLead(current));
      return;
    }
    const inspected = current.inspectedObjects.includes(id);
    const generation = store.getGeneration();
    const controller = new AbortController();
    inspectRequest.current = controller;
    try {
      const result = await gameRequest('inspect', { objectId: id, zoneId: current.currentZoneId, inspected,
        inspectedObjects: current.inspectedObjects, solvedPuzzles: current.solvedPuzzles }, controller.signal);
      if (controller.signal.aborted || generation !== store.getGeneration()) return;
      const gained = store.inspect(id, result);
      setObservation(result.comment);
      if (!inspected && result.coin) {
        notify(`번뜩임 +${result.coin}`);
        soundEngine.playSfx('hint_open');
      }
      if (gained) onClue(result.clueId);
    } catch (failure) {
      if (!controller.signal.aborted && generation === store.getGeneration()) setObservation(failure.message);
    } finally {
      if (inspectRequest.current === controller) inspectRequest.current = null;
    }
  }

  const allNpcs = episode.npcs.map(({ id, name, puzzleId, zoneId }) => ({
    id, name, zoneId, hasUnreadHint: !state.metNpcIds.includes(id) || Boolean(
      (state.pendingPuzzles[id] ?? puzzleId) && !state.solvedPuzzles.includes(state.pendingPuzzles[id] ?? puzzleId)),
  }));
  const useTrackMap = episode.useTrackMap && WorldMapViewer !== FallbackMapViewer;
  const mapProps = {
    currentZoneId: state.currentZoneId,
    unlockedZones: state.unlockedZones,
    collectedObjectIds: state.inspectedObjects,
    npcsInZone: allNpcs.filter(npc => npc.zoneId === state.currentZoneId).map(({ zoneId, ...npc }) => npc),
    onZoneChange, onInteractNPC, onInspectObject,
  };
  const sceneId = state.currentZoneId === 'zone_topfloor' ? 'zone_topfloor' :
    state.upstairs ? state.currentZoneId.replace('zone_', 'upper_') : state.indoors ? state.sideRoom ?? state.currentZoneId : 'town';
  const room = episode.usingMock && (field.floors[sceneId] ?? rooms[sceneId]);
  const gearOpen = state.solvedPuzzles.includes('puz_004') || state.gameCleared;
  const fallback = <FallbackMapViewer {...mapProps} allNpcs={allNpcs}
    focusNpcId={activeNpcId} anomaly={anomaly} onAnomaly={state.anomalySeen || state.gameCleared ? null : setAnomaly}
    playing={started || landing} openingCamera={landing ? openingCamera : null}
    expanded={episode.usingMock} room={room} onNeighborhood={setNeighborhood} navigation={navigation}
    sceneId={episode.usingMock ? sceneId : undefined} onCoin={onCoin} foundCoins={state.foundCoins} coreCount={coreCount} gearOpen={gearOpen}
    onPassage={(indoors, upstairs, roomId) => {
      inspectRequest.current?.abort();
      inspectRequest.current = null;
      setObservation('');
      store.setIndoors(indoors, upstairs, roomId);
    }}
    objects={episode.objects} zones={episode.zones} blocked={blocked} gameCleared={state.gameCleared}
    onTowerEnter={() => {
      if (episode.usingMock && !gearOpen) openPuzzle('puz_004');
      else if (gearOpen || store.getState().isDeductionReady) onZoneChange('zone_topfloor');
      else notify('최상층 계단이 잠겨 있습니다. 핵심 단서 6개가 필요합니다.');
    }}
    onStartDeduction={episode.deduction ? () => setDeduction(true) : undefined} />;
  const zone = room ? { ...episode.zones[state.currentZoneId], ...room } : episode.zones[state.currentZoneId];
  const goal = episode.usingMock ? nextLead(state) : state.gameCleared ? '사건 해결 완료' : state.isDeductionReady ?
    state.currentZoneId === 'zone_topfloor' || useTrackMap ? '시계탑 최상층에서 거대 종을 조사하세요.' :
      '시계탑 기계실 오른쪽 계단으로 올라가세요.' : episode.objective;
  const location = room ? zone.name : neighborhood || zone.name;
  const closeTool = () => setNotebook(null);
  return (
    <GameNotice.Provider value={notice}><div className="track-game">
      <main className="map-frame" inert={!started ? true : undefined} aria-label="마을 탐험">
            <Suspense fallback={fallback}>
              <MapBoundary fallback={fallback}>
                {useTrackMap ? <WorldMapViewer {...mapProps} /> : fallback}
              </MapBoundary>
            </Suspense>
      </main>
      {!startInOpening && !started && !landing && <div inert={phase !== 'title'}>
        <TitleScreen resume={resume} start={() => setPhase(resume ? 'game' : 'opening')} />
      </div>}
      {(phase === 'opening' || landing) && <Opening setPhase={setPhase} camera={openingCamera} />}
      {started && !anomaly && <FieldHud location={location} goal={goal} open={setNotebook} score={state.picarats} count={coreCount}
          coins={episode.usingMock ? state.hintCoins : null} />}
      {notebook === 'settings' && <GameDialog title="게임 설정" onClose={closeTool}>
        <SoundControls />
        {episode.usingMock && <section className="note-box direction-choice">
          <h3>주민 대사 연출</h3>
          {episode.aiAvailable ? <>
            <label><input type="checkbox" checked={useAI} onChange={e => setUseAI(e.target.checked)} /> 중요한 증거를 제시할 때 OpenAI로 대사 선택</label>
            <p>켜면 일부 추궁에서 게임 속 상황을 전송하며 API 비용이 발생할 수 있습니다. 응답이 늦으면 즉시 준비된 대사를 씁니다.</p>
            {lastDelivery && <small>최근 증거 반응 · {lastDelivery === 'openai' ? 'OpenAI 선택' : '로컬 대사'}</small>}
          </> : <p>로컬 대사로 진행 중입니다. 서버에 키를 설정하면 이곳에서 선택할 수 있습니다.</p>}
        </section>}
        <div className="dialog-actions"><button onClick={() => { closeTool(); setReset(true); }}>새 게임</button></div>
      </GameDialog>}
      {notebook === 'map' && !useTrackMap && <VillageAtlas location={location} onClose={closeTool}
        position={!room && navigation.current?.position}
        travel={!room && !activeNpc ? point => { closeTool(); navigation.current?.walk(point); } : null} />}
      {anomaly === 'witness' && <GameDialog title="부엉이" className="dialogue-dialog" onClose={finishAnomaly}>
        <div className="dialogue-stage investigation">
          <Portrait id="npc_owl" name="부엉이" useLocalSprite />
          <div className="dialogue-paper"><p className="dialogue-line">{towerWitness.text}</p></div>
        </div>
        <div className="dialog-actions"><button onClick={finishAnomaly}>계속　E</button></div>
      </GameDialog>}
      {observation && <GameDialog title="현장 조사" className="dialogue-dialog" onClose={() => setObservation('')}>
        <div className="dialogue-stage investigation">
          <Portrait id="npc_detective" name="탐정" useLocalSprite={episode.usingMock} />
          <div className="dialogue-paper"><p className="dialogue-line">{observation}</p></div>
        </div>
        <div className="dialog-actions"><button onClick={() => setObservation('')}>계속　E</button></div>
      </GameDialog>}
      {started && useTrackMap && state.isDeductionReady && episode.deduction && <div className="track-verdict">{state.currentZoneId === 'zone_topfloor' ?
                <button type="button" className="primary" onClick={() => setDeduction(true)}>{state.gameCleared ? '진엔딩 다시 보기' : '최종 추리 시작'}</button> :
                <button type="button" onClick={() => onZoneChange('zone_topfloor')}>시계탑 최상층으로 이동</button>}</div>}

      {!blocked && <div className="toast-zone" role="status">{notice && <div className="toast">{notice}</div>}</div>}
      {activeNpc && !puzzle && <DialogueBox key={activeNpc.id} npc={activeNpc} reply={reply} pending={pending} error={error}
        useLocalSprite={episode.usingMock}
        canReviewOpening={state.dialogueTurns[activeNpc.id]?.dialogueTurn > 0}
        puzzleId={state.pendingPuzzles[activeNpc.id] && !state.solvedPuzzles.includes(state.pendingPuzzles[activeNpc.id]) ?
          state.pendingPuzzles[activeNpc.id] : null}
        canPresent={state.collectedClues.length > 0}
        onTalk={() => speak('talk')}
        onChooseEvidence={() => setNotebook('evidence')} onPuzzle={openPuzzle} onClose={closeDialogue} />}
      {puzzle && <PuzzleModal key={puzzle.id} puzzle={puzzle} npcId={activeNpcId} state={state} store={store}
        onClue={onClue} onClose={() => setOpenPuzzleId(null)} />}
      {deduction && episode.deduction && (episode.deduction.statements ?
        <Accusation episode={episode} state={state} store={store}
          onReview={() => { setDeduction(false); setNotebook('clues'); }} onClose={() => setDeduction(false)} /> :
        <DeductionModal episode={episode} state={state} store={store} onClose={() => setDeduction(false)} />)}
      {reset && <GameDialog title="새 게임을 시작할까요?" onClose={() => setReset(false)}>
        <p>현재 수사 기록을 지우고 오프닝부터 다시 시작합니다.</p>
        <div className="dialog-actions"><button type="button" onClick={() => setReset(false)}>취소</button>
          <button type="button" className="primary" onClick={onNewGame}>새 수사 시작</button></div>
      </GameDialog>}
      {(notebook === 'browse' || notebook === 'clues' || notebook === 'evidence' || (useTrackMap && notebook === 'map')) &&
        <DetectiveNotebook key={notebook} mode={notebook} episode={episode} state={state} coreCount={coreCount}
        chooseEvidence={notebook === 'evidence'} onClose={() => setNotebook(null)}
        onZoneChange={!useTrackMap || activeNpc || deduction || reset ? null : id => { onZoneChange(id); setNotebook(null); }}
        onPresent={activeNpc && !puzzle && !pending ? id => {
          setNotebook(null);
          speak('interrogate', id);
        } : null} />}
    </div></GameNotice.Provider>
  );
}

export default function App() {
  const [loaded, setLoaded] = useState(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [restartCount, setRestartCount] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    loadEpisode(controller.signal).then(episode => {
      if (!controller.signal.aborted) setLoaded({ episode, store: createGameStore(episode) });
    }).catch(failure => {
      if (!controller.signal.aborted) setError(failure.message);
    });
    return () => controller.abort();
  }, [attempt]);
  if (loaded) return <Game key={restartCount} {...loaded} startInOpening={restartCount > 0} onNewGame={() => {
    loaded.store.reset();
    setRestartCount(count => count + 1);
  }} />;
  return <main className="boot-screen">

    {error ? <><p role="alert">{error}</p><button type="button" className="primary" onClick={() => {
      setError('');
      setAttempt(attempt + 1);
    }}>다시 불러오기</button></> : <p role="status">수사 기록을 불러오는 중…</p>}
  </main>;
}
