import { useEffect, useRef, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';

const motionQuery = '(prefers-reduced-motion: reduce)';
const reduced = () => matchMedia(motionQuery).matches;
export const lightweightScenery = () => navigator.hardwareConcurrency <= 2 || navigator.deviceMemory <= 2;
function subscribeMotion(update) {
  const motion = matchMedia(motionQuery);
  motion.addEventListener('change', update);
  return () => motion.removeEventListener('change', update);
}

export function useStillScenery() {
  return useSyncExternalStore(subscribeMotion, reduced, () => true) || lightweightScenery();
}

function Branch({ flip }) {
  return <svg viewBox="0 0 240 160" className="eaves" data-flip={flip}>
    <path d="M0 130Q35 44 194 0L148 0Q67 30 44 47L63 0H47Q34 54 0 69Z"/>
    {Array.from({length: 9}, (_, i) => <g key={i} transform={`translate(${16+i*19} ${76-i*10}) rotate(${i%2 ? -17 : 21})`}>
      <path d="M0 0Q21 6 37 46Q21 11 0 4Z"/>
      {[0,1,2,3,4].map(n => <path key={n} transform={`translate(${n*7} ${n*n*2}) rotate(${n%2 ? -90 : 22})`}
        d="M0 0Q-11 10 5 26Q11 13 0 0Z" />)}
    </g>)}
  </svg>;
}

export function Atmosphere({ scene, camera }) {
  const still = useStillScenery();
  const air = useRef(null);
  useEffect(() => {
    const node = air.current;
    if (still || !node) return;
    function move(e) {
      node.style.setProperty('--mx', (e.clientX / innerWidth - .5).toFixed(3));
      node.style.setProperty('--my', (e.clientY / innerHeight - .5).toFixed(3));
    }
    window.addEventListener('pointermove', move);
    return () => window.removeEventListener('pointermove', move);
  }, [still, scene.current]);
  if (still) return null;
  const x = camera.x / camera.scale;
  const y = camera.y / camera.scale;
  return <>
    {scene.current && createPortal(<div ref={air} className="near-air" aria-hidden="true"
      style={{'--pan': x*.085+'px','--lift':y*.075+'px'}}>
      <Branch /><Branch flip />
      {Array.from({length: 13},(_,i) => <i key={i} style={{left:(i*37%100)+'%', animationDelay:-i*3.7+'s', animationDuration:12+i%7+'s'}}/>)}
    </div>,scene.current)}
  </>;
}

function gear(c,x,y,r,angle) {
  c.save();
  c.translate(x,y);
  c.rotate(angle);
  c.beginPath();
  for(let i=0;i<64;i++){
    const a=i*Math.PI/32, d=i%4<2?r:r*.86;
    c.lineTo(Math.cos(a)*d, Math.sin(a)*d);
  }
  c.closePath();
  for(const size of [.72,.22]){
    c.moveTo(r*size,0);
    c.arc(0,0,r*size,0,Math.PI*2);
  }
  for(let i=0;i<6;i++){
    c.rotate(Math.PI/3);
    c.moveTo(.22*r,0);
    c.lineTo(.72*r,0);
  }
  c.stroke();
  c.restore();
}

export function TowerRift() {
  const ref = useRef(null);
  useEffect(() => {
    const canvas = ref.current, c = canvas.getContext('2d');
    const image = canvas.closest('.village-world').querySelector('.village-center');
    const still = reduced();
    const start = performance.now();
    let frame;
    // Canvas origin is (470, 0) in town coordinates. Lift tiles from the actual facade.
    const dust = [];
    for(let y=176;y<340;y+=4) for(let x=222;x<338;x+=4){
      if(y<232 && Math.hypot(x-280,y-232)>58) continue;
      dust.push({x,y, delay:Math.random()*.32+(y-176)*.001, vx:(x-280)*2+Math.random()*110-55, vy:40+Math.random()*130});
    }
    function draw(now) {
      const t = still ? 2 : (now-start)/1000;
      c.clearRect(0,0,560,400);
      c.save();
      c.beginPath();
      c.arc(280,232,58,Math.PI,Math.PI*2);
      c.lineTo(338,340);
      c.lineTo(222,340);
      c.closePath();
      c.shadowColor='#ff381b';
      c.shadowBlur=18;
      c.fillStyle='#070811';
      c.fill();
      c.strokeStyle='#ec8564';
      c.stroke();
      c.clip();
      c.shadowBlur=0;
      // Reuse the entrance masonry and stair treads inside the apparition.
      const sx=image.naturalWidth/1500, sy=image.naturalHeight/1000;
      if (sx) {
        c.globalAlpha=.43;
        c.drawImage(image,680*sx,170*sy,28*sx,165*sy,220,175,120,165);
        c.globalAlpha=1;
        const haze=c.createRadialGradient(280,225,12,280,236,88);
        haze.addColorStop(0,'#050810');
        haze.addColorStop(1,'#49091344');
        c.fillStyle=haze;
        c.fillRect(220,170,120,180);
      }
      for(let n=0;n<15;n++){
        const w=58*Math.pow(.89,n), base=236+104*Math.pow(.85,n);
        const rise=16*Math.pow(.85,n);
        c.globalAlpha=.85*(1-n/15);
        if(sx) c.drawImage(image,712*sx,354*sy,76*sx,11*sy,280-w,base-rise,2*w,rise+1);
        c.fillStyle='#e5795966';
        c.fillRect(280-w,base-rise,w*2,1);
        c.globalAlpha=1;
      }
      c.restore();
      if (t<1.55 && image.naturalWidth) {
        for(const p of dust) {
          const u=Math.max(0,t-p.delay);
          c.globalAlpha=Math.max(0,1-u*u);
          c.drawImage(image,(470+p.x)*sx,p.y*sy,4*sx,4*sy,p.x+p.vx*u,p.y-p.vy*u,4,4);
        }
      }
      c.globalAlpha=Math.min(1,t*3)*Math.max(.23,1-t*.4);
      c.shadowColor='#f31d13';
      c.shadowBlur=9;
      c.strokeStyle='#ff4635';
      c.lineWidth=2;
      gear(c,217,220,65,t*.6);
      gear(c,339,265,71,-t*.6);
      c.shadowBlur=0;
      c.globalAlpha=1;
      if(t<2) frame=requestAnimationFrame(draw);
    }
    frame=requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  },[]);
  return <canvas className="tower-rift" ref={ref} width="560" height="400" aria-hidden="true"/>;
}
