import { backdrop, box, glow, gradient, layer, noise, oval, path } from './art.js';
import { ease } from './director.js';

function desk(c) {
  const wood = gradient(c,0,0,0,510,'#301e19','#794327','#45281c','#241617');
  box(c,wood,0,0,1680,520);
  for (let i=0; i<1500; i++) {
    const x = noise(i)*1680, y = 520*noise(i+986);
    box(c,i%2 ? '#190b0e20':'#f4a06415',x,y,noise(i+46)*360,noise(i+280)*2);
  }
  for (let y=0; y<520; y+=122) {
    box(c,'#c68e5f55',0,y,1680,5);
    box(c,'#170f10',0,y,1680,3);
  }
  c.translate(840,48);
  c.rotate(.12);
  box(c,'#1d1614',-412,13,754,458);
  box(c,'#b19064',-410,2,754,458);
  box(c,'#5b3923',-398,14,730,434);
  box(c,'#e0bd84',-393,18,720,428);
  for (let i=0; i<19; i++) {
    for (let j=0; j<24; j++) box(c,'#55422f78',-362+j*23,55+18*i,noise(i*j+1)*18+4,1.9);
  }
}

function lamp(c, t) {
  const brass = gradient(c,-82,0,82,0,'#231811','#997339','#503419','#ffd07c','#664628','#261711');
  oval(c,'#100803ae',0,147,100,21);
  oval(c,brass,0,140,81,17);
  oval(c,'#251b11',0,132,68,12);
  path(c,'M-52 130Q-6 104 -11 70V-18H11V70Q6 104 52 130Z',brass,'#b2773b',1.4);
  for (const y of [62,69,81]) oval(c,brass,0,y,18,6);
  oval(c,'#fbce73',0,0,117,20);
  path(c,'M-119 1Q-122 -99 -67 -118L-40 -126H40L67 -118Q122 -99 119 1Q0 -17 -119 1Z',
    gradient(c,-119,-33,119,-94,'#102327','#355346','#537366','#233832','#061b23'),brass,7);
  path(c,'M-108 -21Q-105 -94 -57 -107M-99 -57Q0 -80 99 -57',null,'#f2e0af6e',4);
  oval(c,brass,0,-126,49,7);
  glow(c,0,12,165,'#ffa52c',.53+.03*Math.sin(4*t));
  glow(c,0,5,91,'#ffcd5e',.84);
}

function seal(c) {
  path(c,'M-36 -6Q-43 -35 -20 -34Q-8 -47 17 -37Q38 -40 38 -14Q53 9 35 25Q29 44 1 39Q-15 48 -31 32Q-49 26 -36 -6Z',
    gradient(c,-31,-34,26,44,'#501617','#bd5742','#77201f','#411316'),'#511910',2.6);
  oval(c,'#d87557',0,0,34);
  oval(c,'#4e1616',0,-2,32);
  oval(c,'#8d3934',0,0,30);
  // A simple anchor. No family or workshop insignia is disclosed.
  for (const [dy, ink] of [[2,'#561719'],[0,'#db7859']]) {
    c.save();
    c.translate(0,dy);
    path(c,'M0 -10V18M-11 -5H11M-18 6Q0 30 18 6M-17 13L-19 4L-10 7M17 13L19 4L10 7M0 -10A5 5 0 1 0 -.1 -10',
      null,ink,2.8);
    c.restore();
  }
}

