import TitleLogo from './TitleLogo.jsx';
import { bounds, entrances, districts, extensions, villageSize } from '../../adapters/villageLayout.js';
import GameDialog from './GameDialog.jsx';

const tools = [
  ['browse', '수사 수첩', 'N', 'M6 3h13v18H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2ZM7 3v18M4 19q0-2 2-2h13M11 3v8l2-2 2 2V3'],
  ['clues', '단서 목록', 'I', 'M16 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0Zm-2 5 6 6 2-2-6-6M6 10q0-3 3-3'],
  ['map', '전체 지도', 'M', 'M2 5l7-3 6 3 7-3v17l-7 3-6-3-7 3ZM9 2v17M15 5v17M4 12l3-2m4 0 2 2m4-2 3-2'],
  ['settings', '게임 설정', 'Esc', 'M10 2h4l.6 3 2 .8 2.6-1.4 2.4 3.2-2 2.1.4 2.2 2 1.6-1.3 3.8-3-.2-1.6 1.3-.3 3-4 .6-1.2-2.7-2.2-.6-2.5 1.4-2.5-3.2 1.6-2.5-.5-2.1-2.4-1.6 1.3-3.8 3 .1L9 5ZM16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0'],
];

export function FieldHud({ location, goal, open, count, score, coins }) {
  return <>
    <div className="field-location">
      <strong><span aria-hidden="true">✥</span> {location}</strong>
      <p>{goal}</p>
    </div>
    <nav className="field-tools" aria-label="수사 도구">
      {tools.map(([id, name, key, path]) =>
        <button key={id} aria-label={name} aria-keyshortcuts={id === 'settings' ? 'Escape' : key}
          title={name + ' (' + key + ')'} onClick={() => open(id)}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d={path} /></svg><kbd>{key}</kbd>
        </button>)}
    </nav>
    <div className="field-wallet">
      <span title="핵심 단서">단서 {count}/6</span>
      <span title="번뜩임" aria-label={'번뜩임 ' + score}>✦ {score}</span>
      {coins != null && <span title="힌트 코인" aria-label={'힌트 코인 ' + coins}><b className="coin-count" key={coins}>♜</b> {coins}</span>}
    </div>
  </>;
}

export function TitleScreen({ resume, start }) {
  return <div className="title-screen">
    <div className="title-clock" aria-hidden="true"><div className="tower-dial"><i /></div></div>
    <TitleLogo />
    <button autoFocus onClick={start}>{resume ? '수사 이어하기' : '수사 시작'}</button>
  </div>;
}

const stops = [
  ...Object.values(districts).map(area => ({ ...area, label: area.short })),
  ...entrances.filter(door => door.roomId !== door.zoneId)
    .map(door => ({ ...door, y: door.y + 18 })),
  extensions.west.target, extensions.east.target,
];
const labels = stops.map(stop => stop.label ?? (stop === extensions.west.target ? extensions.west.name : extensions.east.name));

export function VillageAtlas({ position, travel, onClose, location }) {
  const width = bounds.right - bounds.left;
  const point = p => ({ left: (p.x - bounds.left) / width * 100 + '%', top: p.y / villageSize.height * 100 + '%' });
  return <GameDialog title="전체 지도" className="atlas-dialog" onClose={onClose}>
    <p>현재 위치　✥ {location}</p>
    <div className="atlas" style={{ aspectRatio: width / villageSize.height }}>
      {[['west',bounds.left],['east',extensions.east.x],['clocktown',0]].map(([name,x]) =>
        <img key={name} src={import.meta.env.BASE_URL + 'assets/village/' + name + '.png'} alt=""
          style={{left: point({x,y:0}).left, width: villageSize.width / width * 100 + '%',height:name === 'east'?'104%':'100%'}} />)}
      {travel && stops.slice(0, -2).map((stop, i) => <button className="atlas-pin" type="button" key={labels[i]} title={labels[i]}
        aria-label={labels[i] + ' 근처로 걷기'} style={point(stop)} onClick={() => travel(stop)}>{i+1}</button>)}
      {position && <i style={point(position)} aria-label="탐정 위치" />}
    </div>
    {travel ? <div className="atlas-destinations" role="group" aria-label="걸어갈 목적지">
      {stops.map((stop, i) =>
        <button type="button" key={labels[i]} onClick={() => travel(stop)}>{i < stops.length - 2 && <b>{i+1} </b>}{labels[i]}</button>)}
    </div> :
      <p>마을로 나오면 목적지를 선택해 걸어갈 수 있습니다.</p>}
  </GameDialog>;
}
