import { useEffect, useRef, useState } from 'react'
import revolverImage from './assets/revolver.png'
import {
  canUseCard,
  cardsNeeded,
  countOf,
  cpuChooseCard,
  cpuChooseDiscard,
  cpuChooseTarget,
  discardCards,
  fireShot,
  newGame,
  swatCardInfo,
  swatChambers,
  swatHandSize,
  swatMaxHearts,
  swatMinBullets,
  playCard,
  type SwatCardType,
  type SwatGame,
  type SwatShotResult,
  type SwatSide,
} from './swatGame'

const heartPath = 'M0 8 C-14 -2 -12 -12 -6 -12 C-3 -12 0 -9 0 -7 C0 -9 3 -12 6 -12 C12 -12 14 -2 0 8Z'

const wait = (ms: number) => new Promise<void>((resolve) => window.setTimeout(resolve, ms))

function CardArt({ type, x, y, size }: { type: SwatCardType; x?: number; y?: number; size?: number }) {
  return (
    <svg className="swat-card-art" viewBox="0 0 64 64" aria-hidden="true" x={x} y={y} width={size} height={size}>
      {type === 'bullet' && (
        <>
          <rect x="24" y="26" width="14" height="24" fill="#c8913a" stroke="#6b4a16" strokeWidth="1.5" />
          <path d="M24 26 Q24 10 31 6 Q38 10 38 26Z" fill="#b0662a" stroke="#6b4a16" strokeWidth="1.5" />
          <rect x="23" y="50" width="16" height="4" fill="#8a6420" />
          <path d="M49 9v14M42 16h14" stroke="#7bd88f" strokeWidth="4" strokeLinecap="round" />
        </>
      )}
      {type === 'half' && (
        <>
          <g transform="translate(-2 -3)">
            <path d="M24 28 Q24 10 31 6 Q38 10 38 24Z" fill="#b0662a" stroke="#6b4a16" strokeWidth="1.5" />
          </g>
          <g transform="translate(2 3)">
            <path d="M24 28 L38 24 V50 H24Z" fill="#c8913a" stroke="#6b4a16" strokeWidth="1.5" />
            <rect x="23" y="50" width="16" height="4" fill="#8a6420" />
          </g>
          <path d="M43 16h14" stroke="#ff6b5e" strokeWidth="4" strokeLinecap="round" />
        </>
      )}
      {type === 'shield' && (
        <>
          <path d="M32 6 L53 13 V30 C53 44 43 54 32 58 C21 54 11 44 11 30 V13Z" fill="#4a78c8" stroke="#1d3566" strokeWidth="2.5" />
          <path d="M32 12 L47 17 V30 C47 40 40 48 32 52Z" fill="#6f9be0" />
          <path d="M32 6 V58" stroke="#1d3566" strokeWidth="1.5" />
        </>
      )}
      {type === 'heavy' && (
        <>
          <path d="M32 6 L53 13 V30 C53 44 43 54 32 58 C21 54 11 44 11 30 V13Z" fill="#4a78c8" stroke="#1d3566" strokeWidth="2.5" />
          <path d="M30 8 L26 24 L36 32 L28 56" fill="none" stroke="#0d1530" strokeWidth="2" />
          <rect x="34" y="28" width="22" height="10" fill="#c8913a" stroke="#6b4a16" strokeWidth="1.5" />
          <path d="M34 28 Q20 28 14 33 Q20 38 34 38Z" fill="#b0662a" stroke="#6b4a16" strokeWidth="1.5" />
        </>
      )}
    </svg>
  )
}

function HeartBox({ x, lives, shield, heavy, label }: { x: number; lives: number; shield: number; heavy: boolean; label: string }) {
  const cx = x + 27
  return (
    <g aria-label={`${label}: ${lives} hearts`}>
      <rect x={x} y="108" width="54" height="124" rx="8" fill="#120a0c" stroke="#c5a366" strokeWidth="2" />
      {Array.from({ length: swatMaxHearts }, (_, index) => (
        <path
          key={index}
          transform={`translate(${cx} ${128 + index * 28}) scale(1.45 1.15)`}
          d={heartPath}
          fill={index < lives ? '#d6283a' : '#2a1a1d'}
          stroke={index < lives ? '#6b0f1a' : '#4a2a2e'}
          strokeWidth="1.2"
        />
      ))}
      {(shield > 0 || heavy) && (
        <text className="swat-effects" x={cx} y="98" textAnchor="middle">
          {shield > 0 ? `🛡${shield}` : ''}
          {heavy ? ' 💥' : ''}
        </text>
      )}
    </g>
  )
}

