import { shadowAt } from './projection.js';
import { useLayoutEffect, useRef } from 'react';

const trail = { down: [-32,-25], up: [28,28], left: [43,-7], right: [-43,-7] };

export default function Owl({ view, searching, camera, lights }) {
  const node = useRef(null);
  const target = useRef(view);
  const lens = useRef(camera);
  const wake = useRef(null);
  useLayoutEffect(() => { target.current = view; lens.current = camera; wake.current?.(); }, [view,camera]);
  useLayoutEffect(() => {
    const el = node.current;
    const [dx,dy] = trail[target.current.look];
    let x = target.current.x + dx, y = target.current.y + dy;
    let stride = 0, last = performance.now(), frame;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)');
    function follow(now) {
      const hero = target.current;
      const [ox,oy] = trail[hero.look];
      const delta = Math.min(50, now-last);
      last = now;
      const ease = reduce.matches ? 1 : 1-Math.exp(-delta/74);
      const vx = (hero.x+ox-x)*ease, vy = (hero.y+oy-y)*ease;
      const distance = Math.hypot(vx,vy);
      if (distance > .01 || hero.moving) {
        x += vx;
        y += vy;
        stride += distance;
      }
      const p = lens.current.project({x,y});
      el.style.left = p.x+'px';
      el.style.top = p.y+'px';
      el.style.zIndex = Math.round(y*10);
      el.style.setProperty('--depth',p.depth);
      for (const [name,value] of Object.entries(shadowAt(x,y,lights))) el.style.setProperty(name,value);
      const step = !reduce.matches && distance > delta*.018 ? 1+Math.floor(stride/16)%2 : 0;
      if (el.dataset.step !== String(step)) el.dataset.step = step;
      frame = step || hero.moving || distance > .01 ? requestAnimationFrame(follow) : null;
    }
    follow(last);
    wake.current = () => {
      if (frame == null) {
        last = performance.now() - 16;
        frame = requestAnimationFrame(follow);
      }
    };
    return () => { cancelAnimationFrame(frame); wake.current = null; };
  }, []);
  return <div ref={node} className="field-owl" data-facing={view.look} data-searching={searching}
    role="img" aria-label="탐정 부엉이">
    <span className="character-shadow" />
    <span className="owl-pose" />
  </div>;
}
