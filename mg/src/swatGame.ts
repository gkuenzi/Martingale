export type SwatCardType = 'bullet' | 'half' | 'shield' | 'heavy'
export type SwatSide = 'p' | 'c'

export const swatCardTypes: SwatCardType[] = ['bullet', 'half', 'shield', 'heavy']

export const swatCardInfo: Record<SwatCardType, { title: string; description: string }> = {
  bullet: { title: '+1 Bullet', description: 'Adds a bullet to the chamber.' },
  half: { title: 'Remove a Bullet', description: 'Removes a bullet from the chamber.' },
  shield: { title: 'Shield', description: 'Covers one bullet. Lasts for 2 shots at you.' },
  heavy: { title: 'Heavy Hitter', description: 'Next hit, on anyone, does 2 damage. Breaks a shield and does 1.' },
}

export const swatMaxHearts = 4
export const swatHandSize = 5
export const swatChambers = 6
export const swatMinBullets = 1
export const swatMaxBullets = 6
export const cardsNeeded = 2
const shieldShots = 2

export interface SwatGame {
  round: number
  bullets: number
  lives: Record<SwatSide, number>
  hands: Record<SwatSide, SwatCardType[]>
  turn: SwatSide
  shield: Record<SwatSide, number>
  heavy: boolean
  winner: SwatSide | null
}

export interface SwatShotResult {
  game: SwatGame
  shooter: SwatSide
  target: SwatSide
  hit: boolean
  blocked: boolean
  damage: number
  bulletAdded: boolean
}

export const otherSide = (side: SwatSide): SwatSide => (side === 'p' ? 'c' : 'p')

const drawCard = (): SwatCardType => swatCardTypes[Math.floor(Math.random() * swatCardTypes.length)]

const refill = (hand: SwatCardType[]) => {
  const next = [...hand]
  while (next.length < swatHandSize) next.push(drawCard())
  return next
}

export const countOf = (hand: SwatCardType[], type: SwatCardType) =>
  hand.filter((card) => card === type).length

export function newGame(): SwatGame {
  return {
    round: 1,
    bullets: swatMinBullets,
    lives: { p: swatMaxHearts, c: swatMaxHearts },
    hands: { p: refill([]), c: refill([]) },
    turn: 'p',
    shield: { p: 0, c: 0 },
    heavy: false,
    winner: null,
  }
}

export function canUseCard(game: SwatGame, side: SwatSide, type: SwatCardType) {
  if (countOf(game.hands[side], type) < cardsNeeded) return false
  if (type === 'bullet') return game.bullets < swatMaxBullets
  if (type === 'half') return game.bullets > swatMinBullets
  if (type === 'shield') return game.shield[side] === 0
  return !game.heavy
}

export function playCard(game: SwatGame, side: SwatSide, type: SwatCardType): SwatGame {
  if (!canUseCard(game, side, type)) return game
  let toRemove = cardsNeeded
  const hand = game.hands[side].filter((card) => card !== type || toRemove-- <= 0)
  const next: SwatGame = {
    ...game,
    hands: { ...game.hands, [side]: hand },
    shield: { ...game.shield },
  }
  if (type === 'bullet') next.bullets = Math.min(swatMaxBullets, game.bullets + 1)
  if (type === 'half') next.bullets = game.bullets - 1
  if (type === 'shield') next.shield[side] = shieldShots
  if (type === 'heavy') next.heavy = true
  return next
}

export function discardCards(game: SwatGame, side: SwatSide, indices: number[]): SwatGame {
  return {
    ...game,
    hands: { ...game.hands, [side]: game.hands[side].filter((_, index) => !indices.includes(index)) },
  }
}

