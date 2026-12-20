import SceneProp from '../components/ui/SceneProp.jsx';
import WorldStage from '../world/WorldStage.jsx';
import { advanceGait, poseFor } from './characterMotion.js';
import { cameraFor, shadowAt } from './projection.js';
import { SceneryLayer, GroundLight, Film, Paving } from './Diorama.jsx';
import { roomLights, townLights } from '../data/diorama.js';
import { Atmosphere } from './Atmosphere.jsx';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { soundEngine } from '../services/soundEngine.js';
import { bounds, extensions, neighborhoodAt, districtAt, districts, entrances, exit, landmarks, rooms, roomSize, spawn, towerDoor, villageSize, villagers } from './villageLayout.js';
import { createNavigation, distance, outdoorNavigation } from './villageNavigation.js';
import { zones as defaultZones } from './zones.js';
import './village.css';
import field from '../data/field.json' with { type: 'json' };
import { FieldEffects, Owl } from './FieldEffects.jsx';

const assetBase = import.meta.env.BASE_URL + 'assets/village/';
const interiors = new Map([...Object.values(rooms), ...Object.values(field.floors)].map(room => [room, createNavigation(room)]));
const vectors = {
  arrowup: [0, -1], w: [0, -1], arrowdown: [0, 1], s: [0, 1],
  arrowleft: [-1, 0], a: [-1, 0], arrowright: [1, 0], d: [1, 0],
};
const speed = 176;
const reach = 48;
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

function closestPerson(markers, position) {
  return markers.filter(m => m.kind === 'person' && distance(m,position) < 74)
    .sort((a,b) => distance(a,position) - distance(b,position))[0];
}

function listMarkers(npcs, objects, expanded, room, sceneId) {
  if (room) {
    const markers = objects.filter(item => room.objects[item.id]).map(item => ({
      ...item, ...room.objects[item.id], kind: 'object',
    }));
    for (const npc of npcs) {
      const point = field.points[npc.id];
      if (point?.room === sceneId) markers.push({
        ...npc, ...point, kind: 'person', label: npc.name, sprite: npc.id.slice(4),
      });
    }
    if (room.stairs) markers.push({ ...room.stairs, id: 'stairs', kind: 'stairs',
      label: sceneId === 'zone_clocktower' ? '최상층 계단' : '2층 계단' });
    return [...markers, { ...exit, id: 'exit', label: room.upper ? '아래층으로' : '마을로 돌아가기', kind: 'exit' }];
  }
  return [
    ...npcs.filter(npc => districts[npc.zoneId] && !field.points[npc.id]).map((npc, i) => ({
      ...npc, kind: 'person', label: npc.name,
      ...(villagers[npc.id] ?? { ...districts[npc.zoneId], x: districts[npc.zoneId].x + (i % 3 - 1) * 22, sprite: 'barton' }),
    })),
    ...objects.filter(object => districts[object.zoneId] && (!expanded || landmarks[object.id] && !rooms[object.zoneId]?.objects[object.id])).map(object => ({
      ...object, kind: 'object', ...(landmarks[object.id] ?? districts[object.zoneId]),
    })),
    ...(expanded ? entrances : [{ ...towerDoor, id: 'tower-door', label: '시계탑 문', kind: 'stairs' }]),
  ];
}

function Hero({ pose, moving }) {
  return (
    <div className="village-character village-hero" data-moving={moving} data-facing={pose.facing} aria-hidden="true">
      <span className="character-shadow" />
      <span className="hero-pose" style={pose.style} data-frame={pose.column} />
    </div>
  );
}

function Resident({ marker, playerX, speaking, nearby }) {
  const [left,setLeft] = useState(false);
  useEffect(() => {
    if (speaking) setLeft(playerX < marker.x);
    else if (nearby && Math.abs(playerX-marker.x)>18) setLeft(playerX < marker.x);
  }, [nearby, speaking, playerX, marker.x]);
  return <img className="resident-pose" src={assetBase+marker.sprite+'.png'} alt="" draggable={false}
    data-left={left} style={{animationDelay:-(marker.y%7)*.51+'s'}} />;
}

