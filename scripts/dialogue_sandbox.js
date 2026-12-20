import { createInterface } from 'node:readline/promises';
import { stdin, stdout } from 'node:process';
import { createDialogueEngine } from '../server/dialogueEngine.js';
import { snapshot, startStory, talk, revealHint, solvePuzzle, submitVerdict } from '../server/story.js';

const engine = createDialogueEngine();
const state = startStory();
const terminal = createInterface({ input: stdin, output: stdout });
const help = [
  'list   주민·증거·열린 퍼즐 목록',
  'talk NPC_ID 질문   로컬 탐문',
  'ai NPC_ID 질문   OpenAI 탐문 요청',
  'show NPC_ID 증거_ID [증언자_ID]   증거 제시',
  'puzzle 퍼즐_ID   문제·보기 읽기',
  'hint 퍼즐_ID   다음 힌트',
  'solve 퍼즐_ID 보기번호   정답 제출',
  'verdict NPC_ID 근거_ID1 근거_ID2 ...   결론 제출',
  'help · quit',
].join('\n');
console.log(help);
terminal.setPrompt('수사> ');
terminal.prompt();
for await (const line of terminal) {
  const [command, id, ...args] = line.trim().split(/\s+/);
  const view = snapshot(state);
  let result;
  if (command === 'quit') break;
  switch (command) {
    case 'help': console.log(help); break;
    case 'list':
      console.log(`${view.episode.title} · 핵심 증거 ${view.episode.count}/${view.episode.target}`);
      for (const { id, name, trust } of view.npcs) console.log(`  ${id} · ${name} · 신뢰 ${trust}`);
      for (const { id, title, text } of view.evidence) console.log(`  증거 ${id} · ${title}: ${text}`);
      for (const { id, title, solved } of view.puzzles) console.log(`  퍼즐 ${id} · ${title}${solved ? ' ✓' : ''}`);
      break;
    case 'talk':
    case 'ai':
      result = await talk(state, { npcId: id, question: args.join(' '), useAI: command === 'ai' }, engine);
      break;
    case 'show':
      result = await talk(state, { npcId: id, clueId: args[0], witnessId: args[1] }, engine);
      break;
    case 'puzzle': {
      const puzzle = view.puzzles.find((item) => item.id === id);
      if (!puzzle) console.log('아직 열리지 않은 퍼즐입니다.');
      else console.log(`${puzzle.question}\n${puzzle.options.map((option, index) => `${index + 1}. ${option}`).join('\n')}${puzzle.explanation ? '\n' + puzzle.explanation : ''}`);
      break;
    }
    case 'hint':
      result = revealHint(state, id);
      if (!result.error) console.log(snapshot(state).puzzles.find((puzzle) => puzzle.id === id).hints.at(-1));
      break;
    case 'solve':
      result = solvePuzzle(state, id, Number(args[0]) - 1);
      break;
    case 'verdict':
      result = submitVerdict(state, id, args);
      break;
    case '': break;
    default: console.log('명령을 보려면 help를 입력하세요.');
  }
  if (result) {
    console.log(result.error ?? result.message ?? `[${result.source}] ${result.dialogue}`);
    if (result.triggerPuzzleId) console.log(`퍼즐 개방 · ${result.triggerPuzzleId}`);
    if (result.unlockedClueId) console.log(`증거 확보 · ${result.unlockedClueId}`);
  }
  terminal.prompt();
}
terminal.close();