function describeShot(result: SwatShotResult) {
  const { shooter, target, hit, blocked, damage, bulletAdded } = result
  const who = shooter === 'p' ? 'You' : 'Opponent'
  const at = target === shooter ? (shooter === 'p' ? 'yourself' : 'themselves') : shooter === 'p' ? 'the opponent' : 'you'
  const victim = target === 'p' ? 'You' : 'Opponent'
  if (!hit) return `${who} shot ${at}: MISS. ${target === shooter ? 'Shoots again.' : bulletAdded ? 'Turn passes, a bullet is added.' : 'Turn passes.'}`
  if (blocked) return `${who} shot ${at}: HIT, but the shield took it.`
  return `${who} shot ${at}: HIT! ${victim} lost ${damage} heart${damage === 1 ? '' : 's'}.`
}

export function SwatMatch({ price, risk, difficulty, currentRisk, onLeave, onFinish, paused, waitForLeaveDecision }: {
  price: number
  risk: number
  difficulty: number
  currentRisk: number
  onLeave: () => void
  onFinish: (winner: SwatSide) => void
  paused: boolean
  waitForLeaveDecision: () => Promise<boolean>
}) {
  const [game, setGame] = useState<SwatGame>(newGame)
  const [aim, setAim] = useState<SwatSide | null>(null)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('Pick a target, then Shoot.')
  const [flash, setFlash] = useState<'hit' | 'miss' | null>(null)
  const [riskIncrease, setRiskIncrease] = useState(0)
  const [handOpen, setHandOpen] = useState(false)
  const [selected, setSelected] = useState<number[]>([])
  const [cylinderSlots, setCylinderSlots] = useState<number[] | null>(null)

  const gameRef = useRef(game)
  const aliveRef = useRef(true)
  const gunRef = useRef<SVGGElement>(null)
  const gunAngleRef = useRef(0)
  const gunFrameRef = useRef(0)
  const flashTimerRef = useRef(0)

  useEffect(() => {
    aliveRef.current = true
    return () => {
      aliveRef.current = false
      cancelAnimationFrame(gunFrameRef.current)
      window.clearTimeout(flashTimerRef.current)
    }
  }, [])

  const commit = (next: SwatGame) => {
    gameRef.current = next
    setGame(next)
  }

  const rotateGun = (target: number) => {
    cancelAnimationFrame(gunFrameRef.current)
    const from = gunAngleRef.current
    const start = performance.now()
    const duration = 450
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / duration)
      const eased = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2
      gunAngleRef.current = from + (target - from) * eased
      gunRef.current?.setAttribute('transform', `rotate(${gunAngleRef.current})`)
      if (t < 1) gunFrameRef.current = requestAnimationFrame(step)
    }
    gunFrameRef.current = requestAnimationFrame(step)
  }

  // The gun points up at the opponent ("You") and down at the player ("Me").
  const aimAt = (side: SwatSide) => {
    setAim(side)
    rotateGun(side === 'c' ? 90 : -90)
  }

  const shoot = (shooter: SwatSide, target: SwatSide) => {
    if (gameRef.current.winner) return
    const result = fireShot(gameRef.current, shooter, target)
    commit(result.game)
    if (result.game.winner) {
      setRiskIncrease(Math.min(risk, Math.max(0, 100 - currentRisk)))
      onFinish(result.game.winner)
    }
    setMessage(describeShot(result))
    setHandOpen(false)
    setCylinderSlots(null)
    setFlash(result.hit ? 'hit' : 'miss')
    window.clearTimeout(flashTimerRef.current)
    flashTimerRef.current = window.setTimeout(() => setFlash(null), 2000)
  }

  const waitForAction = async (ms: number) => {
    await wait(ms)
    return await waitForLeaveDecision() && aliveRef.current
  }

  const cpuTurn = async () => {
    setMessage("Opponent's turn…")
    if (!await waitForAction(1650)) return
    for (let uses = 0; uses < 2 && aliveRef.current; uses += 1) {
      const type = cpuChooseCard(gameRef.current, difficulty)
      if (!type) break
      setMessage(`Opponent uses ${swatCardInfo[type].title}.`)
      commit(playCard(gameRef.current, 'c', type))
      if (!await waitForAction(1850)) return
    }
    if (!aliveRef.current) return
    const discards = cpuChooseDiscard(gameRef.current, difficulty)
    if (discards.length > 0) {
      setMessage(`Opponent discards ${discards.length} card${discards.length === 1 ? '' : 's'}.`)
      commit(discardCards(gameRef.current, 'c', discards))
      if (!await waitForAction(1750)) return
    }
    if (!aliveRef.current) return
    const target = cpuChooseTarget(gameRef.current, difficulty)
    aimAt(target)
    setMessage(target === 'p' ? 'Opponent aims at you…' : 'Opponent aims at themselves…')
    if (!await waitForAction(1850)) return
    setMessage('Opponent pulls the trigger…')
    if (!await waitForAction(1550)) return
    shoot('c', target)
  }

  const afterShot = async () => {
    if (!await waitForAction(1500)) return
    while (aliveRef.current) {
      const current = gameRef.current
      if (current.winner) {
        setBusy(false)
        return
      }
      if (current.turn === 'p') {
        setBusy(false)
        return
      }
      await cpuTurn()
      if (!await waitForAction(2250)) return
    }
  }

  const canAct = game.turn === 'p' && !busy && !paused && game.winner === null

  const playerShoot = () => {
    if (!canAct) return
    if (!aim) {
      setMessage('Choose a target first: You or Me.')
      return
    }
    setBusy(true)
    setSelected([])
    setHandOpen(false)
    shoot('p', aim)
    void afterShot()
  }

  const selectedType = selected.length > 0 && selected.every((index) => game.hands.p[index] === game.hands.p[selected[0]])
    ? game.hands.p[selected[0]]
    : null
  const canUse = canAct && selectedType !== null && selected.length >= cardsNeeded

  const useSelected = () => {
    if (!canUse || selectedType === null) return
    if (!canUseCard(gameRef.current, 'p', selectedType)) {
      const reasons: Record<SwatCardType, string> = {
        bullet: 'All 6 chambers are already loaded.',
        half: `The minimum is ${swatMinBullets} bullet.`,
        shield: 'You already have a shield.',
        heavy: 'Heavy Hitter is already loaded.',
      }
      setMessage(`Can't use that now: ${reasons[selectedType]}`)
      return
    }
    commit(playCard(gameRef.current, 'p', selectedType))
    setMessage(`You use ${swatCardInfo[selectedType].title}.`)
    setSelected([])
  }

  const discardSelected = () => {
    if (!canAct || selected.length === 0) return
    commit(discardCards(gameRef.current, 'p', selected))
    setMessage(`You discard ${selected.length} card${selected.length === 1 ? '' : 's'}.`)
    setSelected([])
  }

  const toggleCard = (index: number) => {
    if (!canAct) return
    setSelected((current) => (current.includes(index) ? current.filter((value) => value !== index) : [...current, index]))
  }

  const openCylinder = () => {
    const slots = [0, 1, 2, 3, 4, 5].sort(() => Math.random() - 0.5).slice(0, gameRef.current.bullets)
    setCylinderSlots(slots)
  }

  const handSlots = Array.from({ length: swatHandSize }, (_, index) => game.hands.p[index] ?? null)
  const opponentCards = game.hands.c.length
  const playerStart = -((game.hands.p.length * 36 - 6) / 2)
  const opponentStart = -((opponentCards * 36 - 6) / 2)

  return (
    <>
      <div className="repayment-backdrop swat-match-backdrop" inert={paused}>
        <section className="repayment-dialog swat-match-dialog" role="dialog" aria-modal="true" aria-label="SWAT Roulette match">
          <button className="repayment-close" type="button" aria-label="Leave table" onClick={onLeave}>×</button>
          <p className="card-kicker">SWAT ROULETTE</p>
          <h3 className="swat-round">ROUND {game.round}</h3>
          <p className="swat-turn">
            {game.winner ? (game.winner === 'p' ? 'You win!' : 'You lose.') : game.turn === 'p' ? 'Your turn' : "Opponent's turn"}
          </p>
          <p className="swat-status" aria-live="polite">{message}</p>
          <div className="swat-board">
            <svg viewBox="0 0 640 340" role="img" aria-label="Table">
              <defs>
                <pattern id="swat-floor-match" width="40" height="40" patternUnits="userSpaceOnUse">
                  <rect width="40" height="40" fill="#120a0c" />
                  <path d="M20 2 38 20 20 38 2 20Z" fill="none" stroke="#3a1219" strokeWidth="1.4" />
                  <path d="M20 11 29 20 20 29 11 20Z" fill="#2a0e14" stroke="#4a1a22" strokeWidth="1" />
                  <circle cx="20" cy="20" r="1.8" fill="#6b3a2a" />
                </pattern>
                <radialGradient id="swat-floor-match-shade" cx="50%" cy="50%" r="72%">
                  <stop offset="55%" stopColor="#000" stopOpacity="0" />
                  <stop offset="100%" stopColor="#000" stopOpacity=".7" />
                </radialGradient>
                <filter id="swat-felt-match" x="0" y="0" width="100%" height="100%">
                  <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="3" seed="4" result="noise" />
                  <feColorMatrix in="noise" type="matrix" values="0 0 0 0 0.1  0 0 0 0 0.03  0 0 0 0 0.18  0.38 0 0 0 -0.09" result="fibers" />
                  <feComposite in="fibers" in2="SourceAlpha" operator="in" result="felt" />
                  <feMerge><feMergeNode in="SourceGraphic" /><feMergeNode in="felt" /></feMerge>
                </filter>
              </defs>
              <rect width="640" height="340" rx="8" fill="url(#swat-floor-match)" />
              <rect width="640" height="340" rx="8" fill="url(#swat-floor-match-shade)" />
              <rect x="6" y="6" width="628" height="328" rx="5" fill="none" stroke="#7a5a2c" strokeWidth="1.5" />
              <rect x="11" y="11" width="618" height="318" rx="3" fill="none" stroke="#5a1a22" strokeWidth="3" />
              <HeartBox x={21} lives={game.lives.c} shield={game.shield.c} heavy={game.heavy} label="Opponent" />
              <HeartBox x={565} lives={game.lives.p} shield={game.shield.p} heavy={game.heavy} label="You" />
              <g
                className={`swat-match-button${canAct && aim ? '' : ' disabled'}`}
                role="button"
                tabIndex={0}
                aria-label="Shoot"
                aria-disabled={!canAct || !aim}
                onClick={playerShoot}
                onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') playerShoot() }}
              >
                <rect x="565" y="240" width="54" height="80" rx="8" fill="#120a0c" fillOpacity="0.55" />
                <rect x="585" y="260" width="14" height="24" fill="#c8913a" stroke="#6b4a16" strokeWidth="1" />
                <path d="M585 260 Q585 244 592 240 Q599 244 599 260Z" fill="#b0662a" stroke="#6b4a16" strokeWidth="1" />
                <rect x="584" y="284" width="16" height="3" fill="#8a6420" />
                <text className="swat-match-button-label" x="592" y="306" textAnchor="middle">Shoot</text>
              </g>
              <g transform="translate(320 170)">
                <rect x="-230" y="-130" width="460" height="260" rx="22" fill="#3f1c60" filter="url(#swat-felt-match)" stroke="#c5a366" strokeWidth="4" />
                <rect x="-210" y="-110" width="420" height="220" rx="14" fill="none" stroke="#1f0d33" strokeWidth="2" />
                {Array.from({ length: opponentCards }, (_, index) => (
                  <g key={index}>
                    <rect x={opponentStart + index * 36} y="-115" width="30" height="42" rx="3" fill="#7a1d2b" stroke="#e8dcc0" strokeWidth="1.5" />
                    <rect x={opponentStart + index * 36 + 3} y="-112" width="24" height="36" rx="2" fill="none" stroke="#c5a366" strokeWidth="1" />
                  </g>
                ))}
                <g
                  className="swat-hand-row"
                  role="button"
                  tabIndex={0}
                  aria-label="Open your hand"
                  onClick={() => setHandOpen(true)}
                  onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') setHandOpen(true) }}
                >
                  {game.hands.p.map((type, index) => (
                    <g key={index}>
                      <rect x={playerStart + index * 36} y="73" width="30" height="42" rx="3" fill="#2a1318" stroke={countOf(game.hands.p, type) >= cardsNeeded ? '#d49a62' : '#e8dcc0'} strokeWidth="1.5" />
                      <CardArt type={type} x={playerStart + index * 36 + 2} y={78} size={26} />
                    </g>
                  ))}
                </g>
                {[-208, 172].map((x) => [0, 1, 2].map((i) => (
                  <g key={`${x}-${i}`}>
                    <rect x={x + i * 2} y={-25 - i * 2} width="36" height="50" rx="3" fill="#7a1d2b" stroke="#e8dcc0" strokeWidth="1.5" />
                    <rect x={x + i * 2 + 3} y={-22 - i * 2} width="30" height="44" rx="2" fill="none" stroke="#c5a366" strokeWidth="1" />
                  </g>
                )))}
                <g
                  className={`swat-match-button${aim === 'c' ? ' active' : ''}${canAct ? '' : ' disabled'}`}
                  role="button"
                  tabIndex={0}
                  aria-label="You"
                  onClick={() => { if (canAct) aimAt('c') }}
                  onKeyDown={(event) => { if ((event.key === 'Enter' || event.key === ' ') && canAct) aimAt('c') }}
                >
                  <rect x="-135" y="-13" width="54" height="26" rx="6" fill="#120a0c" stroke="#c5a366" strokeWidth="2" />
                  <text className="swat-match-button-label" x="-108" y="5" textAnchor="middle">You</text>
                </g>
                <g
                  className={`swat-match-button${aim === 'p' ? ' active' : ''}${canAct ? '' : ' disabled'}`}
                  role="button"
                  tabIndex={0}
                  aria-label="Me"
                  onClick={() => { if (canAct) aimAt('p') }}
                  onKeyDown={(event) => { if ((event.key === 'Enter' || event.key === ' ') && canAct) aimAt('p') }}
                >
                  <rect x="81" y="-13" width="54" height="26" rx="6" fill="#120a0c" stroke="#c5a366" strokeWidth="2" />
                  <text className="swat-match-button-label" x="108" y="5" textAnchor="middle">Me</text>
                </g>
                {game.shield.p > 0 && (
                  <line className="swat-shield-line" x1={playerStart - 4} x2={-playerStart + 4} y1="67" y2="67" />
                )}
                {game.shield.c > 0 && (
                  <line className="swat-shield-line" x1={opponentStart - 4} x2={-opponentStart + 4} y1="-67" y2="-67" />
                )}
                <g
                  className="swat-revolver"
                  role="button"
                  tabIndex={0}
                  aria-label="Open the revolver cylinder"
                  onClick={openCylinder}
                  onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') openCylinder() }}
                >
                  <g ref={gunRef} transform="rotate(0)">
                    <image href={revolverImage} x="-45" y="-45" width="90" height="90" />
                  </g>
                </g>
                <g transform="translate(230 -130)">
                  <rect x="-40" y="-12" width="80" height="24" rx="5" fill="#120a0c" stroke="#c5a366" strokeWidth="1.5" />
                  <text className="swat-match-badge swat-match-price" x="0" y="5" textAnchor="middle">${price.toLocaleString('en-US')}</text>
                </g>
                <g transform="translate(-230 130)">
                  <rect x="-40" y="-12" width="80" height="24" rx="5" fill="#120a0c" stroke="#c5a366" strokeWidth="1.5" />
                  <text className="swat-match-badge swat-match-risk" x="0" y="4" textAnchor="middle">+{risk}% risk</text>
                </g>
              </g>
            </svg>
            {game.winner && (
              <div className="swat-gameover">
                <strong>{game.winner === 'p' ? 'YOU WIN' : "SWAT'S BEEN CALLED ON YOU"}</strong>
                <p>{game.winner === 'p'
                  ? `$${price.toLocaleString('en-US')} is being transferred to your account.`
                  : `Risk has increased by +${riskIncrease}%.`}</p>
                <button type="button" onClick={onLeave}>Continue</button>
              </div>
            )}
            {flash && (
              <div className={`swat-flash-text ${flash}`} role="status">
                {flash === 'hit' ? 'HIT' : 'MISS'}
              </div>
            )}
          </div>
        </section>
      </div>
      {handOpen && (
        <div className="repayment-backdrop swat-match-backdrop swat-hand-backdrop" inert={paused} onClick={() => setHandOpen(false)}>
          <div className="swat-hand-popup" onClick={(event) => event.stopPropagation()}>
            <p className="swat-status">{message}</p>
            <div className="swat-hand" role="group" aria-label="Your hand">
              {handSlots.map((type, index) => type === null ? (
                <div key={index} className="swat-card empty" />
              ) : (
                <button
                  key={index}
                  type="button"
                  className={`swat-card${selected.includes(index) ? ' selected' : ''}${countOf(game.hands.p, type) >= cardsNeeded ? ' ready' : ''}`}
                  disabled={!canAct}
                  onClick={() => toggleCard(index)}
                >
                  <CardArt type={type} />
                  <strong>{swatCardInfo[type].title}</strong>
                  <span>{swatCardInfo[type].description}</span>
                </button>
              ))}
            </div>
            <div className="swat-hand-actions">
              <button type="button" disabled={!canUse} onClick={useSelected}>Use Pair</button>
              <button type="button" disabled={!canAct || selected.length === 0} onClick={discardSelected}>Discard</button>
            </div>
          </div>
        </div>
      )}
      {cylinderSlots !== null && (
        <div className="repayment-backdrop swat-match-backdrop swat-cylinder-backdrop" inert={paused} onClick={() => setCylinderSlots(null)}>
          <section className="repayment-dialog swat-cylinder-dialog" role="dialog" aria-modal="true" aria-label="Revolver cylinder">
            <p className="card-kicker">REVOLVER CYLINDER</p>
            <p className="swat-cylinder-min">Minimum: {swatMinBullets} bullet</p>
            <svg viewBox="-130 -130 260 260" role="img" aria-label={`Revolver cylinder with ${cylinderSlots.length} bullets in ${swatChambers} chambers`}>
              <circle r="118" fill="#3b3b3f" stroke="#111" strokeWidth="5" />
              <circle r="106" fill="none" stroke="#6a6a70" strokeWidth="2" />
              {Array.from({ length: swatChambers }, (_, chamber) => {
                const angle = (chamber * Math.PI) / 3 - Math.PI / 2
                const cx = 70 * Math.cos(angle)
                const cy = 70 * Math.sin(angle)
                return (
                  <g key={chamber}>
                    <circle cx={cx} cy={cy} r="30" fill="#0d0d0f" stroke="#7a7a80" strokeWidth="3" />
                    {cylinderSlots.includes(chamber) && (
                      <>
                        <circle cx={cx} cy={cy} r="23" fill={game.heavy ? '#c4231a' : '#c8913a'} stroke={game.heavy ? '#5a0b07' : '#6b4a16'} strokeWidth="2" />
                        <circle cx={cx} cy={cy} r="9" fill={game.heavy ? '#ff6a55' : '#e9c56b'} stroke={game.heavy ? '#5a0b07' : '#6b4a16'} strokeWidth="2" />
                      </>
                    )}
                  </g>
                )
              })}
              <circle r="14" fill="#55555a" stroke="#111" strokeWidth="3" />
            </svg>
            <p className="swat-cylinder-count">{cylinderSlots.length} bullet{cylinderSlots.length === 1 ? '' : 's'} / {swatChambers} chambers</p>
          </section>
        </div>
      )}
    </>
  )
}
