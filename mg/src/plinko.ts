export const boardWidth = 720
export const boardHeight = 840
export const boardLeft = 36
export const boardRight = 684
export const pocketTop = 735
export const pocketBottom = 815
export const ballRadius = 20
export const pegRadius = 6
const pocketWidth = (boardRight - boardLeft) / 12

export const pocketRewards = [3, 0, 1, 0, 1.5, 0, -1, 0, 1.5, 0, 1, -1] as const

export const pegs = Array.from({ length: 12 }, (_, row) =>
  Array.from({ length: 12 }, (_, column) => ({
    x: boardLeft + (column + (row % 2 === 0 ? 0.5 : 1)) * pocketWidth,
    y: 165 + row * 48,
  })).filter((peg) => peg.x < boardRight),
).flat()

export type PlinkoBall = {
  id: number
  x: number
  y: number
  vx: number
  vy: number
  wager: number
}

export const shuffleInterval = 25

export function pocketPayout(wager: number, index: number, rewards: readonly number[] = pocketRewards) {
  return Math.round(wager * rewards[index] * 100) / 100
}

export function shuffleRewards(rewards: readonly number[], random = Math.random): number[] {
  const shuffled = [...rewards]
  do {
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1))
      ;[shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]]
    }
  } while (shuffled.every((value, i) => value === rewards[i]) && new Set(rewards).size > 1)
  return shuffled
}

export function advanceBall(ball: PlinkoBall, step: number, random = Math.random): number | null {
  ball.vy = Math.min(ball.vy + 1150 * step, 700)
  ball.x += ball.vx * step
  ball.y += ball.vy * step
  ball.vx *= 0.999

  if (ball.x < boardLeft + ballRadius) {
    ball.x = boardLeft + ballRadius
    ball.vx = Math.abs(ball.vx) * 0.7
  } else if (ball.x > boardRight - ballRadius) {
    ball.x = boardRight - ballRadius
    ball.vx = -Math.abs(ball.vx) * 0.7
  }

  for (const peg of pegs) {
    const dx = ball.x - peg.x
    const dy = ball.y - peg.y
    const distance = Math.hypot(dx, dy)
    const contact = ballRadius + pegRadius
    if (distance >= contact) continue
    const nx = distance > 0 ? dx / distance : (random() < 0.5 ? -1 : 1)
    const ny = distance > 0 ? dy / distance : 0
    ball.x = peg.x + nx * contact
    ball.y = peg.y + ny * contact
    const velocity = ball.vx * nx + ball.vy * ny
    if (velocity < 0) {
      ball.vx -= 1.75 * velocity * nx
      ball.vy -= 1.75 * velocity * ny
      ball.vx += (random() - 0.5) * 140
      if (ny < -0.7 && Math.abs(ball.vx) < 60) {
        ball.vx += random() < 0.5 ? -90 : 90
      }
    }
  }

  if (ball.y >= pocketTop - ballRadius) {
    const nearestDivider = Math.round((ball.x - boardLeft) / pocketWidth)
    if (nearestDivider > 0 && nearestDivider < pocketRewards.length) {
      const divider = boardLeft + nearestDivider * pocketWidth
      if (Math.abs(ball.x - divider) < ballRadius) {
        const side = ball.x < divider ? -1 : 1
        ball.x = divider + side * ballRadius
        if (ball.vx * side < 0) ball.vx = -ball.vx * 0.5
      }
    }
  }

  if (ball.y < pocketBottom - ballRadius) return null
  ball.y = pocketBottom - ballRadius
  return Math.min(pocketRewards.length - 1, Math.floor((ball.x - boardLeft) / pocketWidth))
}