export default function FallbackMapViewer(props) {
  const [arrival, setArrival] = useState(null);
  const [fading, setFading] = useState(false);
  const timeout = useRef(null);
  useEffect(() => () => clearTimeout(timeout.current), []);

  function transition(kind, roomId) {
    if (timeout.current !== null) return;
    const zone = props.currentZoneId;
    const door = entrances.find(entry => entry.roomId === props.sceneId);
    setFading(true);
    timeout.current = setTimeout(() => {
      timeout.current = null;
      if (kind === 'up') {
        setArrival(spawn);
        props.onPassage(true, true);
      } else if (kind === 'summit') {
        setArrival(spawn);
        props.onZoneChange('zone_topfloor');
      } else if (kind === 'exit' && props.room?.upper) {
        const downstairs = zone === 'zone_topfloor' ? 'zone_clocktower' : zone;
        const stairs = rooms[downstairs].stairs;
        setArrival({ ...stairs, y: stairs.y + 25 });
        if (zone !== downstairs) props.onZoneChange(downstairs);
        props.onPassage(true);
      } else if (kind === 'exit') {
        setArrival({ x: door.x, y: door.y + (door.roomId === 'zone_harbor' ? -22 : 18) });
        props.onPassage(false);
      } else if (kind === 'descend') {
        setArrival(rooms.zone_clocktower.stairs);
        props.onZoneChange('zone_clocktower');
        props.onPassage(true);
      } else {
        setArrival(spawn);
        props.onPassage(true, false, roomId);
      }
      setFading(false);
    }, window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 175);
  }

  const sceneId = props.sceneId ?? (props.currentZoneId === 'zone_topfloor' ? 'summit' : 'town');
  return <VillageScene key={sceneId} {...props} transition={transition} arrival={arrival}
    fading={fading} blocked={props.blocked || fading} />;
}

// App owns the dialogue and input lock. Start the existing 1.35s dissolve
// on the second tick so the bell strikes during it and the last frame can linger.
function useTowerShot(anomaly) {
  const [fractured, setFractured] = useState(false);
  const watching = anomaly === 'silence' || anomaly === 'rupture';
  useLayoutEffect(() => {
    if (!watching) {
      setFractured(false);
      return;
    }
    const release = soundEngine.beginTowerShot();
    const timer = setTimeout(() => setFractured(true), 1120);
    return () => {
      clearTimeout(timer);
      release();
    };
  }, [watching]);
  if (anomaly === 'silence' && !fractured) return anomaly;
  if (watching) return matchMedia('(prefers-reduced-motion: reduce)').matches ? 'witness' : 'rupture';
  return anomaly;
}

function TowerWitness({ phase }) {
  return <div aria-hidden="true" data-tower-shot={phase} style={{
    position:'absolute', inset:0, zIndex:5, pointerEvents:'none',
    background:'radial-gradient(ellipse at 50% 40%, transparent 30%, #080d19a6 100%)',
    backdropFilter: phase === 'silence' ? 'saturate(.43)' : 'saturate(.74)',
  }}>
    <style>{`
      [data-tower-shot] .owl-pose {
        position:absolute; left:calc(50% - min(29vw, 32vh)); bottom:-2%;
        width:clamp(78px, 19vmin, 180px); height:auto; aspect-ratio:1;
        background-position:0 100%; transform-origin:50% 90%;
        filter:brightness(.72) drop-shadow(0 -2px 3px #ffc68966);
      }
      @media (prefers-reduced-motion: no-preference) {
        [data-tower-shot] { transition:backdrop-filter .45s; }
        [data-tower-shot=silence] .owl-pose { animation:owlListen 1.12s ease-out both; }
        [data-tower-shot=rupture] .owl-pose { animation:owlFlinch .58s .38s ease-out both; }
        @keyframes owlListen {
          from { transform:translateY(100%); }
          40% { transform:translateY(0); }
          to { transform:rotate(-8deg); }
        }
        @keyframes owlFlinch {
          from { transform:rotate(-8deg); }
          22% { transform:translateY(-9%) rotate(5deg); }
          55% { transform:translateY(3%) scaleY(.96); }
          to { transform:none; }
        }
      }
    `}</style>
    <span className="owl-pose" />
  </div>;
}

