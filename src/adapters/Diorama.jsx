import { memo, useEffect, useRef } from 'react';
import { props, lamps, townLights } from '../data/diorama.js';
import { shadowAt } from './projection.js';
import { TowerRift, useStillScenery } from './Atmosphere.jsx';

// South-east of the fountain. Use the artwork's foot for both depth and light.
const fountain = props.find(p => p.kind === 'fountain');
export const plazaLamp = fountain && lamps
  .filter(p => p.panel === fountain.panel && p.x > fountain.x && p.y > fountain.y)
  .sort((a,b) => Math.hypot(a.x-fountain.x,a.y-fountain.y) - Math.hypot(b.x-fountain.x,b.y-fountain.y))[0];

export function lampWarmth(x, y, still) {
  if (!plazaLamp) return 0;
  const t = 1-Math.hypot((x-plazaLamp.x)/92, (y-plazaLamp.y)/65);
  if (t <= 0) return 0;
  return still ? .65 : t*t*(3-2*t);
}

export function behindLamp(x, y) {
  return !!plazaLamp && y < plazaLamp.y && y > plazaLamp.y-plazaLamp.height &&
    Math.abs(x-plazaLamp.x) < plazaLamp.width/2+16;
}

function PlazaLight({ view, still }) {
  const warmth = lampWarmth(view.x,view.y,still);
  if (!warmth) return null;
  // Only tint the sprite's wrapper. Keep the pose's existing outline and transforms.
  return <style>{`
    .village-world > .standing.plaza-lamp ~ .village-actor-pin > .village-hero {
      filter: sepia(${warmth*.48}) saturate(${1+warmth*.45}) brightness(${1+warmth*.2});
    }
  `}</style>;
}

// Rebuild the paving under extracted scenery once at load, not on each camera move.
export const Paving = memo(function Paving({ name }) {
  const ref = useRef(null);
  const items = props.filter(p => p.panel.name === name);
  const panel = items[0].panel;
  useEffect(() => {
    const canvas = ref.current;
    const source = canvas.previousElementSibling;
    function paint() {
      const c = canvas.getContext('2d');
      const tile = document.createElement('canvas');
      const town = name === 'clocktown';
      const [x,y,w,h] = town ? [726,628,84,128] : name==='west' ? [282,233,83,24] : [405,211,110,27];
      tile.width=w;
      tile.height=h;
      tile.getContext('2d').drawImage(source, x*source.naturalWidth/panel.w,y*source.naturalHeight/panel.h,
        w*source.naturalWidth/panel.w,h*source.naturalHeight/panel.h,0,0,w,h);
      c.fillStyle=c.createPattern(tile,'repeat');
      for (const item of items) {
        c.beginPath();
        item.points.forEach(([u,v])=>c.lineTo(u,v));
        c.closePath();
        c.fill();
      }
    }
    if (source.naturalWidth) paint();
    else source.addEventListener('load',paint);
    return () => source.removeEventListener('load',paint);
  },[name]);
  return <canvas ref={ref} width={panel.w} height={panel.h} className={'paving '+name} aria-hidden="true"/>;
});

export function GroundLight() {
  return lamps.map(({x,y},i) => <div className="light-spill" key={i}
    style={{left:x,top:y,...shadowAt(x,y,townLights)}}><i className="cast"/></div>);
}

function Scenery({ item, camera, view, anomaly, still }) {
  const {kind,x,y,width,height,style,lights} = item;
  const p=camera.project(item);
  const horizontal = p.x*camera.scale+camera.x;
  const vertical = p.y*camera.scale+camera.y;
  if (Math.abs(horizontal-innerWidth/2)>innerWidth/2+(width/2+140)*camera.scale*p.depth ||
      vertical < -100 || vertical > innerHeight+(height+120)*camera.scale*p.depth) return null;
  const behind = y>view.y && view.y>y-height && Math.abs(view.x-x)<width*.51 &&
    ['shop','quay','manor','house','tower'].includes(kind);
  const featured = item === plazaLamp;
  const placement = camera.stand(item);
  // Match the actor pin's tie break. The pole stays in front but leaves the silhouette readable.
  const crossing = featured && placement.zIndex > Math.round(view.y*10)+1 &&
    behindLamp(view.x,view.y);
  return <div className={'standing '+kind+(featured?' plaza-lamp':'')} data-behind={behind} aria-hidden="true"
    style={{...placement, transform:'scale('+p.depth+')', '--delay':-x%7+'s', opacity:crossing ? .74 : undefined}}>
    <div className="scenery" style={style}>
      {kind==='tower' && <div className="tower-dial" style={{left:lights[0][0]-33,top:lights[0][1]-33}}><i/></div>}
    </div>
    <div className="lanterns" style={{left:style.left,top:style.top}}>
      {lights.map(([left,top],i)=><span key={i} style={{left,top,animationDelay:-(x+i)%7+'s',animationName:still?'none':undefined}}>
        {kind==='lamp' && <><b/>{!still && <><i/><i/></>}</>}
      </span>)}
    </div>
    {kind==='tower' && anomaly && <TowerRift />}
  </div>;
}

export function SceneryLayer({camera,view,anomaly}) {
  const still = useStillScenery();
  return <>
    {props.map((item,i)=><Scenery key={i} item={item} camera={camera} view={view} anomaly={anomaly} still={still}/>)}
    <PlazaLight view={view} still={still}/>
  </>;
}

export function Film() {
  const grain = useRef(null);
  useEffect(()=>{
    const ctx=grain.current.getContext('2d');
    const image=ctx.createImageData(480,270);
    for(let i=0;i<image.data.length;i+=4){
      image.data[i]=image.data[i+1]=image.data[i+2]=Math.random()*256;
      image.data[i+3]=255;
    }
    ctx.putImageData(image,0,0);
  },[]);
  return <div className="optics" aria-hidden="true">
    <canvas ref={grain} width="480" height="270"/>
    {Array.from({length:22},(_,i)=><i key={i} style={{left:i*71%100+'%',top:i*43%100+'%',
      animationDuration:7+i%9+'s',animationDelay:-i*3.1+'s'}}/>)}
  </div>;
}
