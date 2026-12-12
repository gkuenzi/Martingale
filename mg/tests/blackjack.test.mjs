import assert from 'node:assert/strict'
import test from 'node:test'
import { deal, play } from '../src/blackjack.ts'

const card = (rank, suit = '♠') => ({ rank, suit })
const shoe = (...cards) => cards.reverse()
const bets = (main, pairs = 0, plusThree = 0) => ({ main, pairs, plusThree })

test('natural blackjack pays 3:2 after the stake is reserved', () => {
  const wager = 10
  let balance = 100 - wager
  const update = deal(bets(wager), shoe(card(1), card(9), card(13), card(7)))
  balance += update.delta + wager
  assert.equal(update.round.phase, 'done')
  assert.equal(update.round.net, 15)
  assert.equal(balance, 115)
})

test('insurance covers a dealer blackjack and charges the extra stake', () => {
  const update = deal(bets(10), shoe(card(10), card(1), card(9), card(13)))
  assert.equal(update.round.phase, 'insurance')
  const insured = play(update.round, 'insure', 90)
  assert.ok(insured)
  assert.equal(insured.round.phase, 'done')
  assert.equal(insured.delta, 10)
  assert.equal(insured.round.net, 0)
})

test('splitting and doubling charge each additional wager and settle both hands', () => {
  const update = deal(bets(10), shoe(
    card(8), card(6), card(8), card(10),
    card(3), card(2), card(10), card(10), card(10),
  ))
  const split = play(update.round, 'split', 90)
  assert.ok(split)
  assert.equal(split.delta, -10)
  const doubled = play(split.round, 'double', 80)
  assert.ok(doubled)
  assert.equal(doubled.delta, -10)
  const finished = play(doubled.round, 'stand', 70)
  assert.ok(finished)
  assert.equal(finished.round.phase, 'done')
  assert.equal(finished.round.net, 30)
  assert.equal(finished.delta, 60)
})

test('side bet winnings are included when the initial wager is settled', () => {
  const update = deal(bets(10, 5), shoe(
    card(8, '♥'), card(6), card(8, '♥'), card(10),
  ))
  assert.equal(update.round.phase, 'play')
  assert.equal(update.delta, 115)
  assert.match(update.round.sideResults[0], /Perfect pair/)
})
