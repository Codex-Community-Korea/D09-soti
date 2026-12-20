import layout from '../data/connectedVillage.json' with { type: 'json' };
import interiors from '../data/villageRooms.json' with { type: 'json' };

// Geometry is expressed in the illustrated map's logical pixels.
export const { villageSize, districts, towerDoor, villagers, landmarks, roads, obstacles, extensions } = layout;
export const bounds = {
  left: extensions.west.x,
  right: extensions.east.x + villageSize.width,
};
export function neighborhoodAt(x) {
  if (x < 0) return extensions.west.name;
  if (x >= villageSize.width) return extensions.east.name;
  return '';
}
export const { rooms, spawn, exit, size: roomSize } = interiors;
export const entrances = Object.entries(rooms).map(([roomId, room]) => ({
  ...room.door ?? towerDoor, roomId, zoneId: room.zoneId ?? roomId, id: 'enter-' + roomId, label: room.label, kind: 'entrance',
}));

export function districtAt(point) {
  if (point.y > 728) return 'zone_harbor';
  if (point.x < 512) return 'zone_antique';
  if (point.x > 959) return 'zone_mansion';
  if (point.y < 449) return 'zone_clocktower';
  return 'zone_plaza';
}