function stationery(c, opened) {
  const ink = '#654329';
  const paper = gradient(c,-310,-139,273,95,'#f6d89c','#fff2cb','#dfbd85','#a7845a');
  c.shadowColor='#0e0606af'; c.shadowBlur=23; c.shadowOffsetY=12;
  box(c,paper,-280,-132,560,279);
  c.shadowColor='transparent';
  path(c,'M-280 -132L0 54L280 -132Z','#6c482f');
  path(c,'M-280 147L-38 -34L35 -34L280 147Z',paper,'#a28055',2);
  c.save();
  c.translate(0,-132);
  c.scale(1,Math.cos(opened*Math.PI));
  path(c,'M-280 0L0 191L280 0Z',paper,ink,2);
  path(c,'M-260 0L0 177L260 0',null,'#b38e52',1.7);
  c.restore();
  c.save();
  c.translate(0,27+opened*89);
  c.rotate(opened*.6);
  seal(c);
  c.restore();
  if (!opened) return;
  c.save();
  c.globalAlpha *= ease(.34,.69,opened);
  c.translate(0,89-opened*128);
  c.rotate(.045*opened);
  c.scale(1,.5+.5*opened);
  c.shadowColor='#37251dbe'; c.shadowBlur=22; c.shadowOffsetY=9;
  box(c,paper,-266,-131,532,262);
  c.shadowColor='transparent';
  c.strokeStyle = '#a8804c';
  c.lineWidth = 1;
  c.strokeRect(-251,-116,502,232);
  c.textAlign='center';
  c.fillStyle=ink;
  c.font='bold 23px "Batang", "바탕", serif';
  c.fillText('당신은 그 배에서 살아남았습니다.',0,-8,455);
  c.fillText('올해는 직접 대답해 주시겠습니까?',0,38,455);
  for (const y of [-66,77]) {
    c.save();
    c.translate(0,y);
    path(c,'M-151 0H-29Q-17 -13 -9 0Q-16 11 -23 0M151 0H29Q17 -13 9 0Q16 11 23 0M0 -6L6 0L0 6L-6 0Z',null,ink,1.2);
    c.restore();
  }
  c.restore();
}

export function letter(v,t,opened) {
  const {c,w,art} = v;
  const s = Math.min(1,w/683);
  backdrop(v,art.crop('destinations',1,1,715,421,4),2.3,105,107,96,'#061724bb');
  for (let i=0; i<104; i++) {
    const x = (noise(i)-.5)*w, y = (noise(i+230)*258 + (69+noise(i)*112)*t)%258;
    box(c,'#a8ced255',x,y,1,8+noise(i)*24);
    oval(c,'#a8d7ed6b',x,y+7,1.5,2.5);
  }
  for (let i=-5;i<6;i++) box(c,'#100f11d9',i*190-12,0,23,265);
  box(c,'#100f11',-w/2,142,w,12);
  const wood = art.cached('desk', () => layer(1680,520,desk));
  if (wood) c.drawImage(wood,-Math.max(w,1680)/2,221,Math.max(w,1680),520);
  box(c,gradient(c,-w/2,0,w/2,180,'#110f0b3b','#381e1455','#0e0f19da'),-w/2,221,w,500);
  c.save();
  c.translate(-Math.min(w*.357,428),213);
  c.scale(.54+s*.46,.54+s*.46);
  lamp(c,t);
  c.restore();
  glow(c,-w*.24,341,326,'#ef8938',.32);
  c.save();
  c.translate(0,341);
  c.scale(s,s);
  c.rotate(-.11+.046*opened);
  c.scale(1+.09*opened,.77+.28*opened);
  stationery(c,opened);
  c.restore();
  c.save();
  c.translate(389*s,415);
  c.scale(s,s);
  path(c,'M-22 -69L-47 -47L-41 11L41 11L47 -47L22 -69Z',gradient(c,-45,0,45,0,'#130f10','#41403b','#1d2123','#030911'),'#965f38',3);
  oval(c,'#ae834d',0,-71,29,9);
  oval(c,'#171311',0,-71,26,6);
  c.translate(0,-73);
  c.rotate(.41);
  path(c,'M0 -55Q-56 -110 -21 -205L-11 -177L-16 -219Q-5 -256 45 -286Q50 -235 18 -191L41 -204Q34 -160 14 -141L26 -144Q24 -91 0 -55',
    gradient(c,-21,-155,36,-155,'#745e43','#f1dab0','#95836b'));
  path(c,'M0 0Q-12 -179 35 -263',null,'#b89663',3);
  c.restore();
}
