import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type RefObject } from 'react'
import { availableActions, cardLabel, deal, isRed, play, score, type Action, type Bets, type Card, type Round } from './blackjack'
import './BlackjackPage.css'
import CasinoChipTray from './CasinoChipTray'

const emptyBets: Bets = { main: 0, pairs: 0, plusThree: 0 }
type PlacedChip = { spot: keyof Bets; value: number }
const dealInterval = 250
const cardPlaceDuration = 520
const openingDealDuration = dealInterval * 3 + cardPlaceDuration
const resultDuration = 5_000
const chipDragType = 'application/x-martingale-blackjack-chip'
const betOptions = [
  { key: 'pairs', name: 'Perfect Pairs' },
  { key: 'main', name: 'Blackjack' },
  { key: 'plusThree', name: '21+3' },
] as const

const actionDetails = {
  hit: { label: 'Hit', detail: 'Draw a card', mark: '+' },
  stand: { label: 'Stand', detail: 'Keep your hand', mark: '−' },
  double: { label: 'Double down', detail: 'One card · 2× bet', mark: '2×' },
  split: { label: 'Split', detail: 'Play two hands', mark: '↔' },
  insure: { label: 'Take insurance', detail: 'Dealer blackjack', mark: '♦' },
  decline: { label: 'Skip insurance', detail: 'Continue without', mark: '×' },
} as const

