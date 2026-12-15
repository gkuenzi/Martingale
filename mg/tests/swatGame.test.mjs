import assert from 'node:assert/strict'
import test from 'node:test'
import { canUseCard, cpuChooseCard, cpuChooseDiscard, cpuChooseTarget, fireShot, newGame, playCard } from '../src/swatGame.ts'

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

test('only shots at the shielded side count against the shield', () => {
  for (const shielded of ['p', 'c']) {
    const other = shielded === 'p' ? 'c' : 'p'
    const game = { ...newGame(), shield: { p: 2, c: 2 } }
    const missedOther = fireShot(game, shielded, other, 0.9)
    assert.equal(missedOther.game.shield[shielded], 2)
    assert.equal(missedOther.game.shield[other], 1)

    const missedShielded = fireShot(missedOther.game, other, shielded, 0.9)
    assert.equal(missedShielded.game.shield[shielded], 1)
    assert.equal(missedShielded.game.shield[other], 1)

    const expired = fireShot(missedShielded.game, shielded, shielded, 0.9)
    assert.equal(expired.game.shield[shielded], 0)
    assert.equal(expired.game.shield[other], 1)
  }
})

test('a hit on the other side preserves a shield through the next round', () => {
  for (const shielded of ['p', 'c']) {
    const other = shielded === 'p' ? 'c' : 'p'
    const game = { ...newGame(), shield: { p: 0, c: 0, [shielded]: 2 } }
    const result = fireShot(game, shielded, other, 0)
    assert.equal(result.game.round, game.round + 1)
    assert.equal(result.game.shield[shielded], 2)
    assert.equal(result.game.lives[other], game.lives[other] - 1)
  }
})

test('hits still consume the targeted shield, including heavy hits', () => {
  for (const heavy of [false, true]) {
    const game = { ...newGame(), shield: { p: 2, c: 2 }, heavy }
    const result = fireShot(game, 'p', 'c', 0)
    assert.equal(result.game.shield.c, 0)
    assert.equal(result.game.shield.p, 2)
    assert.equal(result.damage, heavy ? 1 : 0)
    assert.equal(result.blocked, !heavy)
  }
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

test('higher tables increasingly avoid shooting themselves with a heavy hitter', (t) => {
  const game = { ...newGame(), heavy: true }
  const random = t.mock.method(Math, 'random')
  const opponentShots = [0, 0.25, 0.5, 0.75, 1].map((difficulty) => {
    let shots = 0
    for (let i = 0; i < 100; i += 1) {
      for (let j = 0; j < 100; j += 1) {
        let calls = 0
        random.mock.mockImplementation(() => (++calls === 1 ? i + 0.5 : j + 0.5) / 100)
        if (cpuChooseTarget(game, difficulty) === 'p') shots += 1
      }
    }
    return shots
  })
  assert.deepEqual(opponentShots, [5500, 6400, 7300, 8200, 9100])
})

test('higher tables use available cards more often without seeing the player hand', (t) => {
  const game = { ...newGame(), hands: { p: [], c: ['heavy', 'heavy'] } }
  t.mock.method(Math, 'random', () => 0.12)
  assert.equal(cpuChooseCard(game, 0), null)
  assert.equal(cpuChooseCard(game, 0.25), 'heavy')
  assert.equal(cpuChooseCard({ ...game, hands: { ...game.hands, p: ['shield', 'shield'] } }, 1), 'heavy')
})

test('higher tables discard more unmatched cards but preserve pairs', (t) => {
  const game = { ...newGame(), hands: { p: [], c: ['shield', 'shield', 'bullet', 'half', 'heavy'] } }
  t.mock.method(Math, 'random', () => 0.6)
  assert.deepEqual(cpuChooseDiscard(game, 0), [])
  assert.deepEqual(cpuChooseDiscard(game, 0.5), [2, 3, 4])
  assert.deepEqual(cpuChooseDiscard(game, 1), [2, 3, 4])
})

test('a strategic CPU uses protection or takes a likely winning shot', (t) => {
  const game = { ...newGame(), shield: { p: 0, c: 2 } }
  t.mock.method(Math, 'random', () => 0.1)
  assert.equal(cpuChooseTarget(game, 1), 'c')
  assert.equal(cpuChooseTarget({ ...game, bullets: 4, lives: { p: 1, c: 4 } }, 1), 'p')
  assert.equal(cpuChooseTarget({ ...game, heavy: true }, 1), 'p')
})
