import { readFile } from 'node:fs/promises';
import { mockEpisode } from './mockEpisode.js';
import { zones } from '../src/adapters/zones.js';

const dataDir = new URL('../src/data/', import.meta.url);
const episodeFiles = ['scenario', 'npcs', 'puzzles', 'clues'];
const rows = (data, field) => {
  const source = data?.[field] ?? data ?? [];
  return Array.isArray(source) ? source : Object.entries(source).map(([id, value]) => ({ id, ...value }));
};

async function optionalJson(path, directory) {
  try {
    return JSON.parse(await readFile(new URL(path, directory), 'utf8'));
  } catch (error) {
    if (error.code === 'ENOENT') return null;
    throw new Error(`src/data/${path}: ${error.message}`);
  }
}

export async function loadEpisode(directory = dataDir) {
  const [map, ...files] = await Promise.all([
    optionalJson('mapLayout.json', directory),
    ...episodeFiles.map(name => optionalJson(`episodes/ep01/${name}.json`, directory)),
  ]);
  const usingMock = files.some(file => file === null);
  const raw = usingMock ? mockEpisode : Object.fromEntries(episodeFiles.map((name, i) => [name, files[i]]));
  const mapZones = new Map(rows(map?.zones, 'zones').map(zone => [zone.id ?? zone.zoneId, zone]));
  const npcs = rows(raw.npcs, 'npcs').map(npc => ({
    ...npc,
    role: npc.role ?? npc.occupation,
    profile: npc.profile ?? npc.bio ?? npc.publicAlibi,
    zoneId: npc.zoneId ?? [...mapZones].find(([, zone]) =>
      rows(zone.npcs, 'npcs').some(entry => (entry.id ?? entry.npcId) === npc.id))?.[0],
    initialTrust: npc.initialTrust ?? npc.trustScore ?? npc.trust ?? npc.trustLevel ?? 50,
  }));
  const mapObjects = [...mapZones].flatMap(([zoneId, zone]) =>
    rows(zone.objects, 'objects').map(object => ({ ...object, zoneId })));
  mapObjects.push(...rows(map?.objects, 'objects'));
  const objectsById = new Map();
  for (const item of [...(raw.objects ?? rows(raw.scenario.objects, 'objects')), ...mapObjects]) {
    const id = item.id ?? item.objectId;
    const prior = objectsById.get(id);
    objectsById.set(id, { ...prior, ...item, id });
  }
  const objects = [...objectsById.values()].map(object => ({
    ...object,
    label: object.label ?? object.name ?? '조사 지점',
    comment: object.comment ?? object.description ?? '현장을 자세히 살펴보았다.',
    reward: object.reward === 'coin' || object.reward?.type === 'coin' || object.reward?.type === 'picarats' ||
      object.type === 'coin' || object.picarats === 10 ? 'coin' : null,
    clueId: object.clueId ?? object.reward?.clueId ?? object.rewardClueId,
    x: Number.isFinite(object.x) && map?.width && object.x > 100 ? object.x / map.width * 100 : object.x,
    y: Number.isFinite(object.y) && map?.height && object.y > 100 ? object.y / map.height * 100 : object.y,
  }));
  const clues = rows(raw.clues, 'clues').map(clue => ({
    ...clue,
    title: clue.title ?? clue.name,
    description: clue.description ?? clue.details ?? clue.text,
    isCore: clue.isCore ?? clue.core ?? raw.scenario.coreClueIds?.includes(clue.id) ?? true,
  }));
  const matchesGame = mapZones.size === Object.keys(zones).length &&
    [...mapZones.keys()].every(id => Object.hasOwn(zones, id));
  return {
    usingMock, incompleteEpisode: files.some(Boolean) && usingMock,
    scenario: raw.scenario, npcs, objects, clues, puzzles: rows(raw.puzzles, 'puzzles'),
    zones: Object.fromEntries(Object.entries(zones).map(([id, zone]) => {
      const entry = mapZones.get(id);
      return [id, { ...zone, name: entry?.name ?? zone.name, description: entry?.description ?? zone.description }];
    })),
    mapZones, matchesGame,
  };
}

export function publicEpisode(episode) {
  const { title, subtitle, objective, deduction } = episode.scenario;
  return {
    title, subtitle, objective, usingMock: episode.usingMock, zones: episode.zones,
    useTrackMap: episode.matchesGame && !episode.usingMock,
    npcs: episode.npcs.map(({ id, name, role, zoneId, initialTrust, profile, puzzleId }) =>
      ({ id, name, role, zoneId, initialTrust, profile, puzzleId })),
    objects: episode.objects.map(({ id, zoneId, label, x, y }) => ({ id, zoneId, label, x, y })),
    clues: episode.clues.map(({ id, title, description, isCore, npcId }) => ({ id, title, description, isCore, npcId })),
    puzzles: episode.puzzles.map(({ id, title, category, picarats, question, svgDiagram, diagramAlt, answerType, options, interaction, rows, stamp, samples, notes }) =>
      ({ id, title, category, picarats, question, svgDiagram, diagramAlt, answerType, options, interaction, rows, stamp, samples, notes })),
    deduction: deduction ? {
      statements: deduction.statements,
      suspectOptions: deduction.suspectOptions ?? episode.npcs.map(npc => npc.id),
      evidenceOptions: deduction.evidenceOptions ?? episode.clues.map(clue => clue.id),
      motiveOptions: deduction.motiveOptions ?? [],
    } : null,
  };
}
