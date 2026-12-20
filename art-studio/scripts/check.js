import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import world from '../src/data/mapLayout.json' with { type:'json' };
import characters from '../src/data/characters.json' with { type:'json' };
import { arrival, atExit, clearSegment, findPath, walkable } from '../src/components/map/navigation.js';

const {zones,start} = world;
const assets = new URL('../public/assets/',import.meta.url);
const manifest = JSON.parse(await readFile(new URL('manifest.json',assets),'utf8'));
assert.equal(Object.keys(zones).length,6);
assert.equal(Object.keys(characters).length,8);
assert.equal(Object.keys(manifest.backgrounds).length,6);
assert.equal(Object.keys(manifest.npcs).length,8);

function assertRoute(zone,from,goal) {
  const route = findPath(zone,from,goal);
  assert.ok(route.length,'이동 경로가 필요합니다.');
  let previous=from;
  for (const point of route) {
    assert.ok(clearSegment(zone,previous,point),'경로가 장애물을 통과합니다.');
    previous=point;
  }
  assert.ok(Math.hypot(previous.x-goal.x,previous.y-goal.y)<.1,'목표 지점에 도달해야 합니다. '+JSON.stringify({zone:zone.name,goal,previous}));
}

async function checkImage(path) {
  const contents=await readFile(new URL(path,assets));
  if (path.endsWith('.png')) assert.equal(contents.readUInt32BE(0),0x89504e47,path);
  else assert.match(contents.toString('utf8'),/^<svg\b/,path);
}

assert.ok(walkable(zones[start.zone],start.x,start.y));
assert.equal(clearSegment(zones.plaza,{x:294,y:246},{x:499,y:246}),false);
assertRoute(zones.plaza,{x:294,y:246},{x:499,y:246});
assert.equal(zones.tower.exits.find(exit=>exit.to==='attic').lock,'attic');

for (const [id,zone] of Object.entries(zones)) {
  const starts = Object.keys(zones).filter(other=>zones[other].exits.some(exit=>exit.to===id)).map(other=>arrival(zone,other));
  for (const entrance of starts) {
    assert.ok(walkable(zone,entrance.x,entrance.y),id+' 도착 위치');
    for (const exit of zone.exits) {
      assert.ok(zones[exit.to].exits.some(back=>back.to===id),id+' 왕복 연결');
      assert.ok(atExit(exit,exit),id+' 출구 좌표');
      assertRoute(zone,entrance,exit);
    }
    for (const npc of zone.npcs) {
      assert.ok(characters[npc.id],npc.id);
      assertRoute(zone,entrance,npc);
    }
    for (const object of zone.objects) {
      assertRoute(zone,entrance,{x:object.approachX,y:object.approachY});
    }
  }
  await checkImage('maps/'+id+'.svg');
  await checkImage(manifest.backgrounds[id]);
}
for (const [id,files] of Object.entries(manifest.npcs)) {
  assert.ok(characters[id],id);
  await checkImage(files.neutral);
  await checkImage(files.nervous);
}
for (const kind of ['spark','board','gear','mail','crate','tea','lamp','cobble']) await checkImage('objects/'+kind+'.svg');
console.log('6개 구역의 왕복 연결, 출구와 조사 좌표, 장애물 우회, 잠금 설정, 에셋 36개 확인');
