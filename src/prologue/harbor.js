import { box, fog, glow, gradient, layer, noise, oval, path } from './art.js';
import { ease } from './director.js';

function vessel(c) {
  c.scale(2,2);
  c.translate(410,310);
  const ink = '#0d1c26', trim = '#6b7065';
  path(c,'M-331 -54 Q-198 -31 217 -42 L351 -69L322 -45L292 1H-282Q-322 -19 -331 -54Z',ink,trim,1.4);
  path(c,'M-322 -42 Q-78 -13 336 -55M-299 -11Q56 1 301 -18',null,'#afa380',1.2);
  box(c,ink,-217,-79,421,45);
  box(c,ink,-138,-104,265,37);
  box(c,ink,70,-131,53,38);
  for (const [x,y,w,n] of [[-282,-29,557,36],[-207,-68,410,31],[-125,-96,258,17],[73,-125,49,5]]) {
    box(c,trim,x-8,y-5,w+16,1);
    for (let i=0; i<n; i++) {
      box(c, noise(i+n)>.32 ? '#ffcb73' : '#35454a',x+i*w/n,y,i%3===0 ? 5 : 7,n===36 ? 3:8);
    }
  }
  for (const x of [-81,12]) {
    path(c,'M'+x+' -101l-12 -66h38l10 66Z',ink);
    box(c,ink,x-15,-172,43,8);
    box(c,trim,x-9,-152,37,4);
  }
  for (const x of [-231,211]) {
    box(c,ink,x-2,-251,4,215);
    box(c,ink,x-56,-188,112,3);
    box(c,ink,x-29,-215,57,2);
    c.save();
    c.translate(x,0);
    path(c,'M-106 -48L0 -246L114 -49M-86 -53L-54 -188L0 -223L56 -188L80 -48M-29 -215L-66 -75M29 -215L70 -70',null,ink,1.4);
    path(c,'M-49 -183 Q-34 -152 -50 -111L-6 -120L-6 -183ZM5 -183L48 -183Q37 -139 51 -111L5 -120Z','#24333a',trim,1.5);
    path(c,'M0 -251Q-15 -267 -45 -246L-18 -248L0 -237Z','#553733');
    box(c,'#ffcc8b',-2,-251,4,4);
    c.restore();
  }
  path(c,'M-231 -222Q-71 -116 211 -232M-232 -242Q-43 -153 209 -243M211 -233L397 -87L333 -52M-329 -52L-232 -232',null,ink,1.4);
  for (let x=-306; x<=306; x+=9) {
    const y = -43-x*x*.00015;
    box(c,ink,x,y-11,1.5,15);
    box(c,ink,x,y-11,10,1.5);
  }
}

function gaslight(c) {
  const ink = '#0b161c';
  path(c,'M-3 -212L0 0M-11 12A11 11 0 1 0 11 12A11 11 0 1 0 -11 12M0 21V44',null,ink,5);
  path(c,'M0 29Q6 65 51 70L56 80H-56L-51 70Q-8 65 0 29Z',ink,'#92764f',2);
  path(c,'M-43 82H43L29 173H-29Z',gradient(c,0,80,0,171,'#c06b2e','#ffcc67','#fff4ac','#dc7330'),'#2a211d',6);
  path(c,'M-14 82L-10 174M14 82L10 174M-37 151H37M-40 98H40',null,'#583b24',4);
  path(c,'M-38 169H38L31 181L12 189L0 210L-12 189L-31 181Z',ink,'#815833',2);
  oval(c,'#fffee3',0,130,7,26);
  glow(c,0,128,102,'#ffac35',.5);
  glow(c,0,128,177,'#ff9432',.25);
}

