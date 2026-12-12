import { useCallback, useEffect, useRef, useState, type PointerEvent } from 'react'
import CasinoChipTray from './CasinoChipTray'
import {
  advanceBall, ballRadius, boardHeight, boardLeft, boardRight, boardWidth,
  pegRadius, pegs, pocketBottom, pocketPayout, pocketRewards, pocketTop, shuffleInterval, shuffleRewards, type PlinkoBall,
} from './plinko'
import './PlinkoPage.css'

type DropResult = { pocket: number; payout: number; wager: number }

const launcherY = 110
const initialLauncherX = boardWidth / 2
const launcherSpeed = 420
const launcherKeys: Record<string, number> = {
  ArrowLeft: -1, ArrowRight: 1, a: -1, w: 1, d: 1,
}
const physicsStep = 1 / 120
// Pocket values and the shuffle countdown survive leaving the page.
const savedBoard = { rewards: [...pocketRewards] as number[], landed: 0, shuffles: 0 }
const pocketWidth = (boardRight - boardLeft) / pocketRewards.length

function currency(amount: number) {
  return amount.toLocaleString('en-US', { style: 'currency', currency: 'USD' })
}

function pocketLabel(amount: number) {
  if (amount >= 1_000) return `$${amount / 1_000}k`
  return `$${Number.isInteger(amount) ? amount : amount.toFixed(2)}`
}

