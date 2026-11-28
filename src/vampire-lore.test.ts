import { expect, it } from 'vitest';
import { createGame, reduce } from './engine';
import { matchView } from './multiplayer';

it('reveals Dracula’s hand and lets Van Helsing choose a discard by Day', () => {
 const state = createGame([2, 0, 1, 3]);
 state.players[0].hand = ['signature-2-1'];
 state.players[4].hand = ['d-2', 'd-3'];
 const revealed = reduce(state, { type: 'play', index: 0 });
 expect(revealed.pendingVampireLore).toBe('day');
 expect(matchView(revealed, 'hunter', 1).state.players[4].hand).toEqual(['d-2', 'd-3']);
 const next = reduce(revealed, { type: 'vampireLoreDiscard', index: 1 });
 expect(next.players[4].hand).toEqual(['d-2']);
 expect(next.players[4].discard).toContain('d-3');
 expect(next.players[0].discard).toContain('signature-2-1');
});

it('schedules Dracula’s Night discard for the next Day', () => {
 const state = createGame([2, 0, 1, 3]);
 state.phase = 'night';
 state.turn = 1;
 state.players[0].hand = ['signature-2-1'];
 const next = reduce(state, { type: 'play', index: 0 });
 expect(next.pendingVampireLore).toBe('night');
 expect(next.players[4].hand).toEqual(state.players[4].hand);
});
