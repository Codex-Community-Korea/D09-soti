import world from '../../data/mapLayout.json' with { type: 'json' };

export const radius = 10;
export const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const cell = 10;
const columns = world.width / cell;
const rows = world.height / cell;

export function walkable(zone, x, y) {
  if (x < radius || y < radius || x > world.width - radius || y > world.height - radius) return false;
  return !zone.terrain.some(rect => {
    const dx = x - clamp(x, rect.x, rect.x + rect.w);
    const dy = y - clamp(y, rect.y, rect.y + rect.h);
    return dx * dx + dy * dy < radius * radius;
  });
}

export function clearSegment(zone, from, to) {
  const steps = Math.max(1, Math.ceil(distance(from,to) / 3));
  for (let step = 1; step <= steps; step++) {
    const t = step / steps;
    if (!walkable(zone, from.x + (to.x - from.x) * t, from.y + (to.y - from.y) * t)) return false;
  }
  return true;
}

export function findPath(zone, from, target) {
  const goal = { x: clamp(target.x,radius,world.width-radius), y: clamp(target.y,radius,world.height-radius) };
  if (clearSegment(zone,from,goal)) return [goal];
  const nodes = [];
  const parents = new Int32Array(columns * rows).fill(-2);
  const coord = (index) => ({x:(index % columns)*cell + cell/2, y:Math.floor(index / columns)*cell + cell/2});
  const column = Math.floor(from.x/cell);
  const row = Math.floor(from.y/cell);

  for (let y = row - 1; y <= row + 1; y++) {
    for (let x = column - 1; x <= column + 1; x++) {
      if (x < 0 || x >= columns || y < 0 || y >= rows) continue;
      const index = y * columns + x;
      if (!clearSegment(zone,from,coord(index))) continue;
      parents[index] = -1;
      nodes.push(index);
    }
  }

  let best = -1;
  let bestDistance = Infinity;
  let reachesGoal = false;
  for (let head = 0; head < nodes.length; head++) {
    const index = nodes[head];
    const point = coord(index);
    const remaining = distance(point,goal);
    if (remaining < bestDistance) {
      best = index;
      bestDistance = remaining;
    }
    if (remaining <= cell * 1.5 && clearSegment(zone,point,goal)) {
      best = index;
      reachesGoal = true;
      break;
    }
    const x = index % columns;
    const y = Math.floor(index / columns);
    for (const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
      if (x+dx<0 || x+dx>=columns || y+dy<0 || y+dy>=rows) continue;
      const next = index + dy * columns + dx;
      if (parents[next] !== -2 || !clearSegment(zone,point,coord(next))) continue;
      parents[next] = index;
      nodes.push(next);
    }
  }

  const path = reachesGoal ? [goal] : [];
  while (best !== -1) {
    path.push(coord(best));
    best = parents[best];
  }
  path.reverse();
    const route = [];
  let current = from;
  for (let i = 0; i < path.length;) {
    let end = path.length - 1;
    while (end > i && !clearSegment(zone,current,path[end])) end--;
    current = path[end];
    route.push(current);
    i = end + 1;
  }
  return route;
}

export function atExit(position,exit) {
  const vertical = exit.side === 'n' || exit.side === 's';
  return Math.abs(position.x - exit.x) <= (vertical ? 40 : 10) &&
    Math.abs(position.y - exit.y) <= (vertical ? 10 : 40);
}

export function arrival(zone, from) {
  const edge = zone.exits.find(exit => exit.to === from);
  return { x: edge.entryX, y: edge.entryY };
}

export function nearestPoint(zone, position) {
  const candidates = [
    ...zone.npcs.map(npc => ({ ...npc, kind: 'npc' })),
    ...zone.objects.map(object => ({ ...object, kind: 'object' })),
  ];
  let best = null;
  let nearest = 46;
  for (const point of candidates) {
    const range = distance(position, {x:point.approachX ?? point.x,y:point.approachY ?? point.y});
    if (range < nearest) {
      best = point;
      nearest = range;
    }
  }
  return best;
}
