import { backdrop, box, fog, glow, gradient, layer, noise, oval, path } from './art.js';
import { ease } from './director.js';
import { towerFace } from './watch.js';

export function town(v, t, distance, flicker = false) {
  const {c,w,art} = v;
  const image = art.images.clocktown;
  // Track from the waterline up the main street. The painted clock reads 10:10,
  // so register the live eleven o'clock dial before it enters the frame.
  const s = Math.max(w/1518, 1.12) * (1.01+distance*.22);
  const top = -Math.max(0,1024*s-855)*(1-distance);
  if (image) {
    c.drawImage(image,-768*s,top,1536*s,1024*s);
    box(c,gradient(c,0,0,0,640,'#09192e73','#13303c2f','#11252c5c'),-w/2,0,w,720);
    const y = top+116*s;
    if (y > -60*s) towerFace(c,0,y,33*s,t);
    const power = flicker ? .22+.21*Math.sin(t*8) : .26;
    glow(c,0,y,106*s,'#ffc568',power);
    for (const [x,y] of [[646,421],[891,421],[630,520],[908,520],[704,859],[838,859],[728,308],[808,308],[399,417],[532,444]]) {
      const px = (x-768)*s, py = y*s+top;
      if (py < -80 || py>720) continue;
      glow(c,px,py,47*s,'#ffc46b',.49+.065*Math.sin(x+t*4));
      c.save();
      c.translate(px,py+83*s);
      c.scale(.24,1);
      glow(c,0,0,62*s,'#f8bd61',.3);
      c.restore();
    }
  } else backdrop(v);
  fog(v,t*19,152,435,.45);
  fog(v,-t*26,473,275,.27);
  // The two near lanterns slip past the lens ahead of the square.
  for (const side of [-1,1]) {
    const x = side*w*(.37+distance*.43);
    const y = 82+distance*236;
    const post = art.crop('clocktown',691,832,27,80);
    if (!post) continue;
    c.save();
    c.translate(x,y);
    c.beginPath();
    c.moveTo(0,0);
    for (const [u,k] of [[56,102],[29,199],[16,215],[25,655],[-25,655],[-16,215],[-29,199],[-56,102]]) c.lineTo(u,k);
    c.clip();
    c.drawImage(post,-109,-24,218,646);
    path(c,'M-51 102L-15 96H15L51 102M-24 98L-15 188H15L24 98M-30 195H30M-27 205H27',null,'#2a201f',6);
    box(c,'#11141a55',-100,0,200,646);
    c.restore();
    glow(c,x,y+147,149,'#ffc068',.34);
  }
}

export function tower(v,t) {
  const {c,w,art} = v;
  const s = Math.max(2.45, w/562)*(1+.05*ease(0,3,t));
  const y = Math.max(s*116,277);
  backdrop(v,art.images.clocktown,s,768,116,y,'#05182c7a');
  towerFace(c,0,y,33*s,t);
  glow(c,0,y,240,'#ffc063',.28+.16*Math.sin(t*4));
  fog(v,t*24,431,355,.52);
}

function portrait(art, id) {
  return art.cached('portrait-'+id, () => layer(416,420,c => {
    const sophia = id==='sophia';
    c.drawImage(art.images.expressions,sophia ? 0:1,sophia ? 841:1,207,208,0,0,416,420);
    c.globalCompositeOperation = 'destination-in';
    box(c,gradient(c,0,0,416,0,'#0000','#000','#000','#000','#000','#0000'),0,0,416,420);
    box(c,gradient(c,0,0,0,420,'#0000','#000','#000','#000','#000','#0000'),0,0,416,420);
  }));
}

function windowFrame(c, shutter) {
  const wood = gradient(c,-210,0,210,0,'#0f1010','#58372b','#151716','#53301e','#171414');
  path(c,'M-237 640V238A237 217 0 0 1 237 238V640H202V238A202 182 0 0 0 -202 238V640Z',wood,'#987049',3);
  path(c,'M-202 215H202M0 50V215M-154 108L-48 215M154 108L48 215',null,'#2d1f19',12);
  path(c,'M-202 222H202',null,'#c69763',2);
  box(c,wood,-248,535,496,48);
  for (const dir of [-1,1]) {
    c.save();
    c.scale(dir,1);
    const x=199-198*shutter;
    box(c,'#1c1818',x,227,205-x,307);
    for (let i=0; i<14; i++) {
      const y = 233+i*21;
      box(c,gradient(c,0,y,0,y+20,'#684a34','#3a2a20','#1c1615'),x,y,204-x,20);
    }
    box(c,'#835435',x,227,4,308);
    box(c,'#30231c',x+4,227,12,308);
    c.restore();
  }
}

// A close-up of the guard's sleeve crossing the face of his wristwatch.
function cuff(c, close) {
  const leather = gradient(c,0,-52,0,71,'#a27142','#634026','#402718','#251614');
  path(c,'M-214 -23Q-215 -47 -182 -52L-153 -59Q-119 -62 -102 -49L-38 -39H132V41L-88 44Q-121 57 -159 52L-179 47Q-201 42 -196 27Q-212 21 -206 4Q-224 -7 -214 -23Z',
    gradient(c,0,-44,0,57,'#e1a469','#bf7449','#7a4028'),'#311c17',4);
  path(c,'M-106 -43Q-129 -54 -163 -32L-196 -10Q-199 0 -185 4Q-173 10 -143 -9L-121 -5M-196 27L-177 30M-206 4L-178 8M-214 -23L-184 -20',null,'#713725',3);
  box(c,'#241917',-67,-44,41,94);
  box(c,'#a97342',-64,-42,3,92);
  towerFace(c,-48,-6,36,1);
  glow(c,-54,-22,52,'#ffc064',.44*(1-close));
  c.save();
  c.translate(-117*close,0);
  path(c,'M18 -68Q-8 -17 17 69L113 81L159 78L192 84L1180 175L1180 -141L220 -77L185 -87L120 -78Z',leather,'#281510',7);
  path(c,'M126 -72L188 -42L168 -74M155 73L248 41L210 77M249 -68L305 -44L289 -72','#361f18');
  path(c,'M26 -66Q5 -4 26 67M93 -67Q68 2 89 72M101 -66Q77 2 96 73',null,'#c89455',4);
  for (let j=0; j<2; j++) {
    oval(c,'#241816',53,j*41-24,14);
    oval(c,'#c88f4c',53,j*41-26,11);
    oval(c,'#f8c571',50,j*41-29,5);
  }
  c.restore();
}

