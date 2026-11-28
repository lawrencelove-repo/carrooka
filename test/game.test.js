import assert from 'node:assert/strict'
import { test } from 'node:test'
import { colours, newFrame, newMatch, shot, targets, timeline } from '../src/game.js'

const pot = (frame, target, count) => shot(frame, { type: 'pot', target, count })

test('last red earns a respotted colour before clearance', () => {
  const nominated = pot(newFrame(), 'red', 15)
  assert.equal(nominated.reds, 0)
  assert.deepEqual(targets(nominated), colours)
  const clearing = pot(nominated, 'yellow')
  assert.deepEqual(clearing.colours, colours)
  assert.deepEqual(targets(clearing), ['yellow'])
  assert.equal(pot(clearing, 'black'), clearing)
  const finished = colours.reduce((frame, colour) => pot(frame, colour), clearing)
  assert.deepEqual(finished.scores, [44, 0])
  assert.equal(finished.phase, 'done')
  assert.equal(shot(finished, { type: 'miss' }), finished)
})

test('miss on the last nominated colour starts clearance for the opponent', () => {
  const frame = shot(pot(newFrame(), 'red', 15), { type: 'miss' })
  assert.deepEqual(targets(frame), ['yellow'])
  assert.equal(frame.turn, 1)
  assert.equal(frame.break, 0)
})

test('foul scores zero and bonus miss keeps the nominated colour and break', () => {
  const foul = shot(newFrame(), { type: 'foul', reds: 2 })
  assert.deepEqual(foul.scores, [0, 0])
  assert.equal(foul.reds, 13)
  assert.equal(foul.turn, 1)
  const retry = shot(pot(foul, 'red'), { type: 'miss', target: 'pink' })
  assert.deepEqual(targets(retry), ['pink'])
  assert.equal(retry.bonus, false)
  assert.equal(retry.turn, 1)
  assert.equal(retry.break, 1)
  assert.equal(pot(retry, 'pink').break, 7)
  assert.equal(shot(retry, { type: 'miss' }).turn, 0)
})

test('a foul while holding a bonus gives the incoming player a single bonus', () => {
  const first = shot(newFrame(), { type: 'foul' })
  const second = shot(first, { type: 'foul' })
  assert.equal(second.turn, 0)
  const retry = shot(second, { type: 'miss' })
  assert.equal(retry.turn, 0)
  assert.equal(shot(retry, { type: 'miss' }).turn, 1)
})

test('undo and redo restore the entire shot and new shots replace the redo history', () => {
  const start = newMatch()
  const red = timeline(start, { type: 'pot', target: 'red' })
  const foul = timeline(red, { type: 'foul' })
  const undone = timeline(foul, { type: 'undo' })
  assert.deepEqual(undone.entries[undone.index].frame, red.entries[red.index].frame)
  assert.deepEqual(timeline(undone, { type: 'redo' }), foul)
  const replacement = timeline(undone, { type: 'pot', target: 'black' })
  assert.deepEqual(replacement.entries[replacement.index].frame.scores, [8, 0])
  assert.deepEqual(timeline(replacement, { type: 'redo' }), replacement)
})

test('reset keeps names and uses the selected breaker', () => {
  const named = timeline(newMatch(), { type: 'name', player: 1, name: 'Lawrence' })
  const reset = timeline(named, { type: 'reset', player: 1 })
  assert.deepEqual(reset.names, ['Player 1', 'Lawrence'])
  assert.deepEqual(reset.entries[0].frame, newFrame(1))
})
