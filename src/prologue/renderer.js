import { backdrop, box, fog, glow, loadArt, motes } from './art.js';
import { harbor } from './harbor.js';
import { letter } from './letter.js';
import { watch } from './watch.js';
import { owl, town, tower, witnesses } from './village.js';
import { ease } from './director.js';

function memories(v, t, beat, age, still) {
  const { c, w, art } = v;
  if (still || beat) {
    tower(v, t);
    fog(v,-t*31,212,385,.34);
  } else if (age < 1) {
    const close = ease(.14,.85,age);
    backdrop(v,art.crop('clocktown',641,181,252,198),3.9,126,118,305,'#07101e61');
    box(c,'#080e14',-76+76*close,178,152*(1-close),212);
    fog(v,t*48,271,341,.53);
  } else if (age < 2.05) watch(v,4,5,1.64,.18);
  else if (age < 3.1) letter(v,3,0);
  else harbor(v,t,.41);
}

function draw(v, { cut, beat, age, t }, still) {
  const { c, w, art } = v;
  const time = still ? 4 : t;
  const id = cut.id;
  if (id === 'landing') {
    c.globalAlpha = 1-ease(.02,1.23,t);
    box(c,'#050a11',-w/2,0,w,720);
    c.globalAlpha = 1;
    fog(v,time*33,304,691,.97*(1-ease(.5,4.1,t)));
    return;
  }
  if (id === 'title') {
    box(c,'#000000',-w/2,0,w,720);
    if (!beat && age < 1.05) return;
    c.globalAlpha = .13*ease(1,2,t);
    watch(v,1,6,1.68,-.025);
    c.globalAlpha = 1;
    fog(v,time*16,471,613,.18);
    motes(v,time);
    return;
  }
  switch (id) {
    case 'watch': {
      backdrop(v,art.crop('clocktown',477,0,606,449,10),2.54,307,112,285,'#020f1bca');
      glow(c,-w*.22,102,367,'#e49747',.22);
      const push = ease(0,7.4,time);
      watch(v,time,still ? 5 : t,.72+push*.45,-.19+push*.19);
      break;
    }
    case 'sea':
      harbor(v,time,beat === 2 ? 1 : beat ? ease(0,3.8,still ? 3.25 : age) : 0);
      break;
    case 'letter':
      letter(v,time,beat ? (still ? 1 : ease(0,1.1,age)) : 0);
      break;
    case 'town':
      town(v,time,still ? 1 : ease(0,8.6,time));
      break;
    case 'witnesses':
      witnesses(v,time,beat,still ? (beat ? 3 : 2.8) : age);
      break;
    case 'owl':
      owl(v,time,beat || (time < 1.04 && !still),still);
      break;
    case 'echo':
      memories(v,time,beat,age,still);
      break;
  }
  if (id !== 'sea') motes(v,time,id === 'town');
  if (art.grain) {
    c.save();
    c.translate(Math.floor(time*11)*19%192,Math.floor(time*9)*11%144);
    box(c,c.createPattern(art.grain,'repeat'),-w/2-192,-144,w+384,864);
    c.restore();
  }
  const fade = id === 'sea' ? 1-ease(.24,1.61,t) : id === 'watch' ? 0 : 1-ease(0,.45,t);
  const out = id === 'watch' && beat ? .89*ease(2.05,3.52,age) : 0;
  c.globalAlpha = Math.max(fade,out);
  box(c,'#020509',-w/2,0,w,720);
}

export function createRenderer(canvas, light) {
  const c = canvas.getContext('2d');
  const art = c && loadArt(light);
  function paint(frame, still) {
    if (!c || canvas.hidden) return;
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    const ratio = Math.min(devicePixelRatio || 1, (light ? 960 : 1920)/w, (light ? 600 : 1080)/h);
    const width = Math.round(w*ratio), height = Math.round(h*ratio);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    c.setTransform(height/720,0,0,height/720,width/2,0);
    const view = { c, art, light, w: width*720/height };
    c.clearRect(-view.w/2-1,0,view.w+2,721);
    c.save();
    try {
      draw(view,frame,still);
    } catch (error) {
      // A failed optional layer must not stall dialogue, input or the handoff.
      canvas.hidden = true;
      console.warn('서막 그림을 불러오지 못했습니다.', error);
    } finally { c.restore(); }
  }
  return { paint, dispose: () => art?.dispose() };
}