export default function PlinkoPage({
  balance, chipValues, onBet, onPayout, onBackToLobby,
}: {
  balance: number
  chipValues: number[]
  onBet: (wager: number) => void
  onPayout: (payout: number) => void
  onBackToLobby: () => void
}) {
  const [wager, setWager] = useState(chipValues[0])
  const [balls, setBalls] = useState<PlinkoBall[]>([])
  const [lastBall, setLastBall] = useState<PlinkoBall | null>(null)
  const [lastResult, setLastResult] = useState<DropResult | null>(null)
  const [sessionNet, setSessionNet] = useState(0)
  const [rewards, setRewards] = useState<number[]>(savedBoard.rewards)
  const [landedCount, setLandedCount] = useState(savedBoard.landed)
  const [shuffleCount, setShuffleCount] = useState(savedBoard.shuffles)
  const [feedback, setFeedback] = useState('')
  const boardRef = useRef<HTMLDivElement>(null)
  const launcherElementRef = useRef<HTMLDivElement>(null)
  const launcherXRef = useRef(initialLauncherX)
  const launcherTargetRef = useRef(initialLauncherX)
  const heldLauncherKeys = useRef(new Set<string>())
  const ballsRef = useRef<PlinkoBall[]>([])
  const ballElementsRef = useRef(new Map<number, SVGGElement>())
  const balanceRef = useRef(balance)
  const rewardsRef = useRef<number[]>(savedBoard.rewards)
  const landedRef = useRef(savedBoard.landed)
  const onBetRef = useRef(onBet)
  const onPayoutRef = useRef(onPayout)
  const nextId = useRef(0)
  const drag = useRef<{ pointerId: number; x: number; originX: number } | null>(null)
  const [animateDrops, setAnimateDrops] = useState(true)

  useEffect(() => {
    balanceRef.current = balance
    onBetRef.current = onBet
    onPayoutRef.current = onPayout
  }, [balance, onBet, onPayout])

  const moveLauncher = useCallback((x: number) => {
    launcherTargetRef.current = Math.max(boardLeft + ballRadius, Math.min(boardRight - ballRadius, x))
  }, [])

  const settleBall = useCallback((ball: PlinkoBall, pocket: number) => {
    // The skull takes the chip's value from the player's cash, never more than they have.
    const payout = Math.max(pocketPayout(ball.wager, pocket, rewardsRef.current), -balanceRef.current)
    if (payout !== 0) {
      balanceRef.current += payout
      onPayoutRef.current(payout)
      setSessionNet((total) => total + payout)
    }
    setLastResult({ pocket, payout, wager: ball.wager })
    setLastBall({ ...ball })
    landedRef.current = (landedRef.current + 1) % shuffleInterval
    setLandedCount(landedRef.current)
    savedBoard.landed = landedRef.current
    if (landedRef.current === 0) {
      rewardsRef.current = shuffleRewards(rewardsRef.current)
      setRewards(rewardsRef.current)
      savedBoard.rewards = rewardsRef.current
      savedBoard.shuffles += 1
      setShuffleCount((count) => count + 1)
    }
  }, [])

  const dropChip = useCallback(() => {
    if (balanceRef.current < wager) {
      setFeedback('Not enough cash for that chip.')
      return
    }
    const ball: PlinkoBall = {
      id: nextId.current++,
      x: launcherXRef.current,
      y: launcherY + ballRadius,
      vx: (Math.random() - 0.5) * 55,
      vy: 0,
      wager,
    }
    balanceRef.current -= wager
    onBetRef.current(wager)
    setSessionNet((total) => total - wager)
    setFeedback('')
    setLastBall(null)
    if (!animateDrops) {
      let pocket: number | null = null
      for (let step = 0; step < 12_000 && pocket === null; step++) {
        pocket = advanceBall(ball, physicsStep)
      }
      if (pocket === null) {
        balanceRef.current += wager
        onPayoutRef.current(wager)
        setSessionNet((total) => total + wager)
        setFeedback('The chip could not reach a pocket. Your wager was refunded.')
        return
      }
      settleBall(ball, pocket)
      return
    }
    ballsRef.current.push(ball)
    setBalls(ballsRef.current.map((item) => ({ ...item })))
  }, [animateDrops, settleBall, wager])

  useEffect(() => {
    let frame = 0
    let lastTime: number | null = null
    let accumulated = 0
    function animate(time: number) {
      if (lastTime !== null) {
        const elapsed = Math.min((time - lastTime) / 1_000, 0.05)
        const keys = heldLauncherKeys.current
        const direction = Number(keys.has('ArrowRight') || keys.has('w') || keys.has('d'))
          - Number(keys.has('ArrowLeft') || keys.has('a'))
        if (direction && !drag.current) {
          moveLauncher(launcherTargetRef.current + direction * launcherSpeed * elapsed)
        }
        const distance = launcherTargetRef.current - launcherXRef.current
        if (distance !== 0) {
          launcherXRef.current = Math.abs(distance) < 0.05
            ? launcherTargetRef.current
            : launcherXRef.current + distance * (1 - Math.exp(-18 * elapsed))
          if (launcherElementRef.current) {
            launcherElementRef.current.style.left = `${launcherXRef.current / boardWidth * 100}%`
          }
        }
      }
      if (lastTime !== null && ballsRef.current.length) {
        accumulated += Math.min((time - lastTime) / 1_000, 0.05)
        let settled = false
        while (accumulated >= physicsStep) {
          ballsRef.current = ballsRef.current.filter((ball) => {
            const pocket = advanceBall(ball, physicsStep)
            if (pocket === null) return true
            settleBall(ball, pocket)
            settled = true
            return false
          })
          accumulated -= physicsStep
        }
        for (const ball of ballsRef.current) {
          ballElementsRef.current.get(ball.id)?.setAttribute('transform', `translate(${ball.x} ${ball.y})`)
        }
        if (settled) setBalls(ballsRef.current.map((ball) => ({ ...ball })))
      } else {
        accumulated = 0
      }
      lastTime = time
      frame = window.requestAnimationFrame(animate)
    }
    frame = window.requestAnimationFrame(animate)
    return () => window.cancelAnimationFrame(frame)
  }, [moveLauncher, settleBall])

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const target = event.target
      if (target instanceof HTMLElement && (
        target.isContentEditable || target.closest('input, textarea, select')
      )) return
      if (event.code === 'Space') {
        if (target instanceof HTMLElement && target.closest('button, summary')) return
        event.preventDefault()
        if (!event.repeat) dropChip()
        return
      }
      const key = event.key.length === 1 ? event.key.toLowerCase() : event.key
      const direction = launcherKeys[key]
      if (!direction) return
      event.preventDefault()
      if (!heldLauncherKeys.current.has(key)) {
        heldLauncherKeys.current.add(key)
        moveLauncher(launcherTargetRef.current + direction * 10)
      }
    }
    function onKeyUp(event: KeyboardEvent) {
      heldLauncherKeys.current.delete(event.key.length === 1 ? event.key.toLowerCase() : event.key)
    }
    function onBlur() {
      heldLauncherKeys.current.clear()
    }
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    window.addEventListener('blur', onBlur)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      window.removeEventListener('blur', onBlur)
    }
  }, [dropChip, moveLauncher])

  function startDragging(event: PointerEvent<HTMLDivElement>) {
    if (event.target instanceof Element && event.target.closest('button')) return
    event.preventDefault()
    event.currentTarget.setPointerCapture(event.pointerId)
    moveLauncher(launcherXRef.current)
    drag.current = {
      pointerId: event.pointerId, x: event.clientX, originX: launcherXRef.current,
    }
  }

  function dragLauncher(event: PointerEvent<HTMLDivElement>) {
    if (!drag.current || drag.current.pointerId !== event.pointerId || !boardRef.current) return
    const bounds = boardRef.current.getBoundingClientRect()
    moveLauncher(drag.current.originX + (event.clientX - drag.current.x) * boardWidth / bounds.width)
  }

  function stopDragging(event: PointerEvent<HTMLDivElement>) {
    if (drag.current?.pointerId === event.pointerId) drag.current = null
  }

  const notEnoughCash = balance < wager
  const chipsLeft = Math.max(0, shuffleInterval - landedCount - balls.length)
  return (
    <div className="roulette-site plinko-site">
      <button className="casino-close" type="button" aria-label="Return to Casino" disabled={balls.length > 0} onClick={onBackToLobby}>×</button>
      <main className="roulette-page plinko-page">
        <header className="roulette-heading">
          <div aria-hidden="true" />
          <div><p className="section-kicker">DROP YOUR CHIP</p><h1>Plinko</h1></div>
          <div className={`roulette-total${lastResult ? lastResult.payout > lastResult.wager ? ' positive' : lastResult.payout < lastResult.wager ? ' negative' : ' even' : ''}`}>
            <span>TOTAL CASH</span>
            <strong>{currency(balance)}</strong>
            {lastResult && <small>{lastResult.payout === lastResult.wager ? 'Broke even last drop' : `${lastResult.payout > lastResult.wager ? '+' : '−'}${currency(Math.abs(lastResult.payout - lastResult.wager))} last drop`}</small>}
          </div>
        </header>
        <div className="roulette-game plinko-game">
          <div className="plinko-board" ref={boardRef} tabIndex={-1}>
            <svg viewBox={`0 0 ${boardWidth} ${boardHeight}`} role="img" aria-label="Plinko board with twelve payout pockets">
              <defs>
                <linearGradient id="plinko-felt" x1="0" x2="1" y1="0" y2="1">
                  <stop stopColor="#155d3a" />
                  <stop offset="1" stopColor="#092d1d" />
                </linearGradient>
              </defs>
              <rect x="4" y="4" width={boardWidth - 8} height={boardHeight - 8} rx="12" className="plinko-board-frame" />
              <rect x={boardLeft} y="35" width={boardRight - boardLeft} height={pocketBottom - 35} rx="3" className="plinko-board-felt" />
              <path d={`M ${boardLeft} 80 H ${boardRight}`} className="plinko-launch-rail" />
              <path d={`M ${boardLeft} 135 H ${boardRight}`} className="plinko-launch-line" />
              {pegs.map((peg) => <circle key={`${peg.x}-${peg.y}`} cx={peg.x} cy={peg.y} r={pegRadius} className="plinko-peg" />)}
              {rewards.map((reward, index) => {
                const payout = pocketPayout(wager, index, rewards)
                return (
                  <g key={`${shuffleCount}-${index}`} className={`plinko-pocket${reward > 0 ? ' winning' : reward < 0 ? ' skull' : ''}${shuffleCount ? ' shuffled' : ''}${lastResult?.pocket === index && lastResult.wager === wager ? ' last' : ''}`}>
                    <title>{`Pocket ${index + 1}: ${reward < 0 ? `Skull, lose ${currency(-payout)}` : currency(payout)}`}</title>
                    <rect x={boardLeft + index * pocketWidth} y={pocketTop} width={pocketWidth} height={pocketBottom - pocketTop} />
                    <text x={boardLeft + (index + 0.5) * pocketWidth} y={pocketTop + 43}>{reward < 0 ? '☠' : pocketLabel(payout)}</text>
                  </g>
                )
              })}
              {[...(lastBall ? [lastBall] : []), ...balls].map((ball) => (
                <g
                  key={ball.id}
                  ref={(element) => {
                    if (element) ballElementsRef.current.set(ball.id, element)
                    else ballElementsRef.current.delete(ball.id)
                  }}
                  className={`plinko-ball roulette-chip-value-${ball.wager}`}
                  transform={`translate(${ball.x} ${ball.y})`}
                >
                  <circle r={ballRadius} className="plinko-ball-edge" />
                  <circle r={ballRadius - 4} className="plinko-ball-face" />
                  <text y="1">{pocketLabel(ball.wager)}</text>
                </g>
              ))}
            </svg>
            <div
              ref={launcherElementRef}
              className="plinko-launcher"
              role="group"
              aria-label="Move the launcher left or right with arrow keys, A and W, or drag"
              tabIndex={0}
              style={{ left: `${initialLauncherX / boardWidth * 100}%`, top: `${launcherY / boardHeight * 100}%` }}
              onPointerDown={startDragging}
              onPointerMove={dragLauncher}
              onPointerUp={stopDragging}
              onPointerCancel={stopDragging}
              onLostPointerCapture={stopDragging}
            >
              <span className="plinko-launcher-grip" aria-hidden="true"><i /><i /><i /></span>
              <div className="plinko-launcher-panel">
                <span className="plinko-launcher-light" aria-hidden="true" />
                <button type="button" className="plinko-launcher-drop" aria-label="Drop chip from launcher" disabled={notEnoughCash} onClick={dropChip}>▼</button>
                <span className="plinko-launcher-light" aria-hidden="true" />
              </div>
            </div>
          </div>
          <aside className="plinko-controls" aria-label="Plinko controls">
            <p className="plinko-caption">THE HOUSE OF CHANCE</p>
            <h2>Make your move</h2>
            <p className="plinko-instructions">Drag left or right, or use ← / →. A moves left; W or D moves right.</p>
            <div className="plinko-wager">
              <span>{balls.length > 0 ? 'CHIP LOCKED WHILE IN PLAY' : 'CHOOSE YOUR CHIP'}</span>
              <CasinoChipTray values={chipValues} selected={wager} locked={balls.length > 0} onSelect={(value) => {
                setWager(value)
                boardRef.current?.focus({ preventScroll: true })
              }} />
            </div>
            <div className="plinko-boost">
              <span>REWARD MULTIPLIER</span>
              <strong>{wager}×</strong>
            </div>
            <div className="plinko-shuffle" role="status" aria-label={`${chipsLeft} chips left to deploy before the pocket values change. The change happens when the ${shuffleInterval}th chip lands.`}>
              <span>DROPS LEFT BEFORE SHUFFLE</span>
              <strong>{chipsLeft} <small>chip{chipsLeft === 1 ? '' : 's'} left</small></strong>
              <em>Shuffle triggers on landed chips, not drops</em>
              <i aria-hidden="true"><b style={{ width: `${((shuffleInterval - chipsLeft) / shuffleInterval) * 100}%` }} /></i>
            </div>
            <button className="roulette-spin-button plinko-drop" type="button" disabled={notEnoughCash} onClick={dropChip}>DROP CHIP</button>
            <div className="plinko-shortcuts">
              <p className="plinko-space">Press <kbd>SPACE</kbd> to drop</p>
              <label className="plinko-motion" title="Turn off to show chips at their destination without animation">
                <input type="checkbox" aria-label="Animate falling chips" checked={animateDrops} disabled={balls.length > 0} onChange={(event) => setAnimateDrops(event.target.checked)} />
                Animate chips
              </label>
            </div>
            <div className="plinko-result" role="status" aria-live="polite">
              {feedback || (lastResult ? `${lastResult.payout < 0 ? `Skull! Lost ${currency(-lastResult.payout)} extra` : `Last chip paid ${currency(lastResult.payout)}`} on ${currency(lastResult.wager)}.${notEnoughCash ? ' Not enough cash for that chip.' : ''}` : notEnoughCash ? 'Not enough cash for that chip.' : '5 pockets pay $0 and two are skulls. Good luck.')}
            </div>
            <div className={`plinko-session${sessionNet > 0 ? ' positive' : sessionNet < 0 ? ' negative' : ''}`}>
              <span>SESSION TOTAL{balls.length > 0 && <small> · INCLUDES LIVE BETS</small>}</span>
              <strong>{sessionNet < 0 ? '−' : '+'}{currency(Math.abs(sessionNet))}</strong>
            </div>
          </aside>
        </div>
      </main>
    </div>
  )
}