export function fireShot(game: SwatGame, shooter: SwatSide, target: SwatSide, roll = Math.random()): SwatShotResult {
  const hit = roll < game.bullets / swatChambers
  const shield = { ...game.shield }
  const lives = { ...game.lives }
  let heavy = game.heavy
  let damage = 0
  if (hit) {
    const heavyShot = heavy
    heavy = false
    if (shield[target] > 0) {
      shield[target] = 0
      damage = heavyShot ? 1 : 0
    } else {
      damage = heavyShot ? 2 : 1
    }
    lives[target] = Math.max(0, lives[target] - damage)
  }
  const blocked = hit && damage === 0
  if (shield[target] > 0) shield[target] -= 1

  const hands = { ...game.hands, [shooter]: refill(game.hands[shooter]) }
  if (hit && damage > 0) {
    if (lives[target] === 0) {
      return { game: { ...game, lives, shield, heavy, hands, winner: otherSide(target) }, shooter, target, hit, blocked, damage, bulletAdded: false }
    }
    const round = game.round + 1
    return {
      game: {
        round,
        bullets: swatMinBullets,
        lives,
        hands: { p: refill([]), c: refill([]) },
        turn: target,
        shield,
        heavy: false,
        winner: null,
      },
      shooter,
      target,
      hit,
      blocked,
      damage,
      bulletAdded: false,
    }
  }
  // A miss or a shield-blocked hit: the round goes on and the turn may flip.
  const flipped = target !== shooter
  const bullets = flipped ? Math.min(swatMaxBullets, game.bullets + 1) : game.bullets
  const turn = flipped ? otherSide(shooter) : shooter
  return { game: { ...game, bullets, lives, shield, heavy, hands, turn }, shooter, target, hit, blocked, damage, bulletAdded: bullets > game.bullets }
}

// The CPU never looks at the player's hand; it only sees public state.
export function cpuChooseCard(game: SwatGame, difficulty: number): SwatCardType | null {
  if (difficulty > 0 && Math.random() < difficulty * 0.8) {
    if (canUseCard(game, 'c', 'shield')) return 'shield'
    if (canUseCard(game, 'c', 'heavy')) return 'heavy'
    if (game.bullets >= 3 && !game.heavy && game.shield.c === 0 && canUseCard(game, 'c', 'half')) return 'half'
    if ((game.heavy || game.lives.p === 1) && (game.shield.p === 0 || game.heavy) && canUseCard(game, 'c', 'bullet')) return 'bullet'
    return null
  }
  if (Math.random() < 0.15) return null
  const odds: Record<SwatCardType, number> = {
    shield: 0.85,
    half: game.bullets >= 3 ? 0.8 : game.bullets === 2 ? 0.4 : 0,
    heavy: 0.6,
    bullet: game.bullets <= 2 ? 0.3 : 0,
  }
  const order: SwatCardType[] = ['shield', 'half', 'heavy', 'bullet']
  return order.find((type) => canUseCard(game, 'c', type) && Math.random() < odds[type]) ?? null
}

export function cpuChooseDiscard(game: SwatGame, difficulty: number): number[] {
  const hand = game.hands.c
  const picked: number[] = []
  hand.forEach((card, index) => {
    if (countOf(hand, card) === 1 && picked.length < 3 && Math.random() < 0.5 + difficulty * 0.3) picked.push(index)
  })
  return picked
}

export function cpuChooseTarget(game: SwatGame, difficulty: number): SwatSide {
  if (difficulty > 0 && Math.random() < difficulty * 0.8) {
    if (game.heavy) return 'p'
    if (game.lives.p === 1 && game.shield.p === 0 && game.bullets >= 3) return 'p'
    if (game.shield.c > 0) return 'c'
    if (game.lives.c === 1 || game.bullets >= 3) return 'p'
    return 'c'
  }
  const hitChance = game.bullets / swatChambers
  let selfChance = hitChance <= 1 / 6 + 0.01 ? 0.7 : hitChance <= 2 / 6 + 0.01 ? 0.4 : hitChance <= 0.5 ? 0.15 : 0.05
  if (game.shield.c > 0) selfChance += 0.25
  if (game.lives.c === 1 && game.shield.c === 0) selfChance -= 0.25
  if (game.heavy) selfChance -= 0.25
  if (game.lives.p === 1) selfChance -= 0.15
  selfChance = Math.min(0.9, Math.max(0, selfChance))
  return Math.random() < selfChance ? 'c' : 'p'
}
