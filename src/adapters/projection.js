import { bounds, roomSize, villageSize } from './villageLayout.js';

const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
const angle = 28 * Math.PI / 180;
const cos = Math.cos(angle);
const sin = Math.sin(angle);

// The CSS floor and the sprite renderer share a pinhole camera. All inputs
// and outputs except the final viewport translation are in logical map pixels.
export function cameraFor({ width, height }, position, room) {
  const size = room ? roomSize : villageSize;
  const lens = Math.max(900, height * (room ? 2.4 : 1.45));
  const q = height * Math.tan(angle) / (2 * lens);
  const scale = Math.max(width / (room ? size.width * (1-q) : Math.min(1220,(bounds.right-bounds.left)*(1-q))),
    height / (cos * (1-q*q) * size.height), .89);
  const focal = lens / scale;
  const k = sin / focal;
  const half = height / (2 * scale);
  const far = half / (cos - k * half);
  const near = half / (cos + k * half);
  const margin = width / (2 * scale * (1-q));
  const left = room ? 0 : bounds.left;
  const right = room ? size.width : bounds.right;
  // At the map ends, keep the actor inside the near edge of the frustum.
  const cx = clamp(position.x,left+margin,right-margin);
  const cy = clamp(position.y - half * (room ? .23 : .47), far, size.height-near);

  function project({ x, y }) {
    const depth = 1 / Math.max(.35, 1 - (y-cy)*k);
    return { x: cx+(x-cx)*depth, y: cy+(y-cy)*cos*depth, depth };
  }
  function unproject(x, y) {
    const dy = (y-cy) / (cos+k*(y-cy));
    return { x: cx+(x-cx)*(1-k*dy), y: cy+dy };
  }
  function stand(point) {
    const p = project(point);
    return { left:p.x, top:p.y, '--depth':p.depth, zIndex:Math.round(point.y*10) };
  }
  return {
    x:width/2-cx*scale, y:height/2-cy*scale, scale, project, unproject, stand,
    floor: { transformOrigin:cx+'px '+cy+'px', transform:'perspective('+focal+'px) rotateX(28deg)' },
  };
}

// Blend nearby lamps so crossing the midpoint between them never flips a shadow.
export function shadowAt(x, y, lights) {
  let dx = .14, dy = .09, power = 0;
  for (const [lx,ly] of lights) {
    const d = Math.hypot(x-lx,y-ly,28);
    const weight = 1 / (1+(d/110)**3);
    dx += weight*(x-lx)/d;
    dy += weight*(y-ly)/d;
    power += weight;
  }
  return {
    '--angle': Math.atan2(dy,dx)+'rad',
    '--length': (20+Math.min(40,Math.hypot(dx,dy)*55))+'px',
    '--shade': Math.min(.82,.5+power*.23),
  };
}
