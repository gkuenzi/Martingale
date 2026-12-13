import { useEffect, useRef, useState } from 'react'
import CasinoChipTray from './CasinoChipTray'
import './CrapsPage.css'

type Side = 'pass' | 'dontPass'
type Spot = Side | 'odds'
type Bet = { side: Side; amount: number; odds: number }
type PlacedChip = { spot: Spot; value: number; locked: boolean }

const chipDragType = 'application/x-martingale-craps-chip'
const spotNames: Record<Spot, string> = { pass: 'Pass Line', dontPass: 'Don’t Pass', odds: 'Odds' }

const pips: Record<number, number[]> = {
  1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8],
}
const oddsRatio: Record<number, number> = { 4: 2, 10: 2, 5: 1.5, 9: 1.5, 6: 1.2, 8: 1.2 }
const rollDuration = 1_000

const money = (n: number) => n.toLocaleString('en-US', { style: 'currency', currency: 'USD' })
const die = () => Math.floor(Math.random() * 6) + 1

function Die({ value, rolling }: { value: number; rolling: boolean }) {
  return (
    <span className={`craps-die${rolling ? ' rolling' : ''}`} aria-hidden="true">
      {Array.from({ length: 9 }, (_, i) => <i key={i} className={pips[value].includes(i) ? 'pip' : ''} />)}
    </span>
  )
}