function VillageScene({
  currentZoneId, unlockedZones, collectedObjectIds, npcsInZone, allNpcs,
  onZoneChange, onInteractNPC, onInspectObject, onTowerEnter, onStartDeduction,
  focusNpcId, playing, openingCamera, anomaly, onAnomaly, expanded, room, onNeighborhood, navigation, transition, arrival, fading, sceneId, onCoin, foundCoins, coreCount, gearOpen,
  objects = [], zones = defaultZones, blocked = false, gameCleared,
}) {
  const shot = useTowerShot(anomaly);
  const initialPoint = arrival ?? (room ? spawn : districts[currentZoneId] ?? towerDoor);
  const { straightWalk, villageRoute, walkStep } = interiors.get(room) ?? outdoorNavigation;
  const size = room ? roomSize : villageSize;
  const simulation = useRef({
    x: initialPoint.x, y: initialPoint.y, look: 'down', moving: false, direction: 0, heading: 0, turnTime: .032, stride: 0,
    district: currentZoneId, targetId: null, route: [], keys: new Set(),
  });
  const scene = useRef(null);
  const [legacy,setLegacy] = useState(false);
  const [view, setView] = useState({ ...simulation.current });
  const [viewport, setViewport] = useState({ width: 1000, height: 590 });

  const [walkingTo, setWalkingTo] = useState(null);
  const insideTower = !expanded && currentZoneId === 'zone_topfloor';
  const [searching, setSearching] = useState(false);
  const markers = listMarkers(allNpcs ?? npcsInZone.map(npc => ({ ...npc, zoneId: currentZoneId })), objects, expanded, room, sceneId);
  if (expanded) {
    for (const trace of field.traces) {
      if (trace.room !== sceneId || (!searching && !collectedObjectIds.includes(trace.id))) continue;
      const object = objects.find(item => item.id === trace.id);
      if (object) markers.push({ ...object, ...trace, kind: 'object', trace: true });
    }
  }
  const nearest = markers.reduce((closest, marker) => {
    const gap = distance(view, marker);
    return gap < reach && (!closest || gap < distance(view, closest)) ? marker : closest;
  }, null);
  const active = useRef(null);
  active.current = { markers, anomaly, blocked, insideTower, onZoneChange, onInteractNPC, onInspectObject, onTowerEnter, transition, gearOpen };
  const nearbyPerson = closestPerson(markers, view);
  const lights = room ? roomLights : townLights;
  const camera = legacy ? cameraFor(viewport, view, room) : null;
  useEffect(() => {
    if (expanded && !room && !blocked && view.y < 460 && Math.abs(view.x - 750) < 180) onAnomaly?.('silence');
  }, [expanded, room, blocked, view.x, view.y, onAnomaly]);
  const focus = anomaly ? { x: 750, y: 268 } : markers.find(m => m.id === focusNpcId);
  const talking = Boolean(focusNpcId && focus);
  const hero = poseFor(talking ? (focus.x < view.x ? 2 : 6) : view.direction, view.stride, view.moving && !talking);
  const subject = legacy && focus && camera.project(focus);
  const zoom = focus ? (anomaly ? 1.19 : 1.28) : 1;
  const offset = (axis, extent, target) => subject ? clamp(
    extent * target - (camera[axis] + subject[axis] * camera.scale) * zoom,
    extent * (1-zoom), 0) : 0;
  const tx = offset('x', viewport.width, .5);
  // The dialogue occupies the lower part of the viewport. Frame both pairs
  // of feet above it, including when the detective approaches from below.
  const feet = legacy && talking ? Math.max(subject.y, camera.project(view).y) : 0;
  const ty = legacy && talking ? Math.min(0, Math.max(viewport.height*.32, Math.min(viewport.height*.42, viewport.height-360))
    - (camera.y+feet*camera.scale)*zoom) : offset('y', viewport.height, .39);
  useEffect(() => {
    if (!navigation) return;
    navigation.current = { position: view, walk: destination => {
      simulation.current.destination = destination;
    }};
  }, [navigation, view]);
  useEffect(() => {
    const world = simulation.current;
    if (!blocked && world.destination) {
      goTo(world.destination);
      world.destination = null;
    }
  }, [blocked]);
  const neighborhood = room ? '' : neighborhoodAt(view.x);
  useEffect(() => { onNeighborhood?.(neighborhood); }, [neighborhood, onNeighborhood]);

  useEffect(() => {
    if (!legacy) return;
    const node = scene.current;
    const resize = () => setViewport({ width: node.clientWidth, height: node.clientHeight });
    const observer = new ResizeObserver(resize);
    observer.observe(node);
    resize();
    return () => observer.disconnect();
  }, [legacy]);

  useEffect(() => {
    const world = simulation.current;
    let frame;
    let previous;
    const stop = () => {
      world.keys.clear();
      world.vx = world.vy = 0;
      world.route = [];
      world.targetId = null;
      setWalkingTo(null);
    };
    const interact = marker => {
      const handlers = active.current;
      if (marker.zoneId && world.district !== marker.zoneId) {
        world.district = marker.zoneId;
        handlers.onZoneChange(marker.zoneId);
      }
      if (marker.kind === 'person') handlers.onInteractNPC(marker.id);
      if (marker.kind === 'object') handlers.onInspectObject(marker.id);
      if (marker.kind === 'stairs') {
        if (expanded && currentZoneId !== 'zone_clocktower') handlers.transition('up');
        else if (expanded && handlers.gearOpen) handlers.transition('summit');
        else handlers.onTowerEnter();
      }
      if (marker.kind === 'entrance' || marker.kind === 'exit') handlers.transition(marker.kind, marker.roomId);
    };
    const keydown = event => {
      if (active.current.blocked || active.current.insideTower || event.defaultPrevented || event.ctrlKey || event.altKey ||
        event.metaKey || event.target instanceof HTMLElement && event.target.closest('input, textarea, select, [contenteditable]')) return;
      const key = event.key.toLowerCase();
      if (key === 'q' && expanded && !event.repeat) {
        setSearching(true);
        return;
      }
      if (event.repeat && !world.keys.has(key)) return;
      if (Object.hasOwn(vectors, key)) {
        event.preventDefault();
        if (world.route.length || world.targetId) stop();
        world.keys.add(key);
      } else if (key === 'f' && !event.repeat) {
        const person = closestPerson(active.current.markers, world);
        if (person) {
          event.preventDefault();
          stop();
          interact(person);
        }
      } else if (key === 'e' && !event.repeat) {
        event.preventDefault();
        const near = active.current.markers.filter(marker => distance(world, marker) < reach)
          .sort((a, b) => distance(world, a) - distance(world, b))[0];
        if (near) {
          stop();
          interact(near);
        }
      }
    };
    const keyup = event => world.keys.delete(event.key.toLowerCase());

    function animate(time) {
      const seconds = Math.min((time - (previous ?? time)) / 1000, .04);
      previous = time;
      const handler = active.current;
      let dx = 0;
      let dy = 0;
      let arrived = null;
      let plannedPosition = null;
      const pace = speed * seconds * Math.min(1, .52 + world.stride / 24);
      if (handler.blocked || handler.insideTower) {
        world.vx = world.vy = 0;
        if (handler.anomaly) world.keys.clear();
        else if (world.keys.size || world.route.length || world.targetId) stop();
      } else if (world.keys.size || Math.hypot(world.vx||0,world.vy||0)>1) {
        for (const key of world.keys) {
          dx += vectors[key][0];
          dy += vectors[key][1];
        }
        const length = Math.hypot(dx, dy) || 1;
        const blend = 1-Math.exp(-seconds*(world.keys.size ? 17 : 32));
        world.vx = (world.vx||0)*(1-blend) + speed*dx/length*blend;
        world.vy = (world.vy||0)*(1-blend) + speed*dy/length*blend;
        dx = world.vx*seconds;
        dy = world.vy*seconds;
      } else if (world.route.length) {
        const target = world.route[0];
        const gap = distance(world, target);
        const lastLeg = world.route.length === 1;
        const speaker = lastLeg && handler.markers.find(m=>m.id===world.targetId && m.kind==='person');
        // Stop outside the resident's footprint instead of walking through them.
        const remaining = speaker && distance(target,speaker)<1 ? Math.max(0,gap-42) : gap;
        const length = Math.min(remaining, lastLeg ? pace*Math.min(1,.4+remaining/30) : pace);
        if (gap > 0) {
          dx = (target.x - world.x) * length / gap;
          dy = (target.y - world.y) * length / gap;
        }
        const next = gap <= length ? target : { x: world.x + dx, y: world.y + dy };
        if (straightWalk(world, next)) {
          plannedPosition = next;
          if (length >= remaining) world.route.shift();
          if (!world.route.length) {
            arrived = handler.markers.find(marker => marker.id === world.targetId);
            world.targetId = null;
            setWalkingTo(null);
          }
        } else {
          world.route = villageRoute(world, world.route.at(-1));
          if (!world.route.length) stop();
        }
      }

      const walked = plannedPosition ?? (dx || dy ? walkStep(world, dx, dy) : world);
      const wasMoving = world.moving;
      const previousDirection = world.direction;
      advanceGait(world, walked.x-world.x, walked.y-world.y, seconds);
      if (world.moving) {
        world.velocity = seconds ? Math.min(1,distance(world,walked)/(speed*seconds)) : 0;
        world.x = walked.x;
        world.y = walked.y;
        if (Math.abs(dx) > Math.abs(dy)) world.look = dx > 0 ? 'right' : 'left';
        else world.look = dy > 0 ? 'down' : 'up';
        const district = room ? currentZoneId : districtAt(world);
        if (world.district !== district) {
          world.district = district;
          handler.onZoneChange(district);
        }
        if (!world.targetId && !handler.blocked) {
          const portal = handler.markers.find(marker =>
            (marker.kind === 'exit' || (marker.kind === 'entrance' && !plannedPosition &&
              (marker.roomId === 'zone_harbor' ? dy > 0 : dy < 0))) && distance(world, marker) < 13);
          if (portal) {
            stop();
            interact(portal);
          }
        }
      }
      if (world.moving || wasMoving || previousDirection !== world.direction) setView({ x: world.x, y: world.y, look: world.look, moving: world.moving, velocity:world.velocity, direction: world.direction, stride: world.stride });
      if (arrived && !handler.blocked && !handler.insideTower && distance(world, arrived) < reach) interact(arrived);
      frame = requestAnimationFrame(animate);
    }

    window.addEventListener('keydown', keydown);
    window.addEventListener('keyup', keyup);
    window.addEventListener('blur', stop);
    frame = requestAnimationFrame(animate);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('keydown', keydown);
      window.removeEventListener('keyup', keyup);
      window.removeEventListener('blur', stop);
    };
  }, []);

  function goTo(destination, marker = null) {
    const world = simulation.current;
    if (blocked || insideTower) return;
    world.vx = world.vy = 0;
    if (marker && distance(world, marker) < reach) {
      world.route = [{ x: world.x, y: world.y }];
      world.targetId = marker.id;
      world.keys.clear();
      return;
    }
    const route = villageRoute(world, destination);
    if (!route.length) return;
    world.keys.clear();
    world.route = route;
    world.targetId = marker?.id ?? null;
    setWalkingTo(marker?.label ?? null);
  }

  function walkToClick(event) {
    const rect = scene.current.querySelector('.village-world').getBoundingClientRect();
    const {x,y} = camera.unproject((event.clientX-rect.left)*size.width/rect.width,
      (event.clientY-rect.top)*size.height/rect.height);
    const door = markers.find(marker => marker.kind === 'entrance' && distance(marker, { x, y }) < 13);
    if (door) goTo(door, door);
    else goTo({ x, y });
  }

  function markerVisible(marker) {
    const projected = camera.project(marker);
    const x = camera.x + projected.x * camera.scale;
    const y = camera.y + projected.y * camera.scale;
    return x > 0 && x < viewport.width && y > 30 && y < viewport.height;
  }

  return (
    <div className="village-map">
      <div className="village-scene" ref={scene} tabIndex={0} data-district={currentZoneId}
        data-focus={Boolean(focusNpcId)} data-rift={Boolean(anomaly)} data-fading={fading} data-room={room?.name}
        aria-label={room?.name ?? `이어진 마을 지도 · ${zones[currentZoneId].name}`} onClick={legacy ? walkToClick : undefined}>
        {!legacy ? <WorldStage anomaly={shot} {...{playing,openingCamera,room,view,markers,focus,talking,searching,coreCount,sceneId,
          expanded,foundCoins,blocked,onCoin,goTo,nearbyPerson,nearest,collectedObjectIds,currentZoneId,gearOpen}}
          coins={field.coins} heroPose={hero} fallback={()=>setLegacy(true)} /> : <>
        <div className="camera-lens" style={{ transform: `translate(${tx}px, ${ty}px) scale(${zoom})` }}>
        <div className="village-world" style={{
          width: size.width, height: size.height,
          '--west': bounds.left + 'px', '--east': (size.width - bounds.right) + 'px',
          transform: `translate(${camera.x}px, ${camera.y}px) scale(${camera.scale})`,
        }}>
          <div className="tilt-floor" style={camera.floor}>
          {room ? <div className="village-landscape room-painting" style={{
            backgroundImage: `url(${assetBase}${room.upper ? 'upper' : 'destinations'}.png)`, backgroundPosition: room.panel,
            backgroundSize: room.upper ? '100% 300%' : '200% 200%',
          }} /> : <>
            {Object.entries(extensions).map(([key, area]) => (
              <div key={key} className="village-landscape village-extension" data-side={key} style={{ left: area.x }}>
                <img src={assetBase + key + '.png'} alt="" draggable={false} />
                <Paving name={key} />
              </div>
            ))}
            <img className="village-landscape village-center" src={assetBase + 'clocktown.png'} alt="" draggable={false} />
            <Paving name="clocktown" />
            <GroundLight />
          </>}
          </div>
          {!room && <SceneryLayer camera={camera} view={view} anomaly={shot==='silence'?null:shot}/>}
          {playing && !room && <Atmosphere scene={scene} camera={camera} />}
          {expanded && <FieldEffects camera={camera} sceneId={sceneId} searching={searching} foundCoins={foundCoins} onCoin={onCoin}
            blocked={blocked} coreCount={coreCount} />}
          {markers.map(marker => (
            <button type="button" key={marker.id} className={`village-entity village-entity--${marker.kind}`}
              data-speaker={marker.id === focusNpcId} data-visited={collectedObjectIds.includes(marker.id)} data-near={marker.id === nearest?.id}
              data-trace={marker.trace}
              aria-label={marker.label} tabIndex={markerVisible(marker) && !insideTower ? 0 : -1}
              style={{ ...camera.stand(marker), ...(marker.kind==='person' ? shadowAt(marker.x,marker.y,lights) : {}) }}
              onClick={event => { event.stopPropagation(); goTo(marker, marker); }}>
              {marker.kind === 'object' && <SceneProp id={marker.id}/>}
              {marker.kind === 'person' ? (
                <>
                  <span className="character-shadow" />
                  <Resident marker={marker} playerX={view.x} speaking={marker.id === focusNpcId}
                    nearby={distance(view,marker)<110} />
                  {nearbyPerson===marker && !blocked ? <span className="talk-cue" aria-hidden="true">F</span> : marker.hasUnreadHint && <span className="npc-hint" aria-hidden="true">!</span>}
                </>
              ) : <span className="scene-marker" aria-hidden="true">
                {marker.kind === 'object' ? (collectedObjectIds.includes(marker.id) ? '✓' : marker.trace ? '!' : '⌕') :
                  marker.kind === 'exit' ? '↓' : marker.kind === 'stairs' && currentZoneId === 'zone_clocktower' && !gearOpen ? '🔒' : '↟'}
              </span>}
              {marker.kind !== 'person' && <span className="entity-name">{marker.label}</span>}
            </button>
          ))}
          {!focus && markers.filter(m=>m.kind==='person').map(m =>
            <span key={m.id} className="resident-name" aria-hidden="true"
              style={{...camera.stand(m), zIndex:10002}}>{m.label}</span>)}
          {expanded && <Owl camera={camera} lights={lights} view={view} searching={searching} />}
          {!insideTower && <div className="village-actor-pin" data-player-x={Math.round(view.x)} data-player-y={Math.round(view.y)}
            style={{ ...camera.stand(view), ...shadowAt(view.x,view.y,lights), '--stage': talking ? (focus.x < view.x ? 1 : -1)*Math.max(0,54-Math.abs(focus.x-view.x))+'px' : '0px', zIndex: Math.round(view.y*10) + 1 }}>
            {view.moving && !talking && <span key={hero.step} className="step-dust" aria-hidden="true"><i/><i/><i/></span>}
            <Hero pose={hero} moving={view.moving && !talking} />
          </div>}
        </div>
        </div>
        {playing && <Film />}
        {shot && shot!=='silence' && <div className="time-wave" aria-hidden="true" />}
        </>}
        {anomaly && anomaly !== 'witness' && <TowerWitness phase={shot} />}
        {insideTower && (
          <div className="tower-landing paper-frame" onClick={event => event.stopPropagation()}>
            <h3>시계탑 최상층</h3>
            <p>탐정 수첩을 펼쳐 범인과 증거, 동기를 정리해 보세요.</p>
            <button type="button" className="primary" onClick={onStartDeduction}>{gameCleared ? '진엔딩 다시 보기' : '최종 추리 시작'}</button>
            <button type="button" onClick={() => expanded ? transition('descend') : onZoneChange('zone_clocktower')}>
              {expanded ? '기계실로 내려가기' : '거리로 내려가기'}
            </button>
          </div>
        )}
      </div>
      <div className="village-toolbar">
        <span className="village-instructions">
          {insideTower ? '시계탑 계단' : walkingTo ? `${walkingTo}(으)로 이동 중` : nearbyPerson ? 'F · '+nearbyPerson.label+' 대화' : nearest ?
            `E · ${nearest.label}` : 'WASD / 클릭 이동　F 대화　E 조사'}
        </span>
        {expanded && <button type="button" disabled={blocked} aria-pressed={searching}
          onClick={() => setSearching(value => !value)}>파트너 조사(Q)</button>}
        {room && <button type="button" onClick={() => transition('exit')}>{room.upper ? '내려가기' : '나가기'}</button>}
      </div>
    </div>
  );
}
