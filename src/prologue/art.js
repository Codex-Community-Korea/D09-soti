import { clamp } from './director.js';

// All compositions share the same 720-unit height, with x=0 on the optical axis.
export const tau = Math.PI * 2;
export const noise = i => (Math.sin(i * 34.87 + 7.1) * 3456.78 % 1 + 1) % 1;
export function box(c, color, x, y, w, h) {
  c.fillStyle = color;
  c.fillRect(x, y, w, h);
}
export function oval(c, color, x, y, rx, ry = rx) {
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, tau);
  c.fillStyle = color;
  c.fill();
}
export function path(c, d, fill, stroke, width = 1) {
  const p = new Path2D(d);
  if (fill) {
    c.fillStyle = fill;
    c.fill(p);
  }
  if (stroke) {
    c.strokeStyle = stroke;
    c.lineWidth = width;
    c.stroke(p);
  }
}
export function gradient(c, x, y, x2, y2, ...stops) {
  const g = c.createLinearGradient(x, y, x2, y2);
  stops.forEach((color, i) => g.addColorStop(i / (stops.length - 1), color));
  return g;
}
export function glow(c, x, y, r, color, intensity = 1) {
  if (intensity <= 0) return;
  const light = c.createRadialGradient(x, y, 0, x, y, r);
  light.addColorStop(0, color);
  light.addColorStop(1, color.slice(0, 7) + '00');
  c.save();
  c.globalAlpha *= clamp(intensity);
  c.globalCompositeOperation = 'screen';
  box(c, light, x-r, y-r, r*2, r*2);
  c.restore();
}
export function layer(w, h, paint) {
  const surface = document.createElement('canvas');
  surface.width = w;
  surface.height = h;
  const ctx = surface.getContext('2d');
  if (!ctx) return null;
  paint(ctx);
  return surface;
}

// Cache the mist and grain once per screening. Only their offsets change per frame.
function texture(w, h, mist) {
  return layer(w, h, c => {
    const pixels = c.createImageData(w,h);
    const data = pixels.data;
    for (let y=0; y<h; y++) for (let x=0; x<w; x++) {
      const index = (x+y*w)*4;
      let density = 0;
      if (mist) {
        for (let k=64; k>=2; k/=2) {
          const i = Math.floor(x/k), j = Math.floor(y/k);
          const sample = (u,v) => noise((i+u)%(w/k) + (j+v)*723 + k);
          const a = x/k-i, b = y/k-j;
          density += ((sample(0,0)*(1-a)+sample(1,0)*a)*(1-b)
                    + (sample(0,1)*(1-a)+sample(1,1)*a)*b) * Math.sqrt(k);
        }
      }
      data[index] = mist ? 179 : 238;
      data[index+1] = mist ? 204 : 226;
      data[index+2] = mist ? 200 : 206;
      data[index+3] = mist ? Math.max(0, density-6)*21*Math.sin(y/h*Math.PI)**2 : Math.random()*20;
    }
    c.putImageData(pixels,0,0);
  });
}

export function loadArt(light) {
  const images = {};
  const pending = [];
  const cache = new Map();
  function request(id) {
    const image = new Image();
    pending.push(image);
    image.decoding = 'async';
    image.onload = () => { images[id] = image; };
    image.src = import.meta.env.BASE_URL + 'assets/village/' + id + '.png';
  }
  request('clocktown');
  const timer = setTimeout(() => {
    ['destinations', 'east', 'sophia', 'barton', 'expressions', 'owl-walk', 'owl'].forEach(request);
  }, 80);
  function cached(key, build) {
    if (!cache.has(key)) cache.set(key, build());
    return cache.get(key);
  }
  // Crop out one illustration from a sheet. Depth-of-field is baked only once.
  function crop(id, x, y, w, h, blur = 0) {
    if (!images[id]) return null;
    return cached([id,x,y,w,h,blur].join('-'), () => layer(w,h,c => {
      if (blur) c.filter = 'blur('+blur+'px)';
      c.drawImage(images[id],x,y,w,h,0,0,w,h);
    }));
  }
  function dispose() {
    clearTimeout(timer);
    for (const image of pending) image.onload = null;
    cache.clear();
  }
  const mist = texture(384,192,true);
  const grain = light ? null : texture(192,144,false);
  return { images, cached, crop, dispose, mist, grain };
}

export function fog({ c, art, w }, x, y, h, alpha) {
  if (!art.mist || alpha <= 0) return;
  const width = Math.ceil(Math.max(w, h * 3.8));
  const left = (x % width + width) % width - w/2;
  c.save();
  c.globalAlpha *= clamp(alpha);
  c.drawImage(art.mist, left-width, y-h/2, width+1, h);
  c.drawImage(art.mist, left, y-h/2, width+1, h);
  c.restore();
}

export function motes({c,w,light}, t, leaves = false) {
  for (let i=0; i<(light ? 14 : 42); i++) {
    const d = noise(i);
    const x = ((noise(i+10)*w+t*(leaves ? 65 : 10)*(d+.2)) % w)-w/2;
    const y = (noise(i+80)*740 + t*(leaves ? 48 : -12)*(d+.4)+7400)%740-20;
    c.save();
    c.translate(x+Math.sin(t+i)*d*20, y);
    if (leaves && i%3 === 0) {
      c.rotate(t*2.4+i);
      oval(c, i%2 ? '#c27e37ab' : '#ebb459ac', 0, 0, 1+d*6, .8+d*2*Math.abs(Math.sin(i+t)));
    } else {
      c.globalAlpha *= .22+.18*Math.sin(t*1.7+i);
      oval(c,'#ffdfa6',0,0,.3+d*1.6);
    }
    c.restore();
  }
}

export function backdrop({c,w}, image, scale, anchorX, anchorY, y, tint = '#091c2c66') {
  if (image) {
    const s = Math.max(scale, w/image.width, 720/image.height);
    const left = Math.max(w/2-image.width*s, Math.min(-w/2, -anchorX*s));
    const top = Math.max(720-image.height*s, Math.min(0, y-anchorY*s));
    c.drawImage(image, left,top,image.width*s,image.height*s);
  } else {
    box(c, gradient(c,0,0,0,720,'#0a141d','#425e61','#182831'), -w/2,0,w,720);
    for (let i=0; i<18; i++) {
      const x = w*(noise(i)-.5), y = 150+noise(i+38)*230;
      glow(c,x,y,12+noise(i)*42,'#ffb352',.32);
    }
  }
  box(c,tint,-w/2,0,w,720);
}