function chips(amount: number) {
  return `$${amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

function Cards({
  cards, dealer = false, dealing, hideHole = false, deckRef,
}: {
  cards: Card[]
  dealer?: boolean
  dealing: boolean
  hideHole?: boolean
  deckRef: RefObject<HTMLButtonElement | null>
}) {
  const cardsRef = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    if (!dealing || !deckRef.current || !cardsRef.current) return
    const deck = deckRef.current.getBoundingClientRect()
    const cards = cardsRef.current.querySelectorAll<HTMLElement>('.blackjack-opening-card')
    for (const card of cards) {
      if (card.classList.contains('in-flight')) continue
      const target = card.getBoundingClientRect()
      card.style.setProperty('--deal-x', `${deck.left + deck.width / 2 - target.left - target.width / 2}px`)
      card.style.setProperty('--deal-y', `${deck.top + deck.height / 2 - target.top - target.height / 2}px`)
      card.classList.add('in-flight')
    }
  }, [dealing, deckRef])

  return (
    <div className="blackjack-cards" ref={cardsRef}>
      {cards.map((card, index) => {
        const hole = dealer && index === 1
        const hidden = hole && hideHole
        const reveal = hole && !hidden
        const openingPosition = index * 2 + (dealer ? 1 : 0)
        const delay = dealing ? openingPosition * dealInterval : dealer && index > 1 ? cardPlaceDuration + (index - 2) * dealInterval : 0
        return (
          <span
            className={`blackjack-card${dealing ? ' blackjack-opening-card' : index > 1 ? ' blackjack-extra-card' : ''}${hidden ? ' face-down' : isRed(card) ? ' red' : ''}${reveal ? ' reveal' : ''}`}
            key={`${index}-${hidden}`}
            style={{ '--card-delay': `${delay}ms`, '--card-duration': `${cardPlaceDuration}ms` } as CSSProperties}
            aria-label={hidden ? 'Face-down card' : cardLabel(card)}
          >
            {hidden ? 'M' : (
              <>
                <span>{cardLabel(card)}</span>
                <b aria-hidden="true">{card.suit}</b>
              </>
            )}
          </span>
        )
      })}
    </div>
  )
}

export default function BlackjackPage({
  balance, chipValues, onWager, onBackToLobby,
}: {
  balance: number
  chipValues: number[]
  onWager: (delta: number) => void
  onBackToLobby: (refund: number) => void
}) {
  const [chip, setChip] = useState(chipValues[0])
  const [placedChips, setPlacedChips] = useState<PlacedChip[]>([])
  const [roundNumber, setRoundNumber] = useState(0)
  const bets = { ...emptyBets }
  for (const { spot, value } of placedChips) bets[spot] += value
  const [round, setRound] = useState<Round | null>(null)
  const [dealing, setDealing] = useState(false)
  const [roundWager, setRoundWager] = useState(0)
  const [lastNet, setLastNet] = useState<number | null>(null)
  const [feedback, setFeedback] = useState('')
  const previousChips = useRef<PlacedChip[]>([])
  const resultHandled = useRef(false)
  const balanceRef = useRef(balance)
  const onWagerRef = useRef(onWager)
  const deckRef = useRef<HTMLButtonElement>(null)
  const playing = round !== null && round.phase !== 'done'
  const showingResult = round?.phase === 'done' && !dealing
  const active = dealing || playing || showingResult
  const total = bets.main + bets.pairs + bets.plusThree
  const actions = round ? availableActions(round, balance) : []
  const dealerScore = round ? score(dealing || playing ? round.dealer.slice(0, 1) : round.dealer).total : 0
  const lastHandNet = showingResult ? round.net : lastNet

  useEffect(() => {
    balanceRef.current = balance
    onWagerRef.current = onWager
  }, [balance, onWager])

  useEffect(() => {
    if (!dealing) return
    const timer = window.setTimeout(() => setDealing(false), openingDealDuration)
    return () => window.clearTimeout(timer)
  }, [dealing])

  const finishRound = useCallback(() => {
    if (!showingResult || !round || resultHandled.current) return
    resultHandled.current = true
    const previousTotal = previousChips.current.reduce((sum, item) => sum + item.value, 0)
    if (previousTotal <= balanceRef.current) {
      setPlacedChips(previousChips.current)
      onWagerRef.current(-previousTotal)
    } else {
      setFeedback('Not enough cash to repeat your previous bet. Place a new bet.')
    }
    setLastNet(round.net)
    setRound(null)
  }, [showingResult, round])

  useEffect(() => {
    if (!showingResult || !round) return
    const timer = window.setTimeout(finishRound, resultDuration)
    return () => window.clearTimeout(timer)
  }, [showingResult, round, finishRound])

  function placeChip(spot: keyof Bets, value = chip) {
    if (active || !chipValues.includes(value)) return
    if (value > balance) {
      setFeedback('Not enough cash for that chip.')
      return
    }
    setPlacedChips((current) => [...current, { spot, value }])
    onWager(-value)
    setFeedback('')
  }

  function pickUpChip(spot: keyof Bets) {
    if (active) return
    const index = placedChips.findLastIndex((item) => item.spot === spot)
    if (index < 0) return
    onWager(placedChips[index].value)
    setPlacedChips((current) => current.filter((_, position) => position !== index))
    setFeedback('')
  }

  function clearBets() {
    if (active || !placedChips.length) return
    onWager(total)
    setPlacedChips([])
    setFeedback('')
  }

  function startRound() {
    if (active || !bets.main) return
    const update = deal(bets)
    resultHandled.current = false
    previousChips.current = placedChips
    setDealing(!window.matchMedia('(prefers-reduced-motion: reduce)').matches)
    setRoundNumber((current) => current + 1)
    setRound(update.round)
    setRoundWager(total)
    setPlacedChips([])
    setFeedback('')
    if (update.delta + total) onWager(update.delta + total)
  }

  function takeAction(action: Action) {
    if (!round || dealing) return
    const update = play(round, action, balance)
    if (!update) return
    setRound(update.round)
    if (action === 'double' || action === 'split') {
      setRoundWager((current) => current + round.hands[round.active].bet)
    } else if (action === 'insure') {
      setRoundWager((current) => current + round.hands[round.active].bet / 2)
    }
    if (update.delta) onWager(update.delta)
  }

  return (
    <div className="roulette-site blackjack-site">
      <button className="casino-close" type="button" aria-label="Return to Casino" disabled={dealing || playing} onClick={() => onBackToLobby(total)}>×</button>
      <main className="roulette-page blackjack-page">
        <header className="roulette-heading">
          <div aria-hidden="true" />
          <div>
            <p className="section-kicker">PLACE YOUR BETS</p>
            <h1>Blackjack</h1>
          </div>
          <div className={`roulette-total${lastHandNet !== null ? lastHandNet > 0 ? ' positive' : lastHandNet < 0 ? ' negative' : ' even' : ''}`}>
            <span>TOTAL CASH</span>
            <strong>{chips(balance)}</strong>
            {lastHandNet !== null && (
              <small>{lastHandNet > 0 ? `+${chips(lastHandNet)} last hand` : lastHandNet < 0 ? `−${chips(Math.abs(lastHandNet))} last hand` : 'Broke even last hand'}</small>
            )}
          </div>
        </header>
        <div className="roulette-game blackjack-game">
        <section className="blackjack-table" aria-label="Blackjack table">
          <button className="blackjack-deck" ref={deckRef} type="button" aria-label="Deal from deck" title="Deal from deck" disabled={active || !bets.main} onClick={startRound}><span aria-hidden="true">M</span></button>
          <p className="blackjack-rules">Blackjack pays 3:2 · Dealer stands on soft 17</p>
          <div className="blackjack-dealing-area">
            <div className="blackjack-dealer" key={roundNumber}>
              <h2>Dealer{round && !dealing ? ` · ${dealerScore}` : ''}</h2>
              {round && <Cards cards={dealing ? round.dealer.slice(0, 2) : round.dealer} dealer dealing={dealing} hideHole={dealing || playing} deckRef={deckRef} />}
            </div>
          </div>
          <div className={`blackjack-hands${round && round.hands.length > 1 ? ' split' : ''}`} key={roundNumber}>
            {round && round.hands.map((hand, index) => (
              <section className="blackjack-hand" key={index}>
                <h2>{round.hands.length === 1 ? 'Player' : `Hand ${index + 1}`}{!dealing && ` · ${score(hand.cards).total}`}{!dealing && ` · ${chips(hand.bet)}`}</h2>
                <Cards cards={hand.cards} dealing={dealing} deckRef={deckRef} />
              </section>
            ))}
          </div>
          <div className="blackjack-turn">
            <div className="blackjack-status" role="status">
              {!round && 'Place your bets to begin'}
              {dealing && 'Dealing…'}
              {!dealing && round?.phase === 'play' && round.hands.length > 1 && `Hand ${round.active + 1} to act`}
              {!dealing && round?.phase === 'play' && round.hands.length === 1 && 'Your move'}
              {!dealing && round?.phase === 'insurance' && `Insurance · ${chips(round.hands[0].bet / 2)}`}
              {showingResult && (
                <div className={`blackjack-result ${round.net > 0 ? 'won' : round.net < 0 ? 'lost' : 'even'}`}>
                  <span className="blackjack-result-suit" aria-hidden="true">♠</span>
                  <div className="blackjack-result-outcome">
                    <span className="blackjack-result-kicker">THE HAND IS PLAYED</span>
                    <strong>{round.hands.length === 1 ? round.hands[0].result : 'Hand results'}</strong>
                    {round.hands.length > 1 && (
                      <span className="blackjack-result-hands">
                        {round.hands.map((hand, index) => `Hand ${index + 1}: ${hand.result}`).join(' · ')}
                      </span>
                    )}
                  </div>
                  <div className="blackjack-result-payout">
                    <span>{round.net > 0 ? 'NET WIN' : round.net < 0 ? 'NET LOSS' : 'NET EVEN'}</span>
                    <strong>{round.net === 0 ? chips(0) : `${round.net > 0 ? '+' : '−'}${chips(Math.abs(round.net))}`}</strong>
                  </div>
                  <span className="blackjack-result-suit" aria-hidden="true">♠</span>
                </div>
              )}
            </div>
          </div>
          <div className="blackjack-spots" aria-label="Betting spots" role="group">
            {betOptions.map(({ key, name }) => {
              const stake = bets[key]
              const lastChip = placedChips.findLast((item) => item.spot === key)
              return (
                <button
                  type="button"
                  className={`blackjack-spot blackjack-spot-${key}`}
                  key={key}
                  aria-label={`${name}, ${chips(stake)} wagered`}
                  aria-disabled={active}
                  onClick={() => placeChip(key)}
                  onContextMenu={(event) => {
                    event.preventDefault()
                    pickUpChip(key)
                  }}
                  onDragOver={(event) => {
                    if (!active && event.dataTransfer.types.includes(chipDragType)) {
                      event.preventDefault()
                      event.dataTransfer.dropEffect = 'copy'
                    }
                  }}
                  onDrop={(event) => {
                    if (!event.dataTransfer.types.includes(chipDragType)) return
                    event.preventDefault()
                    placeChip(key, Number(event.dataTransfer.getData(chipDragType)))
                  }}
                >
                  <span>{name}</span>
                  <span className="blackjack-spot-ring">
                    {lastChip ? (
                      <span key={stake} className={`roulette-chip-marker roulette-chip-value-${lastChip.value}`}>
                        <span className="roulette-chip-mark" aria-hidden="true">M</span>
                        <span className="roulette-chip-amount">{stake.toLocaleString('en-US')}</span>
                      </span>
                    ) : null}
                  </span>
                </button>
              )
            })}
          </div>
          <div className="blackjack-rail">
            <CasinoChipTray
              values={chipValues}
              selected={chip}
              locked={active}
              onSelect={setChip}
              onChipDrag={(event, value) => {
                setChip(value)
                event.dataTransfer.setData(chipDragType, String(value))
                event.dataTransfer.effectAllowed = 'copy'
              }}
            />
            <div className="casino-chip-rail-actions">
              <span className="blackjack-mouse-hint" role="img" aria-label="Right-click a betting spot to remove a chip" title="Right-click a betting spot to remove a chip">
                <svg viewBox="0 0 24 32" aria-hidden="true">
                  <path d="M12 1C6 1 3 5 3 11v9c0 7 3 11 9 11s9-4 9-11v-9c0-6-3-10-9-10Z" />
                  <path d="M12 1v11H3" />
                  <path className="blackjack-mouse-right" d="M12 1c6 0 9 4 9 10v1h-9Z" />
                </svg>
                <span aria-hidden="true">−</span>
              </span>
              <button className="roulette-clear-board" type="button" disabled={active || !placedChips.length} onClick={clearBets}>Clear</button>
            </div>
          </div>
        </section>
        <aside className="blackjack-panel" aria-label="Blackjack controls">
          <div className="blackjack-console">
            <div className={`blackjack-console-heading${showingResult ? ' result-heading' : ''}`}>
              <span className="blackjack-console-suit" aria-hidden="true">♠</span>
              <p className="blackjack-panel-caption">BLACKJACK TABLE</p>
              <div className="blackjack-panel-status" aria-live="polite">
                {dealing ? 'Dealing…' : playing ? round.phase === 'insurance' ? 'Insurance?' : 'Your move' : showingResult ? 'Hand complete' : 'Place your bets'}
              </div>
            </div>
            {showingResult ? (
              <button className="blackjack-continue" type="button" onClick={finishRound}>Continue</button>
            ) : playing && !dealing ? (
              <div className="blackjack-controls">
                {(round.phase === 'insurance' ? ['insure', 'decline'] as const : ['hit', 'stand', 'double', 'split'] as const)
                  .filter((action) => actions.includes(action))
                  .map((action) => (
                    <button className={`blackjack-action blackjack-action-${action}`} key={action} type="button" onClick={() => takeAction(action)}>
                      <span className="blackjack-action-mark" aria-hidden="true">{actionDetails[action].mark}</span>
                      <span className="blackjack-action-label">{actionDetails[action].label}</span>
                      <span className="blackjack-action-detail">{actionDetails[action].detail}</span>
                    </button>
                  ))}
              </div>
            ) : (
              <button className="blackjack-deal" type="button" disabled={active || !bets.main} onClick={startRound}>
                <span className="blackjack-deal-cards" aria-hidden="true"><span>♠</span></span>
                <span className="blackjack-deal-copy">
                  <strong>{dealing ? 'Dealing…' : 'Deal cards'}</strong>
                  <span>{dealing ? 'Good luck' : 'Begin the hand'}</span>
                </span>
              </button>
            )}
            <p className="blackjack-wager">Wager on table <strong>{chips(active ? roundWager : total)}</strong></p>
          </div>
          {!active && <p className="blackjack-hint">Select a chip, then tap a betting spot. A Blackjack bet is required.</p>}
          {!dealing && round && round.sideResults.length > 0 && (
            <div className="blackjack-side-results" aria-label="Side bet results">
              {round.sideResults.map((result) => <p key={result}>{result}</p>)}
            </div>
          )}
          {!dealing && round?.phase === 'done' && round.insurance > 0 && (
            <p className="blackjack-hint">Insurance · {round.dealer.length === 2 && dealerScore === 21 ? `+${chips(round.insurance * 2)}` : `−${chips(round.insurance)}`}</p>
          )}
          {feedback && <p className="blackjack-feedback" role="status">{feedback}</p>}
          <details className="blackjack-paytable">
            <summary>Table rules &amp; side bets</summary>
            <div>
              <p>Dealer stands on soft 17. Blackjack pays 3:2. Insurance pays 2:1.</p>
              <p><strong>Perfect Pairs</strong><br />Perfect 25:1 · Colored 12:1 · Mixed 6:1</p>
              <p><strong>21+3</strong><br />Suited trips 100:1 · Straight flush 40:1 · Three of a kind 30:1 · Straight 10:1 · Flush 5:1</p>
            </div>
          </details>
        </aside>
        </div>
      </main>
    </div>
  )
}
