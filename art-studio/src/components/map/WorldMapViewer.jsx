import { useEffect, useId, useRef, useState } from 'react';
import world from '../../data/mapLayout.json' with { type:'json' };
import characters from '../../data/characters.json';
import { arrival, atExit, clearSegment, distance, findPath, nearestPoint } from './navigation.js';
import './world-map.css';

const { zones, start, width, height } = world;
const directions = { n:'↑', e:'→', s:'↓', w:'←' };
const moves = {
  arrowup:[0,-1], w:[0,-1], arrowleft:[-1,0], a:[-1,0],
  arrowdown:[0,1], s:[0,1], arrowright:[1,0], d:[1,0],
};
const defaultAssets = import.meta.env.BASE_URL + 'assets/';
const ignore = () => {};

function Lock({x=0,y=0}) {
  return <g transform={`translate(${x} ${y})`} stroke="currentColor" strokeWidth="1.4">
    <path d="M-3 0v-3a3 3 0 0 1 6 0v3" fill="none"/><rect x="-5" y="0" width="10" height="7" rx="1.5" fill="currentColor"/>
  </g>;
}

export function Compass({className}) {
  return <svg className={className} viewBox="0 0 50 50" aria-hidden="true">
    <circle cx="25" cy="25" r="19" fill="none" stroke="currentColor" strokeWidth=".8"/>
    <circle cx="25" cy="25" r="15" fill="none" stroke="currentColor" strokeWidth=".5" strokeDasharray="1 3"/>
    <path d="M25 2l4 19 19 4-19 4-4 19-4-19-19-4 19-4z" fill="currentColor"/>
    <path d="M25 9v16l13 0-13 3v13l-3-13H9l13-3z" fill="#f3e8d2" opacity=".65"/>
  </svg>;
}

function Minimap({ zoneId, unlocked }) {
  const gridId = useId();
  return <svg className="atlas-mini" viewBox="0 0 256 214" role="img" aria-label={`여섯 구역 미니맵, 현재 위치 ${zones[zoneId].name}, 최상층 ${unlocked ? '열림' : '잠김'}`}>
    <defs><pattern id={gridId} width="12" height="12" patternUnits="userSpaceOnUse"><path d="M12 0H0V12" fill="none" stroke="#ac8f62" strokeOpacity=".22"/></pattern></defs>
    <rect x="1" y="1" width="254" height="212" fill={`url(#${gridId})`} stroke="#c5ae87"/>
    {Object.entries(zones).flatMap(([id, area]) => area.exits.filter(edge => id < edge.to).map(edge => {
      const [x2,y2] = zones[edge.to].mini;
      return <path key={id + edge.to} d={`M${area.mini.join(' ')}L${x2} ${y2}`} stroke="#9b7749" strokeWidth="2" strokeDasharray={(!unlocked && [id,edge.to].includes('attic')) ? '3 5' : undefined}/>;
    }))}
    {Object.entries(zones).map(([id, area]) => {
      const [x,y] = area.mini;
      const current = id === zoneId;
      const locked = id === 'attic' && !unlocked;
      return <g key={id}>
        {current && <circle cx={x} cy={y} r="13" fill="#a34c33" opacity=".23"/>}
        <circle cx={x} cy={y} r={current ? 7 : 6} fill={current ? '#8b2e24' : '#e6d2a9'} stroke={current ? '#6b2f24' : '#8d6b41'} strokeWidth="1.4"/>
        {locked && <Lock x={x + 13} y={y - 3}/>}
        <text x={x} y={y + 21} textAnchor="middle" className={current ? 'mini-active' : undefined}>{area.shortName}</text>
      </g>;
    })}
    <text x="234" y="19" fontSize="9" textAnchor="middle">N</text><path d="M234 21l-4 11 4-2 4 2z" fill="#8d683b"/>
  </svg>;
}

function Figure({x,y,player=false,moving=false,facing=1,coat='#794c46',skin='#e4b487'}) {
  return <g transform={`translate(${x} ${y})`} className={player ? 'atlas-player' : undefined} data-player={player || undefined} pointerEvents="none">
    <ellipse rx={player ? 19 : 13} ry={player ? 7 : 5} fill={player ? '#f3cd85' : '#47392a'} opacity={player ? '.8' : '.36'}/>
    {player && <ellipse rx="20" ry="8" fill="none" stroke="#66492e" strokeWidth="1.3"/>}
    <g transform={`scale(${facing} 1)`}>
      <g className={moving ? 'atlas-walk' : undefined} stroke="#473629" strokeWidth="1.6" strokeLinejoin="round">
        <path className="atlas-leg-a" d="M-7-11h6v10h-8z" fill="#514039"/><path className="atlas-leg-b" d="M1-11h6l2 10H1z" fill="#514039"/>
        <path d="M-12-13l4-17H7l6 17-7 6H-7Z" fill={coat}/>
        <path d="M-6-26l13 17M-9-20l-4 10" stroke={player ? '#deb077' : '#bca382'} fill="none"/>
        <ellipse cy="-35" rx="9" ry="10" fill={skin}/><path d="M-11-40q-3-12 9-12 14-1 12 12l4 3q-14 3-27-1z" fill={player ? '#684939' : coat}/>
        <path d="M-4-33h1m7 0h1" stroke="#473629" strokeLinecap="round"/>
        {player && <rect x="5" y="-19" width="8" height="8" rx="2" fill="#bd8751"/>}
      </g>
    </g>
  </g>;
}

