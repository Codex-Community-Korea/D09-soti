import { box, glow, gradient, layer, noise, oval, path, tau } from './art.js';
import { ease } from './director.js';

function ring(c, r, color, width, x = 0, y = 0) {
  c.beginPath();
  c.arc(x,y,r,0,tau);
  c.strokeStyle = color;
  c.lineWidth = width;
  c.stroke();
}

function dial(c) {
  const metal = gradient(c,-166,-135,137,183,'#593014','#fff1b1','#bc894b','#68401e','#ebc482','#643819','#fddf91');
  const gold = '#d7b579', shadow = '#291708';
  c.translate(512,740);
  c.scale(2,2);
  ring(c, 32, shadow, 14, 0,-281);
  ring(c, 32, metal, 10, 0,-281);
  ring(c, 30, '#f8da90', 1, 0,-281);
  const stem = gradient(c,-25,0,25,0,'#281703','#daab68','#fff3b3','#b17d45','#402207');
  box(c,stem,-17,-262,34,51);
  for (let i=-24; i<=24; i+=3) {
    box(c,stem,i,-259,2,20);
    box(c,'#5b331b',i,-259,.8,20);
  }
  box(c,stem,-23,-239,46,5);
  oval(c, '#120f0e', 0, 6, 234);
  oval(c, metal, 0, 0, 233);
  for (const [radius, ink, thickness] of [[231,shadow,2],[228,'#ffeab1',1],[222,'#462b1c',2],[220,'#f7d699',1],
    [210,shadow,4],[208,metal,3],[205,'#ffe597',1],[202,shadow,6]]) ring(c, radius, ink, thickness);
  const face = c.createRadialGradient(-50,-64,15,0,0,210);
  face.addColorStop(0,'#34444a');
  face.addColorStop(.64,'#15252c');
  face.addColorStop(1,'#060f15');
  oval(c,face,0,0,201);
  for (let i=0; i<240; i++) {
    c.save();
    c.rotate(i*tau/240);
    box(c,'#4a270caa',-.85,-219,1.7,7);
    box(c,'#ffe8a499',.85,-219,.85,7);
    if (i%4 === 0) {
      const major = i%20 === 0;
      box(c, major ? '#f4dba9' : '#bd9966', major ? -1.65 : -.65,-191,major ? 3.3 : 1.3,major ? 13 : 6);
      if (major) {
        c.fillStyle = '#edd6a2';
        c.font = '28px Georgia, serif';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText(['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI'][i/20],0,-153);
        path(c,'M0 -131l3 6 -3 10 -3 -10Z',gold);
        path(c,'M0 -123Q20 -130 30 -119Q24 -115 24 -120M0 -123Q-20 -130 -30 -119Q-24 -115 -24 -120',null,'#b0894b',.7);
      }
    }
    c.restore();
  }
  for (const r of [194,179,135,132,110,107]) ring(c,r,'#d9b06eaa',r === 132 ? 1.7 : .8);
  // Engraved sunburst and small rosette, without an identifying inscription.
  for (let i=0; i<96; i++) {
    c.rotate(tau/96);
    path(c,'M0 -104L2 -78L0 -24L-2 -78Z',i%4 ? '#b1996a0f' : '#e3bd7335');
  }
  for (let i=0; i<1400; i++) {
    const a = i*1.7692, r = Math.sqrt(noise(i))*228;
    box(c, i%2 ? '#00000028' : '#ffe69b26',r*Math.cos(a),r*Math.sin(a),.3+noise(i+13),.65);
  }
  for (const r of [31,27,22]) ring(c,r,'#94764a',1,0,71);
  c.save();
  c.translate(0,71);
  for (let i=0; i<8; i++) {
    c.rotate(tau/8);
    path(c,'M0 -22L4 -4L0 0L-4 -4Z',i%2 ? '#a9894e' : gold);
    path(c,'M0 -22L4 -4L0 0Z','#694b28');
  }
  c.restore();
  for (const [angle, size] of [[-Math.PI/6,.73],[0,1]]) {
    c.save();
    c.rotate(angle);
    c.scale(1/size,size);
    c.shadowColor='#030504'; c.shadowBlur=6; c.shadowOffsetY=5;
    path(c,'M0 -175L6 -128L3 -117L4 -66Q18 -54 4 -40L3 19L0 29L-3 19L-4 -40Q-18 -54 -4 -66L-3 -117L-6 -128Z',
      gradient(c,-6,0,6,0,'#895123','#fff1bf','#d4a45b'),shadow,1);
    oval(c,'#1b2222',0,-53,4.5,7);
    c.restore();
  }
}

function chain(c, x, y, tilt) {
  for (let i=0; i<36; i++) {
    const u = i*15;
    const px = x + u * Math.cos(tilt), py = y + .46*u - .00155*u*u;
    c.save();
    c.translate(px,py);
    c.rotate(Math.atan(.46-.0031*u));
    c.scale(1,i%2 ? .42 : 1);
    c.beginPath();
    c.ellipse(0,0,14,8,0,0,tau);
    c.strokeStyle='#553416'; c.lineWidth=6; c.stroke();
    c.strokeStyle='#c09452'; c.lineWidth=3.5; c.stroke();
    c.strokeStyle='#ffe4a2'; c.lineWidth=1; c.stroke();
    c.restore();
  }
}

export function watch({c,art,w}, t, seconds, size = 1, angle = 0) {
  const body = art.cached('dial', () => layer(1024,1230,dial));
  const s = Math.min(1,w/568)*size;
  c.save();
  c.translate(0,310);
  c.scale(s,s*.985);
  c.rotate(angle);
  chain(c,17,-307,.21);
  if (body) c.drawImage(body,-256,-370,512,615);
  c.save();
  c.rotate((-6+Math.min(5,Math.floor(seconds)))*tau/60);
  path(c,'M0 -182L1.3 -134L1.6 47L-1.6 47L-1.3 -134Z','#cf6142','#ddac66',.45);
  ring(c,6,'#c56944',2,0,48);
  c.restore();
  oval(c,'#542e17',0,0,12);
  oval(c,'#efd18e',0,0,8);
  oval(c,'#593413',0,0,4.5);
  oval(c,'#fae9ad',-1,-2,1.6);
  c.save();
  c.beginPath();
  c.arc(0,0,202,0,tau);
  c.clip();
  const u = -440 + ease(0,7,t)*790;
  box(c,gradient(c,u,-137,u+178,52,'#fceab000','#ffefce11','#fae2b53d','#fff3d011','#ffffff00'),-210,-210,420,420);
  c.restore();
  const a = -2.8+ease(0,6.7,t)*2.36;
  glow(c,227*Math.cos(a),227*Math.sin(a),49,'#ffe6ac',.73);
  glow(c,227*Math.cos(a),227*Math.sin(a),8,'#fffbd7');
  c.restore();
}

export function towerFace(c, x, y, r, t) {
  c.save();
  c.translate(x,y);
  c.scale(r/100,r/100);
  oval(c,gradient(c,0,-90,0,100,'#f6c577','#fff0b8','#d2914e'),0,0,100);
  for (let i=0; i<12; i++) {
    c.rotate(tau/12);
    box(c,'#624224',-2,-92,4,15);
  }
  ring(c,96,'#392618',5);
  ring(c,76,'#a9773f',2);
  path(c,'M-32 -55L0 0L0 -85',null,'#271b18',5);
  oval(c,'#523119',0,0,7);
  glow(c,0,0,148,'#ffb754',.28+.08*Math.sin(t));
  c.restore();
}
