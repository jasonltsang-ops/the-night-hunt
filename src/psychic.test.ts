import {describe,expect,it} from 'vitest';
import {active,createGame,hypnosisChoices,parseSave,psychicTargets,reduce} from './engine';
import {applyOnlineAction,matchView} from './multiplayer';

function setup(mina=0,dracula=8){
 const s=createGame([4,0,1,2],dracula);
 s.players[0].city=s.players[1].city=mina;
 s.players[2].city=s.players[3].city=(mina+1)%9;
 s.players[0].hand=['travel','signature-4-0','supply'];
 s.players[1].hand=[];
 return s;
}

describe('Hypnosis',()=>{
 it.each([[0,[0]],[1,[0,1]],[2,[1]],[3,[0,2]],[4,[0,1,2,3]],[5,[1,3]],[6,[2]],[7,[2,3]],[8,[3]]] as const)('reveals a truthful Day quadrant for city %i', (city,choices)=>{
  const initial=setup(0,city);
  const s=reduce(initial,{type:'play',index:1});
  expect(s.players[0].hand).toEqual([]);
  expect(s.players[0].discard.slice(-3)).toEqual(['signature-4-0','travel','supply']);
  expect(s.players[1]).toEqual(initial.players[1]);
  expect(parseSave(JSON.stringify(s))).toEqual(s);
  expect(hypnosisChoices(s)).toEqual(choices);
  expect(()=>reduce(s,{type:'advance'})).toThrow('Hypnosis');
  const result=reduce(s,{type:'hypnosisReveal',quadrant:choices.at(-1)!});
  expect(result.log.at(-1)).toMatch(/Hypnosis: Dracula is in the \w+ quadrant \(.*Munich.*\)/);
  expect(result.pendingPsychic).toBe(null);
  expect(active(reduce(result,{type:'advance'})).id).toBe('h1');
 });
 it.each([0,1,4,8])('at Night only checks the exact city (%i)', city=>{
  const initial=setup(0,city);initial.phase='night';initial.turn=1;
  const s=reduce(initial,{type:'play',index:1});
  expect(s.players[0].hand).toEqual(['travel','supply']);
  expect(s.players[1]).toEqual(initial.players[1]);
  expect(s.log.at(-1)).toBe(city===0?'Hypnosis: Dracula is in Mina’s city.':'Hypnosis: Dracula is not in Mina’s city.');
  expect(s.pendingPsychic).toBe(null);
 });
 it('requires a conscious Hunter at the same city, even when their hand is empty',()=>{
  const s=setup();expect(psychicTargets(s,'h0').map(p=>p.id)).toEqual(['h1']);
  s.players[1].recovery='waiting';
  for(const phase of ['day','night'] as const){s.phase=phase;s.turn=phase==='day'?0:1;expect(()=>reduce(s,{type:'play',index:1})).toThrow('requires another');}
 });
 it('routes the Day choice to Dracula online without exposing his city',()=>{
  const s=applyOnlineAction(setup(),'hunter',{type:'play',index:1});
  expect(matchView(s,'hunter',2).actingSide).toBe('dracula');
  expect(hypnosisChoices(matchView(s,'hunter',2).state)).toEqual([]);
  expect(hypnosisChoices(matchView(s,'dracula',2).state)).toEqual([3]);
  expect(()=>applyOnlineAction(s,'hunter',{type:'hypnosisReveal',quadrant:3})).toThrow();
  expect(()=>applyOnlineAction(s,'dracula',{type:'hypnosisReveal',quadrant:0})).toThrow('contains');
  const resolved=applyOnlineAction(s,'dracula',{type:'hypnosisReveal',quadrant:3});
  const view=matchView(resolved,'hunter',3);
  expect(view.actingSide).toBe('hunter');expect(view.state.players[4].city).toBe(-1);
  expect(view.state.log.at(-1)).toContain('Southeast quadrant');
 });
 it('refunds a legacy in-progress Hypnosis after loading a save',()=>{
  const s=setup();s.players[0].discard.push(...s.players[0].hand.splice(1,1));s.pendingPsychic='h0';s.played=true;
  const upgraded=parseSave(JSON.stringify(s));expect(upgraded.pendingPsychic).toBe(null);
  expect(upgraded.played).toBe(false);expect(upgraded.players[0].hand).toContain('signature-4-0');
 });
});