export function witnesses(v,t,beat,age) {
  const {c,w,art} = v;
  const s = Math.min(1,w/625);
  const actor = beat ? 'barton':'sophia';
  const face = art.images.expressions && portrait(art,actor);
  const town = art.crop('clocktown',503,110,536,350,3);
  backdrop(v,town,2.9,beat ? 241 : 152,158,332,'#07151e91');
  fog(v,t*19,452,520,.27);
  if (!beat) {
    c.save();
    c.translate(0,45);
    c.scale(s*.92+.08,s*.92+.08);
    const room = art.crop('destinations',3,552,485,350,2);
    c.save();
    c.beginPath();
    c.moveTo(-202,540); c.lineTo(-202,238);
    c.ellipse(0,238,203,184,0,Math.PI,2*Math.PI);
    c.lineTo(202,540);
    c.clip();
    if (room) c.drawImage(room,-378,12,740,547);
    box(c,'#26120dac',-211,14,422,544);
    const x = -17+22*ease(1,2.9,age);
    if (art.images.sophia) c.drawImage(art.images.sophia,x-128,213,250,464);
    else if (face) c.drawImage(face,x-172,211,341,345);
    glow(c,134,367,166,'#ffb841',.35);
    box(c,gradient(c,-202,251,202,398,'#435e7115','#87d4f625','#0416262a','#d0e5e956','#1520240f'),-202,46,410,502);
    c.restore();
    windowFrame(c,ease(2.45,4.84,age));
    c.restore();
  } else {
    c.save();
    if (age < 1.25 && face) {
      c.translate(0,293);
      c.scale(s,s);
      c.drawImage(face,-283,-269,566,572);
    } else {
      const close = ease(2.14,2.86,age);
      backdrop(v,art.crop('destinations',4,725,325,258,2),4.12,103,110,339,'#241c1b88');
      c.translate(64*s,303);
      c.scale(1.83*s,1.83*s);
      c.rotate(.24);
      c.translate(36*close,0);
      c.shadowColor='#170c08cf'; c.shadowBlur=20; c.shadowOffsetY=26;
      oval(c,'#25110c9e',324,41,478,68);
      c.shadowColor='transparent';
      cuff(c,close);
    }
    c.restore();
  }
}

export function owl(v,t,turn,still) {
  const {c,w,art} = v;
  backdrop(v,art.crop('clocktown',502,198,534,380,7),2.7,259,110,280,'#061a2a91');
  const size = Math.min(428,w*.97);
  const settle = still ? 1 : ease(.05,1.19,t);
  const x = Math.min(w*.35,286)*(1-settle);
  const y = 473+(turn ? 0 : 11)*size/418-(1-settle)*183+Math.sin(t*2.75)*1.5;
  const rail = art.crop('destinations',866,752,342,84);
  if (rail) c.drawImage(rail,-w/2,462,w,264);
  box(c,gradient(c,0,460,0,650,'#2817127f','#0f1014'),-w/2,462,w,265);
  oval(c,'#0d0e11ba',0,469,size*.34,17);
  glow(c,-91,284,287,'#ffa45f',.3);
  c.save();
  c.translate(x,y);
  c.scale(size/418,size/418);
  const sheet = art.images['owl-walk'];
  if (sheet) {
    const column = settle < .99 ? 1+Math.floor(t*9)%2:0;
    const row = turn ? 0:1;
    // Use the existing side and front poses. Preserve the fixed perch when the head turns.
    c.translate(-210,-386);
    if (settle < .99) {
      const flap = .45+.36*Math.sin(t*17);
      for (const side of [-1,1]) {
        c.save();
        c.translate(226+side*68,233);
        c.scale(-side,1);
        c.rotate(flap);
        c.drawImage(sheet,479,222,131,114,-131,-10,131,114);
        c.restore();
      }
    }
    c.save();
    c.beginPath(); c.rect(0,207,418,211); c.clip();
    c.drawImage(sheet,column*418,row*418,418,418,0,0,418,418);
    c.restore();
    c.save();
    c.translate(219,208);
    c.rotate(still ? 0 : (turn ? -.07 : .035)+.033*Math.sin(t*2.1));
    c.drawImage(sheet,column*418,row*418,418,218,-219,-208,418,218);
    if (turn) for (const u of [-10,66]) oval(c,'#fff4cb',u+1.8*Math.sin(2*t),-56,3.6);
    c.restore();
  } else if (art.images.owl) c.drawImage(art.images.owl,-137,-354,281,354);
  else {
    oval(c,'#172328',0,-169,123,139);
    for (const dir of [-1,1]) oval(c,'#e7b765',dir*51,-192,14);
  }
  c.restore();
  for (let i=0;i<7;i++) {
    const x = (noise(i)-.5)*w;
    glow(c,x,168+noise(9*i)*202,14+noise(i)*36,'#ffb24b',.17);
  }
}
