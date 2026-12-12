import assert from 'node:assert/strict'
import test from 'node:test'
import {
  advanceBall, ballRadius, boardLeft, boardRight, pocketBottom,
  pocketPayout, pocketRewards, shuffleRewards,
} from '../src/plinko.ts'

test('pocket layout has two skulls, five zeros and rewards scaling with the wager', () => {
  const count = (value) => pocketRewards.filter((reward) => reward === value).length
  assert.equal(count(-1), 2)
  assert.equal(count(0), 5)
  assert.equal(count(1), 2)
  assert.equal(pocketRewards.filter((reward) => reward === 1.5).length, 2)
  assert.equal(pocketRewards.filter((reward) => reward === 3).length, 1)
  assert.equal(pocketPayout(10, pocketRewards.indexOf(-1)), -10)
  for (const [index, reward] of pocketRewards.entries()) {
    assert.equal(pocketPayout(10, index), 10 * reward)
    assert.equal(pocketPayout(50, index), 50 * reward)
  }
})

test('chips from across the launcher settle in their physical payout pocket', () => {
  let seed = 123456
  const random = () => {
    seed = (1664525 * seed + 1013904223) >>> 0
    return seed / 2 ** 32
  }
  for (let i = 0; i < 80; i++) {
    const ball = {
      id: i, x: boardLeft + ballRadius + random() * (boardRight - boardLeft - 2 * ballRadius),
      y: 80 + random() * 60, vx: (random() - 0.5) * 55, vy: 0, wager: 10,
    }
    let pocket = null
    for (let step = 0; step < 12_000 && pocket === null; step++) {
      pocket = advanceBall(ball, 1 / 120, random)
    }
    assert.notEqual(pocket, null, `chip ${i} did not settle`)
    assert.equal(ball.y, pocketBottom - ballRadius)
    assert.equal(pocket, Math.floor((ball.x - boardLeft) / ((boardRight - boardLeft) / pocketRewards.length)))
    assert.equal(pocketPayout(ball.wager, pocket), 10 * pocketRewards[pocket])
  }
})

test('shuffling rearranges the pocket values and keeps half of them at zero', () => {
  let seed = 7
  const random = () => {
    seed = (1664525 * seed + 1013904223) >>> 0
    return seed / 2 ** 32
  }
  let rewards = [...pocketRewards]
  for (let i = 0; i < 50; i++) {
    const next = shuffleRewards(rewards, random)
    assert.notDeepEqual(next, rewards)
    assert.deepEqual([...next].sort(), [...pocketRewards].sort())
    rewards = next
  }
  assert.equal(rewards.filter((reward) => reward === 0).length, 5)
})
