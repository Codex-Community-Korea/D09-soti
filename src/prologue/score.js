import { ease } from './director.js';

const frequency = note => 440 * 2 ** ((note-69)/12);
const chords = [[40,47,55,59],[36,43,52,59],[45,52,55,60],[35,42,51,57]];
const motif = [76,71,72,67,69,71,74,66]; // Opening phrase of the village waltz.
const floor = .0001;

// All sources are local to this screening. A single master follows the game's volume and mute.
function conduct(engine) {
  const ctx = engine.context;
  const sources = new Set();
  function bus(to, level) {
    const node = ctx.createGain();
    node.gain.value = level;
    node.connect(to);
    return node;
  }
  const out = bus(engine.master, .91);
  const music = bus(out, engine.bgmEnabled ? 1 : 0);
  const room = bus(out,1);
  const tickBus = bus(out,1);
  const ambience = bus(room,1);
  const noise = ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate);
  const samples = noise.getChannelData(0);
  for (let i=0; i<samples.length; i++) samples[i] = Math.random()*2-1;
  const bow = ctx.createPeriodicWave(new Float32Array(10),
    new Float32Array([0,1,.58,.35,.26,.11,.08,.055,.04,.025]));

  function start(source, nodes, at, duration) {
    sources.add(source);
    source.onended = () => {
      sources.delete(source);
      source.disconnect();
      nodes.forEach(node => node.disconnect());
    };
    source.start(at);
    source.stop(at + duration + .02);
  }
  function envelope(to, at, gain, attack, length, hold = 0) {
    const env = bus(to,0);
    env.gain.setValueAtTime(0,at);
    env.gain.linearRampToValueAtTime(gain,at+attack);
    if (hold) env.gain.linearRampToValueAtTime(.8*gain,at+attack+hold);
    env.gain.exponentialRampToValueAtTime(floor,at+length);
    return env;
  }
  function tone(to, at, hz, gain, attack, length, kind = 'sine', end) {
    const src = ctx.createOscillator();
    if (kind === 'string') src.setPeriodicWave(bow);
    else src.type = kind;
    src.frequency.setValueAtTime(hz,at);
    if (end) src.frequency.exponentialRampToValueAtTime(end,at+length*.78);
    const env = envelope(to,at,gain,attack,length,kind === 'string' ? length*.35 : 0);
    src.connect(env);
    start(src,[env],at,length);
  }
  function rustle(to, at, hz, end, level, attack, length, q = .7) {
    const src = ctx.createBufferSource();
    src.buffer = noise;
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = q;
    filter.frequency.setValueAtTime(hz,at);
    filter.frequency.exponentialRampToValueAtTime(end,at+length);
    const env = envelope(to,at,level,attack,length);
    src.connect(filter).connect(env);
    start(src,[env,filter],at,length);
  }
  function piano(at, note, level = .064) {
    const f = frequency(note);
    for (const [ratio, strength, length] of [[1,1,3.3],[2.002,.45,2.2],[3.013,.16,1.09],[4.021,.065,.62]]) {
      tone(music,at,f*ratio,level*strength,.011,length);
    }
    rustle(music,at,1230,320,.016,.003,.074);
  }
  function strings(at, note, duration, gain) {
    const f = frequency(note);
    tone(music,at,f*.998,gain,.48,duration,'string',f*1.001);
    tone(music,at+.032,f*1.004,gain*.74,.62,duration,'string',f*1.002);
  }
  function strike(at) {
    for (const [hz, volume, duration] of [[82.4,.2,7],[164.8,.156,6.6],[196,.08,5.2],
      [246.94,.1,4.6],[341,.035,3.8],[501,.038,2],[753,.016,1.2],[1190,.013,.78]]) {
      tone(room,at,hz,volume,.021,duration);
    }
    rustle(room,at,780,150,.17,.009,.4);
  }
  function tick(at, index) {
    rustle(tickBus,at,3800,1300,.105,.002,.055);
    tone(tickBus,at,index%2 ? 1125 : 1480,.089,.002,.045,'triangle',620);
    tone(tickBus,at+.018,453,.034,.003,.082,'sine',271);
  }
  function effect(name, at) {
    switch (name) {
      case 'wax':
        rustle(room,at,2100,680,.23,.003,.12);
        tone(room,at+.032,390,.12,.004,.112,'triangle',118);
        break;
      case 'paper':
        for (let i=0;i<4;i++) rustle(room,at+i*.137,750+i*464,412,.108,.058,.37,1.4);
        break;
      case 'door':
        tone(room,at,196,.05,.09,.48,'triangle',330);
        rustle(room,at+.31,370,78,.47,.016,.62);
        tone(room,at+.32,92,.16,.004,.5,'sine',48);
        break;
      case 'wings':
        for (let i=0;i<3;i++) rustle(room,at+i*.26,1320,194,.142,.073,.31);
        break;
      case 'foot':
        rustle(room,at,490,132,.19,.014,.27);
        tone(room,at,118,.082,.008,.26,'sine',55);
        break;
    }
  }

  let cue, beat, nextTick, nextAir, nextBeat, pulse = 0, climax = false, detail = false;
  function phrase(id, at) {
    const tension = ['witnesses','owl','echo'].includes(id);
    const reveal = id === 'title';
    const step = reveal ? .68 : tension ? .61 : .8;
    const chord = chords[Math.floor(pulse/4)%chords.length];
    if (pulse%4 === 0) {
      strings(at,chord[0],step*6,.069);
      strings(at,chord[2],step*6,.038);
      if (tension) strings(at,chord[1]+1,step*5.25,.015);
      if (reveal || id === 'town') {
        strings(at,chord[1],step*6,.047);
        strings(at,chord[3]+12,step*5,.022);
      }
    }
    if (tension) {
      tone(music,at,73,.117,.024,.39,'sine',42);
      tone(music,at+.16,62,.039,.014,.26,'sine',38);
    }
    if (reveal || pulse%2 === 0) {
      const note = motif[(reveal ? pulse : pulse/2)%motif.length];
      piano(at,note-(reveal || id==='town' ? 0 : 12),reveal ? .067 : .039);
      if (reveal) strings(at,note-12,2.32,.039);
    }
    pulse++;
    return step;
  }

  function play({cut:{id},beat:line,t,age}) {
    const time = ctx.currentTime, at = time+.009;
    const entering = id !== cue;
    if (entering) {
      cue = id;
      nextAir = nextTick = time;
      if (id === 'watch') piano(at+.14,40,.05);
      if (id === 'town') effect('foot',at);
      if (id === 'owl') effect('wings',at);
      if (id === 'echo') effect('door',at);
      if (id === 'title') {
        // Close every tail, including the last tick, ahead of the full second of black.
        for (const source of sources) source.stop(at+.035);
        tickBus.gain.setTargetAtTime(0,time,.006);
        room.gain.setTargetAtTime(0,time,.006);
        music.gain.setTargetAtTime(0,time,.006);
      }
    }
    if (line !== beat || entering) {
      beat = line;
      if (id === 'letter' && beat) {
        effect('wax',at);
        effect('paper',at+.23);
        nextBeat = at+.26;
      }
      if (id === 'town' && beat === 1) effect('foot',at);
      detail = false;
    }
    if (id === 'witnesses' && !detail && age >= (beat ? 2.13 : 3.84)) {
      effect(beat ? 'paper' : 'door', at);
      detail = true;
    }
    if (id === 'landing' && !detail && t >= 1.18) {
      effect('foot',at);
      detail = true;
    }
    if (nextBeat == null && ['town','witnesses','owl','echo'].includes(id)) nextBeat = at;
    if (id === 'title' && !climax) {
      if (t < 1.05) return;
      room.gain.setValueAtTime(1,time);
      music.gain.setValueAtTime(engine.bgmEnabled ? 1 : 0,time);
      strike(at);
      nextBeat = at+.08;
      pulse = 0;
      climax = true;
    }
    const ticking = id === 'watch' ? t<5 : id === 'echo' && beat;
    if (ticking && time >= nextTick) {
      tick(at,Math.floor(t));
      nextTick = time+1;
    }
    if (time >= nextAir && !climax && id !== 'landing') {
      if (id === 'sea') {
        rustle(ambience,at,290,1190,.12,1.45,4.55);
        rustle(ambience,at,172,91,.32,.93,3.7);
        if (entering) strings(at,40,5.7,.042);
      } else if (id === 'letter') rustle(ambience,at,3610,2100,.036,.35,3.9);
      else rustle(ambience,at,380,207,.06,1.33,5.5);
      nextAir = time+(id === 'letter' ? 1.15 : 2.4);
    }
    const hush = id === 'echo' && beat === 1;
    const fade = id === 'landing' ? 1-ease(0,3.75,t) : hush ? 1-ease(0,.37,age) : 1;
    room.gain.setTargetAtTime(fade,time,.047);
    music.gain.setTargetAtTime(engine.bgmEnabled ? fade : 0,time,.048);
    if (!hush && id !== 'landing' && nextBeat <= time+.14) {
      nextBeat = Math.max(at,nextBeat);
      nextBeat += phrase(id,nextBeat);
    }
  }
  return {
    play,
    pause: value => out.gain.setTargetAtTime(value ? 0 : .91,ctx.currentTime,.025),
    dispose() {
      const now = ctx.currentTime;
      out.gain.setTargetAtTime(0,now,.012);
      for (const src of sources) src.stop(now+.07);
      if (ctx.state === 'running') setTimeout(() => out.disconnect(),95);
      else out.disconnect();
    },
  };
}

export function createScore(engine) {
  let score, failed = false, paused = false;
  function dispose() {
    try { score?.dispose(); } catch { /* The context has already closed. */ }
    score = null;
  }
  return {
    play(frame) {
      if (failed || !engine.master || engine.context?.state !== 'running') return;
      try {
        score ??= conduct(engine);
        score.play(frame);
      } catch { failed = true; dispose(); }
    },
    pause(value) {
      if (paused === value) return;
      paused = value;
      try { score?.pause(value); } catch { dispose(); }
    },
    dispose,
  };
}