function Bubble({ x,y,kind }) {
  return <g transform={`translate(${x} ${y})`} className="atlas-bubble" pointerEvents="none">
    <path d="M-12-17q0-4 5-4H7q5 0 5 4v10q0 4-5 4H4l-4 5-4-5h-3q-5 0-5-4z" fill="#fff1d5" stroke="#704931" strokeWidth="1.4"/>
    {kind === 'npc' ? <path d="M0-17v7m0 3v1" fill="none" stroke="#8b2e24" strokeWidth="2.6" strokeLinecap="round"/> :
      <path d="M4-8l3 3m-2-7a4 4 0 1 1-8 0 4 4 0 0 1 8 0z" fill="none" stroke="#52665c" strokeWidth="1.8"/>}
  </g>;
}

export default function WorldMapViewer({
  onInteractNPC = ignore, onInspectObject = ignore, onZoneChange = ignore,
  unlockedZones = [], assetBase = defaultAssets, autoFocus = false,
}) {
  const [frame,setFrame] = useState({ zoneId:start.zone, x:start.x, y:start.y, moving:false, facing:1, fade:false });
  const [target,setTarget] = useState(null);
  const svg = useRef(null);
  const simulation = useRef({ ...frame, route:[], keys:new Set(), transition:null });
  const listeners = useRef(null);
  listeners.current = { onZoneChange, unlockedZones };
  const unlocked = unlockedZones.includes('attic');
  const zone = zones[frame.zoneId];
  const nearby = nearestPoint(zone,frame);
  const lockedExit = !unlocked && zone.exits.some(exit => exit.lock && atExit(frame,exit));
  const focusMap = () => svg.current?.focus({preventScroll:true});

  useEffect(() => {
    if (autoFocus) svg.current?.focus({preventScroll:true});
  },[autoFocus]);

  useEffect(() => {
    const sim = simulation.current;
    let request;
    let previous;
    const publish = () => {
      const { zoneId,x,y,moving,facing,fade } = sim;
      setFrame({ zoneId,x,y,moving,facing,fade });
    };
    const tick = (time) => {
      const dt = Math.min((time-(previous ?? time))/1000,.04);
      previous = time;
      if (sim.transition) {
        if (time >= sim.transition.at) {
          const previousZone = sim.zoneId;
          const nextZone = sim.transition.to;
          Object.assign(sim,arrival(zones[nextZone],previousZone),{zoneId:nextZone,fade:false,transition:null});
          publish();
          listeners.current.onZoneChange(nextZone);
        }
      } else {
        const area = zones[sim.zoneId];
        let dx=0, dy=0;
        for (const key of sim.keys) {
          dx += moves[key][0];
          dy += moves[key][1];
        }
        dx = Math.sign(dx);
        dy = Math.sign(dy);
        const next = sim.route[0];
        if (!dx && !dy && next) {
          dx = next.x - sim.x;
          dy = next.y - sim.y;
          if (Math.hypot(dx,dy) < .1) {
            sim.route.shift();
            if (!sim.route.length) setTarget(null);
          }
        }
        const length = Math.hypot(dx,dy);
        const wasMoving = sim.moving;
        const oldX = sim.x, oldY = sim.y;
        if (length > 0) {
          const step = next ? Math.min(155 * dt,length) : 155 * dt;
          const x = oldX + dx / length * step;
          const y = oldY + dy / length * step;
          if (clearSegment(area,sim,{x,y})) Object.assign(sim,{x,y});
          else {
            if (clearSegment(area,sim,{x,y:oldY})) sim.x = x;
            if (clearSegment(area,sim,{x:sim.x,y})) sim.y = y;
          }
          if (dx) sim.facing = Math.sign(dx);
        }
        sim.moving = sim.x !== oldX || sim.y !== oldY;
        const exit = area.exits.find(edge => atExit(sim,edge) &&
          (!edge.lock || listeners.current.unlockedZones.includes(edge.lock)));
        if (exit) {
          sim.transition = { at:time+230, to:exit.to };
          sim.fade = true;
          sim.moving = false;
          sim.route = [];
          sim.keys.clear();
          setTarget(null);
          publish();
        } else if (sim.moving || wasMoving !== sim.moving) publish();
      }
      request = requestAnimationFrame(tick);
    };
    const release = () => sim.keys.clear();
    window.addEventListener('blur',release);
    request = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(request);
      window.removeEventListener('blur',release);
    };
  },[]);

  function interact() {
    const sim = simulation.current;
    if (sim.transition) return;
    const point = nearestPoint(zones[sim.zoneId],sim);
    if (point?.kind === 'npc') onInteractNPC(point.id);
    if (point?.kind === 'object') onInspectObject(point.id);
  }

  function keyDown(event) {
    const key = event.key.toLowerCase();
    if (event.altKey || event.ctrlKey || event.metaKey || (!moves[key] && key !== 'e')) return;
    event.preventDefault();
    const sim = simulation.current;
    if (sim.transition) return;
    if (key === 'e') {
      if (!event.repeat) interact();
      return;
    }
    sim.route = [];
    setTarget(null);
    sim.keys.add(key);
  }

  function chooseDestination(event) {
    if (event.button !== 0 || simulation.current.transition) return;
    focusMap();
    const matrix = svg.current.getScreenCTM();
    if (!matrix) return;
    const point = new DOMPoint(event.clientX,event.clientY).matrixTransform(matrix.inverse());
    const sim = simulation.current;
    const area = zones[sim.zoneId];
    const exitId = event.target.closest('[data-exit]')?.getAttribute('data-exit');
    const exit = area.exits.find(edge => edge.to === exitId || distance(edge,point) <= 43);
    const feature = nearestPoint(area,point);
    const closeToFeature = feature && distance(feature,point) <= 19;
    if (!exit && closeToFeature && nearestPoint(area,sim)?.id === feature.id) {
      interact();
      return;
    }
    const goal = exit ?? (closeToFeature ? {x:feature.approachX ?? feature.x,y:feature.approachY ?? feature.y} : point);
    sim.keys.clear();
    sim.route = findPath(area,sim,goal);
    setTarget(sim.route.at(-1) ?? null);
  }

  const people = zone.npcs.map(npc => ({ ...npc, person:characters[npc.id] }));
  return <div className="atlas-layout">
    <div className="atlas-main">
      <div className="atlas-stage" data-zone={frame.zoneId} aria-busy={frame.fade}>
        <svg ref={svg} viewBox={`0 0 ${width} ${height}`} tabIndex="0" role="group" aria-label={`${zone.name} 탐험 지도`}
          onKeyDown={keyDown} onKeyUp={event => simulation.current.keys.delete(event.key.toLowerCase())}
          onBlur={() => simulation.current.keys.clear()} onPointerDown={chooseDestination}>
          <image href={`${assetBase}maps/${frame.zoneId}.svg`} width={width} height={height}/>
          {zone.exits.map(exit => {
            const left = Math.min(Math.max(exit.x,63),737), top = Math.min(Math.max(exit.y,23),477);
            const lock = exit.lock && !unlocked;
            return <g key={exit.to} transform={`translate(${left} ${top})`} className="atlas-exit" data-exit={exit.to}>
              <title>{zones[exit.to].name}{lock ? ' · 잠김' : ''}</title>
              <rect x="-56" y="-13" width="112" height="26" rx="4"/>
              <text y="4" textAnchor="middle">{directions[exit.side]} {zones[exit.to].shortName}{lock ? ' · 잠김' : ''}</text>
            </g>;
          })}
          {zone.objects.filter(object => object.id !== 'fountain').map(object => <image key={object.id} href={`${assetBase}objects/${object.icon}.svg`} x={object.x-15} y={object.y-15} width="30" height="30"/>)}
          {target && <circle className="atlas-target" cx={target.x} cy={target.y} r="9"/>}
          {[...people, { ...frame,id:'player' }].sort((a,b)=>a.y-b.y).map(person => person.id === 'player' ?
            <Figure key="player" {...frame} player coat="#36566a"/> :
            <Figure key={person.id} {...person} coat={person.person.coat} skin={person.person.skin}/>)}
          {nearby && <Bubble x={nearby.x} y={nearby.y-(nearby.kind === 'npc' ? 62 : 23)} kind={nearby.kind}/>}
        </svg>
        <Compass className="atlas-compass"/>
        <div className={`atlas-fade${frame.fade ? ' is-fading' : ''}`} aria-hidden="true"/>
      </div>
      <div className="atlas-controls">
        <span><kbd>W A S D</kbd> <kbd>↑ ↓ ← →</kbd> 이동</span><span><kbd>클릭</kbd> 길찾기</span>
        <button type="button" onClick={() => {interact();focusMap();}} disabled={!nearby || frame.fade}><kbd>E</kbd> 상호작용</button>
      </div>
    </div>
    <aside className="atlas-sidebar paper-frame">
      <header><span className="atlas-ink-title">VILLAGE ATLAS</span><h2>마을 지도</h2></header>
      <Minimap zoneId={frame.zoneId} unlocked={unlocked}/>
      <div className="atlas-location">
        <p className="atlas-location-label"><span aria-hidden="true">◆</span> 현재 위치</p>
        <h3 aria-live="polite">{zone.name}</h3><p>{zone.description}</p>
      </div>
      <div className="atlas-note" role="status">{lockedExit ? '계단이 잠겨 있습니다.' : nearby ? `${nearby.kind === 'npc' ? characters[nearby.id].name : nearby.label} · E 키` : '출구 표지판을 따라 걸어 보세요.'}</div>
    </aside>
  </div>;
}
