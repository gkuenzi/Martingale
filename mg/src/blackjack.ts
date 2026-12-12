const suits = ['♠', '♥', '♣', '♦'] as const
const ranks = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K']

export type Card = { rank: number; suit: typeof suits[number] }
export type Bets = Record<'main' | 'pairs' | 'plusThree', number>
type Hand = { cards: Card[]; bet: number; stood?: boolean; splitAces?: boolean; result?: string }
export type Round = {
  shoe: Card[]
  dealer: Card[]
  hands: Hand[]
  active: number
  phase: 'insurance' | 'play' | 'done'
  insurance: number
  sideResults: string[]
  net: number
}
type Update = { round: Round; delta: number }
export type Action = 'hit' | 'stand' | 'double' | 'split' | 'insure' | 'decline'

export function cardLabel(card: Card) {
  return ranks[card.rank - 1] + card.suit
}

export function isRed(card: Card) {
  return card.suit === '♥' || card.suit === '♦'
}

export function createShoe() {
  const deck = suits.flatMap((suit) => ranks.map((_, index) => ({ rank: index + 1, suit })))
  const shoe = Array.from({ length: 6 }, () => deck).flat()
  for (let index = shoe.length - 1; index > 0; index--) {
    const other = Math.floor(Math.random() * (index + 1))
    const card = shoe[index]
    shoe[index] = shoe[other]
    shoe[other] = card
  }
  return shoe
}

export function score(cards: Card[]) {
  let total = cards.reduce((sum, card) => sum + Math.min(card.rank, 10), 0)
  const soft = total <= 11 && cards.some((card) => card.rank === 1)
  if (soft) total += 10
  return { total, soft }
}

function natural(cards: Card[]) {
  return cards.length === 2 && score(cards).total === 21
}

export function perfectPairs(first: Card, second: Card): [string, number] {
  if (first.rank !== second.rank) return ['No pair', 0]
  if (first.suit === second.suit) return ['Perfect pair', 25]
  if (isRed(first) === isRed(second)) return ['Colored pair', 12]
  return ['Mixed pair', 6]
}

export function twentyOnePlusThree(first: Card, second: Card, upcard: Card): [string, number] {
  const [a, b, c] = [first.rank, second.rank, upcard.rank].sort((x, y) => x - y)
  const flush = first.suit === second.suit && second.suit === upcard.suit
  const trips = a === c
  const straight = (b === a + 1 && c === b + 1) || (a === 1 && b === 12 && c === 13)
  if (trips && flush) return ['Suited trips', 100]
  if (straight && flush) return ['Straight flush', 40]
  if (trips) return ['Three of a kind', 30]
  if (straight) return ['Straight', 10]
  if (flush) return ['Flush', 5]
  return ['No match', 0]
}

function draw(round: Round) {
  return round.shoe.pop()!
}

function settle(update: Update) {
  const { round } = update
  const dealerNatural = natural(round.dealer)
  const playerNatural = round.hands.length === 1 && natural(round.hands[0].cards)
  if (!dealerNatural && !playerNatural && round.hands.some((hand) => score(hand.cards).total <= 21)) {
    while (score(round.dealer).total < 17) round.dealer.push(draw(round))
  }

  const dealerTotal = score(round.dealer).total
  let payout = dealerNatural ? round.insurance * 3 : 0
  for (const hand of round.hands) {
    const total = score(hand.cards).total
    if (total > 21) hand.result = 'Bust'
    else if (playerNatural && dealerNatural) {
      hand.result = 'Push · both have blackjack'
      payout += hand.bet
    } else if (dealerNatural) hand.result = 'Dealer blackjack'
    else if (playerNatural) {
      hand.result = 'Blackjack · pays 3:2'
      payout += hand.bet * 2.5
    } else if (dealerTotal > 21 || total > dealerTotal) {
      hand.result = 'Win'
      payout += hand.bet * 2
    } else if (total === dealerTotal) {
      hand.result = 'Push'
      payout += hand.bet
    } else hand.result = 'Loss'
  }

  round.phase = 'done'
  round.net += payout
  update.delta += payout
  return update
}

function afterPeek(update: Update) {
  const { round } = update
  if (natural(round.dealer) || natural(round.hands[0].cards)) return settle(update)
  round.phase = 'play'
  return update
}

export function deal(bets: Bets, source = createShoe()): Update {
  const shoe = [...source]
  const first = shoe.pop()!
  const upcard = shoe.pop()!
  const second = shoe.pop()!
  const hole = shoe.pop()!
  const round: Round = {
    shoe, dealer: [upcard, hole], hands: [{ cards: [first, second], bet: bets.main }],
    active: 0, phase: 'insurance', insurance: 0, sideResults: [],
    net: -bets.main - bets.pairs - bets.plusThree,
  }
  const sideBets = [
    { name: 'Perfect Pairs', bet: bets.pairs, outcome: perfectPairs(first, second) },
    { name: '21+3', bet: bets.plusThree, outcome: twentyOnePlusThree(first, second, upcard) },
  ]
  for (const { name, bet, outcome: [label, odds] } of sideBets) {
    if (!bet) continue
    round.net += odds ? bet * (odds + 1) : 0
    round.sideResults.push(`${name} · ${label} · ${odds ? `+${bet * odds}` : `−${bet}`} chips`)
  }
  const update = { round, delta: round.net }
  return upcard.rank === 1 ? update : afterPeek(update)
}

export function availableActions(round: Round, balance: number): Action[] {
  if (round.phase === 'done') return []
  const hand = round.hands[round.active]
  if (round.phase === 'insurance') {
    return balance >= hand.bet / 2 ? ['insure', 'decline'] : ['decline']
  }
  const actions: Action[] = ['hit', 'stand']
  if (hand.cards.length === 2 && balance >= hand.bet) {
    actions.push('double')
    if (round.hands.length < 4 && hand.cards[0].rank === hand.cards[1].rank) actions.push('split')
  }
  return actions
}

export function play(previous: Round, action: Action, balance: number): Update | null {
  if (!availableActions(previous, balance).includes(action)) return null
  const round: Round = {
    ...previous,
    shoe: [...previous.shoe],
    dealer: [...previous.dealer],
    hands: previous.hands.map((hand) => ({ ...hand, cards: [...hand.cards] })),
  }
  const update = { round, delta: 0 }
  const hand = round.hands[round.active]
  if (round.phase === 'insurance') {
    if (action === 'insure') {
      round.insurance = hand.bet / 2
      update.delta = -round.insurance
      round.net += update.delta
    }
    return afterPeek(update)
  }

  if (action === 'split' || action === 'double') {
    update.delta = -hand.bet
    round.net += update.delta
  }
  if (action === 'split') {
    const [first, second] = hand.cards
    const splitAces = first.rank === 1
    round.hands.splice(round.active, 1,
      { cards: [first, draw(round)], bet: hand.bet, splitAces },
      { cards: [second, draw(round)], bet: hand.bet, splitAces },
    )
  } else if (action === 'stand') hand.stood = true
  else {
    hand.cards.push(draw(round))
    if (action === 'double') {
      hand.bet *= 2
      hand.stood = true
    }
  }

  while (round.active < round.hands.length) {
    const current = round.hands[round.active]
    if (!current.stood && !current.splitAces && score(current.cards).total < 21) return update
    round.active++
  }
  return settle(update)
}
