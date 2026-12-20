import { useSyncExternalStore } from 'react';
import { startingZones } from '../adapters/zones.js';
import field from '../data/field.json' with { type: 'json' };
import { rooms } from '../adapters/villageLayout.js';

export const initialGameState = {
  episodeId: 'ep01',
  currentZoneId: 'zone_plaza',
  unlockedZones: [...startingZones],
  picarats: 0,
  collectedClues: [],
  solvedPuzzles: [],
  inspectedObjects: [],
  npcTrustMap: { npc_barton: 50, npc_arthur: 50, npc_claire: 50 },
  isDeductionReady: false,
  gameCleared: false,
};

const clampTrust = value => Math.max(0, Math.min(100, value));
const uniqueIds = (values, allowed) => Array.isArray(values) ?
  [...new Set(values.filter(id => allowed.has(id)))] : [];

export function createGameStore(episode, storage) {
  // Keep demonstration evidence separate from the real episode and the classic plaza.
  const key = `subtext-lab:track3:ep01:${episode.usingMock ? 'demo' : 'episode'}`;
  const byId = rows => new Map(rows.map(row => [row.id, row]));
  const clues = byId(episode.clues);
  const puzzles = byId(episode.puzzles);
  const objects = byId(episode.objects);
  const npcs = byId(episode.npcs);
  const listeners = new Set();
  let generation = 0;

  const coreCount = state => state.collectedClues.filter(id => clues.get(id)?.isCore).length;
  function withUnlocks(state) {
    const isDeductionReady = coreCount(state) >= 6 && (!episode.usingMock || state.sealChallenged);
    const towerOpen = isDeductionReady || (episode.usingMock && state.solvedPuzzles.includes('puz_004'));
    const unlockedZones = towerOpen ? [...startingZones, 'zone_topfloor'] : [...startingZones];
    return {
      ...state, isDeductionReady, unlockedZones,
      currentZoneId: unlockedZones.includes(state.currentZoneId) ? state.currentZoneId : 'zone_plaza',
    };
  }

  function hydrate(saved = {}) {
    const trust = Object.fromEntries(episode.npcs.map(npc => {
      const value = saved.npcTrustMap?.[npc.id];
      return [npc.id, clampTrust(Number.isFinite(value) ? value : npc.initialTrust ?? 50)];
    }));
    const pendingPuzzles = Object.fromEntries(Object.entries(saved.pendingPuzzles ?? {})
      .filter(([npcId, puzzleId]) => npcs.has(npcId) && puzzles.has(puzzleId)));
    const puzzleHints = Object.fromEntries(Object.entries(saved.puzzleHints ?? {})
      .filter(([id, hints]) => puzzles.has(id) && Array.isArray(hints))
      .map(([id, hints]) => [id, hints.filter(hint => typeof hint === 'string').slice(0, 3)]));
    const state = withUnlocks({
      ...initialGameState,
      currentZoneId: saved.currentZoneId ?? 'zone_plaza',
      indoors: saved.indoors === true,
      sideRoom: saved.indoors === true && rooms[saved.sideRoom]?.zoneId === saved.currentZoneId && saved.currentZoneId
        ? saved.sideRoom : null,
      dialogueTurns: Object.fromEntries(Object.entries(saved.dialogueTurns ?? {}).filter(([id, value]) =>
        npcs.has(id) && Number.isSafeInteger(value?.dialogueTurn) && value.dialogueTurn >= 0 && typeof value.laterDialogue === 'boolean')),
      upstairs: saved.indoors && saved.upstairs === true && ['zone_mansion','zone_antique'].includes(saved.currentZoneId) || false,
      sealChallenged: saved.sealChallenged === true || (saved.gameCleared === true && !!saved.ending),
      fieldJournal: Object.fromEntries(Object.entries(saved.fieldJournal ?? {}).filter(([id, note]) => objects.has(id) && typeof note === 'string')),
      foundCoins: uniqueIds(saved.foundCoins, new Set(field.coins.map(item => item.id))),
      hintCoins: Number.isInteger(saved.hintCoins) ? Math.max(0, saved.hintCoins) : 0,
      lives: [0, 1, 2, 3].includes(saved.lives) ? saved.lives : 3,
      picarats: Number.isFinite(saved.picarats) ? Math.max(0, Math.trunc(saved.picarats)) : 0,
      collectedClues: uniqueIds(saved.collectedClues, clues),
      solvedPuzzles: uniqueIds(saved.solvedPuzzles, puzzles),
      inspectedObjects: uniqueIds(saved.inspectedObjects, objects),
      npcTrustMap: trust,
      metNpcIds: uniqueIds(saved.metNpcIds, npcs),
      pendingPuzzles, puzzleHints,
      clueSources: Object.fromEntries(Object.entries(saved.clueSources ?? {}).filter(([id, source]) => clues.has(id) && npcs.has(source))),
      appliedDialogue: Array.isArray(saved.appliedDialogue) ? saved.appliedDialogue.filter(value => typeof value === 'string') : [],
      ending: saved.ending && (!episode.usingMock || saved.ending.story === 'silentium') && ['S', 'A', 'B'].includes(saved.ending.rank) && typeof saved.ending.text === 'string' ? {
        ...saved.ending, text: saved.ending.text.replaceAll('\\n', '\n'),
        score: saved.ending.score ?? saved.picarats ?? 0,
      } : null,
    });
    // Keep older saves that already reached the belfry playable.
    if (episode.usingMock && saved.currentZoneId === 'zone_topfloor' && coreCount(state) === 6 &&
        !state.solvedPuzzles.includes('puz_004')) {
      state.solvedPuzzles.push('puz_004');
      state.unlockedZones = [...startingZones, 'zone_topfloor'];
      state.currentZoneId = saved.currentZoneId;
    }
    state.anomalySeen = saved.anomalySeen === true;
    state.gameCleared = Boolean(saved.gameCleared && state.ending && state.isDeductionReady);
    if (!state.gameCleared) state.ending = null;
    return state;
  }

  let state;
  try {
    storage ??= globalThis.localStorage;
    state = hydrate(JSON.parse(storage?.getItem(key) ?? '{}') ?? {});
  } catch {
    state = hydrate();
  }

  function commit(next) {
    state = withUnlocks(next);
    try {
      storage?.setItem(key, JSON.stringify(state));
    } catch {
      // Storage can be disabled. The in-memory game continues.
    }
    for (const listener of listeners) listener();
  }

  function gainClue(next, clueId, npcId) {
    if (!clues.has(clueId) || next.collectedClues.includes(clueId)) return false;
    next.collectedClues = [...next.collectedClues, clueId];
    if (npcs.has(npcId)) next.clueSources = { ...next.clueSources, [clueId]: npcId };
    return true;
  }

  return {
    getState: () => state,
    getGeneration: () => generation,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    coreCount,
    rememberAnomaly() { commit({ ...state, anomalySeen: true }); },
    changeZone(zoneId) {
      if (!state.unlockedZones.includes(zoneId) || zoneId === state.currentZoneId) return false;
      commit({ ...state, currentZoneId: zoneId, indoors: false, upstairs: false, sideRoom: null });
      return true;
    },
    setIndoors(indoors, upstairs = false, roomId) {
      const sideRoom = indoors && rooms[roomId]?.zoneId === state.currentZoneId ? roomId : null;
      commit({ ...state, indoors, upstairs, sideRoom });
    },
    collectCoin(id, amount) {
      if (amount !== 1 || state.foundCoins.includes(id)) return false;
      commit({ ...state, foundCoins: [...state.foundCoins, id], hintCoins: state.hintCoins + amount });
      return true;
    },
    loseLife(penalty) {
      commit({ ...state, lives: Math.max(0, state.lives - penalty) });
    },
    retry() {
      if (!state.lives) commit({ ...state, lives: 3 });
    },
    meetNpc(npcId) {
      if (!npcs.has(npcId) || state.metNpcIds.includes(npcId)) return;
      commit({ ...state, metNpcIds: [...state.metNpcIds, npcId] });
    },
    applyDialogue(npcId, mode, presentedClueId, reply) {
      if (!npcs.has(npcId)) return false;
      const next = { ...state };
      if (mode === 'talk' && Number.isSafeInteger(reply.dialogueTurn)) {
        next.dialogueTurns = { ...state.dialogueTurns, [npcId]: {
          dialogueTurn: reply.dialogueTurn, laterDialogue: reply.laterDialogue === true,
        } };
      }
      if (reply.recordedDenial && npcId === 'npc_arthur' && presentedClueId === 'clue_006') next.sealChallenged = true;
      const signature = JSON.stringify([npcId, mode, presentedClueId, reply.trustDelta, reply.unlockedClueId, reply.triggerPuzzleId]);
      if (!state.appliedDialogue.includes(signature)) {
        next.appliedDialogue = [...state.appliedDialogue, signature];
        next.npcTrustMap = { ...state.npcTrustMap, [npcId]: clampTrust(state.npcTrustMap[npcId] + (reply.trustDelta ?? 0)) };
      }
      if (puzzles.has(reply.triggerPuzzleId) && !state.solvedPuzzles.includes(reply.triggerPuzzleId)) {
        next.pendingPuzzles = { ...state.pendingPuzzles, [npcId]: reply.triggerPuzzleId };
      }
      const gained = gainClue(next, reply.unlockedClueId, npcId);
      commit(next);
      return gained;
    },
    inspect(objectId, result) {
      if (!objects.has(objectId)) return false;
      const fieldJournal = { ...state.fieldJournal, [objectId]: result.comment };
      if (state.inspectedObjects.includes(objectId)) {
        if (!state.fieldJournal[objectId] || result.comment.includes('〔대조〕')) commit({ ...state, fieldJournal });
        return false;
      }
      const next = { ...state, fieldJournal, inspectedObjects: [...state.inspectedObjects, objectId], picarats: state.picarats + (result.coin ?? 0) };
      const gained = gainClue(next, result.clueId);
      commit(next);
      return gained;
    },
    solvePuzzle(puzzleId, npcId, result) {
      if (!puzzles.has(puzzleId) || state.solvedPuzzles.includes(puzzleId)) return false;
      if (!result.correct) {
        commit({ ...state, picarats: Math.max(0, state.picarats - result.penalty) });
        return false;
      }
      const next = { ...state, solvedPuzzles: [...state.solvedPuzzles, puzzleId], picarats: state.picarats + result.picarats };
      const gained = gainClue(next, result.clueId, npcId);
      commit(next);
      return gained;
    },
    openHint(puzzleId, index, result) {
      const hints = state.puzzleHints[puzzleId] ?? [];
      if (!puzzles.has(puzzleId) || state.solvedPuzzles.includes(puzzleId) || index !== hints.length ||
        state.picarats < result.cost || state.hintCoins < (result.coinCost ?? 0)) return false;
      commit({
        ...state, picarats: state.picarats - result.cost, hintCoins: state.hintCoins - (result.coinCost ?? 0),
        puzzleHints: { ...state.puzzleHints, [puzzleId]: [...hints, result.hint] },
      });
      return true;
    },
    clearGame(result) {
      if (!state.isDeductionReady || state.gameCleared || !result.correct) return;
      commit({ ...state, gameCleared: true, ending: { text: result.ending, rank: result.rank, score: state.picarats, found: result.found, story: episode.usingMock ? 'silentium' : null } });
    },
    reset() {
      generation += 1;
      commit(hydrate());
    },
  };
}

export function useGameStore(store) {
  return useSyncExternalStore(store.subscribe, store.getState);
}
