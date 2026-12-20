import { bounds, obstacles, roads, villageSize } from './villageLayout.js';

const tile = 12;
const rows = Math.ceil(villageSize.height / tile);
const steps = [[1, 0], [-1, 0], [0, 1], [0, -1]];
export const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

function inside({ x, y }, polygon) {
  let hit = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [ax, ay] = polygon[i];
    const [bx, by] = polygon[j];
    if ((ay > y) !== (by > y) && x < (bx - ax) * (y - ay) / (by - ay) + ax) hit = !hit;
  }
  return hit;
}

export function createNavigation({ roads, obstacles = [], left = 0, right = villageSize.width }) {
  const origin = Math.floor(left / tile) * tile;
  const columns = Math.ceil((right - origin) / tile);
  const canWalk = point => roads.some(polygon => inside(point, polygon)) &&
    !obstacles.some(polygon => inside(point, polygon));

  function walkStep(from, dx, dy) {
    const horizontal = { x: from.x + dx, y: from.y };
    const vertical = { x: from.x, y: from.y + dy };
    const diagonal = { x: horizontal.x, y: vertical.y };
    if (canWalk(diagonal) && canWalk(horizontal) && canWalk(vertical)) return diagonal;
    if (dx && canWalk(horizontal)) return horizontal;
    if (dy && canWalk(vertical)) return vertical;
    return from;
  }

  const pointAt = index => ({ x: origin + (index % columns + .5) * tile, y: (Math.floor(index / columns) + .5) * tile });
  const walkableTiles = Uint8Array.from({ length: rows * columns }, (_, index) => Number(canWalk(pointAt(index))));

  function straightWalk(from, to) {
    const divisions = Math.ceil(distance(from, to) / (tile / 4));
    for (let i = 1; i <= divisions; i++) {
      const fraction = i / divisions;
      if (!canWalk({ x: from.x + (to.x - from.x) * fraction, y: from.y + (to.y - from.y) * fraction })) return false;
    }
    return true;
  }

  function nearbyTile(point, needsLine = false) {
    const col = Math.floor((point.x - origin) / tile);
    const row = Math.floor(point.y / tile);
    let nearest = -1;
    let best = Infinity;
    for (let y = Math.max(0, row - 4); y <= Math.min(rows - 1, row + 4); y++) {
      for (let x = Math.max(0, col - 4); x <= Math.min(columns - 1, col + 4); x++) {
        const index = y * columns + x;
        if (!walkableTiles[index]) continue;
        const target = pointAt(index);
        const d = distance(point, target);
        if (d >= best || needsLine && !straightWalk(point, target)) continue;
        nearest = index;
        best = d;
      }
    }
    return nearest;
  }

  function villageRoute(from, destination) {
    if (canWalk(destination) && straightWalk(from, destination)) return [destination];
    const start = nearbyTile(from, true);
    const end = nearbyTile(destination, canWalk(destination));
    if (start < 0 || end < 0) return [];
    const parents = new Int32Array(walkableTiles.length).fill(-1);
    const queue = [start];
    parents[start] = start;
    for (let head = 0; head < queue.length && parents[end] === -1; head++) {
      const index = queue[head];
      const column = index % columns;
      const row = Math.floor(index / columns);
      for (const [dx, dy] of steps) {
        const x = column + dx;
        const y = row + dy;
        if (x < 0 || x >= columns || y < 0 || y >= rows) continue;
        const next = y * columns + x;
        if (parents[next] !== -1 || !walkableTiles[next] || !straightWalk(pointAt(index), pointAt(next))) continue;
        parents[next] = index;
        queue.push(next);
      }
    }
    if (parents[end] === -1) return [];
    const nodes = [];
    for (let index = end; index !== start; index = parents[index]) nodes.push(pointAt(index));
    nodes.push(pointAt(start));
    nodes.reverse();
    if (canWalk(destination)) nodes.push(destination);

    const route = [];
    let position = from;
    for (let i = 0; i < nodes.length;) {
      let last = i;
      while (last + 1 < nodes.length && straightWalk(position, nodes[last + 1])) last++;
      route.push(nodes[last]);
      position = nodes[last];
      i = last + 1;
    }
    return route;
  }

  return { canWalk, walkStep, straightWalk, villageRoute };
}

export const outdoorNavigation = createNavigation({ roads, obstacles, ...bounds });
export const { canWalk, walkStep, straightWalk, villageRoute } = outdoorNavigation;
