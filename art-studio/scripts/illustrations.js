const ink = '#4c392b';
const seq = (count, draw) => Array.from({ length: count }, (_, index) => draw(index)).join('');
function seed(key) {
  let value = [...key].reduce((hash, char) => Math.imul(hash, 31) + char.charCodeAt(0), 77) >>> 0;
  return () => {
    value = (Math.imul(1664525, value) + 1013904223) >>> 0;
    return value / 4294967296;
  };
}
function svg(w, h, content, scale=2) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w*scale}" height="${h*scale}">
    <defs>
      <pattern id="stone" width="27" height="17" patternUnits="userSpaceOnUse"><path d="M0 .5H27M0 9h27M6 0v9m14 0v8" fill="none" stroke="#665041" stroke-opacity=".32"/><path d="M1 12h16m5 0h5M8 3h17" stroke="#fff0c9" opacity=".36"/></pattern>
      <filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".49" numOctaves="3" seed="13" stitchTiles="stitch"/></filter>
      <radialGradient id="shade"><stop offset=".48" stop-color="#fff1c5" stop-opacity=".08"/><stop offset="1" stop-color="#302920" stop-opacity=".38"/></radialGradient>
      <linearGradient id="water" x2="0" y2="100%"><stop stop-color="#a5b2a0"/><stop offset="1" stop-color="#496c70"/></linearGradient>
      <radialGradient id="lamp"><stop stop-color="#ffdfa2"/><stop offset="1" stop-color="#ffc150" stop-opacity="0"/></radialGradient>
    </defs>${content}</svg>`;
}
const texture = (w,h) => `<rect width="${w}" height="${h}" fill="url(#shade)"/><rect width="${w}" height="${h}" filter="url(#grain)" opacity=".19" style="mix-blend-mode:multiply"/>`;
function gear(radius=23) {
  const points = seq(48, i => {
    const angle = i * Math.PI / 24;
    const r = i % 4 < 2 ? radius : radius * .79;
    return `${(Math.cos(angle)*r).toFixed(2)},${(Math.sin(angle)*r).toFixed(2)} `;
  });
  return `<polygon points="${points}" fill="#bd9255" stroke="${ink}" stroke-width="2"/><circle r="${radius*.57}" fill="#745a43" stroke="#ead29c" stroke-width="2"/><path d="M${-radius*.45} 0h${radius*.9}M0 ${-radius*.45}v${radius*.9}" stroke="#d6aa63" stroke-width="4"/><circle r="${radius*.2}" fill="#f0d59c" stroke="${ink}"/>`;
}
function lamp(x,y,s=1) {
  return `<g transform="translate(${x} ${y}) scale(${s})"><ellipse rx="7" ry="3" fill="#392c24" opacity=".45"/><path d="M0 0v-35q0-8 7-8h3" stroke="#483a2c" stroke-width="3" fill="none"/><circle cx="9" cy="-34" r="17" fill="url(#lamp)"/><path d="M3-40h12l-2 12H5z" fill="#f9ca71" stroke="${ink}"/><path d="M2-41l7-6 7 6M9-38v8" stroke="${ink}" fill="none"/></g>`;
}
function tree(x,y,s,tone='#778752') {
  return `<g transform="translate(${x} ${y}) scale(${s})"><ellipse cx="9" cy="2" rx="31" ry="10" fill="#332d21" opacity=".26"/><path d="M-3 1L0-54l7 1 1 55z" fill="#77543a" stroke="${ink}"/><path d="M0-9C-27-9-38-31-24-48c-4-18 17-27 28-21 15-9 32 8 26 22C49-29 24-10 0-9Z" fill="${tone}" stroke="#4b5436" stroke-width="2"/><path d="M-23-32q10-9 20 0q17-15 32-2M-15-52q12-9 25-1M-19-23l8 2m19-28 8 2m0 18 6-3" fill="none" stroke="#d6c58b" opacity=".58"/></g>`;
}
function windowAt(x,y,w,h) {
  return `<g transform="translate(${x} ${y})"><path d="M0 ${h}V${w/2}a${w/2} ${w/2} 0 0 1 ${w} 0v${h-w/2}z" fill="#f5c979" stroke="${ink}" stroke-width="2"/><path d="M${w/2} 2v${h-2}M0 ${h*.52}h${w}" stroke="#735135" stroke-width="1.6"/><path d="M-2 ${h}h${w+4}" stroke="#553e2d" stroke-width="4"/></g>`;
}
function house({x,y,w,h,kind},palette) {
  const clock=kind==='clock', glass=kind==='glass';
  const roof=clock?'#60736c':glass?'#72928b':palette[2];
  const wall=glass?'#9fb1a1':kind==='manor'?'#ab6a55':'#c9aa7e';
  const a=h*.43, b=h-8;
  return `<g transform="translate(${x} ${y})" stroke-linejoin="round">
    <path d="M4 ${b-8}h${w-12}l17 21H-7z" fill="#302b21" opacity=".27"/>
    <path d="M8 ${a}h${w-18}v${b-a}H8z" fill="${wall}" stroke="${ink}" stroke-width="2"/>
    <path d="M${w*.82} ${a}h${w*.12}v${b-a}h${-w*.12}z" fill="#514238" opacity=".29"/>
    <path d="M${w-32} ${a}v${-a*.75}h12v${a*.75}" fill="#98654d" stroke="${ink}" stroke-width="2"/>
    ${seq(6,i=>`<path d="M10 ${a+(b-a)*(i+1)/7}H${w-12}" stroke="#765443" stroke-opacity=".38"/>`)}
    <path d="M-2 ${a+4}L${w*.16} ${h*.16} ${w*.51} 0 ${w*.85} ${h*.15} ${w+2} ${a+4}z" fill="${roof}" stroke="${ink}" stroke-width="2.5"/>
    <path d="M${w*.51} 0L${w*.85} ${h*.15} ${w+2} ${a+4}H${w*.73}z" fill="#362e2b" opacity=".26"/>
    ${seq(6,i=>{const f=(i+1)/6.8;return `<path d="M${w*.43*(1-f)} ${a*f+4}H${w*(.58+.41*f)}" stroke="#f0cd98" stroke-opacity=".39"/>`;})}
    <path d="M${w*.44} ${b}v${-(b-a)*.58}q${w*.06}-11 ${w*.12} 0v${(b-a)*.58}z" fill="#5e4335" stroke="${ink}" stroke-width="2"/>
    ${windowAt(w*.16,h*.54,w*.12,h*.21)}${windowAt(w*.67,h*.54,w*.12,h*.21)}
    ${clock?`<circle cx="${w*.51}" cy="${h*.37}" r="${h*.16}" fill="#eed19c" stroke="${ink}" stroke-width="4"/><path d="M${w*.51} ${h*.25}v${h*.12}l${h*.07} ${h*.045}" fill="none" stroke="${ink}" stroke-width="3"/>`:''}
    <path d="M8 ${b+1}h${w-18}" stroke="#e5c18e" stroke-width="2"/>
  </g>`;
}
function landmark(t,palette,random) {
  const {x,y,w,h,kind}=t;
  if (['house','manor','clock','glass'].includes(kind)) return house(t,palette);
  const at=`translate(${x+w/2} ${y+h/2})`;
  if (kind==='fountain') return `<g transform="${at}"><ellipse cy="15" rx="47" ry="35" fill="#493e30" opacity=".34"/><ellipse cy="6" rx="44" ry="35" fill="#9d876c" stroke="${ink}" stroke-width="2"/><ellipse rx="42" ry="32" fill="#dfcf9e" stroke="${ink}" stroke-width="2"/><ellipse rx="35" ry="25" fill="url(#water)" stroke="#877054" stroke-width="2"/><path d="M-27 4q12 8 23 4m12 8 12-4m-8-7 9-3m-32 15 11 2" fill="none" stroke="#ced8bd"/><path d="M-7 1v-17h14V1z" fill="#baab82" stroke="${ink}"/><ellipse cy="-18" rx="16" ry="7" fill="#dbc991" stroke="${ink}"/><path d="M0-18q-13-25-19-3m19 3q15-27 22-6m-22 6v-20" stroke="#ecedcf" stroke-width="2" fill="none"/></g>`;
  if (kind==='garden') return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="16" fill="#68794d" stroke="#4b5536" stroke-width="2"/><rect x="${x+6}" y="${y+6}" width="${w-12}" height="${h-12}" rx="11" fill="none" stroke="#b5bb82"/><path d="M${x+w/2} ${y+5}v${h-10}M${x+6} ${y+h/2}h${w-12}" stroke="#bba574" stroke-width="5" opacity=".58"/>${seq(47,i=>`<circle cx="${x+12+random()*(w-24)}" cy="${y+9+random()*(h-18)}" r="${1+random()*2.6}" fill="${['#cb975c','#dbc287','#a97456','#aab371'][i%4]}" opacity=".73"/>`)}${tree(x+w*.25,y+h*.65,.74)}${tree(x+w*.75,y+h*.75,.89,'#87905b')}`;
  if (kind==='water') return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="12" fill="url(#water)"/>${seq(92,()=>{const a=x+random()*(w-30),b=y+random()*h;return `<path d="M${a} ${b}q10-2 ${7+random()*22} 0" stroke="#e4e4c8" opacity=".45" fill="none"/>`;})}<path d="M${x+w-8} ${y}v${h}" stroke="#795b40" stroke-width="14"/><path d="M${x+w-8} ${y}v${h}" stroke="#d9b78a" stroke-width="3" stroke-dasharray="8 7"/><path d="M46 248q74-34 126 3-50 33-126-3z" fill="#94734d" stroke="${ink}" stroke-width="2"/><path d="M110 244v-96l42 82z" fill="#e1d5b8" stroke="#7d7057"/>`;
  if (kind==='gear') return `<g transform="${at}"><g transform="translate(-42 0) scale(2)">${gear()}</g><g transform="translate(45 6) scale(1.5)">${gear()}</g></g>`;
  if (kind==='bell') return `<g transform="${at}" stroke="${ink}" stroke-width="3"><ellipse cy="60" rx="69" ry="13" fill="#392d25" opacity=".35"/><path d="M-57 34C-22 14-44-55 0-56c44 1 22 70 57 90z" fill="#af8349"/><ellipse cy="34" rx="57" ry="12" fill="#d0a361"/><path d="M0-60v-24m-14 120q8 25 23 10M-19-32q-7 19-5 43" fill="none"/></g>`;
  return `<g transform="${at}">${seq(5,i=>`<g transform="translate(${i*29-75} ${i%2*18-25})"><rect width="54" height="46" fill="#967250" stroke="${ink}" stroke-width="2"/><path d="M0 0l54 46M0 15h54M0 30h54" stroke="#624b37"/></g>`)}</g>`;
}
export function field(zone,id) {
  const random=seed(id);
  const [ground,road]=zone.palette;
  const paths=zone.exits.map(e=>`M400 250L${e.side==='w'?0:e.side==='e'?800:e.x} ${e.side==='n'?0:e.side==='s'?500:e.y}`).join('')+'M246 250H556M400 169V372M302 301Q400 376 533 299';
  const blades=seq(485,i=>{const x=(random()*800).toFixed(1),y=(random()*500).toFixed(1);return `<path d="M${x} ${y}l${(1+random()*8).toFixed(1)} ${(random()*5-2).toFixed(1)}" stroke="${i%4?'#d1bd82':'#404932'}" opacity=".35"/>`;});
  return svg(800,500,`<rect width="800" height="500" fill="${ground}"/>${id==='attic'?seq(18,i=>`<path d="M0 ${i*28}H800" stroke="#43372f" opacity=".58"/>`):blades}
    <g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="${paths}" stroke="#65553d" stroke-width="113" opacity=".66"/><path d="${paths}" stroke="${road}" stroke-width="105"/><path d="${paths}" stroke="url(#stone)" stroke-width="104"/></g>
    ${zone.terrain.map(t=>landmark(t,zone.palette,random)).join('')}
    ${lamp(319,185)}${lamp(482,189)}${lamp(325,384)}${lamp(484,387)}
    ${id==='plaza'?tree(57,155,.88,'#8f965d')+tree(730,145,1.1,'#a09659')+tree(69,320,.71)+tree(739,329,.78):''}
    ${texture(800,500)}<rect x="5" y="5" width="790" height="490" rx="6" stroke="#f4dd9a" opacity=".63" fill="none"/>`);
}
export function landscape(zone,id) {
  const random=seed('vista'+id), indoor=id==='attic', port=id==='harbor';
  const hills=seq(3,i=>`<path d="M0 ${315+i*35}Q175 ${155+i*55} 366 ${263+i*27}T681 ${254+i*29}T960 ${288+i*20}V540H0Z" fill="${['#a8a996','#8e947e',zone.palette[0]][i]}" opacity=".84"/>`);
  return svg(960,540,`<defs><linearGradient id="sky" x2="0" y2="100%"><stop stop-color="${indoor?'#59514a':'#a7aaa1'}"/><stop offset="1" stop-color="#efd29d"/></linearGradient></defs>
    <rect width="960" height="540" fill="url(#sky)"/><circle cx="633" cy="100" r="152" fill="url(#lamp)"/><circle cx="633" cy="100" r="48" fill="#f7db9f" opacity=".8"/>
    ${indoor?'<path d="M0 29L960 0 896 440 52 450Z" fill="#775e4a"/><path d="M0 0l82 460M960 0l-89 459M40 108l882-39M111 25l380 223L830 0" fill="none" stroke="#433830" stroke-width="29"/><circle cx="515" cy="207" r="113" fill="#e0b778" stroke="#533f31" stroke-width="15"/><path d="M408 207h213M515 95v224" stroke="#765439" stroke-width="8"/>':hills}
    ${indoor?'':seq(12,i=>house({x:i*82-24,y:205+random()*46,w:90+random()*38,h:121+random()*62,kind:'house'},[0,0,i%2?'#77766b':'#9d775d']))}
    <path d="M0 391Q350 366 960 394V540H0Z" fill="${port?'url(#water)':zone.palette[1]}"/>
    ${port?seq(62,()=>{const a=random()*960,b=396+random()*146;return `<path d="M${a} ${b}q16-3 ${17+random()*65} 0" stroke="#e6dfc2" opacity=".47" fill="none"/>`;}):'<path d="M441 334h87l283 206H102Z" fill="url(#stone)" opacity=".82"/>'}
    ${indoor?landmark({x:125,y:235,w:235,h:230,kind:'gear'},zone.palette,random)+landmark({x:573,y:198,w:245,h:225,kind:'bell'},zone.palette,random):house({x:id==='tower'?362:292,y:id==='tower'?40:133,w:id==='tower'?231:401,h:id==='tower'?347:252,kind:id==='tower'?'clock':id==='estate'?'manor':port?'glass':'house'},zone.palette)}
    ${id==='plaza'?`<g transform="translate(475 435) scale(1.28) translate(-43 -43)">${landmark({x:0,y:0,w:86,h:86,kind:'fountain'},zone.palette,random)}</g>`:''}
    ${port?'<path d="M274 467q69 39 164 0l-13 27H292z" fill="#674e37" stroke="#493a2d" stroke-width="4"/><path d="M344 459V278l89 164H348z" fill="#e0ccb0" stroke="#746553" stroke-width="3"/>':''}
    ${indoor?'':tree(45,445,2.2,'#718057')+tree(875,448,2.5,'#85845a')}${lamp(228,465,1.7)}${lamp(751,475,1.9)}${texture(960,540)}`);
}
export function portrait(person,id,mood) {
  const {coat,accent,hair,skin}=person;
  const i=['eunseo','doyun','myeongju','seojin','yeongho','nari','hajin','yura'].indexOf(id);
  const nervous=mood==='nervous';
  return svg(360,540,`<g stroke="${ink}" stroke-width="3" stroke-linejoin="round">
    <ellipse cx="181" cy="492" rx="102" ry="14" fill="#523c30" stroke="none" opacity=".17"/>
    <path d="M129 349q-2 66 2 111l-22 21q-5 13 24 13l31-5 18-102 18 100 35 4q24-2 17-13l-18-13 2-117z" fill="#493b40"/>
    <path d="M133 461l31 4-2 25h-49q-10-3-1-12zm67 5l32-3 25 17q3 11-11 11h-41z" fill="#49332d"/>
    <path d="M126 218q-31 13-44 56l-15 74 22 14 38-64-12 112 49 10 18-20 20 20 51-13-13-110 39 55 20-14-22-73q-15-42-46-47z" fill="${coat}"/>
    <path d="M102 277l-15 66m161-65 33 57m-150-29-8 86m113-77 10 77" stroke="#f4dcaf" opacity=".35" fill="none"/>
    <path d="M84 340q-16 3-18 20l4 16q8 10 16-4l9-24zm196-2 17-6q10 6 10 19l-6 17q-8 7-12-3z" fill="${skin}"/>
    <path d="M149 189v31l-13 9 45 50 49-51-20-9v-29z" fill="${skin}"/>
    <path d="M143 218l38 24 37-24 15 11-32 56-20-18-27 19-22-50z" fill="${accent}"/>
    <path d="M182 271v129m-43-58 26 3m36 0 30-6" fill="none"/>
    ${seq(5,j=>`<circle cx="192" cy="${294+j*21}" r="3.5" fill="#e6bf78" stroke-width="1"/>`)}
    <path d="M126 159q-9-18-17-7-8 15 17 29m104-22q11-17 18-5 8 16-17 28" fill="${skin}"/>
    <path d="M121 132q-1-51 58-56 53 1 62 50l-8 50q-14 46-54 45-37-1-51-48z" fill="${skin}"/>
    <path d="M121 155q-14-31-2-59 16-33 63-35 45 2 62 36 7 18-4 57l-9-28q-39 0-58-30-19 25-46 37z" fill="${hair}"/>
    <path d="M131 105q20-31 48-30 35 1 54 26M122 119q22-23 41-26" stroke="#fff0c3" opacity=".3" fill="none"/>
    ${[0,1,4,5].includes(i)?`<path d="M115 118q-8-36 24-49 18-25 54-17 33 3 48 30l4 23q-83-14-130 13z" fill="${coat}"/><path d="M111 115q77-23 132-16l17 10q-39 5-71 0-32-3-78 6z" fill="${accent}"/>`:i===6?`<circle cx="225" cy="66" r="23" fill="${hair}"/><path d="M204 82q16-15 32-7" stroke="${accent}" stroke-width="5" fill="none"/>`:i===7?`<path d="M225 174q28 1 12 67l-10 13-8-10q11-29 6-70z" fill="${hair}"/>`:''}
    <path d="${nervous?'M145 143q9-2 20-9m25-1q13 8 22 10':'M144 142q10-7 21-2m25 0q12-6 23 0'}M177 150q-6 14-4 16l8 1" fill="none"/>
    <ellipse cx="155" cy="152" rx="4" ry="${nervous?5:3.6}" fill="#3d302d" stroke="none"/><ellipse cx="201" cy="152" rx="4" ry="${nervous?5:3.6}" fill="#3d302d" stroke="none"/>
    ${[2,7].includes(i)?'<g fill="none" stroke-width="2"><circle cx="154" cy="152" r="13"/><circle cx="202" cy="152" r="13"/><path d="M167 150q10-7 22 0"/></g>':''}
    <path d="${nervous?'M166 188q13-11 25 1':'M165 183q13 14 28 0'}" stroke="#76473c" fill="none"/>
    <path d="M138 171l10 2m60 0 10-3" opacity=".47" stroke="#a75144" stroke-width="4"/>
    ${nervous?'<path d="M225 140q10 13 1 15-7-1-1-15" fill="#e3dcc0" stroke="#7f9c94" stroke-width="1"/>':''}
    ${i===0||i===7?`<path d="M144 240l68 101-8 5-69-100z" fill="#a77848" stroke-width="1"/><rect x="193" y="317" width="61" height="48" rx="8" fill="${accent}"/><path d="M198 329h51l-10 16h-31z" fill="#e5bf7f" stroke-width="1"/>`:''}
  </g>`);
}
export function icon(kind) {
  const shapes={
    spark:'<path d="M24 3q3 18 18 21-15 3-18 21-3-18-18-21 15-3 18-21z" fill="#ffe4a0" stroke="#845a29" stroke-width="2"/><circle cx="38" cy="10" r="3" fill="#fff0bf"/>',
    board:'<path d="M9 42V13M38 42V13" stroke="#674630" stroke-width="4"/><rect x="3" y="8" width="42" height="26" rx="3" fill="#936645" stroke="#4c392b" stroke-width="2"/><path d="M9 13h20v16H9z" fill="#ead5a7"/><path d="M13 17h12m-12 4h10m-10 4h7" stroke="#9f7f54"/>',
    gear:`<g transform="translate(24 24) scale(.78)">${gear()}</g>`,
    mail:'<path d="M23 28v18" stroke="#584437" stroke-width="5"/><path d="M6 30V16Q6 8 16 8h20q8 1 8 9v13z" fill="#a64d3b" stroke="#54352c" stroke-width="2"/><path d="M13 16l10 7 11-7z" fill="#ecd3a3" stroke="#633b2f"/>',
    crate:'<rect x="6" y="8" width="36" height="32" rx="2" fill="#b38b56" stroke="#584033" stroke-width="2"/><path d="M8 11l32 26M7 21h34M7 29h34" stroke="#725339" stroke-width="2"/>',
    tea:'<ellipse cx="25" cy="36" rx="20" ry="6" fill="#e5c692" stroke="#61493c"/><path d="M34 20q15-3 11 6-4 6-12 4" fill="none" stroke="#5b3d31" stroke-width="3"/><path d="M10 17h26q-1 19-13 19T10 17z" fill="#e9dbb6" stroke="#795244" stroke-width="2"/><ellipse cx="23" cy="17" rx="13" ry="4" fill="#99603c"/><path d="M20 10q-2-4 1-7m7 7q-2-4 1-7" stroke="#f8f0d8" fill="none"/>',
    lamp:lamp(22,44,.86),
    cobble:'<rect width="48" height="48" fill="#c6ae83"/><rect width="48" height="48" fill="url(#stone)"/>',
  };
  return svg(48,48,shapes[kind],4);
}
