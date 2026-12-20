// Eighth-turns clockwise in screen coordinates, starting at south.
const compass = ['down','down-left','left','up-left','up','up-right','right','down-right'];
const turn = Math.PI / 4;
const stepLength = 32;

let activeHesitation;
const noop = () => {};

// 08: call once per cued reply after the NPC portrait mounts. Return the
// cleanup from the effect so reply changes, dialogue close and scene exit cancel it.
export function playBartonHesitation(npcId, portrait) {
  if (npcId !== 'npc_barton') return noop;
  activeHesitation?.cancel();
  activeHesitation = undefined;
  const face = portrait?.querySelector('.expression-bust, img, svg');
  if (!face?.animate || globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
    return noop;
  }

  // Move the cropped bust as a unit, leaving the expression sheet and name intact.
  const motion = face.animate([
    { translate: '0 0' },
    { translate: '-1px 2px', offset: .32 },
    { translate: '-1px 2px', offset: .56 },
    { translate: '0 0' },
  ], { duration: 460, easing: 'ease-in-out', fill: 'none' });
  activeHesitation = motion;
  motion.onfinish = motion.oncancel = () => {
    if (activeHesitation === motion) activeHesitation = undefined;
  };
  return () => {
    if (activeHesitation === motion) {
      activeHesitation = undefined;
      motion.cancel();
    }
  };
}

export function advanceGait(actor, dx, dy, elapsed) {
  const distance = Math.hypot(dx,dy);
  actor.moving = distance > .03;
  if (actor.moving) {
    // Read actual displacement after collision resolution. Keep a small dead band
    // at sector boundaries to avoid switching poses on almost straight paths.
    const angle = Math.atan2(-dx,dy) / turn;
    const error = (angle - actor.heading + 12) % 8 - 4;
    if (Math.abs(error) > .6) actor.heading = (Math.round(angle)+8)%8;
    actor.stride += distance;
  } else {
    actor.stride = 0;
  }
  const diff = (actor.heading-actor.direction+12)%8-4;
  actor.turnTime += elapsed;
  if (!diff) actor.turnTime = .032;
  else if (actor.turnTime >= .032) {
    // Turn through a three-quarter view, even on an instant keyboard reversal.
    const sign = diff === -4 && actor.direction === 2 ? -1 : Math.sign(diff);
    actor.direction = (actor.direction + sign + 8)%8;
    actor.turnTime = 0;
  }
}

export function poseFor(direction, stride, moving) {
  const row = Math.min(direction,8-direction);
  const phase = stride/stepLength;
  const step = Math.floor(phase);
  const swing = phase-step;
  const column = moving ? (swing < .46 ? (step%2 ? 3 : 1) : 2) : 0;
  // Art coordinates in the 1024 × 1536 sheet. Register the centre of the
  // torso and the planted sole rather than the bounding box of the scarf.
  const center = [158,394,626,865][column];
  const sole = [299,602,906,1208,1519][row];
  const lift = moving ? Math.sin(Math.PI*swing)*1.8 : 0;
  return {
    facing:compass[direction], step, column, center, sole, lift, mirror:direction>0 && direction<4,
    style:{
      '--frame-x': (100*(center-96)/(1024-192))+'%',
      '--frame-y': (100*(sole-288)/(1536-288))+'%',
      '--mirror':direction>0 && direction<4 ? -1 : 1,
      '--lift':-lift+'px',
    },
  };
}
