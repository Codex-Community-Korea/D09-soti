import * as T from 'three';
import { props } from '../data/diorama.js';
import { roomSize } from '../adapters/villageLayout.js';

// Canvas is only a texture cutter. It is never mounted or used to render a frame.
function surface(w,h) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(w);
  canvas.height = Math.ceil(h);
  return canvas.getContext('2d');
}

export function texture(image) {
  const result = new T.Texture(image);
  result.colorSpace = T.SRGBColorSpace;
  result.magFilter = result.minFilter = T.NearestFilter;
  result.generateMipmaps = false;
  result.needsUpdate = true;
  return result;
}

export async function loadArt(room, people) {
  const names = room ? [room.upper?'upper':'destinations'] : ['west','east','clocktown'];
  names.push('detective-walk','owl-walk','owl',...people.map(m=>m.sprite));
  const images = {};
  await Promise.all(names.map(async name=>{
    const image = new Image();
    image.src = import.meta.env.BASE_URL+'assets/village/'+name+'.png';
    await image.decode();
    images[name] = image;
  }));
  return images;
}

function outline(c, points) {
  c.beginPath();
  for(const [x,y] of points) c.lineTo(x,y);
  c.closePath();
}

export function cutout(images, item) {
  const {panel,points} = item;
  const c = surface(item.width/panel.sx,item.height/panel.sy);
  c.translate(-Math.min(...points.map(p=>p[0])), -Math.min(...points.map(p=>p[1])));
  outline(c,points);
  c.clip();
  c.drawImage(images[panel.name],0,0,panel.w,panel.h);
  return c.canvas;
}

export function paving(images) {
  const result = surface(3750,1000);
  for(const name of ['west','east','clocktown']) {
    const cuts = props.filter(p=>p.panel.name===name);
    const {w,h,sx,sy,x} = cuts[0].panel;
    const c = surface(w,h);
    c.drawImage(images[name],0,0,w,h);
    const [u,v,tw,th] = name==='clocktown' ? [726,628,84,128] :
      name==='west' ? [282,233,83,24] : [405,211,110,27];
    const tile = surface(tw,th);
    tile.drawImage(c.canvas,u,v,tw,th,0,0,tw,th);
    c.fillStyle = c.createPattern(tile.canvas,'repeat');
    for (const item of cuts) {
      outline(c,item.points);
      c.fill();
    }
    result.drawImage(c.canvas,x+1220,0,w*sx,h*sy);
  }
  return result.canvas;
}

export function interior(images,room) {
  const source = room.upper ? images.upper : images.destinations;
  const [x,y] = room.panel.split(' ').map(s=>parseFloat(s)/100);
  const w = source.width/(room.upper?1:2), h = source.height/(room.upper?3:2);
  const c = surface(roomSize.width*2,roomSize.height*2);
  // Inset half a source pixel so linear sampling never picks up an adjacent panel.
  c.drawImage(source,x*(source.width-w)+.5,y*(source.height-h)+.5,w-1,h-1,0,0,c.canvas.width,c.canvas.height);
  return c.canvas;
}

export function glowMap() {
  const c = surface(128,128);
  const gradient = c.createRadialGradient(64,64,0,64,64,64);
  for (const [at,a] of [[0,1],[.085,.78],[.24,.34],[.52,.11],[1,0]])
    gradient.addColorStop(at,'rgba(255,255,255,'+a+')');
  c.fillStyle = gradient;
  c.fillRect(0,0,128,128);
  return c.canvas;
}

// Atlas coordinates are in source pixels, measured from the upper left.
export function frame(map,x,y,w,h,mirror=false) {
  map.repeat.set((mirror?-w:w)/map.image.width,h/map.image.height);
  map.offset.set((x+(mirror?w:0))/map.image.width,1-(y+h)/map.image.height);
}