export function harbor(v, t, vanish) {
  const {c,w,art,light} = v;
  const ship = art.cached('ferry', () => layer(1640,640,vessel));
  const horizon = 337;
  const moon = Math.min(w*.19,248);
  box(c,gradient(c,0,10,0,horizon,'#0b1b2a','#385567','#93aba5','#d4b78f'),-w/2,0,w,horizon+2);
  glow(c,moon,170,250,'#ffd598',.55);
  oval(c,'#ffebbe',moon,170,51);
  fog(v,-t*11,183,281,.58);
  for (let i=0; i<38; i++) {
    const x = (i/38-.5)*w, y = horizon-5-(14+noise(i)*32)*(1-Math.cos(x/w*6.3));
    const width = w/38+2;
    c.save();
    c.translate(x,y);
    c.scale(width/37,1);
    box(c,'#344952',0,0,37,horizon-y);
    box(c,'#344952',26,-22,4,22);
    path(c,'M-2 0L16 -17L39 0Z','#344952');
    if (i%3 === 0) {
      path(c,'M10 0V-31L17 -68L24 -31V0Z','#344952');
      box(c,'#b69764',15,-27,3,8);
    }
    for (let k=0; k<3; k++) if (noise(i*13+k)>.51) box(c,'#ddaf6a',4+k*12,10,3,6);
    glow(c,15,11,15,'#ffc264',.45);
    c.restore();
  }
  box(c,gradient(c,0,horizon,0,665,'#788e8d','#304f5c','#152b39','#0e1c2a'),-w/2,horizon,w,400);
  fog(v,t*9,324,206,.95);
  const s = Math.min(w/855,1.07)*(1-.13*ease(0,8,t));
  const x = s*(-76+Math.min(t,12)*14), y = 392+Math.sin(t*1.4)*2;
  if (ship && vanish < 1) {
    c.save();
    c.globalAlpha *= 1-vanish;
    c.translate(x,y);
    c.scale(s,s);
    c.rotate(Math.sin(t*.9)*.006);
    for (let i=0; i<18; i++) {
      const steam = (i/18+t*.16)%1;
      oval(c,'#26394525',-72-steam*220,-181-steam*70,18+steam*34,14+steam*25);
    }
    c.drawImage(ship,-410,-310,820,320);
    glow(c,211,-251,13,'#ffc264');
    glow(c,-231,-251,13,'#ffc264');
    c.scale(1,-.48);
    c.globalAlpha *= .26;
    c.drawImage(ship,-410,-304,820,320);
    c.restore();
  }
  for (let i=0; i<(light ? 120 : 460); i++) {
    const py = horizon+noise(i+7)*226, d = (py-horizon)/202;
    const px = (noise(i+452)-.5)*w + 4*Math.sin(t*2.5+i);
    const gold = Math.abs(px-moon) < 46+d*45 || (vanish < .65 && Math.abs(px-x)<280*s && i%9 === 0);
    box(c,gold ? '#ffdc8c8a' : i%2 ? '#b6cfcd50':'#0818214f',px,py+Math.sin(i+t*1.73)*2,
      (2+noise(i*7)*33)*(d+.35),1+d*2);
  }
  fog(v,t*36,367,226,.76+vanish*.2);
  fog(v,-t*49,282,380,.23+vanish*.75);
  // Keep the foreground sharp as the vessel is lost.
  const quay = art.crop('destinations',724,714,724,170);
  if (quay) {
    const width = Math.max(940,w*1.03);
    c.drawImage(quay,-width/2,465,width,width*170/724);
    box(c,gradient(c,0,465,0,637,'#0c25326e','#091722b5','#02080dee'),-w/2,465,w,256);
  }
  for (const side of [-1,1]) {
    const px = side*(w*.43);
    box(c,'#101823',px-20,422,40,320);
    oval(c,'#3e3d35',px,422,21,9);
    for (let j=0; j<5; j++) box(c,'#5b4831',px-23,444+j*6,46,4);
  }
  c.save();
  c.translate(-w*.356,56);
  c.scale(Math.min(w/850,1.2),Math.min(w/850,1.2));
  c.rotate(.073*Math.sin(t*2.32));
  gaslight(c);
  c.restore();
  fog(v,t*23,545,279,.28);
}
