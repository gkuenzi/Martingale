import assert from 'node:assert/strict'
import test from 'node:test'
import { canUseCard, fireShot, newGame, playCard } from '../src/swatGame.ts'

test('a pair can remove bullets down to one even in a later round', () => {
  const game = { ...newGame(), round: 7, bullets: 2, hands: { p: ['half', 'half'], c: [] } }
  assert.equal(canUseCard(game, 'p', 'half'), true)
  const reduced = playCard(game, 'p', 'half')
  assert.equal(reduced.bullets, 1)
  const withPair = { ...reduced, hands: { ...reduced.hands, p: ['half', 'half'] } }
  assert.equal(canUseCard(withPair, 'p', 'half'), false)
  assert.equal(playCard(withPair, 'p', 'half'), withPair)
})

test('a damaging hit starts each new round with one bullet', () => {
  for (const round of [1, 4, 10]) {
    const game = { ...newGame(), round, bullets: 6 }
    const result = fireShot(game, 'p', 'c', 0)
    assert.equal(result.game.round, round + 1)
    assert.equal(result.game.bullets, 1)
    assert.equal(result.game.turn, 'c')
  }
})

test('a missed shot at the opponent still adds a bullet on a turn change', () => {
  const game = { ...newGame(), round: 4, bullets: 1 }
  const result = fireShot(game, 'p', 'c', 0.5)
  assert.equal(result.hit, false)
  assert.equal(result.game.bullets, 2)
  assert.equal(result.game.turn, 'c')
})

test('the side whose hearts reach zero loses, regardless of who shoots', () => {
  for (const target of ['p', 'c']) {
    for (const shooter of ['p', 'c']) {
      const game = { ...newGame(), lives: { p: 1, c: 1 } }
      const result = fireShot(game, shooter, target, 0)
      assert.equal(result.game.lives[target], 0)
      assert.equal(result.game.winner, target === 'p' ? 'c' : 'p')
    }
  }
})
