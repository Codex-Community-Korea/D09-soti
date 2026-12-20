import { useEffect, useRef, useState } from 'react';
import SceneProp from '../components/ui/SceneProp.jsx';
import { coinBases } from '../data/diorama.js';


export default function WorldStage(props) {
  const canvas=useRef(null);
  const controls=useRef(null);
  const engine=useRef(null);
  const latest=useRef(props);
  latest.current=props;
  const [ready,setReady]=useState(false);

  useEffect(()=>{
    let closed=false, frame, rendered=false;
    const node=canvas.current;
    function fail(error){
      if(closed) return;
      console.error('WebGL world unavailable',error);
      latest.current.fallback();
    }
    node.addEventListener('webglcontextlost',fail);
    async function setup(){
      const [{createWorld},{loadArt}] = await Promise.all([import('./engine.js'),import('./art.js')]);
      const state=latest.current;
      const images=await loadArt(state.room,state.markers.filter(m=>m.kind==='person'));
      if(closed) return;
      if(!node.getContext('webgl2')) throw Error('WebGL 2 unavailable');
      engine.current=createWorld(node,images,state,controls.current);
      function tick(now){
        try {
          if((!rendered || latest.current.playing) && !document.hidden) {
            engine.current.render(latest.current,now/1000);
            if(!rendered){rendered=true;setReady(true);}
          }
          frame=requestAnimationFrame(tick);
        } catch(error){ fail(error); }
      }
      frame=requestAnimationFrame(tick);
    }
    setup().catch(fail);
    return ()=>{
      closed=true;
      cancelAnimationFrame(frame);
      node.removeEventListener('webglcontextlost',fail);
      engine.current?.dispose();
      engine.current=null;
    };
  },[]);

  const {markers,sceneId,expanded,foundCoins,searching,blocked,onCoin,goTo,anomaly,talking,
    nearbyPerson,nearest,collectedObjectIds,currentZoneId,gearOpen}=props;
  return <div className="webgl-stage" data-loaded={ready} onClick={event=>{
    event.stopPropagation();
    if(!ready || blocked) return;
    const p=engine.current.pick(event.clientX,event.clientY);
    if(p) {
      const door=markers.find(m=>m.kind==='entrance' && Math.hypot(m.x-p.x,m.y-p.y)<13);
      if(door) goTo(door,door);
      else goTo(p);
    }
  }}>
    <canvas ref={canvas} aria-hidden="true"/>
    {!ready && <span className="world-wait">마을에 들어가는 중…</span>}
    <div className="world-controls" ref={controls} hidden={!ready || !!anomaly || talking}>
      {markers.map(m=>{
        const person=m.kind==='person', visited=collectedObjectIds.includes(m.id);
        const icon=m.kind==='object'?(visited?'✓':m.trace?'!':'⌕'):m.kind==='exit'?'↓':
          m.kind==='stairs' && currentZoneId==='zone_clocktower' && !gearOpen?'⚿':'↟';
        return <button key={m.id} type="button" data-x={m.x} data-y={m.y} data-base={m.y}
          data-person={person?'true':undefined} data-near={nearest?.id===m.id} aria-label={m.label}
          onClick={event=>{event.stopPropagation();goTo(m,m);}}>
          {m.kind === 'object' && <SceneProp id={m.id} />}
          {person ? nearbyPerson===m?<b className="talk-cue">F</b>:m.hasUnreadHint && <i>!</i> : icon}
          <span>{m.label}</span>
        </button>;
      })}
      {expanded && props.coins.filter(c=>c.room===sceneId && !foundCoins.includes(c.id)).map(c=>
        <button type="button" className="hidden-coin" data-lit={searching} key={c.id}
          data-x={c.x} data-y={c.y} data-base={coinBases[c.id]*1500/1536 || (props.room?Math.max(c.y,160):c.y)}
          aria-label={c.label+' 조사'} onClick={event=>{event.stopPropagation();if(!blocked) onCoin(c);}}>✦</button>)}
    </div>
  </div>;
}
