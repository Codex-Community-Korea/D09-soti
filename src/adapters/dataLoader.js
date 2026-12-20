import { lazy } from 'react';
import FallbackMapViewer from './FallbackMapViewer.jsx';

const mapModules = import.meta.glob('../components/map/WorldMapViewer.jsx');
const loadTrackMap = mapModules['../components/map/WorldMapViewer.jsx'];

export const WorldMapViewer = loadTrackMap ? lazy(async () => {
  try {
    const module = await loadTrackMap();
    const Viewer = module.default ?? module.WorldMapViewer;
    if (Viewer) return { default: Viewer };
  } catch (error) {
    console.warn('Track 1 월드맵을 불러오지 못했습니다.', error);
  }
  return { default: FallbackMapViewer };
}) : FallbackMapViewer;

export { FallbackMapViewer };

export async function gameRequest(action, payload, signal) {
  const options = payload === undefined ? { signal } : {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    signal,
  };
  const response = await fetch(`/api/track3/${action}`, options);
  const data = await response.json();
  if (!response.ok) throw new Error(data.error ?? '게임 요청을 완료하지 못했습니다.');
  return data;
}

export const loadEpisode = signal => gameRequest('episode', undefined, signal);
export const requestNpcDialogue = (payload, signal) => gameRequest('dialogue', payload, signal);