export default function CrapsPage({
  balance, chipValues, onWager, onBackToLobby,
}: {
  balance: number
  chipValues: number[]
  onWager: (delta: number) => void
  onBackToLobby: (refund: number) => void
}) {
  const [chip, setChip] = useState(chipValues[0])
  const [placed, setPlaced] = useState<PlacedChip[]>([])
  const [point, setPoint] = useState<number | null>(null)
  const [dice, setDice] = useState<[number, number]>([3, 4])
  const [rolling, setRolling] = useState(false)
  const [message, setMessage] = useState('Place chips on the Pass Line or Don’t Pass, then roll.')
  const timers = useRef<{ tick?: number; end?: number }>({})

  useEffect(() => () => {
    window.clearInterval(timers.current.tick)
    window.clearTimeout(timers.current.end)
  }, [])

  const stake: Record<Spot, number> = { pass: 0, dontPass: 0, odds: 0 }
  for (const { spot, value } of placed) stake[spot] += value
  const side: Side | null = stake.pass ? 'pass' : stake.dontPass ? 'dontPass' : null
  const bet: Bet | null = side ? { side, amount: stake[side], odds: stake.odds } : null
  const total = dice[0] + dice[1]
  const staked = stake.pass + stake.dontPass + stake.odds
  const maxOdds = bet && point ? bet.amount * (point === 4 || point === 10 ? 3 : point === 5 || point === 9 ? 4 : 5) : 0
  const hasUnlocked = placed.some((item) => !item.locked)

  function canUse(spot: Spot) {
    if (rolling) return false
    if (spot === 'odds') return point !== null && side === 'pass'
    return point === null && (!side || side === spot)
  }

  function placeChip(spot: Spot, value = chip) {
    if (!chipValues.includes(value)) return
    if (!canUse(spot)) {
      setMessage(spot === 'odds'
        ? 'Odds can only be added behind a Pass Line bet once a point is set.'
        : point !== null ? 'Line bets are locked while the point is on.' : 'You can’t bet both Pass Line and Don’t Pass.')
      return
    }
    if (value > balance) return setMessage('Not enough cash for that chip.')
    if (spot === 'odds' && stake.odds + value > maxOdds) return setMessage(`Odds are capped at ${money(maxOdds)} for point ${point}.`)
    setPlaced((current) => [...current, { spot, value, locked: false }])
    onWager(-value)
  }

  function pickUpChip(spot: Spot) {
    if (rolling) return
    const index = placed.findLastIndex((item) => item.spot === spot && !item.locked)
    if (index < 0) return
    onWager(placed[index].value)
    setPlaced((current) => current.filter((_, position) => position !== index))
  }

  function clearBets() {
    if (rolling || !hasUnlocked) return
    onWager(placed.filter((item) => !item.locked).reduce((sum, item) => sum + item.value, 0))
    setPlaced((current) => current.filter((item) => item.locked))
  }

  function settle(roll: [number, number], current: Bet, currentPoint: number | null) {
    const sum = roll[0] + roll[1]
    const end = () => { setPlaced([]); setPoint(null) }
    const win = (extra = 0) => { onWager(current.amount * 2 + current.odds + extra); end() }
    const lose = end
    const pass = current.side === 'pass'

    if (currentPoint === null) {
      if (sum === 7 || sum === 11) {
        if (pass) { win(); setMessage(`${sum}! Natural — Pass Line wins ${money(current.amount)}.`) }
        else { lose(); setMessage(`${sum} — Don’t Pass loses.`) }
      } else if (sum === 2 || sum === 3 || sum === 12) {
        if (sum === 12 && !pass) { onWager(current.amount); end(); setMessage('12 — Don’t Pass pushes. Bet returned.') }
        else if (pass) { lose(); setMessage(`${sum} — Craps! Pass Line loses.`) }
        else { win(); setMessage(`${sum} — Don’t Pass wins ${money(current.amount)}.`) }
      } else {
        setPoint(sum)
        setMessage(`Point is ${sum}. Roll it again before a 7.`)
      }
    } else if (sum === currentPoint) {
      if (pass) {
        const profit = Math.round(current.odds * oddsRatio[currentPoint] * 100) / 100
        win(current.odds ? profit : 0)
        setMessage(`Point ${sum} made! Pass Line wins ${money(current.amount)}${current.odds ? ` + ${money(profit)} odds` : ''}.`)
      } else { lose(); setMessage(`Point ${sum} made — Don’t Pass loses.`) }
    } else if (sum === 7) {
      if (pass) { lose(); setMessage('Seven out! Pass Line loses.') }
      else { win(); setMessage(`Seven out! Don’t Pass wins ${money(current.amount)}.`) }
    } else {
      setMessage(`Rolled ${sum}. Point is still ${currentPoint}.`)
    }
  }

  function roll() {
    if (rolling || !bet) return
    const final: [number, number] = [die(), die()]
    const current = bet
    const currentPoint = point
    setRolling(true)
    setPlaced((chips) => chips.map((item) => ({ ...item, locked: true })))
    timers.current.tick = window.setInterval(() => setDice([die(), die()]), 80)
    timers.current.end = window.setTimeout(() => {
      window.clearInterval(timers.current.tick)
      setDice(final)
      setRolling(false)
      settle(final, current, currentPoint)
    }, rollDuration)
  }

  return (
    <div className="roulette-site craps-site">
      <button className="casino-close" type="button" aria-label="Return to Casino" disabled={rolling} onClick={() => onBackToLobby(staked)}>×</button>
      <main className="roulette-page craps-page">
        <header className="roulette-heading">
          <div aria-hidden="true" />
          <div><p className="section-kicker">PLACE YOUR BETS</p><h1>Craps</h1></div>
          <div className="roulette-total"><span>TOTAL CASH</span><strong>{money(balance)}</strong></div>
        </header>
        <div className="roulette-game craps-game">
          <section className="craps-table" aria-label="Craps table">
            <div className="craps-points" aria-label={point ? `Point is ${point}` : 'No point set'}>
              {[4, 5, 6, 8, 9, 10].map((n) => (
                <span key={n} className={point === n ? 'on' : ''}>{n}{point === n && <small>POINT</small>}</span>
              ))}
            </div>
            <div className="craps-dice" role="img" aria-label={`Dice show ${dice[0]} and ${dice[1]}, total ${total}`}>
              <Die value={dice[0]} rolling={rolling} />
              <Die value={dice[1]} rolling={rolling} />
            </div>
            <div className="craps-total" aria-hidden="true">{rolling ? '…' : total}</div>
            <p className="craps-message" role="status" aria-live="polite">{rolling ? 'Rolling…' : message}</p>
            <div className="craps-zones" role="group" aria-label="Betting spots">
              {(['pass', 'dontPass', ...(point !== null && side === 'pass' ? ['odds'] : [])] as Spot[]).map((spot) => {
                const last = placed.findLast((item) => item.spot === spot)
                return (
                  <button
                    type="button"
                    key={spot}
                    className={`craps-spot craps-spot-${spot}${stake[spot] ? ' on' : ''}`}
                    aria-label={`${spotNames[spot]}, ${money(stake[spot])} wagered`}
                    aria-disabled={!canUse(spot)}
                    onClick={() => placeChip(spot)}
                    onContextMenu={(event) => {
                      event.preventDefault()
                      pickUpChip(spot)
                    }}
                    onDragOver={(event) => {
                      if (canUse(spot) && event.dataTransfer.types.includes(chipDragType)) {
                        event.preventDefault()
                        event.dataTransfer.dropEffect = 'copy'
                      }
                    }}
                    onDrop={(event) => {
                      if (!event.dataTransfer.types.includes(chipDragType)) return
                      event.preventDefault()
                      placeChip(spot, Number(event.dataTransfer.getData(chipDragType)))
                    }}
                  >
                    <b>{spot === 'odds' ? `ODDS (max ${money(maxOdds)})` : spotNames[spot].toUpperCase()}</b>
                    <span className="craps-spot-ring">
                      {last ? (
                        <span key={stake[spot]} className={`roulette-chip-marker roulette-chip-value-${last.value}`}>
                          <span className="roulette-chip-mark" aria-hidden="true">M</span>
                          <span className="roulette-chip-amount">{stake[spot].toLocaleString('en-US')}</span>
                        </span>
                      ) : null}
                    </span>
                    <small>{spot === 'pass' ? 'Pays 1:1' : spot === 'dontPass' ? 'Pays 1:1 · 12 pushes' : point ? `True odds on ${point}` : ''}</small>
                  </button>
                )
              })}
            </div>
          </section>
          <aside className="craps-side" aria-label="Craps controls">
            <CasinoChipTray
              values={chipValues}
              selected={chip}
              locked={rolling}
              onSelect={setChip}
              onChipDrag={(event, value) => {
                setChip(value)
                event.dataTransfer.setData(chipDragType, String(value))
                event.dataTransfer.effectAllowed = 'copy'
              }}
            />
            <div className="casino-chip-rail-actions">
              <span className="craps-mouse-hint">Right-click a spot to remove a chip</span>
              <button className="roulette-clear-board" type="button" disabled={rolling || !hasUnlocked} onClick={clearBets}>Clear</button>
            </div>
            <p className="craps-wager">Wager on table <strong>{money(staked)}</strong></p>
            <button className="roulette-spin-button" type="button" disabled={rolling || !bet} onClick={roll}>{rolling ? 'ROLLING…' : 'ROLL DICE'}</button>
            <p className="craps-hint">Select a chip, then tap a betting spot or drag the chip onto it. After a point is set you can add Odds behind Pass Line.</p>
            <details className="craps-rules">
              <summary>Rules &amp; payouts</summary>
              <p><b>Come-out:</b> Pass wins on 7 or 11, loses on 2, 3, 12. Don’t Pass wins on 2 or 3, pushes on 12, loses on 7 or 11.</p>
              <p><b>Point:</b> 4, 5, 6, 8, 9, 10 becomes the point. Pass wins if it repeats before a 7; Don’t Pass wins on 7 first. Line bets pay 1:1.</p>
              <p><b>Odds:</b> True odds — 2:1 on 4/10, 3:2 on 5/9, 6:5 on 6/8. Max 3×/4×/5× the line bet.</p>
            </details>
          </aside>
        </div>
      </main>
    </div>
  )
}
