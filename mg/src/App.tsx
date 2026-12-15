import { SwatMatch } from './SwatMatch'
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type FormEvent,
  type KeyboardEvent,
} from 'react'
import './App.css'
import BlackjackPage from './BlackjackPage'
import CasinoChipTray from './CasinoChipTray'
import CrapsPage from './CrapsPage'
import PlinkoPage from './PlinkoPage'

const tabs = [
  'Home',
  'Get Rich Quick',
  'Play the Odds',
  'Email',
  'Sharks',
  'Contacts',
] as const
const oddsOptions = ['Casino', 'Stock Market', 'Races'] as const
const casinoGames = ['Blackjack', 'Roulette', 'Ride the Bus', 'Craps', 'Plinko'] as const
const rouletteWheelNumbers = [
  0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5,
  24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26,
]
const rouletteRedNumbers = new Set([
  1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36,
])
const roulettePlaceholderHistory = [17, 0, 23, 8, 31, 14, 5, 26, 11, 34]
const rouletteChipValues = [1, 5, 10, 25, 100, 500]
const rouletteSpinDuration = 21_600
const rouletteBallSettleDuration = 1_000
type Tab = (typeof tabs)[number]
type OddsOption = (typeof oddsOptions)[number]
type ContactType = 'Friend' | 'Shark'
type ContactFilter = 'All' | ContactType
type ContactSort = 'newest' | 'oldest' | 'relationship'
type ContactRisk = 'High Risk' | 'Questionable' | 'Safe' | 'Philanthropic'
type ContactOpportunityStatus =
  | 'available'
  | 'pending'
  | 'accepted'
  | 'declined'
  | 'completed'
type MarketFilter = 'all' | 'owned' | 'unowned'
type MarketSort = 'ascending' | 'descending'

type StockQuote = {
  id: (typeof marketCompanies)[number]['id']
  company: string
  price: number
  previousPrice: number
  history: number[]
  ownedShares: number
}

type MarketState = {
  stocks: StockQuote[]
  cycleStartedAt: number
  portfolioBaseline: number
  portfolioBaselineAt: number
  lastUpdatedAt: number
}

const startingDebt = 2_200_000
const startingCash = 12.47
const sharkRefreshInterval = 5 * 60 * 1000
const contactRefreshInterval = 5 * 60 * 1000
const openMarketContactCount = 6
const standardContactJobCost = 25
const bobbyContactJobCost = 50
const idThftDraftId = 'draft-id-thft'
const swatRouletteDraftId = 'draft-swat-roulette'
const swatContactNames = [
  'Marcus Doyle', 'Vera Lindqvist', 'Dante Okafor', 'Priya Nandakumar', 'Jonas Reyes',
  'Colette Brandt', 'Rafe Mendoza', 'Imogen Hale', 'Tobias Kwan', 'Noor Castellanos',
] as const
const identityTheftLetterCycleMs = 145
const identityFailureGlowDuration = 1_000
const identityTimingHitBuffer = 5
const identityInitialTimingWindow = 52
const identityInitialSpinSpeed = 175
const identityFirstNames = [
  'Mia',
  'Eli',
  'Ian',
  'Ava',
  'Rory',
  'Lena',
  'Owen',
  'Nora',
  'June',
  'Theo',
  'Iris',
  'Miles',
  'Cora',
  'Felix',
  'Nina',
  'Jasper',
  'Elise',
  'Hugo',
  'Tessa',
  'Caleb',
  'Maeve',
  'Silas',
  'Ruby',
  'Adrian',
  'Willa',
  'Ezra',
  'Naomi',
  'Luca',
]
const identityLastNames = [
  'Cole',
  'Park',
  'Moss',
  'Vale',
  'Hart',
  'Pike',
  'Bell',
  'West',
  'Reed',
  'Quinn',
  'Stone',
  'Rivers',
  'Frost',
  'Adler',
  'Monroe',
  'Sinclair',
  'Rowan',
  'Brooks',
  'Mercer',
  'Keane',
  'Sterling',
  'Harlow',
  'Finch',
  'Sullivan',
  'Rhodes',
  'Archer',
  'Blake',
  'Sawyer',
]
const identityNamePairs = identityFirstNames.flatMap((firstName) =>
  identityLastNames
    .filter((lastName) => {
      const fullNameLength = firstName.length + lastName.length
      return fullNameLength >= 8 && fullNameLength <= 10
    })
    .map((lastName) => ({ firstName, lastName })),
)
const identityTheftAlphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
const bobbyGridSize = 4
const bobbyCoinCount = 4
const bobbyBombCount = 3
const bobbyStartingLives = 2
const bobbyCoinReward = 50
const bobbyArrowSymbols: Record<BobbyDirection, string> = {
  up: '↑',
  'up-right': '↗',
  'up-left': '↖',
  down: '↓',
  'down-right': '↘',
  'down-left': '↙',
  left: '←',
  right: '→',
}
const sharkContactCount = 10
const maxSharksPerCompany = 3
const maxPendingSharkRequests = 2
const additionalContactTrustMultiplier = 0.5
const marketOpenDuration = 10 * 60 * 1000
const marketDowntimeDuration = 3 * 60 * 1000
const marketCycleDuration = marketOpenDuration + marketDowntimeDuration
const marketUpdateInterval = 30 * 1000
const marketHistoryLimit = 18

const marketCompanies = [
  { id: 'copper-finch', name: 'Copper Finch Robotics' },
  { id: 'juniper-arc', name: 'Juniper Arc Energy' },
  { id: 'velvet-comet', name: 'Velvet Comet Media' },
  { id: 'northstar-noodle', name: 'Northstar Noodle Labs' },
  { id: 'glass-harbor', name: 'Glass Harbor Motors' },
  { id: 'moonshot-orchard', name: 'Moonshot Orchard' },
  { id: 'brass-lantern', name: 'Brass Lantern AI' },
  { id: 'blue-ember', name: 'Blue Ember Shipping' },
] as const

const relationshipLevels = ['Bad', 'Decent', 'Good', 'Great'] as const
type RelationshipLevel = (typeof relationshipLevels)[number]
type RelationshipStatus = RelationshipLevel | 'Stranger'

const sharkCompanies = [
  'Blackfin Financial',
  'Vulture Capital',
  'Deadlock Financial Services',
  'Bloodstone Credit',
  'Silver Fang Loans',
] as const
type SharkCompany = (typeof sharkCompanies)[number]

function createSharkPatience(): Record<SharkCompany, number> {
  return {
    'Blackfin Financial': 0,
    'Vulture Capital': 0,
    'Deadlock Financial Services': 0,
    'Bloodstone Credit': 0,
    'Silver Fang Loans': 0,
  }
}

const sharkCustomerTypes = ['Low', 'Mid', 'High-end', 'Elite'] as const
type SharkCustomerType = (typeof sharkCustomerTypes)[number]

type OfferRange = {
  min: number
  max: number
  minimumBalance: number
}

const sharkOfferRanges: Record<SharkCustomerType, OfferRange> = {
  Low: { min: 500, max: 1_000, minimumBalance: 0 },
  Mid: { min: 5_000, max: 10_000, minimumBalance: 10_000 },
  'High-end': { min: 10_000, max: 50_000, minimumBalance: 50_000 },
  Elite: { min: 50_000, max: 100_000, minimumBalance: 100_000 },
}

const sharkResponseTimeRanges: Record<
  SharkCustomerType,
  { min: number; max: number }
> = {
  Low: { min: 15_000, max: 30_000 },
  Mid: { min: 60_000, max: 120_000 },
  'High-end': { min: 180_000, max: 240_000 },
  Elite: { min: 240_000, max: 300_000 },
}

type PortraitHairStyle =
  | 'bald'
  | 'cropped'
  | 'swept'
  | 'long'
  | 'curly'
  | 'braided'
  | 'bob'
  | 'ponytail'
  | 'buzzcut'
  | 'fade'
  | 'sidepart'

type PortraitPalette = {
  background: string
  hair: string
  shirt: string
  skin?: string
  hairStyle?: PortraitHairStyle
  faceShape?: 'oval' | 'round' | 'angular'
  facialHair?: 'none' | 'stubble' | 'beard' | 'mustache'
  glasses?: 'none' | 'round' | 'square'
  accessory?: 'none' | 'earring' | 'scar'
}

type SharkProspect = {
  id: string
  name: string
  company: SharkCompany
  customerType: SharkCustomerType
  amount: number
  interestRate?: number
  portrait: PortraitPalette
  status: 'available' | 'pending' | 'approved' | 'declined'
  resolveAt?: number
  trustAtRequest?: number
}

type SharkDeal = {
  id: string
  name: string
  company: SharkCompany
  portrait: PortraitPalette
  acquiredAt?: number
  amount: number
  repaymentDue: number
  outstanding: number
  repaid: boolean
}

type ContactOpportunity = {
  id: string
  name: string
  business: string
  risk: ContactRisk
  riskPercentage?: number
  minimumReputation: number
  minimumBalance: number
  payout: number
  payoutMax?: number
  jobCost?: number
  portrait: PortraitPalette
  referredBy?: string
  pastWork?: boolean
  status: ContactOpportunityStatus
  resolveAt?: number
  acceptanceChanceAtRequest?: number
}

type IdentityTheftGamePhase = 'letters' | 'transfer' | 'result'
type IdentityTheftGameResult =
  | 'success'
  | 'missed'
  | 'timeout'
  | 'complete'
  | 'caught'
  | 'left'

type IdentityTheftReel = {
  letters: string[]
  selectedLetter: string | null
}

type IdentityTheftGameState = {
  phase: IdentityTheftGamePhase
  result: IdentityTheftGameResult | null
  firstName: string
  lastName: string
  targetName: string
  reels: IdentityTheftReel[]
  nextReelIndex: number
  lettersStartedAt: number
  activeReelStartedAt: number
  matchedPositions: number
  transferAmount: number | null
  transferProgress: number
  securityProgress: number
  securityRateMultiplier: number
  lastUpdatedAt: number
  ballAngle: number
  ballDirection: 1 | -1
  timingWindow: number
  timingWindowCenter: number
  spinSpeed: number
  lastTimingAttemptAt: number
  timingFailureUntil: number
  threatIncrease: number
}

type BobbyDirection =
  | 'up'
  | 'up-right'
  | 'right'
  | 'down-right'
  | 'down'
  | 'down-left'
  | 'left'
  | 'up-left'
type BobbyTile = {
  kind: 'coin' | 'bomb' | 'empty'
  revealed: boolean
  direction?: BobbyDirection
  distance?: number
}
type BobbyGame = {
  tiles: BobbyTile[]
  lives: number
  coinsCollected: number
}
type BobbyBoardFeedback = {
  kind: 'coin' | 'bomb'
  sequence: number
}

type ContactListEntry =
  | {
      id: string
      name: string
      type: 'Friend'
      portrait: PortraitPalette
      acquiredAt: number
      relationship: RelationshipStatus
      deal: null
    }
  | {
      id: string
      name: string
      type: 'Shark'
      portrait: PortraitPalette
      acquiredAt: number
      deal: SharkDeal
      mood: SharkMood
    }

type SharkMood = {
  label: 'Happy' | 'Content' | 'Wary' | 'Irritated' | 'Angry'
  face: string
  tone: 'happy' | 'content' | 'wary' | 'irritated' | 'angry'
}

function getSharkMood(remainingRequests: number): SharkMood {
  if (remainingRequests > 8) {
    return { label: 'Happy', face: '😊', tone: 'happy' }
  }
  if (remainingRequests > 5) {
    return { label: 'Content', face: '🙂', tone: 'content' }
  }
  if (remainingRequests > 0) {
    return { label: 'Irritated', face: '😠', tone: 'irritated' }
  }
  return { label: 'Angry', face: '😡', tone: 'angry' }
}

const sharkFirstNames = [
  'Rocco',
  'Vera',
  'Silas',
  'Mara',
  'Dante',
  'Nico',
  'Lenora',
  'Cruz',
  'Rhea',
  'Viktor',
  'Sable',
  'Iris',
]
const sharkLastNames = [
  'Mercer',
  'Voss',
  'Rook',
  'Kane',
  'Sloane',
  'Crowe',
  'Bishop',
  'Vale',
  'Knox',
  'Marlowe',
  'Cross',
  'Hale',
]
const portraitBackgrounds = [
  '#31231d',
  '#292920',
  '#34241f',
  '#292522',
  '#25302d',
  '#28252a',
  '#282d36',
  '#343026',
]
const portraitHairColors = [
  '#171311',
  '#39251b',
  '#59402a',
  '#98805b',
  '#863e2e',
  '#77716a',
  '#d0b183',
]
const portraitShirtColors = [
  '#171514',
  '#29251c',
  '#20302d',
  '#30212b',
  '#333023',
  '#27303a',
  '#473026',
]
const portraitSkinTones = [
  '#74553f',
  '#8b634b',
  '#9a7155',
  '#a27e61',
  '#b48766',
  '#bd9271',
  '#c19c7a',
  '#d0a783',
]
const portraitHairStyles: PortraitHairStyle[] = [
  'bald',
  'cropped',
  'swept',
  'long',
  'curly',
  'braided',
  'bob',
  'ponytail',
  'buzzcut',
  'fade',
  'sidepart',
]
const portraitFaceShapes: NonNullable<PortraitPalette['faceShape']>[] = [
  'oval',
  'round',
  'angular',
]
const portraitFacialHair: NonNullable<PortraitPalette['facialHair']>[] = [
  'none',
  'none',
  'stubble',
  'beard',
  'mustache',
]
const portraitGlasses: NonNullable<PortraitPalette['glasses']>[] = [
  'none',
  'none',
  'round',
  'square',
]
const portraitAccessories: NonNullable<PortraitPalette['accessory']>[] = [
  'none',
  'none',
  'earring',
  'scar',
]
const backHairPaths: Record<PortraitHairStyle, string> = {
  bald: '',
  cropped:
    'M12 30V23C12 12 18 6 28 6s16 6 16 17v7l-6-5c-1-5-4-8-10-8s-9 3-10 8z',
  swept:
    'M11 37V27C11 13 17 6 28 6s17 7 17 21v10l-6-6V27c0-8-4-12-11-12s-11 4-11 12v10z',
  long: 'M7 56V31C7 14 15 5 28 5s21 9 21 26v25l-10-8H17z',
  curly:
    'M10 38V27C10 13 17 5 28 5s18 8 18 22v11l-7-7V28c0-7-4-11-11-11s-11 4-11 11v10z',
  braided: 'M7 56V31C7 14 15 5 28 5s21 9 21 26v25l-10-8H17z',
  bob: 'M8 48V29C8 13 16 5 28 5s20 8 20 24v19l-9-5V28c0-8-4-12-11-12s-11 4-11 12v20z',
  ponytail:
    'M12 36V25C12 12 18 6 28 6s16 6 16 19l-1 6c9 4 10 13 4 19l-8-3V28c0-8-4-12-11-12s-11 4-11 12v8z',
  buzzcut:
    'M13 29V21C13 12 19 7 28 7s15 5 15 14v8l-5-4-2-7-8 2-8-2-2 7z',
  fade:
    'M12 34V23C12 12 18 6 28 6s16 6 16 17v11l-5-5V25c0-7-4-11-11-11s-11 4-11 11v9z',
  sidepart:
    'M11 35V26C11 13 17 6 28 6s17 7 17 20v9l-6-6V26c0-7-4-11-11-11s-11 4-11 11v9z',
}
const frontHairPaths: Record<PortraitHairStyle, string> = {
  bald: '',
  cropped:
    'M15 22c1-9 5-14 13-14s12 5 13 14l-6-5-7-5-7 6z',
  swept:
    'M15 23c1-10 5-15 13-15 7 0 11 5 12 13-6-2-8-5-9-8-4 5-9 7-16 10z',
  long: 'M13 24c1-11 6-17 15-17s14 6 15 17c-6-2-10-7-13-12-4 6-10 10-17 12z',
  curly:
    'M12 23c-1-9 4-16 10-17 2-3 9-4 12 0 7 1 11 8 10 17-4-1-7-4-9-7-3 3-7 4-10 2-3 3-7 5-13 5z',
  braided:
    'M14 24c1-11 6-17 14-17 9 0 13 6 14 17-6-2-10-7-13-12-4 6-9 10-15 12z',
  bob:
    'M13 23c1-11 6-17 15-17s14 6 15 17c-5-1-9-5-12-10-4 6-10 9-18 10z',
  ponytail:
    'M14 23c1-11 6-17 14-17 9 0 13 6 14 17-6-2-10-7-13-12-4 6-9 10-15 12z',
  buzzcut:
    'M14 22c1-9 6-13 14-13s13 4 14 13l-6-3-8-1-8 1z',
  fade:
    'M15 22c1-9 5-14 13-14s12 5 13 14l-7-4-6-2-7 2z',
  sidepart:
    'M13 22c1-10 6-15 15-15s13 6 14 16c-6-1-11-5-14-10-3 5-8 8-15 9z',
}

function createSharkPortrait(): PortraitPalette {
  return {
    background: pickRandom(portraitBackgrounds),
    hair: pickRandom(portraitHairColors),
    shirt: pickRandom(portraitShirtColors),
    skin: pickRandom(portraitSkinTones),
    hairStyle: pickRandom(portraitHairStyles),
    faceShape: pickRandom(portraitFaceShapes),
    facialHair: pickRandom(portraitFacialHair),
    glasses: pickRandom(portraitGlasses),
    accessory: pickRandom(portraitAccessories),
  }
}

function pickRandom<T>(values: readonly T[]): T {
  const value = values[Math.floor(Math.random() * values.length)]
  if (value === undefined) {
    throw new Error('Cannot choose a random value from an empty list.')
  }
  return value
}

function createMarketState(now: number): MarketState {
  const stocks = marketCompanies.map(({ id, name }) => {
    const price = Math.round((20 + Math.random() * 280) * 100) / 100
    return {
      id,
      company: name,
      price,
      previousPrice: price,
      history: [price, price],
      ownedShares: 0,
    }
  })

  return {
    stocks,
    cycleStartedAt: now,
    portfolioBaseline: getPortfolioValue(stocks),
    portfolioBaselineAt: now,
    lastUpdatedAt: now,
  }
}

function refreshMarketQuotes(state: MarketState, now = Date.now()): MarketState {
  return {
    ...state,
    portfolioBaseline: getPortfolioValue(state.stocks),
    portfolioBaselineAt: now,
    stocks: state.stocks.map((stock) => {
      const movement = 1 + (Math.random() * 0.07 - 0.035)
      const price = Math.max(0.01, Math.round(stock.price * movement * 100) / 100)
      return {
        ...stock,
        previousPrice: stock.price,
        price,
        history: [...stock.history, price].slice(-marketHistoryLimit),
      }
    }),
    lastUpdatedAt: now,
  }
}

function getPortfolioValue(stocks: StockQuote[]) {
  return (
    Math.round(
      stocks.reduce(
        (total, stock) => total + stock.price * stock.ownedShares,
        0,
      ) * 100,
    ) / 100
  )
}

function getMarketTiming(cycleStartedAt: number, now: number) {
  const elapsed = Math.max(0, now - cycleStartedAt)
  const cycleElapsed =
    ((elapsed % marketCycleDuration) + marketCycleDuration) %
    marketCycleDuration
  const isOpen = cycleElapsed < marketOpenDuration
  const remaining = isOpen
    ? marketOpenDuration - cycleElapsed
    : marketCycleDuration - cycleElapsed
  return {
    isOpen,
    remainingSeconds: Math.ceil(remaining / 1000),
  }
}

function pickSharkCustomerType(bankBalance: number): SharkCustomerType {
  const probabilities: Record<SharkCustomerType, number> =
    bankBalance >= sharkOfferRanges.Elite.minimumBalance
      ? { Low: 10, Mid: 20, 'High-end': 30, Elite: 40 }
      : bankBalance >= sharkOfferRanges['High-end'].minimumBalance
        ? { Low: 20, Mid: 20, 'High-end': 60, Elite: 0 }
        : bankBalance >= sharkOfferRanges.Mid.minimumBalance
          ? { Low: 20, Mid: 60, 'High-end': 20, Elite: 0 }
          : { Low: 60, Mid: 20, 'High-end': 20, Elite: 0 }
  let selection = Math.random() * 100

  for (const customerType of sharkCustomerTypes) {
    selection -= probabilities[customerType]
    if (selection < 0) return customerType
  }

  return 'High-end'
}

function createSharkProspects(
  bankBalance: number,
  deals: readonly SharkDeal[],
  patience: Readonly<Record<SharkCompany, number>>,
): SharkProspect[] {
  const companyCounts = new Map<SharkCompany, number>()

  return Array.from({ length: sharkContactCount }, (_, index) => {
    const availableCompanies = sharkCompanies.filter(
      (company) => (companyCounts.get(company) ?? 0) < maxSharksPerCompany,
    )
    const company = pickRandom(availableCompanies)
    companyCounts.set(company, (companyCounts.get(company) ?? 0) + 1)

    const customerType = pickSharkCustomerType(bankBalance)
    const range = sharkOfferRanges[customerType]
    const amountStep = 50
    const roundedSteps = Math.floor((range.max - range.min) / amountStep)
    const amount =
      range.min + Math.floor(Math.random() * (roundedSteps + 1)) * amountStep

    return {
      id: `${Date.now()}-${index}-${Math.floor(Math.random() * 1_000_000)}`,
      name: `${pickRandom(sharkFirstNames)} ${pickRandom(sharkLastNames)}`,
      company,
      customerType,
      amount,
      interestRate: getInterestRate(getCompanyTrust(company, deals, patience)),
      portrait: createSharkPortrait(),
      status: 'available',
    }
  })
}

function getSharkResponseDelay(customerType: SharkCustomerType) {
  const { min, max } = sharkResponseTimeRanges[customerType]
  return min + Math.floor(Math.random() * (max - min + 1))
}

function getCompanyTrust(
  company: SharkCompany,
  deals: readonly SharkDeal[],
  patience: Readonly<Record<SharkCompany, number>>,
) {
  const companyDeals = deals.filter((deal) => deal.company === company)
  const repaidCount = companyDeals.filter((deal) => deal.repaid).length
  const activeDeals = companyDeals.filter(
    (deal) => !deal.repaid && deal.outstanding > 0,
  )
  const outstanding = activeDeals.reduce(
    (total, deal) => total + deal.outstanding,
    0,
  )
  const additionalContacts = Math.max(0, activeDeals.length - 1)
  const contactMultiplier = Math.pow(
    additionalContactTrustMultiplier,
    additionalContacts,
  )

  return Math.max(
    0,
    Math.min(
      100,
      (65 + repaidCount * 5 - outstanding / 10_000) * contactMultiplier -
        patience[company],
    ),
  )
}

function getInterestRate(trust: number) {
  return Math.max(25, Math.min(100, Math.ceil(100 - trust)))
}

function getOfferApprovalChance(trust: number, offerAmount: number) {
  const offerTrustRequirement = offerAmount / 10_000
  return Math.max(0, trust - offerTrustRequirement)
}

function getTrustColor(trust: number) {
  return `hsl(${trust * 1.2} 65% 55%)`
}

const contacts = [
  {
    name: 'Jabstep',
    background: '#2b241d',
    hair: '#191512',
    shirt: '#181614',
    relationship: 'Good' as RelationshipStatus,
  },
]

const contactRisks = [
  'High Risk',
  'Questionable',
  'Safe',
  'Philanthropic',
] as const
const contactOpportunityStatuses = [
  'available',
  'pending',
  'accepted',
  'declined',
  'completed',
] as const
const openMarketPeople = [
  { name: 'Mina Calder', business: 'After-hours delivery route' },
  { name: 'Dax Rourke', business: 'Unclaimed freight recovery' },
  { name: 'Tessa Vale', business: 'Neighborhood tech repairs' },
  { name: 'Orin Bell', business: 'Private event security' },
  { name: 'Lena Quill', business: 'Independent market research' },
  { name: 'Wes Ketter', business: 'Warehouse inventory audit' },
  { name: 'Nico Venn', business: 'Courier dispatch service' },
  { name: 'Rhea Moss', business: 'Community food distribution' },
] as const
function createBobbyReferral(): ContactOpportunity {
  return {
    id: 'referral-bobby-shingles',
    name: 'Bobby Shingles',
    business: 'QueCoin Mining Operation',
    risk: 'Safe',
    minimumReputation: 1,
    minimumBalance: 0,
    payout: 50,
    payoutMax: 200,
    portrait: {
      background: '#202b30',
      hair: '#24201c',
      shirt: '#31505a',
      skin: '#bd8d6a',
      hairStyle: 'cropped',
      faceShape: 'round',
      facialHair: 'stubble',
      glasses: 'square',
      accessory: 'none',
    },
    referredBy: 'Jabstep',
    status: 'available',
  }
}

function createIdThftDraft(): ContactOpportunity {
  return {
    id: idThftDraftId,
    name: 'ID THFT',
    business: 'Identity Theft',
    risk: 'Questionable',
    minimumReputation: 1,
    minimumBalance: 0,
    payout: 300,
    payoutMax: 1_000,
    jobCost: 200,
    portrait: createSharkPortrait(),
    status: 'available',
  }
}

function createSwatRouletteDraft(): ContactOpportunity {
  return {
    id: swatRouletteDraftId,
    name: swatContactNames[Math.floor(Math.random() * swatContactNames.length)],
    business: 'SWAT Roulette',
    risk: 'High Risk',
    minimumReputation: 1,
    minimumBalance: 0,
    payout: 500,
    payoutMax: 2_000,
    jobCost: 0,
    portrait: createSharkPortrait(),
    status: 'available',
  }
}

function createIdentityTheftReel(targetLetter: string): IdentityTheftReel {
  const letters = new Set([targetLetter])
  while (letters.size < 4) {
    letters.add(
      identityTheftAlphabet[
        Math.floor(Math.random() * identityTheftAlphabet.length)
      ],
    )
  }
  const shuffledLetters = [...letters]
  for (let index = shuffledLetters.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1))
    const currentLetter = shuffledLetters[index]
    shuffledLetters[index] = shuffledLetters[swapIndex]
    shuffledLetters[swapIndex] = currentLetter
  }
  return {
    letters: shuffledLetters,
    selectedLetter: null,
  }
}

function createIdentityTheftGame(now = Date.now()): IdentityTheftGameState {
  const namePair =
    identityNamePairs[Math.floor(Math.random() * identityNamePairs.length)]
  const { firstName, lastName } = namePair
  const targetName = `${firstName}${lastName}`.toUpperCase()
  return {
    phase: 'letters',
    result: null,
    firstName,
    lastName,
    targetName,
    reels: [...targetName].map((letter) => createIdentityTheftReel(letter)),
    nextReelIndex: 0,
    lettersStartedAt: now,
    activeReelStartedAt: now,
    matchedPositions: 0,
    transferAmount: null,
    transferProgress: 0,
    securityProgress: 0,
    securityRateMultiplier: 1,
    lastUpdatedAt: now,
    ballAngle: 0,
    ballDirection: 1,
    timingWindow: identityInitialTimingWindow,
    timingWindowCenter: 180,
    spinSpeed: identityInitialSpinSpeed,
    lastTimingAttemptAt: 0,
    timingFailureUntil: 0,
    threatIncrease: 0,
  }
}

function getIdentityReelLetter(
  reel: IdentityTheftReel,
  startedAt: number,
  now: number,
) {
  const letterIndex =
    Math.floor(Math.max(0, now - startedAt) / identityTheftLetterCycleMs) %
    reel.letters.length
  return reel.letters[letterIndex]
}

function getIdentityMatchedPositionCount(
  targetName: string,
  reels: IdentityTheftReel[],
) {
  return reels.reduce(
    (matches, reel, index) =>
      matches + Number(reel.selectedLetter === targetName[index]),
    0,
  )
}

function getIdentityTimingArcPath(windowDegrees: number, centerDegrees: number) {
  const point = (angle: number) => {
    const radians = ((angle - 90) * Math.PI) / 180
    return {
      x: 100 + 72 * Math.cos(radians),
      y: 100 + 72 * Math.sin(radians),
    }
  }
  const start = point(centerDegrees - windowDegrees / 2)
  const end = point(centerDegrees + windowDegrees / 2)
  return `M ${start.x} ${start.y} A 72 72 0 0 1 ${end.x} ${end.y}`
}

function getIdentityTimingDistance(angle: number, center: number) {
  const normalizedAngle = ((angle - center + 540) % 360 + 360) % 360 - 180
  const absoluteAngle = Math.abs(normalizedAngle)
  return Math.min(absoluteAngle, 360 - absoluteAngle)
}

function getNextIdentityTimingCenter(currentCenter: number) {
  const clockwiseOffset = 120 + Math.random() * 120
  return (currentCenter + clockwiseOffset) % 360
}

function getIdentityTimingMissCount(
  ballAngle: number,
  direction: 1 | -1,
  spinSpeed: number,
  elapsedSeconds: number,
  windowCenter: number,
  windowDegrees: number,
) {
  const travelDegrees = spinSpeed * elapsedSeconds
  const exitAngle =
    ((windowCenter + direction * (windowDegrees / 2)) % 360 + 360) % 360
  const distanceToExit =
    direction === 1
      ? (exitAngle - ballAngle + 360) % 360
      : (ballAngle - exitAngle + 360) % 360
  const firstExitDistance = distanceToExit === 0 ? 360 : distanceToExit
  if (travelDegrees < firstExitDistance) return 0
  return 1 + Math.floor((travelDegrees - firstExitDistance) / 360)
}

function getContactJobCost(opportunity: ContactOpportunity) {
  return (
    opportunity.jobCost ??
    (opportunity.id === 'referral-bobby-shingles'
      ? bobbyContactJobCost
      : standardContactJobCost)
  )
}

function getContactInitialRisk(opportunity: ContactOpportunity) {
  return opportunity.id === idThftDraftId ? 5 : (opportunity.riskPercentage ?? 0)
}

const contactNumericFields = [
  {
    key: 'minimumBalance',
    label: 'Minimum bank balance',
    limitLabel: 'Bank balance requirement at most ($)',
    getValue: (opportunity: ContactOpportunity) => opportunity.minimumBalance,
  },
  {
    key: 'minimumReputation',
    label: 'Minimum reputation',
    limitLabel: 'Reputation requirement at most (%)',
    getValue: (opportunity: ContactOpportunity) => opportunity.minimumReputation,
  },
  {
    key: 'initialRisk',
    label: 'Initial risk',
    limitLabel: 'Initial risk at most (%)',
    getValue: getContactInitialRisk,
  },
  {
    key: 'jobCost',
    label: 'Cost to work',
    limitLabel: 'Cost to work at most ($)',
    getValue: getContactJobCost,
  },
] as const

const contactSortFields = [
  {
    key: 'risk',
    label: 'Risk type',
    getValue: (opportunity: ContactOpportunity) => -contactRisks.indexOf(opportunity.risk),
  },
  ...contactNumericFields,
] as const

type ContactNumericField = (typeof contactNumericFields)[number]['key']

function getWorkInformation(opportunityId: string): string[] | null {
  if (opportunityId === idThftDraftId) {
    return [
      'Stop each four-letter reel in the target name’s exact position within 60 seconds. Your pass chance is the number of correct positions divided by the total letters.',
      'A successful match opens a simulated account worth $1,000–$2,000. The transfer advances 1% every 0.3 seconds, or at 2.0× speed with a perfect match.',
      'During the transfer, press Space or click when the moving dot is inside the glowing window. A hit reverses the dot and makes the window smaller; each miss doubles the security alert rate. Completing the full transfer adds no threat. Right-click to opt out and review your current earnings. Opting out at 90% security or lower adds 1% risk; opting out above 90%, or being caught, adds 3%.',
    ]
  }

  if (opportunityId === 'referral-bobby-shingles') {
    return [
      'Reveal the 4×4 board to find four Q coins and avoid malware. You have two lives, and the arrows point toward the nearest coin in a straight or diagonal line, including coins you’ve already found. A dot means no coin lines up.',
      'Each coin is worth $50. Finish any time to collect your earnings; if you lose both lives, you forfeit the coins you found.',
    ]
  }

  return null
}

function getContactRiskLabel(opportunity: ContactOpportunity) {
  return opportunity.riskPercentage === undefined
    ? opportunity.risk
    : `Risk ${opportunity.riskPercentage}%`
}

function getBobbyOffset(sourceIndex: number, targetIndex: number) {
  return {
    row: Math.floor(targetIndex / bobbyGridSize) - Math.floor(sourceIndex / bobbyGridSize),
    column: (targetIndex % bobbyGridSize) - (sourceIndex % bobbyGridSize),
  }
}

function getBobbyCoinRank(sourceIndex: number, targetIndex: number) {
  const { row, column } = getBobbyOffset(sourceIndex, targetIndex)
  const isStraight = row === 0 || column === 0
  const isDiagonal = Math.abs(row) === Math.abs(column)
  // Arrows only point along the eight straight lines, so any other coin can't be a target.
  if (!isStraight && !isDiagonal) return Infinity
  const distance = Math.max(Math.abs(row), Math.abs(column))
  // At equal distance, prefer a coin in the same row or column.
  return distance * 2 + Number(!isStraight)
}

const bobbyDirectionsByStep: (BobbyDirection | undefined)[][] = [
  ['up-left', 'up', 'up-right'],
  ['left', undefined, 'right'],
  ['down-left', 'down', 'down-right'],
]

function getBobbyDirectionToward(sourceIndex: number, targetIndex: number) {
  const { row, column } = getBobbyOffset(sourceIndex, targetIndex)
  return bobbyDirectionsByStep[Math.sign(row) + 1][Math.sign(column) + 1]
}

function countBobbyPossibleArrows(
  targetIndex: number,
  coinIndices: number[],
  tiles: BobbyTile[],
) {
  return tiles.reduce((count, tile, sourceIndex) => {
    if (tile.kind !== 'empty' || sourceIndex === targetIndex) return count
    const nearestRank = Math.min(
      ...coinIndices.map((coinIndex) =>
        getBobbyCoinRank(sourceIndex, coinIndex),
      ),
    )
    if (
      nearestRank === Infinity ||
      getBobbyCoinRank(sourceIndex, targetIndex) !== nearestRank
    ) {
      return count
    }
    return count + 1
  }, 0)
}

function getBobbyClue(
  sourceIndex: number,
  tiles: BobbyTile[],
): Pick<BobbyTile, 'direction' | 'distance'> | null {
  const coinIndices = tiles.flatMap((tile, index) =>
    tile.kind === 'coin' ? [index] : [],
  )
  if (coinIndices.length === 0) return null

  const nearestRank = Math.min(
    ...coinIndices.map((coinIndex) =>
      getBobbyCoinRank(sourceIndex, coinIndex),
    ),
  )
  if (nearestRank === Infinity) return null
  const nearestCoinIndices = coinIndices
    .filter((coinIndex) => getBobbyCoinRank(sourceIndex, coinIndex) === nearestRank)
    .sort(
      (left, right) =>
        countBobbyPossibleArrows(left, coinIndices, tiles) -
          countBobbyPossibleArrows(right, coinIndices, tiles) ||
        left - right,
    )
  const targetIndex = nearestCoinIndices[0]
  return {
    direction: getBobbyDirectionToward(sourceIndex, targetIndex),
    distance: Math.floor(nearestRank / 2),
  }
}

function pickRandomIndices(indices: number[], count: number) {
  const shuffled = [...indices]
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const randomIndex = Math.floor(Math.random() * (index + 1))
    const current = shuffled[index]
    shuffled[index] = shuffled[randomIndex]
    shuffled[randomIndex] = current
  }
  return shuffled.slice(0, count)
}

function createBobbyGame(): BobbyGame {
  const indices = Array.from(
    { length: bobbyGridSize * bobbyGridSize },
    (_value, index) => index,
  )
  const coinIndices = pickRandomIndices(indices, bobbyCoinCount)
  const bombIndices = pickRandomIndices(
    indices.filter((index) => !coinIndices.includes(index)),
    bobbyBombCount,
  )
  const tiles = indices.map((index): BobbyTile => ({
    kind: coinIndices.includes(index)
      ? 'coin'
      : bombIndices.includes(index)
        ? 'bomb'
        : 'empty',
    revealed: false,
  }))
  const startIndex = pickRandomIndices(
    indices.filter((index) => tiles[index].kind === 'empty'),
    1,
  )[0]
  const clue = getBobbyClue(startIndex, tiles)
  tiles[startIndex] = { ...tiles[startIndex], revealed: true, ...clue }

  return {
    tiles,
    lives: bobbyStartingLives,
    coinsCollected: 0,
  }
}

function createOpenMarket(now = Date.now()): ContactOpportunity[] {
  const people = [...openMarketPeople]
    .sort(() => Math.random() - 0.5)
    .slice(0, openMarketContactCount)
  const riskOptions = contactRisks

  return people.map((person, index) => {
    const risk = riskOptions[Math.floor(Math.random() * riskOptions.length)]
    const minimumReputation = [5, 8, 12, 18, 25, 35][index] ?? 5
    const minimumBalance = [500, 1500, 4000, 10_000, 30_000, 75_000][index] ?? 500
    const payoutBase = [350, 700, 1200, 2200, 4000, 7000][index] ?? 350
    const riskMultiplier: Record<ContactRisk, number> = {
      'High Risk': 2.5,
      Questionable: 1.6,
      Safe: 1,
      Philanthropic: 0.7,
    }

    return {
      id: `market-${now}-${index}-${Math.floor(Math.random() * 1_000_000)}`,
      name: person.name,
      business: person.business,
      risk,
      minimumReputation,
      minimumBalance,
      payout: Math.round(payoutBase * riskMultiplier[risk]),
      portrait: createSharkPortrait(),
      status: 'available',
    }
  })
}

function isContactOpportunity(value: unknown): value is ContactOpportunity {
  if (!isRecord(value)) return false
  return (
    typeof value.id === 'string' &&
    typeof value.name === 'string' &&
    typeof value.business === 'string' &&
    isOneOf(contactRisks, value.risk) &&
    (value.riskPercentage === undefined ||
      (typeof value.riskPercentage === 'number' &&
        Number.isFinite(value.riskPercentage) &&
        value.riskPercentage >= 0 &&
        value.riskPercentage <= 100)) &&
    typeof value.minimumReputation === 'number' &&
    Number.isFinite(value.minimumReputation) &&
    value.minimumReputation >= 1 &&
    typeof value.minimumBalance === 'number' &&
    Number.isFinite(value.minimumBalance) &&
    value.minimumBalance >= 0 &&
    typeof value.payout === 'number' &&
    Number.isFinite(value.payout) &&
    value.payout > 0 &&
    (value.payoutMax === undefined ||
      (typeof value.payoutMax === 'number' &&
        Number.isFinite(value.payoutMax) &&
        value.payoutMax >= value.payout)) &&
    (value.jobCost === undefined ||
      (typeof value.jobCost === 'number' &&
        Number.isFinite(value.jobCost) &&
        value.jobCost >= 0)) &&
    isPortraitPalette(value.portrait) &&
    (value.referredBy === undefined || typeof value.referredBy === 'string') &&
    (value.pastWork === undefined || typeof value.pastWork === 'boolean') &&
    isOneOf(contactOpportunityStatuses, value.status) &&
    (value.resolveAt === undefined ||
      (typeof value.resolveAt === 'number' && Number.isFinite(value.resolveAt))) &&
    (value.acceptanceChanceAtRequest === undefined ||
      (typeof value.acceptanceChanceAtRequest === 'number' &&
        Number.isFinite(value.acceptanceChanceAtRequest) &&
        value.acceptanceChanceAtRequest >= 0 &&
        value.acceptanceChanceAtRequest <= 100))
  )
}

function getReputation(
  bankBalance: number,
  riskLevel: number,
  credibleContactCount: number,
  hasAcceptedBobbyWork: boolean,
  bobbyReputationBonus: number,
) {
  if (!hasAcceptedBobbyWork) return 1

  const wealthReputation =
    Math.log10(Math.max(1, bankBalance) / startingCash) * 8
  return Math.min(
    100,
    Math.max(
      5,
      5 +
        wealthReputation +
        credibleContactCount * 2 -
        riskLevel * 0.5 +
        bobbyReputationBonus,
    ),
  )
}

type EmailMessage = {
  id: string
  sender: string
  address: string
  initials: string
  tone: 'rust' | 'olive'
  subject: string
  preview: string
  date: string
  body: string[]
  kind?: 'alias-setup'
}

const firstEmail: EmailMessage = {
  id: 'monthly-figures',
  sender: 'JabStep',
  address: 'jabstep@martingale.com',
  initials: 'JS',
  tone: 'olive',
  subject: 'Did you get into Martingale?',
  preview: 'Did you get into Martingale yet? Pick a display name...',
  date: 'Today, 9:42 AM',
  body: [
    'Yo new guy,',
    'Did you get into Martingale yet?',
    "Shit's lit, right? Make sure you put in what you want your little 'code name' so people know what to call you. If you end up changing your mind, just go back to that email later and confirm whatever new alias you're feeling.", 
    "I assume they gave you the rundown of how this shit works, right? If not, let me help you out a little. Obviously you already know Martingale is the site for assholes who need quick money.",
    "It's all about putting the odds back in your favor. They got everything you need here. Contacts who know how the markets move, what gonna hit big, the easiest idiots to scam, you name it",
    "You wanna clear your debts in a morally questionable way? You found the place. I'll keep in touch with you, trying to help out where I can, give you some good contacts, get you started.", 
    "Go check out the site a little. Maybe reach out to some sharks to get some starting cash and see who'll respond.",
    "oh , and once you get some money from a shark or two, reach out to Bobby in your contacts. I referred you to him. He's looking for miners right now.",
    "Let me know if you have any questions, I got you.",
    "Good Luck, \n JabStep"
  ],
}

const aliasSetupEmail: EmailMessage = {
  id: 'alias-setup',
  sender: 'Martingale Official',
  address: 'official@martingale.com',
  initials: 'MO',
  tone: 'rust',
  subject: 'Create your Martingale username',
  preview: 'Choose an alias to finish setting up your account.',
  date: 'Today, 8:55 AM',
  body: [
    'Welcome to Martingale.',
    'Choose a username to use as your alias on the site.',
  ],
  kind: 'alias-setup',
}

const startingEmails: EmailMessage[] = [
  firstEmail,
  aliasSetupEmail,
  {
    id: 'mongoose-payment-notice',
    sender: 'Mongoose Co.',
    address: 'billing@mongoose.moguls.com',
    initials: 'MC',
    tone: 'rust',
    subject: 'Payment deadline: $2.2 million due in 30 days',
    preview: 'Please arrange payment within 30 days of this notice.',
    date: 'Yesterday, 4:18 PM',
    body: [
      'Dear Customer,',
      'Our records indicate that an outstanding balance of $2,200,000.00 remains on your account. Please arrange for payment in full within 30 days of the date of this notice.',
      'If the balance is not paid within the stated period, Mongoose Co. will take further measures to recover the amount owed.',
      'Cheers,\nMongoose Co.',
    ],
  },
]

const originalRecipientEmailIds = new Set([
  firstEmail.id,
  aliasSetupEmail.id,
  'mongoose-payment-notice',
])

function requiresOpeningToMarkRead(email: EmailMessage) {
  const sender = email.sender.trim().toLowerCase()
  return sender === 'jabstep' || sender === 'mongoose co.'
}

function isProtectedEmail(email: EmailMessage) {
  return originalRecipientEmailIds.has(email.id) || requiresOpeningToMarkRead(email)
}

function isReplyEmail(value: unknown): value is EmailMessage {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    (value.id.startsWith('contact-reply:') || value.id.startsWith('shark-reply:')) &&
    typeof value.sender === 'string' &&
    typeof value.address === 'string' &&
    typeof value.initials === 'string' &&
    (value.tone === 'rust' || value.tone === 'olive') &&
    typeof value.subject === 'string' &&
    typeof value.preview === 'string' &&
    typeof value.date === 'string' &&
    Array.isArray(value.body) &&
    value.body.every((paragraph) => typeof paragraph === 'string') &&
    value.kind === undefined
  )
}

function getReplyEmailAddress(sender: string, company: string) {
  const normalize = (text: string) =>
    text.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]/g, '')
  const names = sender.trim().split(/\s+/).map(normalize).filter(Boolean)
  const mailbox = names.length > 1 ? `${names[0]}.${names.at(-1)}` : names[0]
  const domain = normalize(company).slice(0, 63)
  return `${mailbox || 'contact'}@${domain || 'martingale'}.com`
}

function createReplyEmail(
  id: string,
  sender: string,
  company: string,
  resolvedAt: number,
  accepted: boolean,
  subject: string,
  preview: string,
  details: string[],
): EmailMessage {
  return {
    id,
    sender,
    address: getReplyEmailAddress(sender, company),
    initials: sender.split(/\s+/).slice(0, 2)
      .map((word) => word.charAt(0).toUpperCase()).join(''),
    tone: accepted ? 'olive' : 'rust',
    subject,
    preview,
    body: [preview, ...details],
    date: new Date(resolvedAt).toLocaleString('en-US'),
  }
}

function addReplyEmail(current: EmailMessage[], reply: EmailMessage) {
  return current.some((email) => email.id === reply.id) ? current : [reply, ...current]
}

function formatCurrency(amount: number) {
  return amount.toLocaleString('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
  })
}

function getRepaymentRate(deal: SharkDeal) {
  return deal.amount > 0
    ? Math.round((deal.repaymentDue / deal.amount) * 100)
    : 0
}

function formatCountdown(seconds: number) {
  if (seconds < 60) return `${seconds}s`
  const minutes = Math.floor(seconds / 60)
  const remainingSeconds = seconds % 60
  return `${minutes}:${String(remainingSeconds).padStart(2, '0')}`
}

const savedGameKey = 'martingale.local-save.v1'
const siteBehindTheScenesMessages = [
  "I tidied up some stock market records. The rest of your site records are intact. You're welcome; try to keep up.",
  'I double-checked your portfolio totals. The math is behaving itself, unlike some people.',
  'I checked the market clock and lined up the next update. I know, competence is unsettling.',
  'I gave your site records a once-over. Nothing wandered off, for once. You’re welcome.',
  'Your account summary is ready when you are. I made it look effortless. You’re welcome again.',
  'Your numbers are all in order. Your decisions remain a developing situation.',
  'I kept your account tidy. Your choices, alas, are outside my job description.',
]
const siteDebtMessages = [
  'I checked your outstanding balance. It’s still there—unlike your excuse that you’d handle it later.',
  'Your debt ledger is up to date. Apparently, “I’ll deal with it later” isn’t a recognized payment method.',
]
const siteNoticeDuration = 10_000
const sharkPatienceRequestLimit = 10
const sharkProspectStatuses = [
  'available',
  'pending',
  'approved',
  'declined',
] as const

type SavedGame = {
  version: 1
  activeTab: Tab
  hasUnreadEmail: boolean
  hasUnreadReferrals: boolean
  seenEmailIds?: string[]
  contactReplyEmails?: EmailMessage[]
  selectedEmailId: string
  alias: string
  aliasCreated: boolean
  bankBalance: number
  rouletteHistory?: number[]
  mongooseDebtRemaining?: number
  sharkProspects: SharkProspect[]
  sharkDeals: SharkDeal[]
  sharkRefreshAt: number
  sharkRefreshDue: boolean
  waitingOnPendingReplies: boolean
  sharkPatience?: Record<SharkCompany, number>
  marketState?: MarketState
  openMarket: ContactOpportunity[]
  referrals: ContactOpportunity[]
  drafts: ContactOpportunity[]
  draftDefaultsApplied: boolean
  swatDraftApplied?: boolean
  contactRefreshAt: number
  riskLevel: number
  completedContactIds: string[]
  bobbyReputationBonus: number
}

type SavedGameLoadResult = {
  savedGame: SavedGame | null
  error: string | null
  warning: string | null
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isOneOf<T extends readonly string[]>(
  values: T,
  value: unknown,
): value is T[number] {
  return typeof value === 'string' && values.some((candidate) => candidate === value)
}

function isPortraitPalette(value: unknown): value is PortraitPalette {
  if (!isRecord(value)) return false
  return (
    typeof value.background === 'string' &&
    typeof value.hair === 'string' &&
    typeof value.shirt === 'string' &&
    (value.skin === undefined || typeof value.skin === 'string') &&
    (value.hairStyle === undefined ||
      isOneOf(portraitHairStyles, value.hairStyle)) &&
    (value.faceShape === undefined ||
      isOneOf(portraitFaceShapes, value.faceShape)) &&
    (value.facialHair === undefined ||
      isOneOf(portraitFacialHair, value.facialHair)) &&
    (value.glasses === undefined ||
      isOneOf(portraitGlasses, value.glasses)) &&
    (value.accessory === undefined ||
      isOneOf(portraitAccessories, value.accessory))
  )
}

function isSharkProspect(value: unknown): value is SharkProspect {
  if (!isRecord(value)) return false
  return (
    typeof value.id === 'string' &&
    typeof value.name === 'string' &&
    isOneOf(sharkCompanies, value.company) &&
    isOneOf(sharkCustomerTypes, value.customerType) &&
    typeof value.amount === 'number' &&
    Number.isFinite(value.amount) &&
    value.amount >= 0 &&
    value.amount <= sharkOfferRanges[value.customerType].max &&
    (value.interestRate === undefined || isValidInterestRate(value.interestRate)) &&
    isPortraitPalette(value.portrait) &&
    isOneOf(sharkProspectStatuses, value.status) &&
    (value.resolveAt === undefined ||
      (typeof value.resolveAt === 'number' &&
        Number.isFinite(value.resolveAt))) &&
    (value.trustAtRequest === undefined ||
      (typeof value.trustAtRequest === 'number' &&
        Number.isFinite(value.trustAtRequest) &&
        value.trustAtRequest >= 0 &&
        value.trustAtRequest <= 100)) &&
    (value.status !== 'pending' ||
      (typeof value.resolveAt === 'number' &&
        typeof value.trustAtRequest === 'number'))
  )
}

function isValidInterestRate(value: unknown): value is number {
  return (
    typeof value === 'number' &&
    Number.isInteger(value) &&
    value >= 25 &&
    value <= 100
  )
}

function isSharkPatience(
  value: unknown,
): value is Record<SharkCompany, number> {
  if (!isRecord(value)) return false
  return sharkCompanies.every(
    (company) =>
      typeof value[company] === 'number' &&
      Number.isFinite(value[company]) &&
      value[company] >= 0,
  )
}

function normalizeSharkPatience(value: unknown): Record<SharkCompany, number> {
  const patience = createSharkPatience()
  if (!isRecord(value)) return patience

  sharkCompanies.forEach((company) => {
    const savedValue = value[company]
    if (
      typeof savedValue === 'number' &&
      Number.isFinite(savedValue) &&
      savedValue >= 0
    ) {
      patience[company] = savedValue
    }
  })

  return patience
}

function isSharkDeal(value: unknown): value is SharkDeal {
  if (!isRecord(value)) return false
  return (
    typeof value.id === 'string' &&
    typeof value.name === 'string' &&
    isOneOf(sharkCompanies, value.company) &&
    isPortraitPalette(value.portrait) &&
    typeof value.amount === 'number' &&
    Number.isFinite(value.amount) &&
    value.amount >= 0 &&
    (value.acquiredAt === undefined ||
      (typeof value.acquiredAt === 'number' &&
        Number.isFinite(value.acquiredAt))) &&
    typeof value.repaymentDue === 'number' &&
    Number.isFinite(value.repaymentDue) &&
    value.repaymentDue >= value.amount &&
    typeof value.outstanding === 'number' &&
    Number.isFinite(value.outstanding) &&
    value.outstanding >= 0 &&
    value.outstanding <= value.repaymentDue &&
    typeof value.repaid === 'boolean'
  )
}

function isStockQuote(value: unknown): value is StockQuote {
  if (!isRecord(value)) return false
  const company = marketCompanies.find(
    (candidate) =>
      candidate.id === value.id && candidate.name === value.company,
  )
  return (
    company !== undefined &&
    typeof value.price === 'number' &&
    Number.isFinite(value.price) &&
    value.price > 0 &&
    typeof value.previousPrice === 'number' &&
    Number.isFinite(value.previousPrice) &&
    value.previousPrice > 0 &&
    Array.isArray(value.history) &&
    value.history.length > 0 &&
    value.history.length <= marketHistoryLimit &&
    value.history.every(
      (price) =>
        typeof price === 'number' && Number.isFinite(price) && price > 0,
    ) &&
    typeof value.ownedShares === 'number' &&
    Number.isSafeInteger(value.ownedShares) &&
    value.ownedShares >= 0
  )
}

function isMarketState(value: unknown): value is MarketState {
  if (!isRecord(value)) return false
  return (
    Array.isArray(value.stocks) &&
    value.stocks.length === marketCompanies.length &&
    value.stocks.every(isStockQuote) &&
    new Set(value.stocks.map((stock) => stock.id)).size ===
      marketCompanies.length &&
    typeof value.cycleStartedAt === 'number' &&
    Number.isFinite(value.cycleStartedAt) &&
    typeof value.portfolioBaseline === 'number' &&
    Number.isFinite(value.portfolioBaseline) &&
    value.portfolioBaseline >= 0 &&
    typeof value.portfolioBaselineAt === 'number' &&
    Number.isFinite(value.portfolioBaselineAt) &&
    typeof value.lastUpdatedAt === 'number' &&
    Number.isFinite(value.lastUpdatedAt)
  )
}

function normalizeMarketState(value: unknown, now: number): MarketState {
  if (isMarketState(value)) return value

  const fallback = createMarketState(now)
  if (!isRecord(value)) return fallback

  const savedStocks = Array.isArray(value.stocks) ? value.stocks : []
  const stocks = fallback.stocks.map((stock) => {
    const savedStock = savedStocks.find(
      (candidate) =>
        isRecord(candidate) &&
        candidate.id === stock.id &&
        candidate.company === stock.company,
    )
    if (!isRecord(savedStock)) return stock

    const price =
      typeof savedStock.price === 'number' &&
      Number.isFinite(savedStock.price) &&
      savedStock.price > 0
        ? savedStock.price
        : stock.price
    const history = Array.isArray(savedStock.history)
      ? savedStock.history
          .filter(
            (point): point is number =>
              typeof point === 'number' && Number.isFinite(point) && point > 0,
          )
          .slice(-marketHistoryLimit)
      : []
    return {
      ...stock,
      price,
      previousPrice:
        typeof savedStock.previousPrice === 'number' &&
        Number.isFinite(savedStock.previousPrice) &&
        savedStock.previousPrice > 0
          ? savedStock.previousPrice
          : price,
      history: history.length > 0 ? history : [price, price],
      ownedShares:
        typeof savedStock.ownedShares === 'number' &&
        Number.isSafeInteger(savedStock.ownedShares) &&
        savedStock.ownedShares >= 0
          ? savedStock.ownedShares
          : 0,
    }
  })

  return {
    stocks,
    cycleStartedAt:
      typeof value.cycleStartedAt === 'number' &&
      Number.isFinite(value.cycleStartedAt)
        ? value.cycleStartedAt
        : now,
    portfolioBaseline:
      typeof value.portfolioBaseline === 'number' &&
      Number.isFinite(value.portfolioBaseline) &&
      value.portfolioBaseline >= 0
        ? value.portfolioBaseline
        : getPortfolioValue(stocks),
    portfolioBaselineAt:
      typeof value.portfolioBaselineAt === 'number' &&
      Number.isFinite(value.portfolioBaselineAt)
        ? value.portfolioBaselineAt
        : now,
    lastUpdatedAt:
      typeof value.lastUpdatedAt === 'number' &&
      Number.isFinite(value.lastUpdatedAt)
        ? value.lastUpdatedAt
        : now,
  }
}

function isSavedGame(value: unknown): value is SavedGame {
  if (!isRecord(value)) return false
  return (
    value.version === 1 &&
    isOneOf(tabs, value.activeTab) &&
    typeof value.hasUnreadEmail === 'boolean' &&
    typeof value.hasUnreadReferrals === 'boolean' &&
    (value.seenEmailIds === undefined ||
      (Array.isArray(value.seenEmailIds) &&
        value.seenEmailIds.every((id) => typeof id === 'string'))) &&
    typeof value.selectedEmailId === 'string' &&
    (value.contactReplyEmails === undefined ||
      (Array.isArray(value.contactReplyEmails) &&
        value.contactReplyEmails.every(isReplyEmail))) &&
    (startingEmails.some((email) => email.id === value.selectedEmailId) ||
      value.contactReplyEmails?.some((email) => email.id === value.selectedEmailId) === true) &&
    typeof value.alias === 'string' &&
    value.alias.length <= 32 &&
    typeof value.aliasCreated === 'boolean' &&
    (!value.aliasCreated || value.alias.trim().length > 0) &&
    typeof value.bankBalance === 'number' &&
    Number.isFinite(value.bankBalance) &&
    value.bankBalance >= 0 &&
    (value.rouletteHistory === undefined ||
      (Array.isArray(value.rouletteHistory) &&
        value.rouletteHistory.length <= 10 &&
        value.rouletteHistory.every(
          (number) =>
            typeof number === 'number' &&
            Number.isInteger(number) &&
            number >= 0 &&
            number <= 36,
        ))) &&
    (value.mongooseDebtRemaining === undefined ||
      (typeof value.mongooseDebtRemaining === 'number' &&
        Number.isFinite(value.mongooseDebtRemaining) &&
        value.mongooseDebtRemaining >= 0 &&
        value.mongooseDebtRemaining <= startingDebt)) &&
    Array.isArray(value.sharkProspects) &&
    value.sharkProspects.length === sharkContactCount &&
    value.sharkProspects.every(isSharkProspect) &&
    Array.isArray(value.sharkDeals) &&
    value.sharkDeals.every(isSharkDeal) &&
    typeof value.sharkRefreshAt === 'number' &&
    Number.isFinite(value.sharkRefreshAt) &&
    typeof value.sharkRefreshDue === 'boolean' &&
    typeof value.waitingOnPendingReplies === 'boolean' &&
    (value.sharkPatience === undefined ||
      isSharkPatience(value.sharkPatience)) &&
    Array.isArray(value.openMarket) &&
    value.openMarket.every(isContactOpportunity) &&
    Array.isArray(value.referrals) &&
    value.referrals.every(isContactOpportunity) &&
    Array.isArray(value.drafts) &&
    value.drafts.every(isContactOpportunity) &&
    typeof value.draftDefaultsApplied === 'boolean' &&
    typeof value.contactRefreshAt === 'number' &&
    Number.isFinite(value.contactRefreshAt) &&
    typeof value.riskLevel === 'number' &&
    Number.isFinite(value.riskLevel) &&
    value.riskLevel >= 0 &&
    value.riskLevel <= 100 &&
    Array.isArray(value.completedContactIds) &&
    value.completedContactIds.every((id) => typeof id === 'string') &&
    typeof value.bobbyReputationBonus === 'number' &&
    Number.isFinite(value.bobbyReputationBonus) &&
    value.bobbyReputationBonus >= 0
  )
}

function migrateSavedGameExtensions(value: unknown) {
  if (!isRecord(value)) return { value, warning: null }

  const migrated: Record<string, unknown> = { ...value }
  if (Array.isArray(value.contactReplyEmails)) {
    migrated.contactReplyEmails = value.contactReplyEmails.map((email: unknown) => {
      if (!isReplyEmail(email)) return email

      const company =
        email.address === 'sharks@martingale.com'
          ? sharkCompanies.find((name) => email.preview.includes(`from ${name} was`))
          : email.address === 'contacts@martingale.com'
            ? email.subject.match(/^(.+) request (?:accepted|declined)$/)?.[1]
            : undefined
      return company ? { ...email, address: getReplyEmailAddress(email.sender, company) } : email
    })
  }
  const migrationTime = Date.now()
  let repairedOfferRates = false
  let repairedPatience = false
  let repairedMarketState = false
  if (!Array.isArray(value.openMarket)) {
    migrated.openMarket = createOpenMarket(migrationTime)
  } else {
    migrated.openMarket = value.openMarket.map((opportunity) =>
      isRecord(opportunity) && opportunity.status === 'completed'
        ? { ...opportunity, status: 'accepted' }
        : opportunity,
    )
  }
  if (!Array.isArray(value.referrals)) {
    migrated.referrals = [createBobbyReferral()]
  } else {
    migrated.referrals = value.referrals.map((referral) => {
      if (!isRecord(referral)) return referral
      const currentReferral =
        referral.status === 'completed'
          ? { ...referral, status: 'accepted' }
          : referral

      if (referral.id !== 'referral-bobby-shingles') return currentReferral

      const updatedBobby: Record<string, unknown> = {
        ...currentReferral,
        minimumBalance: 100,
        risk: 'Safe',
        payout: 50,
        payoutMax: 200,
      }
      return updatedBobby
    })
  }
  if (!Array.isArray(value.drafts)) {
    migrated.drafts = []
  } else {
    migrated.drafts = value.drafts.map((draft) =>
      isRecord(draft) && draft.id === idThftDraftId
        ? {
            ...draft,
            risk: 'Questionable',
            riskPercentage: undefined,
            payout: 300,
            payoutMax: 1_000,
            jobCost: 200,
          }
        : draft,
    )
  }
  if (value.draftDefaultsApplied !== true) {
    const drafts = migrated.drafts as unknown[]
    if (
      !drafts.some(
        (draft) => isRecord(draft) && draft.id === idThftDraftId,
      )
    ) {
      migrated.drafts = [createIdThftDraft(), ...drafts]
    }
    migrated.draftDefaultsApplied = true
  }
  if (value.swatDraftApplied !== true) {
    const drafts = Array.isArray(migrated.drafts) ? (migrated.drafts as unknown[]) : []
    if (!drafts.some((draft) => isRecord(draft) && draft.id === swatRouletteDraftId)) {
      migrated.drafts = [...drafts, createSwatRouletteDraft()]
    }
    migrated.swatDraftApplied = true
  }
  if (typeof value.hasUnreadReferrals !== 'boolean') {
    migrated.hasUnreadReferrals = true
  }
  if (typeof value.contactRefreshAt !== 'number') {
    migrated.contactRefreshAt = migrationTime + contactRefreshInterval
  }
  if (typeof value.riskLevel !== 'number') migrated.riskLevel = 0
  else if (value.riskLevel > 100) migrated.riskLevel = 100
  if (!Array.isArray(value.completedContactIds)) {
    migrated.completedContactIds = []
  }
  if (
    typeof value.bobbyReputationBonus !== 'number' ||
    !Number.isFinite(value.bobbyReputationBonus) ||
    value.bobbyReputationBonus < 0
  ) {
    migrated.bobbyReputationBonus = 0
  }

  if (Array.isArray(value.sharkProspects)) {
    migrated.sharkProspects = value.sharkProspects.map((prospect) => {
      if (!isRecord(prospect)) {
        return prospect
      }

      const compatibleProspect = { ...prospect }
      if (
        isOneOf(sharkCustomerTypes, compatibleProspect.customerType) &&
        typeof compatibleProspect.amount === 'number' &&
        Number.isFinite(compatibleProspect.amount)
      ) {
        compatibleProspect.amount = Math.min(
          compatibleProspect.amount,
          sharkOfferRanges[compatibleProspect.customerType].max,
        )
      }

      if (
        compatibleProspect.interestRate !== undefined &&
        !isValidInterestRate(compatibleProspect.interestRate)
      ) {
        repairedOfferRates = true
        delete compatibleProspect.interestRate
      }
      return compatibleProspect
    })
  }

  if (
    value.sharkPatience !== undefined &&
    !isSharkPatience(value.sharkPatience)
  ) {
    migrated.sharkPatience = normalizeSharkPatience(value.sharkPatience)
    repairedPatience = true
  }

  if (
    value.marketState !== undefined &&
    !isMarketState(value.marketState)
  ) {
    migrated.marketState = normalizeMarketState(value.marketState, Date.now())
    repairedMarketState = true
  }

  const repairedSections = [
    repairedOfferRates ? 'shark offer rates' : null,
    repairedPatience ? 'shark patience levels' : null,
    repairedMarketState ? 'stock market records' : null,
  ].filter((section) => section !== null)

  return {
    value: migrated,
    warning:
      repairedSections.length > 0
        ? `I tidied up some ${repairedSections.join(' and ')}. The rest of your site records are intact. You're welcome.`
        : null,
  }
}

function loadSavedGame(): SavedGameLoadResult {
  let serialized: string | null
  try {
    serialized = window.localStorage.getItem(savedGameKey)
  } catch {
    return {
      savedGame: null,
      error:
        'This browser won’t let the site read its records. Check your site-storage settings; progress may not stick.',
      warning: null,
    }
  }
  if (serialized === null) {
    return { savedGame: null, error: null, warning: null }
  }

  let parsed: unknown
  try {
    parsed = JSON.parse(serialized)
  } catch {
    return {
      savedGame: null,
      error:
        'The site’s records are unreadable, so I left them untouched rather than inventing your history. Check that the browser’s stored records are intact.',
      warning: null,
    }
  }
  if (
    isRecord(parsed) &&
    (parsed.activeTab === 'Casino' || parsed.activeTab === 'Scams')
  ) {
    parsed = {
      ...parsed,
      activeTab:
        parsed.activeTab === 'Casino' ? 'Play the Odds' : 'Get Rich Quick',
    }
  }
  const migration = migrateSavedGameExtensions(parsed)
  parsed = migration.value
  if (!isSavedGame(parsed)) {
    return {
      savedGame: null,
      error:
        'The site’s records don’t add up, so I left them untouched instead of making up your history. Refresh after the latest site update; the original records are still here.',
      warning: null,
    }
  }

  const pendingRequestIds = new Set(
    parsed.sharkProspects
      .filter((prospect) => prospect.status === 'pending')
      .sort((left, right) => (left.resolveAt ?? 0) - (right.resolveAt ?? 0))
      .slice(0, maxPendingSharkRequests)
      .map((prospect) => prospect.id),
  )
  const portraitsById = new Map<string, PortraitPalette>()
  const sharkProspects = parsed.sharkProspects.map((prospect) => {
    const portrait =
      prospect.portrait.faceShape === undefined ||
      prospect.portrait.facialHair === undefined ||
      prospect.portrait.glasses === undefined ||
      prospect.portrait.accessory === undefined
        ? createSharkPortrait()
        : prospect.portrait
    portraitsById.set(prospect.id, portrait)
    const requestWasCancelled =
      prospect.status === 'pending' && !pendingRequestIds.has(prospect.id)
    return {
      ...prospect,
      portrait,
      status: requestWasCancelled ? 'available' : prospect.status,
      resolveAt: requestWasCancelled ? undefined : prospect.resolveAt,
      trustAtRequest: requestWasCancelled
        ? undefined
        : prospect.trustAtRequest,
    }
  })
  const migrationTime = Date.now()
  const sharkDeals = parsed.sharkDeals.map((deal, index) => ({
    ...deal,
    portrait: portraitsById.get(deal.id) ?? deal.portrait,
    acquiredAt:
      deal.acquiredAt ??
      migrationTime - (parsed.sharkDeals.length - index) * 1000,
  }))
  const sharkPatience = normalizeSharkPatience(parsed.sharkPatience)
  const sharkProspectsWithInterest = sharkProspects.map((prospect) => ({
    ...prospect,
    interestRate:
      prospect.interestRate ??
      getInterestRate(
        getCompanyTrust(prospect.company, sharkDeals, sharkPatience),
      ),
  }))

  return {
    savedGame: {
      ...parsed,
      sharkProspects: sharkProspectsWithInterest,
      sharkDeals,
      sharkPatience,
    },
    error: null,
    warning: migration.warning,
  }
}

function ContactAvatar({
  name,
  background,
  hair,
  shirt,
  className = 'contact-avatar',
  skin = '#a27e61',
  hairStyle = 'swept',
  faceShape = 'oval',
  facialHair = 'none',
  glasses = 'none',
  accessory = 'none',
}: PortraitPalette & { name: string; className?: string }) {
  const backHairPath = backHairPaths[hairStyle]
  const frontHairPath = frontHairPaths[hairStyle]
  const facePath =
    faceShape === 'round'
      ? 'M16 19c0-7 5-11 12-11s12 4 12 11l-1 10c-1 7-5 11-11 12-6-1-10-5-11-12z'
      : faceShape === 'angular'
        ? 'M17 17c0-7 4-10 11-10s11 3 11 10l-1 12-10 12-10-12z'
        : 'M17 18c0-6 4-9 11-9s11 3 11 9l-1 12c-1 5-4 9-10 10-6-1-9-5-10-10z'

  return (
    <svg
      className={className}
      viewBox="0 0 56 56"
      role="img"
      aria-label={`${name} profile picture`}
    >
      <circle cx="28" cy="28" r="28" fill={background} />
      <path d="M5 56c1-12 9-20 23-20s22 8 23 20" fill={shirt} />
      {hairStyle !== 'bald' && (
        <path
          d={backHairPath}
          fill={hair}
          stroke="#40352b"
          strokeWidth="1.5"
        />
      )}
      <path d="M23 35h10v9H23z" fill={skin} />
      <path d={facePath} fill={skin} />
      {hairStyle !== 'bald' && <path d={frontHairPath} fill={hair} />}
      {hairStyle === 'braided' && (
        <g
          fill="none"
          stroke={hair}
          strokeLinecap="round"
          strokeWidth="2"
        >
          <path d="M12 24v24m32-24v24" />
          <path d="m12 30 3 3-3 3 3 3-3 3m32-12-3 3 3 3-3 3 3 3" />
        </g>
      )}
      {hairStyle === 'ponytail' && (
        <circle
          cx="43"
          cy="31"
          r="1.8"
          fill="#bd7652"
          stroke={hair}
          strokeWidth="1"
        />
      )}
      {hairStyle === 'curly' && (
        <g fill={hair}>
          <circle cx="17" cy="14" r="4" />
          <circle cx="23" cy="9" r="4" />
          <circle cx="30" cy="8" r="4" />
          <circle cx="37" cy="11" r="4" />
          <circle cx="41" cy="17" r="4" />
        </g>
      )}
      {facialHair === 'beard' && (
        <path
          d="M18 29c2 3 3 8 10 10 7-2 8-7 10-10l-4 2-1 4H23l-1-4z"
          fill={hair}
          opacity=".88"
        />
      )}
      {facialHair === 'stubble' && (
        <path
          d="M20 31c2 4 4 6 8 7 4-1 6-3 8-7l-2 7-6 3-6-3z"
          fill={hair}
          opacity=".5"
        />
      )}
      {facialHair === 'mustache' && (
        <path
          d="M22 31c2-2 4-2 6 0 2-2 4-2 6 0l-2 3-4-1-4 1z"
          fill={hair}
          opacity=".9"
        />
      )}
      <path
        d="M21 27h4m6 0h4"
        stroke="#36271e"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path
        d="M25 33h6"
        fill="none"
        stroke="#644536"
        strokeLinecap="round"
      />
      {glasses === 'round' && (
        <g fill="none" stroke="#211b18" strokeWidth="1.5">
          <circle cx="23" cy="27" r="5" />
          <circle cx="34" cy="27" r="5" />
          <path d="M28 27h1" />
        </g>
      )}
      {glasses === 'square' && (
        <g fill="none" stroke="#211b18" strokeWidth="1.5">
          <rect x="18" y="23" width="10" height="8" rx="1" />
          <rect x="30" y="23" width="10" height="8" rx="1" />
          <path d="M28 27h2" />
        </g>
      )}
      {accessory === 'earring' && (
        <circle cx="42" cy="32" r="1.5" fill="#d2b178" />
      )}
      {accessory === 'scar' && (
        <path
          d="m34 17 4 5"
          fill="none"
          stroke="#6b3f36"
          strokeLinecap="round"
          strokeWidth="1.5"
        />
      )}
    </svg>
  )
}

function OddsIllustration({
  game,
}: {
  game: OddsOption
}) {
  if (game === 'Casino') {
    return (
      <svg className="odds-illustration" viewBox="0 0 140 120" aria-hidden="true">
        <circle
          cx="70"
          cy="60"
          r="46"
          fill="#401a15"
          stroke="#c27b50"
          strokeWidth="4"
        />
        <circle
          cx="70"
          cy="60"
          r="34"
          fill="#7e3524"
          stroke="#e0b780"
          strokeWidth="2"
        />
        <g fill="#ead0a2">
          <rect x="65" y="12" width="10" height="17" rx="2" />
          <rect x="65" y="91" width="10" height="17" rx="2" />
          <rect x="22" y="55" width="17" height="10" rx="2" />
          <rect x="101" y="55" width="17" height="10" rx="2" />
          <rect
            x="65"
            y="12"
            width="10"
            height="17"
            rx="2"
            transform="rotate(45 70 60)"
          />
          <rect
            x="65"
            y="12"
            width="10"
            height="17"
            rx="2"
            transform="rotate(135 70 60)"
          />
          <rect
            x="65"
            y="12"
            width="10"
            height="17"
            rx="2"
            transform="rotate(225 70 60)"
          />
          <rect
            x="65"
            y="12"
            width="10"
            height="17"
            rx="2"
            transform="rotate(315 70 60)"
          />
        </g>
        <circle
          cx="70"
          cy="60"
          r="21"
          fill="#281511"
          stroke="#d7aa75"
          strokeWidth="2"
        />
        <text
          x="70"
          y="69"
          fill="#e6c18c"
          fontFamily="Georgia, serif"
          fontSize="27"
          fontWeight="700"
          textAnchor="middle"
        >
          $
        </text>
      </svg>
    )
  }

  if (game === 'Stock Market') {
    return (
      <svg className="odds-illustration" viewBox="0 0 140 120" aria-hidden="true">
        <g
          fill="none"
          stroke="#594438"
          strokeDasharray="3 5"
          strokeWidth="1.5"
        >
          <path d="M18 28h108M18 51h108M18 74h108M18 97h108" />
        </g>
        <path
          d="M18 13v91h111"
          fill="none"
          stroke="#a78b71"
          strokeWidth="2"
        />
        <g fill="#75402e" stroke="#b56945" strokeWidth="1.5">
          <rect x="29" y="72" width="12" height="25" rx="1" />
          <rect x="51" y="57" width="12" height="40" rx="1" />
          <rect x="73" y="64" width="12" height="33" rx="1" />
          <rect x="95" y="39" width="12" height="58" rx="1" />
        </g>
        <path
          d="m25 66 23-19 20 9 23-22 24-12"
          fill="none"
          stroke="#d9ad76"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="4"
        />
        <path d="m107 20 9 1-3 9" fill="none" stroke="#d9ad76" strokeWidth="3" />
        <g fill="#ead0a2" stroke="#6b3927" strokeWidth="2">
          <circle cx="25" cy="66" r="4" />
          <circle cx="48" cy="47" r="4" />
          <circle cx="68" cy="56" r="4" />
          <circle cx="91" cy="34" r="4" />
          <circle cx="115" cy="22" r="4" />
        </g>
      </svg>
    )
  }

  return (
    <svg className="odds-illustration" viewBox="0 0 140 120" aria-hidden="true">
      <g
        fill="#9a5c3a"
        stroke="#e0aa73"
        strokeLinejoin="round"
        strokeWidth="2"
      >
        <path d="M37 43c-7-2-10-8-12-14-2-4-6-2-5 2 1 9 6 16 15 21z" />
        <path d="M43 62c-2 10-7 17-13 22l-7 7 7 4 12-6c8-6 10-14 15-22z" />
        <path d="M56 67c-3 9 2 14-1 22l-5 9 7 3 12-11c5-7 2-15 5-22z" />
        <path d="M84 64c2 9 2 15-2 23l-4 9 7 3 10-11c5-8 1-16 5-24z" />
        <path d="M94 58c7 6 9 14 14 19l10 3 4-6-10-6c-4-6-5-13-11-18z" />
        <path d="M38 42c8-11 30-14 47-6 10 5 16 13 14 23-3 11-16 17-34 16-18-1-30-8-34-18-2-6 1-12 7-15z" />
        <path d="M82 42c7-8 9-17 16-23l10-6 3-8 6 9 11 2 8 7-5 6-12-1-8 8-7 18-9 10z" />
        <path d="m105 17-2-9 7 7" fill="#d49a67" />
        <path d="M54 38c8-7 20-7 28-1l-4 10-19 1z" fill="#51271c" />
        <path d="M37 43c-7-2-10-8-12-14-2-4-6-2-5 2 1 9 6 16 15 21z" fill="#6f3a29" />
        <path d="M85 34c5-5 8-11 10-16l3 2-3 15" fill="#51271c" />
      </g>
      <circle cx="121" cy="24" r="1.7" fill="#201411" />
      <path d="m23 91 8 1-1 5-9 1zm26 7 8 2-2 5-9-2zm28-2 8 3-2 5-9-3zm38-27 8 3-2 5-8-3z" fill="#2b1912" />
    </svg>
  )
}

type PlayableCasinoGame = 'Blackjack' | 'Roulette' | 'Plinko' | 'Craps'

type CasinoExitReport = {
  scope: 'game' | 'casino'
  game?: PlayableCasinoGame
  net: number
  leftGameBeforeExit?: boolean
  message: string
}

const casinoReportMessages = {
  won: [
    "Clean work. Don't let it go to your head.",
    'Not bad. Try to look like you expected that.',
    'Nice little payday. No need for a victory lap.',
    'Well played. Keep the celebrations under control.',
    "You came out ahead. Let's act surprised later.",
    'Profit secured. Carry on.',
  ],
  lost: [
    "You paid the house for a lesson it didn't even teach. Impressive.",
    'The house thanks you for your donation. Very generous.',
    'Your bankroll took a field trip and forgot to come back.',
    'That strategy had confidence. The results were less committed.',
    "The wheel won this round. Don't take it personally; it can't read.",
    "You made the casino's day. Hope it sends a thank-you card.",
  ],
  even: [
    'All that suspense for absolutely no financial character development.',
    'You spent time here to end up exactly where you started. Efficient.',
    'A thrilling journey from your money back to your money.',
    'Neither richer nor poorer. The wheel has achieved paperwork.',
    'You broke even. Boldly refusing to make progress in either direction.',
    'Money unchanged. Drama unnecessary.',
  ],
} as const

const casinoReportAfterGameMessages = {
  won: [
    'You left the table and still walked out ahead. Keep it casual.',
    'Game over, casino behind you, profit in hand. Nice and quiet.',
    "You made it out ahead. Let's not call it a system.",
    'One game at a time, then out the door with a little extra. Smooth.',
    'You took the win and left. Honestly, the most sensible play.',
  ],
  lost: [
    'You left the table, then the casino. Eventually, a sound decision.',
    'The house got paid, but at least you knew when to leave.',
    'You lost at the game and won the race to the exit.',
    "The bankroll's lighter; the exit timing was finally decent.",
    'You gave the casino money, then denied it an encore. Progress.',
  ],
  even: [
    'You left the game and the casino without moving your balance. Efficient.',
    'Same bankroll, one fewer casino visit. Call that a clean exit.',
    "You walked away exactly even. The wheel's paperwork was for nothing.",
    'No money gained, no money lost, no reason to come back for a rematch.',
    'You left with the same cash and a story about almost something.',
  ],
} as const

function createCasinoExitReport(
  scope: CasinoExitReport['scope'],
  net: number,
  leftGameBeforeExit = false,
): CasinoExitReport {
  const outcome = net > 0 ? 'won' : net < 0 ? 'lost' : 'even'
  const messages =
    scope === 'casino' && leftGameBeforeExit
      ? casinoReportAfterGameMessages[outcome]
      : casinoReportMessages[outcome]

  return {
    scope,
    net,
    leftGameBeforeExit,
    message: messages[Math.floor(Math.random() * messages.length)],
  }
}

function CasinoExitReportModal({
  report,
  onDismiss,
}: {
  report: CasinoExitReport
  onDismiss: () => void
}) {
  return (
    <div className="casino-report-backdrop">
      <section
        className="casino-report"
        role="dialog"
        aria-modal="true"
        aria-labelledby="casino-report-title"
        aria-describedby="casino-report-result casino-report-message"
      >
        <p className="casino-report-kicker">
          {report.scope === 'game' ? 'GAME SESSION' : 'CASINO SESSION'}
        </p>
        <h2 id="casino-report-title">
          {report.scope === 'game' ? `${report.game} report` : 'Casino report'}
        </h2>
        <p
          id="casino-report-result"
          className={`casino-report-result${report.net > 0 ? ' won' : report.net < 0 ? ' lost' : ''}`}
        >
          {report.net > 0
            ? `You won ${formatCurrency(report.net)}`
            : report.net < 0
              ? `You lost ${formatCurrency(Math.abs(report.net))}`
              : 'Broke even — no net change'}
        </p>
        <p id="casino-report-message" className="casino-report-message">
          {report.message}
        </p>
        <button
          className="casino-report-dismiss"
          type="button"
          autoFocus
          onClick={onDismiss}
        >
          Continue
        </button>
      </section>
    </div>
  )
}

function CasinoLobby({
  onClose,
  onOpenGame,
  report,
  onDismissReport,
}: {
  onClose: () => void
  onOpenGame: (game: PlayableCasinoGame) => void
  report: CasinoExitReport | null
  onDismissReport: () => void
}) {
  return (
    <div className="casino-site">
      {report && (
        <CasinoExitReportModal
          report={report}
          onDismiss={onDismissReport}
        />
      )}
      <button
        className="casino-close"
        type="button"
        aria-label="Return to Play the Odds"
        onClick={onClose}
      >
        ×
      </button>
      <main className="casino-lobby">
        <header className="casino-lobby-heading">
          <p>THE HOUSE ALWAYS WINS, RIGHT?</p>
          <h1>Casino</h1>
        </header>
        <div
          className="casino-game-orbit"
          role="group"
          aria-label="Casino games"
        >
          <div className="casino-orbit-center" aria-hidden="true">
            <span>M</span>
          </div>
          {casinoGames.map((game, index) => (
          game === 'Roulette' || game === 'Blackjack' || game === 'Plinko' || game === 'Craps' ? (
            <button
              className={`casino-game-card casino-game-card-${index + 1} casino-game-card-button`}
              key={game}
              type="button"
              onClick={() => onOpenGame(game)}
            >
              {game}
            </button>
          ) : (
            <div
              className={`casino-game-card casino-game-card-${index + 1}`}
              key={game}
            >
              {game}
            </div>
          )
          ))}
        </div>
      </main>
    </div>
  )
}

type RouletteBet = {
  id: number
  target: string
  numbers: number[]
  amount: number
  payoutMultiplier: number
}

function RoulettePage({
  balance,
  onBalanceChange,
  onPlayGame,
  onBackToLobby,
  history,
  onRecordResult,
}: {
  balance: number
  onBalanceChange: (balance: number) => void
  onPlayGame: () => void
  onBackToLobby: () => void
  history: number[]
  onRecordResult: (result: number) => void
}) {
  const [bets, setBets] = useState<RouletteBet[]>([])
  const [chipValue, setChipValue] = useState(rouletteChipValues[0])
  const [hoveredNumbers, setHoveredNumbers] = useState<number[]>([])
  const [prefersReducedMotion] = useState(
    () =>
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  )
  const [isSpinning, setIsSpinning] = useState(false)
  const [ballRolling, setBallRolling] = useState(false)
  const [ballLanded, setBallLanded] = useState(false)
  const [ballStopProgress, setBallStopProgress] = useState(0)
  const [ballAlignmentAngle, setBallAlignmentAngle] = useState(0)
  const [ballIsAligning, setBallIsAligning] = useState(false)
  const [autoZoomEnabled, setAutoZoomEnabled] = useState(false)
  const [wheelRotation, setWheelRotation] = useState(0)
  const [winningNumber, setWinningNumber] = useState<number | null>(null)
  const [winningTargets, setWinningTargets] = useState<string[]>([])
  const [isShowingWinners, setIsShowingWinners] = useState(false)
  const [lastNet, setLastNet] = useState<number | null>(null)
  const [feedback, setFeedback] = useState('')
  const balanceRef = useRef(balance)
  const betsRef = useRef<RouletteBet[]>([])
  const nextBetId = useRef(0)
  const settleTimer = useRef<number | null>(null)
  const landTimer = useRef<number | null>(null)
  const winnerTimer = useRef<number | null>(null)
  const currentWheelRotation = useRef(0)
  const wheelRotorRef = useRef<HTMLDivElement | null>(null)
  const ballRef = useRef<HTMLSpanElement | null>(null)
  const numberAngle = 360 / rouletteWheelNumbers.length
  const spinDuration = prefersReducedMotion ? 8_400 : rouletteSpinDuration
  const ballDuration = spinDuration
  const ballSettleDuration = prefersReducedMotion
    ? 0
    : rouletteBallSettleDuration
  const isBettingLocked = isSpinning || isShowingWinners
  const dozenBets = [
    { key: 'low', label: 'Low · 1–12', first: 1, last: 12 },
    { key: 'mid', label: 'Mid · 13–24', first: 13, last: 24 },
    { key: 'high', label: 'High · 25–36', first: 25, last: 36 },
  ]
  const evenMoneyBets: { key: string; label: string; numbers: number[] }[] = [
    {
      key: 'low-half',
      label: '1–18',
      numbers: Array.from({ length: 18 }, (_, index) => index + 1),
    },
    {
      key: 'even',
      label: 'Even',
      numbers: Array.from({ length: 18 }, (_, index) => (index + 1) * 2),
    },
    { key: 'red', label: 'Red', numbers: [...rouletteRedNumbers] },
    {
      key: 'black',
      label: 'Black',
      numbers: Array.from({ length: 36 }, (_, index) => index + 1).filter(
        (number) => !rouletteRedNumbers.has(number),
      ),
    },
    {
      key: 'odd',
      label: 'Odd',
      numbers: Array.from({ length: 18 }, (_, index) => index * 2 + 1),
    },
    {
      key: 'high-half',
      label: '19–36',
      numbers: Array.from({ length: 18 }, (_, index) => index + 19),
    },
  ]
  const displayedHistory = [
    ...history,
    ...roulettePlaceholderHistory.slice(
      0,
      Math.max(0, 10 - history.length),
    ),
  ].slice(0, 10)

  useEffect(() => {
    balanceRef.current = balance
  }, [balance])

  useEffect(
    () => () => {
      if (settleTimer.current !== null) window.clearTimeout(settleTimer.current)
      if (landTimer.current !== null) window.clearTimeout(landTimer.current)
      if (winnerTimer.current !== null) window.clearTimeout(winnerTimer.current)
    },
    [],
  )

  function placeBet(
    target: string,
    numbers: number[],
    payoutMultiplier: number,
  ) {
    if (isBettingLocked) return
    if (balanceRef.current < chipValue) {
      setFeedback('Not enough cash for that chip.')
      return
    }

    onPlayGame()
    const updatedBalance =
      Math.round((balanceRef.current - chipValue) * 100) / 100
    balanceRef.current = updatedBalance
    onBalanceChange(updatedBalance)
    const updatedBets = [
      ...betsRef.current,
      {
        id: nextBetId.current++,
        target,
        numbers,
        amount: chipValue,
        payoutMultiplier,
      },
    ]
    betsRef.current = updatedBets
    setBets(updatedBets)
    setFeedback('')
  }

  function pickUpBet(target: string) {
    if (isBettingLocked) return
    let latestBet: RouletteBet | undefined
    for (const bet of betsRef.current) {
      if (bet.target === target) latestBet = bet
    }
    if (!latestBet) return

    const updatedBets = betsRef.current.filter(
      (bet) => bet.id !== latestBet?.id,
    )
    betsRef.current = updatedBets
    setBets(updatedBets)
    const updatedBalance =
      Math.round((balanceRef.current + latestBet.amount) * 100) / 100
    balanceRef.current = updatedBalance
    onBalanceChange(updatedBalance)
    setFeedback('')
  }

  function clearBets() {
    if (isBettingLocked) return
    if (betsRef.current.length === 0) return
    const refund = betsRef.current.reduce((total, bet) => total + bet.amount, 0)
    betsRef.current = []
    setBets([])
    const updatedBalance =
      Math.round((balanceRef.current + refund) * 100) / 100
    balanceRef.current = updatedBalance
    onBalanceChange(updatedBalance)
    setFeedback('')
  }

  function getTargetStake(target: string) {
    const matchingBets = bets.filter((bet) => bet.target === target)
    return {
      amount: matchingBets.reduce((total, bet) => total + bet.amount, 0),
      count: matchingBets.length,
      lastChipValue: matchingBets[matchingBets.length - 1]?.amount,
    }
  }

  function setHoveredNumbersIfChanged(numbers: number[]) {
    const nextNumbers = [...new Set(numbers)].sort((left, right) => left - right)
    setHoveredNumbers((current) =>
      current.length === nextNumbers.length &&
      current.every((number, index) => number === nextNumbers[index])
        ? current
        : nextNumbers,
    )
  }

  function getAxisCandidates(
    position: number,
    ranges: { index: number; start: number; end: number }[],
  ) {
    for (let index = 0; index < ranges.length; index += 1) {
      const current = ranges[index]
      if (position >= current.start && position <= current.end) {
        return [current.index]
      }

      const next = ranges[index + 1]
      if (next && position > current.end && position < next.start) {
        return [current.index, next.index]
      }
    }

    return position < ranges[0].start
      ? [ranges[0].index]
      : [ranges[ranges.length - 1].index]
  }

  function updateBoardHover(
    clientX: number,
    clientY: number,
    area: HTMLDivElement,
    eventTarget: EventTarget | null,
  ) {
    if (!(eventTarget instanceof Element)) return
    const grid = area.querySelector<HTMLElement>('.roulette-number-grid')
    const zero = area.querySelector<HTMLElement>('[data-roulette-zero]')
    if (!grid || !eventTarget.closest('.roulette-number-grid, [data-roulette-zero]')) {
      return
    }

    const cells = Array.from(
      grid.querySelectorAll<HTMLElement>('[data-roulette-cell]'),
    )
    const cellByPosition = new Map<string, number>()
    const columnRanges = new Map<
      number,
      { index: number; start: number; end: number }
    >()
    const rowRanges = new Map<
      number,
      { index: number; start: number; end: number }
    >()

    for (const cell of cells) {
      const row = Number(cell.dataset.row)
      const column = Number(cell.dataset.column)
      const number = Number(cell.dataset.number)
      const bounds = cell.getBoundingClientRect()
      cellByPosition.set(`${row}-${column}`, number)
      if (row === 0) {
        columnRanges.set(column, {
          index: column,
          start: bounds.left,
          end: bounds.right,
        })
      }
      if (column === 0) {
        rowRanges.set(row, {
          index: row,
          start: bounds.top,
          end: bounds.bottom,
        })
      }
    }

    const rows = getAxisCandidates(
      clientY,
      Array.from(rowRanges.values()).sort((left, right) => left.index - right.index),
    )
    if (zero && clientX >= zero.getBoundingClientRect().left) {
      const zeroBounds = zero.getBoundingClientRect()
      const gridBounds = grid.getBoundingClientRect()
      if (clientX <= zeroBounds.right) {
        setHoveredNumbersIfChanged([0])
        return
      }
      if (clientX < gridBounds.left) {
        setHoveredNumbersIfChanged([
          0,
          ...rows.map((row) => cellByPosition.get(`${row}-0`)!),
        ])
        return
      }
    }

    const columns = getAxisCandidates(
      clientX,
      Array.from(columnRanges.values()).sort(
        (left, right) => left.index - right.index,
      ),
    )
    setHoveredNumbersIfChanged(
      rows.flatMap((row) =>
        columns.map((column) => cellByPosition.get(`${row}-${column}`)!),
      ),
    )
  }

  function renderBetTarget({
    target,
    label,
    numbers,
    payoutMultiplier,
    className = '',
    title,
    trackHover = true,
  }: {
    target: string
    label: string
    numbers: number[]
    payoutMultiplier: number
    className?: string
    title?: string
    trackHover?: boolean
  }) {
    const stake = getTargetStake(target)
    const isWinningTarget = winningTargets.includes(target)
    return (
      <button
        className={`roulette-bet-target${className ? ` ${className}` : ''}${stake.count ? ' has-bet' : ''}${isWinningTarget ? ' roulette-winning-target' : ''}`}
        type="button"
        aria-label={`${label}${stake.count ? `, ${formatCurrency(stake.amount)} wagered` : ''}`}
        title={title ?? `${label} · ${payoutMultiplier - 1}:1 payout`}
        disabled={isBettingLocked}
        onClick={() => placeBet(target, numbers, payoutMultiplier)}
        onMouseEnter={() => {
          if (trackHover) setHoveredNumbersIfChanged(numbers)
        }}
        onMouseLeave={() => {
          if (trackHover) setHoveredNumbersIfChanged([])
        }}
        onFocus={() => setHoveredNumbers(numbers)}
        onBlur={() => setHoveredNumbers([])}
        onContextMenu={(event) => {
          event.preventDefault()
          pickUpBet(target)
        }}
      >
        <span className="roulette-target-label">{label}</span>
        {stake.count > 0 && (
        <span
          className={`roulette-chip-marker roulette-chip-value-${stake.lastChipValue}`}
        >
          <span className="roulette-chip-mark" aria-hidden="true">M</span>
          <span className="roulette-chip-amount">
            {formatCurrency(stake.amount).replace(/\.00$/, '')}
          </span>
        </span>
        )}
      </button>
    )
  }

  function spinWheel() {
    if (isSpinning || bets.length === 0) return
    const stopProgress = 0.08 + Math.random() * 0.84
    const extraRotation = Math.random() * 360
    const nextRotation =
      currentWheelRotation.current + 6 * 360 + extraRotation
    currentWheelRotation.current = nextRotation

    setIsSpinning(true)
    setBallRolling(true)
    setBallLanded(false)
    setBallStopProgress(stopProgress)
    setBallAlignmentAngle(0)
    setBallIsAligning(false)
    setWinningNumber(null)
    setWinningTargets([])
    setIsShowingWinners(false)
    if (winnerTimer.current !== null) {
      window.clearTimeout(winnerTimer.current)
      winnerTimer.current = null
    }
    setLastNet(null)
    setFeedback('')
    setWheelRotation(nextRotation)
    landTimer.current = window.setTimeout(() => {
      setBallRolling(false)
      setBallLanded(true)
    }, ballDuration)
    settleTimer.current = window.setTimeout(() => {
      const rotor = wheelRotorRef.current
      const ball = ballRef.current
      if (!rotor || !ball) {
        setFeedback('Could not read where the ball landed. Your bets remain on the table.')
        setIsSpinning(false)
        return
      }

      const rotorBounds = rotor.getBoundingClientRect()
      const ballBounds = ball.getBoundingClientRect()
      const screenAngle =
        (Math.atan2(
          ballBounds.top + ballBounds.height / 2 -
            (rotorBounds.top + rotorBounds.height / 2),
          ballBounds.left + ballBounds.width / 2 -
            (rotorBounds.left + rotorBounds.width / 2),
        ) *
          180) /
        Math.PI
      const relativeAngle =
        ((screenAngle - currentWheelRotation.current) % 360 + 360) % 360
      const resultIndex =
        Math.floor(
          ((relativeAngle + 90 + numberAngle / 2) % 360) / numberAngle,
        ) % rouletteWheelNumbers.length
      const result = rouletteWheelNumbers[resultIndex]
      const targetAngle =
        ((-90 + resultIndex * numberAngle) % 360 + 360) % 360
      const alignmentAngle = ((targetAngle - relativeAngle + 540) % 360) - 180
      setBallAlignmentAngle(alignmentAngle)
      setBallIsAligning(true)
      settleTimer.current = window.setTimeout(() => {
        const settledBets = betsRef.current
        const winningBets = settledBets.filter((bet) =>
          bet.numbers.includes(result),
        )
        const totalWager = settledBets.reduce(
          (total, bet) => total + bet.amount,
          0,
        )
        const payout = winningBets.reduce(
          (total, bet) => total + bet.amount * bet.payoutMultiplier,
          0,
        )
        const net = Math.round((payout - totalWager) * 100) / 100
        const updatedBalance =
          Math.round((balanceRef.current + payout) * 100) / 100
        balanceRef.current = updatedBalance
        onBalanceChange(updatedBalance)
        setWinningNumber(result)
        setWinningTargets([...new Set(winningBets.map((bet) => bet.target))])
        setIsShowingWinners(true)
        winnerTimer.current = window.setTimeout(() => {
          setWinningTargets([])
          setIsShowingWinners(false)
          winnerTimer.current = null
        }, 3_000)
        onRecordResult(result)
        setLastNet(net)
        betsRef.current = []
        setBets([])
        setIsSpinning(false)
        settleTimer.current = null
      }, ballSettleDuration + 100)
    }, spinDuration + 100)
  }

  const totalWager = bets.reduce((total, bet) => total + bet.amount, 0)
  const resultTone =
    lastNet === null ? '' : lastNet > 0 ? ' positive' : lastNet < 0 ? ' negative' : ' even'
  const ballStyle = {
    '--roulette-ball-duration': `${ballDuration}ms`,
    '--roulette-ball-stop-distance': `${ballStopProgress * 100}%`,
  } as CSSProperties
  const ballTrackStyle = {
    '--roulette-ball-settle-angle': `${ballAlignmentAngle}deg`,
    '--roulette-ball-settle-duration': `${ballSettleDuration}ms`,
  } as CSSProperties

  return (
    <div className="roulette-site">
      <button
        className="casino-close"
        type="button"
        aria-label="Return to Casino"
        onClick={onBackToLobby}
        disabled={isSpinning}
      >
        ×
      </button>
      <main className="roulette-page">
        <header className="roulette-heading">
        <div aria-hidden="true" />
        <div>
          <p className="section-kicker">PLACE YOUR BETS</p>
          <h1>Roulette</h1>
        </div>
        <div className={`roulette-total${resultTone}`}>
          <span>TOTAL CASH</span>
          <strong>{formatCurrency(balance)}</strong>
          {lastNet !== null && (
            <small>
              {lastNet > 0
                ? `+${formatCurrency(lastNet)} last spin`
                : lastNet < 0
                  ? `−${formatCurrency(Math.abs(lastNet))} last spin`
                  : 'Broke even last spin'}
            </small>
          )}
        </div>
        </header>

        <div className="roulette-game">
        <section className="roulette-table-panel" aria-label="Roulette table">
          <div
            className="roulette-history"
            aria-label="Previous ten roulette results"
          >
            <span className="roulette-history-label">LAST 10 RESULTS</span>
            <div className="roulette-history-numbers" role="list">
              {displayedHistory.map((number, index) => (
                <span
                  className={`roulette-history-number ${
                    number === 0
                      ? 'roulette-history-green'
                      : rouletteRedNumbers.has(number)
                        ? 'roulette-history-red'
                        : 'roulette-history-black'
                  }`}
                  key={`${index}-${number}`}
                  role="listitem"
                  aria-label={`Number ${number}`}
                >
                  {number}
                </span>
              ))}
            </div>
          </div>
          <div className="roulette-table">
            <div
              className="roulette-number-area"
              onPointerMove={(event) =>
                updateBoardHover(
                  event.clientX,
                  event.clientY,
                  event.currentTarget,
                  event.target,
                )
              }
              onPointerLeave={() => setHoveredNumbersIfChanged([])}
            >
              <div className="roulette-zero-slot" data-roulette-zero="">
                {renderBetTarget({
                  target: 'number-0',
                  label: '0',
                  numbers: [0],
                  payoutMultiplier: 36,
                  className: `roulette-zero roulette-number-bet${hoveredNumbers.includes(0) ? ' roulette-number-hovered' : ''}`,
                  trackHover: false,
                })}
                {[3, 2, 1].map((number, index) =>
                  renderBetTarget({
                    target: `split-0-${number}`,
                    label: '↔',
                    numbers: [0, number],
                    payoutMultiplier: 18,
                    className: `roulette-split roulette-zero-split roulette-zero-split-${index + 1}`,
                    title: `Split 0 / ${number} · 17:1 payout`,
                    trackHover: false,
                  }),
                )}
              </div>
              <div className="roulette-number-grid">
                {Array.from({ length: 3 }, (_, row) =>
                  Array.from({ length: 12 }, (_, column) => {
                    const number = (column + 1) * 3 - row
                    const rightNumber = column < 11 ? number + 3 : null
                    const bottomNumber = row < 2 ? number - 1 : null
                    const cornerNumbers =
                      rightNumber !== null && bottomNumber !== null
                        ? [
                            number,
                            rightNumber,
                            bottomNumber,
                            rightNumber - 1,
                          ]
                        : null
                    return (
                      <div
                        className="roulette-number-slot"
                        key={number}
                        style={{ gridColumn: column + 1, gridRow: row + 1 }}
                        data-roulette-cell=""
                        data-row={row}
                        data-column={column}
                        data-number={number}
                      >
                        {renderBetTarget({
                          target: `number-${number}`,
                          label: String(number),
                          numbers: [number],
                          payoutMultiplier: 36,
                          className: `${rouletteRedNumbers.has(number) ? 'roulette-red' : 'roulette-black'} roulette-number-bet${hoveredNumbers.includes(number) ? ' roulette-number-hovered' : ''}`,
                          trackHover: false,
                        })}
                        {rightNumber !== null &&
                          renderBetTarget({
                            target: `split-${number}-${rightNumber}`,
                            label: '↔',
                            numbers: [number, rightNumber],
                            payoutMultiplier: 18,
                            className: 'roulette-split roulette-split-right',
                            title: `Split ${number} / ${rightNumber} · 17:1 payout`,
                            trackHover: false,
                          })}
                        {bottomNumber !== null &&
                          renderBetTarget({
                            target: `split-${number}-${bottomNumber}`,
                            label: '↕',
                            numbers: [number, bottomNumber],
                            payoutMultiplier: 18,
                            className: 'roulette-split roulette-split-bottom',
                            title: `Split ${number} / ${bottomNumber} · 17:1 payout`,
                            trackHover: false,
                          })}
                        {cornerNumbers !== null &&
                          renderBetTarget({
                            target: `corner-${cornerNumbers.join('-')}`,
                            label: `Corner ${cornerNumbers.join(', ')}`,
                            numbers: cornerNumbers,
                            payoutMultiplier: 9,
                            className: 'roulette-corner-bet',
                            title: `Corner ${cornerNumbers.join(', ')} · 8:1 payout`,
                            trackHover: false,
                          })}
                      </div>
                    )
                  }),
                )}
              </div>
              <div className="roulette-columns">
                {[3, 2, 1].map((column) =>
                  renderBetTarget({
                    target: `column-${column}`,
                    label: `${column}${column === 1 ? 'st' : column === 2 ? 'nd' : 'rd'}\n2:1`,
                    numbers: Array.from({ length: 12 }, (_, index) =>
                      (column + index * 3),
                    ),
                    payoutMultiplier: 3,
                    className: 'roulette-column-bet',
                    title: `${column}${column === 1 ? 'st' : column === 2 ? 'nd' : 'rd'} column · 2:1 payout`,
                  }),
                )}
              </div>
            </div>
            <div className="roulette-outside">
              <div className="roulette-dozens">
                {dozenBets.map(({ key, label, first, last }) =>
                  renderBetTarget({
                    target: `range-${key}`,
                    label,
                    numbers: Array.from({ length: last - first + 1 }, (_, index) =>
                      first + index,
                    ),
                    payoutMultiplier: 3,
                    className: 'roulette-dozen-bet',
                  }),
                )}
              </div>
              <div className="roulette-even-money">
                {evenMoneyBets.map(({ key, label, numbers }) =>
                  renderBetTarget({
                    target: `outside-${key}`,
                    label,
                    numbers,
                    payoutMultiplier: 2,
                    className:
                      key === 'red'
                        ? 'roulette-red-bet'
                        : key === 'black'
                          ? 'roulette-black-bet'
                          : '',
                  }),
                )}
              </div>
            </div>
          </div>
          <div className="roulette-chip-rail">
            <CasinoChipTray
              values={rouletteChipValues}
              selected={chipValue}
              locked={isBettingLocked}
              onSelect={setChipValue}
            />
            <div className="casino-chip-rail-actions">
              <small>Right-click to remove a chip</small>
              <button
                className="roulette-clear-board"
                type="button"
                disabled={bets.length === 0 || isBettingLocked}
                onClick={clearBets}
              >
                Clear
              </button>
            </div>
          </div>
        </section>

        <aside
          className={`roulette-wheel-panel${autoZoomEnabled && isSpinning ? ' auto-zooming' : ''}`}
          aria-label="Roulette wheel"
        >
          <div className="roulette-wheel-toolbar">
            <button
              className="roulette-auto-zoom"
              type="button"
              aria-label={`Auto zoom ${autoZoomEnabled ? 'on' : 'off'}`}
              aria-pressed={autoZoomEnabled}
              disabled={isSpinning}
              onClick={() => setAutoZoomEnabled((enabled) => !enabled)}
            >
              <svg
                className="roulette-auto-zoom-icon"
                viewBox="0 0 20 20"
                aria-hidden="true"
              >
                <circle cx="8.5" cy="8.5" r="5.5" />
                <path d="m12.5 12.5 5 5M8.5 6v5M6 8.5h5" />
              </svg>
              <span className="roulette-auto-zoom-label">
                <span>AUTO</span>
                <span>ZOOM</span>
              </span>
              <span className="roulette-auto-zoom-switch" aria-hidden="true">
                <span />
              </span>
            </button>
            <p className="roulette-wheel-caption">EUROPEAN WHEEL</p>
          </div>
          <div className="roulette-wheel-frame">
            <div
              className="roulette-wheel-rotor"
              ref={wheelRotorRef}
              style={{
                transform: `rotate(${wheelRotation}deg)`,
                transitionDuration: isSpinning
                  ? `${spinDuration}ms`
                  : '0ms',
              }}
            >
              <svg viewBox="0 0 200 200" role="img" aria-label="Single-zero roulette wheel">
                <circle cx="100" cy="100" r="99" className="roulette-wheel-rim" />
                {rouletteWheelNumbers.map((number, index) => {
                  const startAngle = -90 + index * numberAngle - numberAngle / 2
                  const endAngle = startAngle + numberAngle
                  const toPoint = (radius: number, angle: number) => ({
                    x: 100 + radius * Math.cos((angle * Math.PI) / 180),
                    y: 100 + radius * Math.sin((angle * Math.PI) / 180),
                  })
                  const outerStart = toPoint(91, startAngle)
                  const outerEnd = toPoint(91, endAngle)
                  const innerEnd = toPoint(64, endAngle)
                  const innerStart = toPoint(64, startAngle)
                  const labelPoint = toPoint(78, -90 + index * numberAngle)
                  const fill =
                    number === 0
                      ? '#28754b'
                      : rouletteRedNumbers.has(number)
                        ? '#a92c2c'
                        : '#171615'
                  return (
                    <g key={number}>
                      <path
                        d={`M ${outerStart.x} ${outerStart.y} A 91 91 0 0 1 ${outerEnd.x} ${outerEnd.y} L ${innerEnd.x} ${innerEnd.y} A 64 64 0 0 0 ${innerStart.x} ${innerStart.y} Z`}
                        fill={fill}
                        stroke="#c8a86d"
                        strokeWidth="0.8"
                      />
                      <text
                        x={labelPoint.x}
                        y={labelPoint.y}
                        className="roulette-wheel-number"
                      >
                        {number}
                      </text>
                    </g>
                  )
                })}
                <circle cx="100" cy="100" r="62" className="roulette-wheel-hub" />
                <circle cx="100" cy="100" r="47" className="roulette-wheel-center" />
                <circle cx="100" cy="100" r="8" className="roulette-wheel-pin" />
              </svg>
              <div
                className={`roulette-ball-track${ballRolling ? ' rolling' : ballLanded ? ' landed' : ''}${ballIsAligning ? ' aligning' : ''}`}
                style={ballTrackStyle}
              >
                <span
                  className="roulette-ball"
                  ref={ballRef}
                  style={ballStyle}
                />
              </div>
            </div>
          </div>
          <div
            className={`roulette-result${winningNumber === null ? '' : ' revealed'}${winningNumber !== null && rouletteRedNumbers.has(winningNumber) ? ' red' : winningNumber === 0 ? ' green' : winningNumber !== null ? ' black' : ''}`}
            aria-live="polite"
          >
            {winningNumber === null
              ? isSpinning
                ? ballLanded
                  ? 'Ball landed…'
                  : 'Ball in play…'
                : 'Place your bets'
              : `Number ${winningNumber}`}
          </div>
          <button
            className="roulette-spin-button"
            type="button"
            disabled={isSpinning || bets.length === 0}
            onClick={spinWheel}
          >
            {isSpinning ? 'SPINNING…' : 'SPIN'}
          </button>
          <p className="roulette-wager-total">
            Wager on table <strong>{formatCurrency(totalWager)}</strong>
          </p>
        </aside>
        </div>
        {feedback && (
        <p className="roulette-feedback" role="status">
          {feedback}
        </p>
        )}
      </main>
    </div>
  )
}

function StockSparkline({ stock }: { stock: StockQuote }) {
  const minimum = Math.min(...stock.history)
  const maximum = Math.max(...stock.history)
  const range = maximum - minimum || 1
  const points = stock.history
    .map((price, index) => {
      const x = (index / Math.max(1, stock.history.length - 1)) * 100
      const y =
        maximum === minimum ? 16 : 30 - ((price - minimum) / range) * 24
      return `${x},${y}`
    })
    .join(' ')
  const change = stock.price - stock.previousPrice

  return (
    <svg
      className={`stock-sparkline${change > 0 ? ' positive' : change < 0 ? ' negative' : ''}`}
      viewBox="0 0 100 32"
      role="img"
      aria-label={`${stock.company} recent share-price chart`}
    >
      <polyline points={points} />
    </svg>
  )
}

function StockMarketPage({
  marketState,
  bankBalance,
  marketOpen,
  remainingSeconds,
  filter,
  sort,
  onFilterChange,
  onSortChange,
  onRefresh,
  onBuy,
  onSell,
  onClose,
}: {
  marketState: MarketState
  bankBalance: number
  marketOpen: boolean
  remainingSeconds: number
  filter: MarketFilter
  sort: MarketSort
  onFilterChange: (filter: MarketFilter) => void
  onSortChange: () => void
  onRefresh: () => void
  onBuy: (stockId: StockQuote['id']) => void
  onSell: (stockId: StockQuote['id']) => void
  onClose: () => void
}) {
  const stocks = marketState.stocks
    .filter((stock) =>
      filter === 'all'
        ? true
        : filter === 'owned'
          ? stock.ownedShares > 0
          : stock.ownedShares === 0,
    )
    .sort((left, right) =>
      sort === 'ascending'
        ? left.price - right.price
        : right.price - left.price,
    )

  return (
    <div className="market-site">
      <button
        className="casino-close"
        type="button"
        aria-label="Return to Play the Odds"
        onClick={onClose}
      >
        ×
      </button>
      <main className="market-page">
        <header className="market-heading">
          <div>
            <p className="section-kicker">FICTIONAL EXCHANGE</p>
            <h1>Stock Market</h1>
            <p>
              Quotes refresh every 30 seconds. Trade only while the market is
              open.
            </p>
          </div>
          <div className="market-balance">
            <span>AVAILABLE CASH</span>
            <strong>{formatCurrency(bankBalance)}</strong>
          </div>
        </header>

        <div
          className={`market-session${marketOpen ? ' open' : ' closed'}`}
        >
          <span className="market-session-indicator" aria-hidden="true" />
          <strong>{marketOpen ? 'Market open' : 'Trading paused'}</strong>
          <span>
            {marketOpen ? 'Closes' : 'Reopens'} in{' '}
            {formatCountdown(remainingSeconds)}
          </span>
          <span className="market-session-hours">10 min open · 3 min downtime</span>
        </div>

        <section className="market-panel" aria-label="Stock quotes">
          <div className="market-toolbar">
            <div className="market-filters" role="group" aria-label="Filter stocks">
              {(
                [
                  ['all', 'All stocks'],
                  ['owned', 'Owned'],
                  ['unowned', 'Not owned'],
                ] as const
              ).map(([value, label]) => (
                <button
                  className={`market-filter${filter === value ? ' active' : ''}`}
                  type="button"
                  aria-pressed={filter === value}
                  key={value}
                  onClick={() => onFilterChange(value)}
                >
                  {label}
                </button>
              ))}
            </div>
            <div className="market-toolbar-actions">
              <span className="market-updated">
                Updated{' '}
                {new Date(marketState.lastUpdatedAt).toLocaleTimeString([], {
                  hour: 'numeric',
                  minute: '2-digit',
                  second: '2-digit',
                })}
              </span>
              <button
                className="market-refresh"
                type="button"
                onClick={onRefresh}
              >
                Refresh quotes
              </button>
            </div>
          </div>

          <div className="market-table-scroll">
            <table className="market-table">
              <thead>
                <tr>
                  <th scope="col">Company</th>
                  <th scope="col">Trend</th>
                  <th scope="col" className="market-price-heading">
                    <button
                      type="button"
                      aria-label={`Sort by share price ${
                        sort === 'descending' ? 'ascending' : 'descending'
                      }`}
                      onClick={onSortChange}
                    >
                      Share price {sort === 'ascending' ? '↑' : '↓'}
                    </button>
                  </th>
                  <th scope="col">Change</th>
                  <th scope="col">Owned</th>
                  <th scope="col">Trade</th>
                </tr>
              </thead>
              <tbody>
                {stocks.length === 0 ? (
                  <tr>
                    <td className="market-empty" colSpan={6}>
                      No stocks match this filter.
                    </td>
                  </tr>
                ) : (
                  stocks.map((stock) => {
                    const changePercent =
                      ((stock.price - stock.previousPrice) /
                        stock.previousPrice) *
                      100
                    const direction =
                      changePercent > 0
                        ? 'positive'
                        : changePercent < 0
                          ? 'negative'
                          : 'unchanged'
                    return (
                      <tr
                        className={`market-stock-row${stock.ownedShares > 0 ? ' owned' : ''}`}
                        key={stock.id}
                      >
                        <th scope="row">
                          <span className="market-company">{stock.company}</span>
                          <span className="market-symbol">
                            {stock.id.toUpperCase().replaceAll('-', '.')}
                          </span>
                        </th>
                        <td>
                          <StockSparkline stock={stock} />
                        </td>
                        <td className="market-price">
                          {formatCurrency(stock.price)}
                        </td>
                        <td className={`market-change ${direction}`}>
                          <span aria-hidden="true">
                            {direction === 'positive'
                              ? '↑'
                              : direction === 'negative'
                                ? '↓'
                                : '−'}
                          </span>
                          {changePercent > 0 ? '+' : ''}
                          {changePercent.toFixed(2)}%
                        </td>
                        <td className="market-owned">
                          {stock.ownedShares} shares
                        </td>
                        <td>
                          <div className="market-trade-actions">
                            <button
                              className="market-buy"
                              type="button"
                              disabled={!marketOpen || bankBalance < stock.price}
                              onClick={() => onBuy(stock.id)}
                              aria-label={`Buy one share of ${stock.company}`}
                            >
                              Buy
                            </button>
                            <button
                              className="market-sell"
                              type="button"
                              disabled={!marketOpen || stock.ownedShares === 0}
                              onClick={() => onSell(stock.id)}
                              aria-label={`Sell one share of ${stock.company}`}
                            >
                              Sell
                            </button>
                          </div>
                        </td>
                      </tr>
                    )
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>
      </main>
    </div>
  )
}

function RelationshipMeter({ level }: { level: RelationshipStatus }) {
  if (level === 'Stranger') {
    return (
      <div className="relationship-meter relationship-stranger" role="status">
        <span className="relationship-value">Stranger</span>
        <span className="relationship-stranger-note">
          Not enough interaction yet
        </span>
      </div>
    )
  }

  const activeLevel = relationshipLevels.indexOf(level)
  const fillPercent = ((activeLevel + 1) / relationshipLevels.length) * 100

  return (
    <div className={`relationship-meter relationship-${level.toLowerCase()}`}>
      <span className="relationship-value">{level}</span>
      <div
        className="relationship-track"
        role="img"
        aria-label={`Relationship level ${level}, from Bad to Great`}
      >
        <span
          className="relationship-fill"
          style={{ width: `${fillPercent}%` }}
        />
      </div>
      <span className="relationship-endpoints" aria-hidden="true">
        <span>Bad</span>
        <span>Great</span>
      </span>
    </div>
  )
}

type ContactDropdownOption<T extends string> = {
  label: string
  value: T
}

function ContactDropdown<T extends string>({
  id,
  label,
  value,
  options,
  onChange,
}: {
  id: string
  label: string
  value: T
  options: readonly ContactDropdownOption<T>[]
  onChange: (value: T) => void
}) {
  const [isOpen, setIsOpen] = useState(false)
  const selectedIndex = Math.max(
    0,
    options.findIndex((option) => option.value === value),
  )
  const [activeIndex, setActiveIndex] = useState(selectedIndex)
  const rootRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([])
  const listboxId = `${id}-options`
  const labelId = `${id}-label`
  const valueId = `${id}-value`

  useEffect(() => {
    if (isOpen) optionRefs.current[activeIndex]?.focus()
  }, [activeIndex, isOpen])

  useEffect(() => {
    if (!isOpen) return

    function closeOnOutsideClick(event: PointerEvent) {
      if (
        event.target instanceof Node &&
        !rootRef.current?.contains(event.target)
      ) {
        setIsOpen(false)
      }
    }

    document.addEventListener('pointerdown', closeOnOutsideClick)
    return () =>
      document.removeEventListener('pointerdown', closeOnOutsideClick)
  }, [isOpen])

  function handleOptionKeyDown(
    event: KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) {
    let nextIndex: number | undefined
    if (event.key === 'ArrowDown') nextIndex = (index + 1) % options.length
    if (event.key === 'ArrowUp') {
      nextIndex = (index - 1 + options.length) % options.length
    }
    if (event.key === 'Home') nextIndex = 0
    if (event.key === 'End') nextIndex = options.length - 1

    if (nextIndex !== undefined) {
      event.preventDefault()
      setActiveIndex(nextIndex)
      optionRefs.current[nextIndex]?.focus()
    } else if (event.key === 'Escape') {
      event.preventDefault()
      setIsOpen(false)
      triggerRef.current?.focus()
    }
  }

  return (
    <div
      className="contact-dropdown"
      ref={rootRef}
      onBlur={(event) => {
        const target = event.relatedTarget
        if (!(target instanceof Node) || !event.currentTarget.contains(target)) {
          setIsOpen(false)
        }
      }}
    >
      <span className="contact-dropdown-label" id={labelId}>
        {label}
      </span>
      <button
        className="contact-dropdown-trigger"
        type="button"
        ref={triggerRef}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls={listboxId}
        aria-labelledby={`${labelId} ${valueId}`}
        onClick={() => {
          setActiveIndex(selectedIndex)
          setIsOpen((open) => !open)
        }}
        onKeyDown={(event) => {
          if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault()
            setActiveIndex(selectedIndex)
            setIsOpen(true)
          }
        }}
      >
        <span id={valueId}>
          {options.find((option) => option.value === value)?.label}
        </span>
        <span className="contact-dropdown-chevron" aria-hidden="true">
          ▾
        </span>
      </button>
      {isOpen && (
        <div
          className="contact-dropdown-options"
          id={listboxId}
          role="listbox"
          aria-labelledby={labelId}
        >
          {options.map((option, index) => (
            <button
              className="contact-dropdown-option"
              type="button"
              role="option"
              aria-selected={value === option.value}
              key={option.value}
              ref={(element) => {
                optionRefs.current[index] = element
              }}
              onClick={() => {
                onChange(option.value)
                setIsOpen(false)
                triggerRef.current?.focus()
              }}
              onKeyDown={(event) => handleOptionKeyDown(event, index)}
            >
              {option.label}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

function CompanyLogo() {
  return (
    <span className="company-logo" role="img" aria-label="Company logo">
      Q
    </span>
  )
}

function IdThftLicenseArt() {
  return (
    <span
      className="company-logo id-thft-license-image"
      role="img"
      aria-label="Cartoon driver's license"
    >
      <svg viewBox="0 0 64 52" aria-hidden="true">
        <rect x="1" y="1" width="62" height="50" rx="4" fill="#e6d9b8" />
        <rect x="4" y="4" width="56" height="9" rx="2" fill="#78271e" />
        <text
          x="32"
          y="10.5"
          fill="#fff1df"
          fontSize="4.3"
          fontWeight="800"
          textAnchor="middle"
        >
          DRIVER LICENSE
        </text>
        <rect x="4" y="16" width="19" height="30" rx="2" fill="#b9cec4" />
        <path d="M7 43c1-7 4-10 7-10s7 3 8 10v2H7z" fill="#bd6443" />
        <ellipse cx="14" cy="27" rx="6" ry="7" fill="#d9a77f" />
        <path d="M8 26c0-6 3-9 7-9s6 3 6 8c-2-2-4-3-7-3-2 2-4 3-6 4z" fill="#34251f" />
        <circle cx="12" cy="27" r=".6" fill="#241b18" />
        <circle cx="16" cy="27" r=".6" fill="#241b18" />
        <path d="M12 30q2 2 4 0" fill="none" stroke="#8d4e3d" strokeWidth=".8" />
        <text x="27" y="21" fill="#483a2d" fontSize="4" fontWeight="700">
          ID THFT
        </text>
        <path d="M27 25h28M27 29h23M27 33h27" stroke="#93856d" strokeWidth="1.2" />
        <path d="M28 39h18M28 42h12" stroke="#a94a32" strokeWidth="1" />
        <circle cx="54" cy="41" r="4" fill="#bd6443" opacity=".8" />
        <path d="m52 41 1.4 1.5 2.8-3" fill="none" stroke="#fff1df" strokeWidth="1" />
      </svg>
    </span>
  )
}

function SwatRouletteArt() {
  return (
    <span
      className="company-logo swat-roulette-image"
      role="img"
      aria-label="Revolver in front of flashing red and blue police lights"
    >
      <svg viewBox="0 0 64 52" aria-hidden="true">
        <rect width="64" height="52" fill="#10131f" />
        <rect className="swat-light-red" width="32" height="52" fill="#d62839" />
        <rect className="swat-light-blue" x="32" width="32" height="52" fill="#2a6fdb" />
        <path d="M0 52 14 20h8L8 52zm64 0L50 20h-8l14 32z" fill="#fff" opacity=".12" />
        <rect x="14" y="19" width="31" height="8" rx="1.5" fill="#2b2e36" />
        <rect x="41" y="20.5" width="14" height="3.5" fill="#3a3e48" />
        <circle cx="30" cy="25" r="6.5" fill="#3a3e48" stroke="#14161c" strokeWidth="1.2" />
        <circle cx="30" cy="25" r="2" fill="#14161c" />
        <circle cx="30" cy="20.4" r="1" fill="#14161c" />
        <circle cx="30" cy="29.6" r="1" fill="#14161c" />
        <circle cx="25.4" cy="25" r="1" fill="#14161c" />
        <circle cx="34.6" cy="25" r="1" fill="#14161c" />
        <path d="M14 22h-5l-1 17c0 3 2 5 5 5l6-1 2-14-6 1z" fill="#6b3f26" />
        <path d="M22 27h9l-1 5h-6z" fill="#2b2e36" />
        <path d="M25 30c2 0 4 1 4 4h-6c-1 0-2-1-2-2z" fill="none" stroke="#14161c" strokeWidth="1.2" />
        <path d="M45 20l3-3 2 3z" fill="#1a1c22" />
      </svg>
    </span>
  )
}

const swatRouletteTables = [
  { price: 1_000, risk: 5 },
  { price: 10_000, risk: 15 },
  { price: 50_000, risk: 25 },
  { price: 100_000, risk: 50 },
  { price: 200_000, risk: 75 },
] as const

function SwatRouletteTables({ balance, riskLevel, onBuyIn, onResult, onClose }: {
  balance: number
  riskLevel: number
  onBuyIn: (price: number) => boolean
  onResult: (winner: 'p' | 'c', price: number, risk: number) => void
  onClose: () => void
}) {
  const [waitingIndex, setWaitingIndex] = useState<number | null>(null)
  const [waitingError, setWaitingError] = useState('')
  const [matchIndex, setMatchIndex] = useState<number | null>(null)
  const [leaveConfirmation, setLeaveConfirmation] = useState<{ index: number; destination: 'table' | 'job' } | null>(null)
  const seatedRef = useRef(false)
  const settledRef = useRef(false)
  const waitingTimerRef = useRef<number | null>(null)
  const leaveDecisionRef = useRef<Promise<boolean> | null>(null)
  const resolveLeaveRef = useRef<((continuePlaying: boolean) => void) | null>(null)
  const leaveFocusRef = useRef<HTMLElement | null>(null)
  useEffect(() => {
    if (waitingIndex === null || leaveConfirmation !== null) return undefined
    const timer = window.setTimeout(() => {
      waitingTimerRef.current = null
      if (!onBuyIn(swatRouletteTables[waitingIndex].price)) {
        seatedRef.current = false
        setWaitingIndex(null)
        setWaitingError('You no longer have enough money to enter this table.')
        return
      }
      setMatchIndex(waitingIndex)
      setWaitingIndex(null)
    }, 3000)
    waitingTimerRef.current = timer
    return () => {
      window.clearTimeout(timer)
      if (waitingTimerRef.current === timer) waitingTimerRef.current = null
    }
  }, [waitingIndex, leaveConfirmation, onBuyIn])
  useEffect(() => () => {
    resolveLeaveRef.current?.(false)
  }, [])
  useEffect(() => {
    if (leaveConfirmation === null && leaveFocusRef.current) {
      leaveFocusRef.current.focus()
      leaveFocusRef.current = null
    }
  }, [leaveConfirmation])
  const center = 260
  const centerY = 272
  const radius = 175

  const sitAtTable = (index: number) => {
    const table = swatRouletteTables[index]
    if (leaveDecisionRef.current || seatedRef.current || balance < table.price) return
    seatedRef.current = true
    settledRef.current = false
    setWaitingError('')
    setWaitingIndex(index)
  }

  const cancelWaiting = () => {
    if (waitingTimerRef.current !== null) window.clearTimeout(waitingTimerRef.current)
    waitingTimerRef.current = null
    seatedRef.current = false
    setWaitingIndex(null)
  }

  const settleMatch = (winner: 'p' | 'c', index: number) => {
    if (settledRef.current) return
    settledRef.current = true
    const { price, risk } = swatRouletteTables[index]
    onResult(winner, price, risk)
  }

  const leave = (destination: 'table' | 'job') => {
    if (destination === 'job') onClose()
    else {
      seatedRef.current = false
      setMatchIndex(null)
    }
  }

  const requestLeave = (destination: 'table' | 'job') => {
    if (leaveDecisionRef.current) return
    const activeIndex = matchIndex
    if (activeIndex === null || settledRef.current) {
      if (waitingIndex !== null) cancelWaiting()
      leave(destination)
      return
    }
    leaveFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
    leaveDecisionRef.current = new Promise<boolean>((resolve) => {
      resolveLeaveRef.current = resolve
    })
    setLeaveConfirmation({ index: activeIndex, destination })
  }

  const resolveLeave = (confirmed: boolean) => {
    if (!leaveConfirmation || !leaveDecisionRef.current) return
    if (confirmed) {
      settleMatch('c', leaveConfirmation.index)
      leaveFocusRef.current = null
      leave(leaveConfirmation.destination)
    }
    resolveLeaveRef.current?.(!confirmed)
    resolveLeaveRef.current = null
    leaveDecisionRef.current = null
    setLeaveConfirmation(null)
  }

  return (
    <div className="swat-roulette-game">
      <button className="repayment-close swat-tables-close" type="button" aria-label="Close job window" disabled={leaveConfirmation !== null} onClick={() => requestLeave('job')}>×</button>
      <p className="card-kicker">SWAT ROULETTE</p>
      <svg viewBox="0 0 520 540" role="img" aria-label="Top-down view of five tables arranged in a pentagon, each with two chairs facing each other">
        <defs>
          <pattern id="swat-floor" width="40" height="40" patternUnits="userSpaceOnUse">
            <rect width="40" height="40" fill="#120a0c" />
            <path d="M20 2 38 20 20 38 2 20Z" fill="none" stroke="#3a1219" strokeWidth="1.4" />
            <path d="M20 11 29 20 20 29 11 20Z" fill="#2a0e14" stroke="#4a1a22" strokeWidth="1" />
            <circle cx="20" cy="20" r="1.8" fill="#6b3a2a" />
            <circle cx="0" cy="0" r="1.2" fill="#3a1219" />
            <circle cx="40" cy="0" r="1.2" fill="#3a1219" />
            <circle cx="0" cy="40" r="1.2" fill="#3a1219" />
            <circle cx="40" cy="40" r="1.2" fill="#3a1219" />
          </pattern>
          <radialGradient id="swat-floor-shade" cx="50%" cy="50%" r="72%">
            <stop offset="55%" stopColor="#000" stopOpacity="0" />
            <stop offset="100%" stopColor="#000" stopOpacity=".7" />
          </radialGradient>
          <filter id="swat-felt" x="0" y="0" width="100%" height="100%">
            <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="3" seed="4" result="noise" />
            <feColorMatrix in="noise" type="matrix" values="0 0 0 0 0.1  0 0 0 0 0.03  0 0 0 0 0.18  0.38 0 0 0 -0.09" result="fibers" />
            <feComposite in="fibers" in2="SourceAlpha" operator="in" result="felt" />
            <feMerge><feMergeNode in="SourceGraphic" /><feMergeNode in="felt" /></feMerge>
          </filter>
          </defs>
        <rect width="520" height="540" rx="8" fill="url(#swat-floor)" />
        <rect width="520" height="540" rx="8" fill="url(#swat-floor-shade)" />
        <rect x="6" y="6" width="508" height="528" rx="5" fill="none" stroke="#7a5a2c" strokeWidth="1.5" />
        <rect x="11" y="11" width="498" height="518" rx="3" fill="none" stroke="#5a1a22" strokeWidth="3" />
        {[0, 1, 2, 3, 4].map((index) => {
          const angle = -90 + index * 72
          const x = center + radius * Math.cos((angle * Math.PI) / 180)
          const y = centerY + radius * Math.sin((angle * Math.PI) / 180)
          return (
            <g
              key={index}
              transform={`translate(${x} ${y}) rotate(${angle + 90})`}
              className={`swat-table${balance >= swatRouletteTables[index].price && waitingIndex === null ? ' playable' : ''}`}
              role="button"
              tabIndex={balance >= swatRouletteTables[index].price && waitingIndex === null && leaveConfirmation === null ? 0 : -1}
              aria-label={`Sit at the $${swatRouletteTables[index].price.toLocaleString('en-US')} table`}
              onClick={() => sitAtTable(index)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault()
                  sitAtTable(index)
                }
              }}
            >
              <rect x="-17" y="-38" width="34" height="14" rx="6" fill="#6b3f26" stroke="#3a2214" strokeWidth="1.5" />
              <rect x="-17" y="24" width="34" height="14" rx="6" fill="#6b3f26" stroke="#3a2214" strokeWidth="1.5" />
              <rect x="-38" y="-20" width="76" height="40" rx="5" fill="#572784" filter="url(#swat-felt)" stroke="#c5a366" strokeWidth="2" />
              <rect x="-33" y="-15" width="66" height="30" rx="3" fill="none" stroke="#1f0d33" strokeWidth="1" />
            </g>
          )
        })}
        <text className="swat-rules" x={center} y={centerY - 62} textAnchor="middle">
          <tspan x={center} className="swat-rules-title">HOW IT WORKS</tspan>
          <tspan x={center} dy="23"><tspan className="swat-rules-win">WIN</tspan> — you gain the</tspan>
          <tspan x={center} dy="16">money on the table.</tspan>
          <tspan x={center} dy="21"><tspan className="swat-rules-lose">LOSE</tspan> — the feds are called</tspan>
          <tspan x={center} dy="16">and you gain the risk %.</tspan>
          <tspan x={center} dy="21"><tspan className="swat-rules-buyin">BUY-IN</tspan> — 10% of table;</tspan>
          <tspan x={center} dy="16">non-refundable once seated.</tspan>
        </text>
        {swatRouletteTables.map(({ price, risk }, index) => {
          const angle = ((-90 + index * 72) * Math.PI) / 180
          return (
            <text
              key={price}
              className={`swat-table-label${balance < price ? ' unaffordable' : ''}`}
              x={center + radius * Math.cos(angle)}
              y={centerY + radius * Math.sin(angle)}
              textAnchor="middle"
            >
              <tspan x={center + radius * Math.cos(angle)} dy="-1" className="swat-table-price">${price.toLocaleString('en-US')}</tspan>
              <tspan x={center + radius * Math.cos(angle)} dy="12" className="swat-table-risk">+{risk}% risk</tspan>
            </text>
          )
        })}
        {waitingIndex !== null && (() => {
          const angle = ((-90 + waitingIndex * 72) * Math.PI) / 180
          return (
            <text
              className="swat-waiting"
              x={center + radius * Math.cos(angle)}
              y={centerY + radius * Math.sin(angle) + 54}
              textAnchor="middle"
            >
              Waiting for Opponent…
            </text>
          )
        })()}
      </svg>
      {waitingIndex !== null && (
        <button className="repayment-cancel" type="button" onClick={cancelWaiting}>Cancel waiting</button>
      )}
      {waitingError && <p className="swat-waiting-error" role="alert">{waitingError}</p>}
      {matchIndex !== null && (
        <SwatMatch
          price={swatRouletteTables[matchIndex].price}
          risk={swatRouletteTables[matchIndex].risk}
          difficulty={matchIndex / (swatRouletteTables.length - 1)}
          currentRisk={riskLevel}
          onLeave={() => requestLeave('table')}
          onFinish={(winner) => settleMatch(winner, matchIndex)}
          paused={leaveConfirmation !== null}
          waitForLeaveDecision={() => leaveDecisionRef.current ?? Promise.resolve(true)}
        />
      )}
      {leaveConfirmation !== null && (
        <div className="repayment-backdrop swat-confirm-backdrop" onKeyDown={(event) => {
          if (event.key === 'Escape') resolveLeave(false)
        }}>
          <section className="repayment-dialog" role="dialog" aria-modal="true" aria-labelledby="swat-leave-title" aria-describedby="swat-leave-description">
            <header className="repayment-dialog-heading">
              <h2 id="swat-leave-title">Are you sure?</h2>
            </header>
            <div className="work-info-copy" id="swat-leave-description">
              <p>SWAT will instantly be called on you if you leave, and your risk will increase by +{Math.min(swatRouletteTables[leaveConfirmation.index].risk, Math.max(0, 100 - riskLevel))}%.</p>
              <p>Your buy-in is non-refundable.</p>
            </div>
            <div className="dev-actions">
              <button className="repayment-cancel" type="button" autoFocus onClick={() => resolveLeave(false)}>No, stay</button>
              <button className="dev-reset-button" type="button" onClick={() => resolveLeave(true)}>Yes, leave</button>
            </div>
          </section>
        </div>
      )}
    </div>
  )
}

function ContactOpportunityImage({ opportunityId }: { opportunityId: string }) {
  return opportunityId === idThftDraftId
    ? <IdThftLicenseArt />
    : opportunityId === swatRouletteDraftId
      ? <SwatRouletteArt />
      : <CompanyLogo />
}

function WorkInfoButton({
  opportunity,
  onClick,
}: {
  opportunity: ContactOpportunity
  onClick: (opportunity: ContactOpportunity) => void
}) {
  return (
    <button
      className="work-info-button"
      type="button"
      aria-label={`Work information for ${opportunity.business}`}
      aria-haspopup="dialog"
      title="Work information"
      onClick={() => onClick(opportunity)}
    >
      i
    </button>
  )
}

function IdentityTheftMinigame({
  onClose,
  onCollect,
}: {
  onClose: () => void
  onCollect: (earnings: number, threatIncrease: number) => void
}) {
  const [game, setGame] = useState(createIdentityTheftGame)
  const [now, setNow] = useState(Date.now)
  const activeReel = game.reels[game.nextReelIndex]
  const currentLetter =
    game.phase === 'letters' && activeReel
      ? getIdentityReelLetter(activeReel, game.activeReelStartedAt, now)
      : ''
  const remainingSeconds =
    game.phase === 'letters'
      ? Math.max(0, Math.ceil((game.lettersStartedAt + 60_000 - now) / 1000))
      : 0
  const transferAmount = game.transferAmount ?? 0
  const inProgressEarnings =
    Math.round(transferAmount * (game.transferProgress / 100) * 100) / 100
  const currentEarnings =
    game.result === 'complete' || game.result === 'caught' || game.result === 'left'
      ? inProgressEarnings
      : 0
  const ballRadians = ((game.ballAngle - 90) * Math.PI) / 180
  const ballX = 100 + 72 * Math.cos(ballRadians)
  const ballY = 100 + 72 * Math.sin(ballRadians)
  const targetArc = getIdentityTimingArcPath(
    game.timingWindow,
    game.timingWindowCenter,
  )
  const isTimingFailed = game.lastUpdatedAt < game.timingFailureUntil
  const keyboardActionsRef = useRef<{
    game: IdentityTheftGameState
    onClose: () => void
    stopActiveReel: () => void
    trySecurityTiming: () => void
    leaveTransfer: () => void
  }>({
    game,
    onClose,
    stopActiveReel: () => {},
    trySecurityTiming: () => {},
    leaveTransfer: () => {},
  })

  useEffect(() => {
    if (game.phase !== 'letters') return
    const intervalId = window.setInterval(() => setNow(Date.now()), 50)
    return () => window.clearInterval(intervalId)
  }, [game.phase])

  useEffect(() => {
    if (game.phase !== 'letters') return
    const timeoutId = window.setTimeout(() => {
      setGame((current) =>
        current.phase === 'letters'
          ? { ...current, phase: 'result', result: 'timeout' }
          : current,
      )
    }, Math.max(0, game.lettersStartedAt + 60_000 - Date.now()))
    return () => window.clearTimeout(timeoutId)
  }, [game.phase, game.lettersStartedAt])

  useEffect(() => {
    if (game.phase !== 'transfer') return
    const intervalId = window.setInterval(() => {
      const tickTime = Date.now()
      setGame((current) => {
        if (current.phase !== 'transfer') return current
        const elapsedSeconds = Math.max(
          0,
          (tickTime - current.lastUpdatedAt) / 1000,
        )
        const perfectMatchMultiplier =
          current.matchedPositions === current.targetName.length ? 2.0 : 1
        const transferProgress = Math.min(
          100,
          current.transferProgress +
            (elapsedSeconds / 0.3) * perfectMatchMultiplier,
        )
        const securityProgress = Math.min(
          100,
          current.securityProgress +
            elapsedSeconds * 2 * current.securityRateMultiplier,
        )
        const missedWindows = getIdentityTimingMissCount(
          current.ballAngle,
          current.ballDirection,
          current.spinSpeed,
          elapsedSeconds,
          current.timingWindowCenter,
          current.timingWindow,
        )
        const ballAngle =
          ((current.ballAngle +
            current.ballDirection * current.spinSpeed * elapsedSeconds) %
            360 +
            360) %
          360
        const reachedSecurityLimit = securityProgress >= 100
        const completedTransfer = transferProgress >= 100
        return {
          ...current,
          phase:
            reachedSecurityLimit || completedTransfer ? 'result' : 'transfer',
          result: completedTransfer
            ? 'complete'
            : reachedSecurityLimit
              ? 'caught'
              : current.result,
          transferProgress,
          securityProgress,
          ballAngle,
          securityRateMultiplier:
            current.securityRateMultiplier *
            2 ** Math.min(missedWindows, 20),
          spinSpeed:
            missedWindows > 0
              ? identityInitialSpinSpeed
              : current.spinSpeed,
          timingWindow:
            missedWindows > 0
              ? identityInitialTimingWindow
              : current.timingWindow,
          timingFailureUntil:
            missedWindows > 0
              ? tickTime + identityFailureGlowDuration
              : current.timingFailureUntil,
          lastUpdatedAt: tickTime,
          threatIncrease: completedTransfer
            ? 0
            : reachedSecurityLimit
              ? 3
              : current.threatIncrease,
        }
      })
    }, 50)
    return () => window.clearInterval(intervalId)
  }, [game.phase])

  function stopActiveReel() {
    if (game.phase !== 'letters' || !activeReel) return
    const stoppedReel = {
      ...activeReel,
      selectedLetter: getIdentityReelLetter(
        activeReel,
        game.activeReelStartedAt,
        Date.now(),
      ),
    }
    const reels = game.reels.map((reel, index) =>
      index === game.nextReelIndex ? stoppedReel : reel,
    )
    const nextReelIndex = game.nextReelIndex + 1
    if (nextReelIndex < reels.length) {
      setGame({
        ...game,
        reels,
        nextReelIndex,
        activeReelStartedAt: Date.now(),
      })
      return
    }

    const matchedPositions = getIdentityMatchedPositionCount(
      game.targetName,
      reels,
    )
    const successChance =
      (matchedPositions / game.targetName.length) * 100
    if (Math.random() * 100 < successChance) {
      setGame({
        ...game,
        phase: 'transfer',
        result: 'success',
        reels,
        nextReelIndex,
        matchedPositions,
        transferAmount: 1_000 + Math.floor(Math.random() * 1_001),
        lastUpdatedAt: Date.now(),
      })
    } else {
      setGame({
        ...game,
        phase: 'result',
        result: 'missed',
        reels,
        nextReelIndex,
        matchedPositions,
      })
    }
  }

  function trySecurityTiming() {
    const attemptTime = Date.now()
    if (
      game.phase !== 'transfer' ||
      attemptTime - game.lastTimingAttemptAt < 400
    ) {
      return
    }
    const hit =
      getIdentityTimingDistance(
        game.ballAngle,
        game.timingWindowCenter,
      ) <=
      game.timingWindow / 2 + identityTimingHitBuffer
    setGame({
      ...game,
      ballDirection: hit ? (game.ballDirection === 1 ? -1 : 1) : game.ballDirection,
      timingWindow: hit
        ? Math.max(10, game.timingWindow - 5)
        : identityInitialTimingWindow,
      timingWindowCenter: hit
        ? getNextIdentityTimingCenter(game.timingWindowCenter)
        : game.timingWindowCenter,
      spinSpeed: hit
        ? game.spinSpeed * 1.14
        : identityInitialSpinSpeed,
      securityRateMultiplier: hit
        ? game.securityRateMultiplier
        : game.securityRateMultiplier * 2,
      lastTimingAttemptAt: attemptTime,
      timingFailureUntil: hit
        ? game.timingFailureUntil
        : attemptTime + identityFailureGlowDuration,
      lastUpdatedAt: attemptTime,
    })
  }

  function leaveTransfer() {
    if (game.phase !== 'transfer') return
    const stoppedAt = Date.now()
    const elapsedSeconds = Math.max(
      0,
      (stoppedAt - game.lastUpdatedAt) / 1000,
    )
    const perfectMatchMultiplier =
      game.matchedPositions === game.targetName.length ? 2.0 : 1
    const transferProgress = Math.min(
      100,
      game.transferProgress +
        (elapsedSeconds / 0.3) * perfectMatchMultiplier,
    )
    const securityProgress = Math.min(
      100,
      game.securityProgress +
        elapsedSeconds * 2 * game.securityRateMultiplier,
    )
    const result =
      transferProgress >= 100
        ? 'complete'
        : securityProgress >= 100
          ? 'caught'
          : 'left'
    setGame({
      ...game,
      phase: 'result',
      result,
      transferProgress,
      securityProgress,
      threatIncrease:
        result === 'caught' || (result === 'left' && securityProgress > 90)
          ? 3
          : result === 'left'
            ? 1
            : 0,
      lastUpdatedAt: stoppedAt,
    })
  }

  useEffect(() => {
    keyboardActionsRef.current = {
      game,
      onClose,
      stopActiveReel,
      trySecurityTiming,
      leaveTransfer,
    }
  })

  useEffect(() => {
    function handleKeyDown(event: globalThis.KeyboardEvent) {
      const actions = keyboardActionsRef.current
      if (event.code === 'Escape') {
        if (actions.game.phase === 'letters') {
          event.preventDefault()
          actions.onClose()
        } else if (actions.game.phase === 'transfer') {
          event.preventDefault()
          actions.leaveTransfer()
        }
        return
      }
      if (event.code !== 'Space' || event.repeat) return
      if (actions.game.phase !== 'letters' && actions.game.phase !== 'transfer') {
        return
      }
      if (
        event.target instanceof HTMLElement &&
        (event.target.isContentEditable ||
          event.target.closest('input, textarea, select, [contenteditable="true"]'))
      ) {
        return
      }
      event.preventDefault()
      if (actions.game.phase === 'letters') actions.stopActiveReel()
      else if (actions.game.phase === 'transfer') actions.trySecurityTiming()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  if (game.phase === 'letters') {
    return (
      <div className="identity-theft-game identity-theft-stage identity-name-stage">
        <div className="identity-stage-content">
          <header className="identity-theft-heading">
            <div>
              <p className="card-kicker">ID THFT · IDENTITY THEFT</p>
              <h2>Letter Lock</h2>
            </div>
            <button className="identity-leave-button" type="button" onClick={onClose}>
              Leave
            </button>
          </header>
          <p className="identity-game-instructions">
            Stop each spinning reel from left to right. Match as many letters in
            the name as you can, matching each letter to its exact position.
            Repeated letters count only when they’re in the correct slot. Press
            Space or the button to lock the highlighted letter.
          </p>
          <div className="identity-target-card">
            <span>Target name</span>
            <strong>{game.firstName} {game.lastName}</strong>
            <div className="identity-timer-track" aria-label={`${remainingSeconds} seconds remaining`}>
              <span style={{ width: `${(remainingSeconds / 60) * 100}%` }} />
            </div>
            <small>{remainingSeconds}s remaining</small>
          </div>
          <div className="identity-reels" aria-label="Letter reels">
            {game.reels.map((reel, index) => {
              const isActive = index === game.nextReelIndex
              const letterIndex = isActive
                ? Math.floor(
                    Math.max(0, now - game.activeReelStartedAt) /
                      identityTheftLetterCycleMs,
                  ) % reel.letters.length
                : -1
              return (
                <div
                  className={`identity-reel${isActive ? ' active' : ''}${reel.selectedLetter ? ' locked' : ''}`}
                  key={index}
                  aria-label={
                    reel.selectedLetter
                      ? `Slot ${index + 1}: ${reel.selectedLetter}`
                      : `Slot ${index + 1}${isActive ? `, current letter ${currentLetter}` : ', blank'}`
                  }
                >
                  {reel.selectedLetter ? (
                    <strong>{reel.selectedLetter}</strong>
                  ) : isActive ? (
                    reel.letters.map((letter, optionIndex) => (
                      <span
                        className={optionIndex === letterIndex ? 'current' : ''}
                        key={`${letter}-${optionIndex}`}
                      >
                        {letter}
                      </span>
                    ))
                  ) : (
                    <strong className="identity-reel-blank">·</strong>
                  )}
                </div>
              )
            })}
          </div>
          <div className="identity-letter-progress" aria-live="polite">
            <span>
              {game.nextReelIndex} of {game.reels.length} slots locked
            </span>
            <span>
              {getIdentityMatchedPositionCount(game.targetName, game.reels)} matching
              positions
            </span>
          </div>
        </div>
        <div className="identity-stage-action">
          <button
            className="identity-primary-button"
            type="button"
            disabled={!activeReel}
            onClick={stopActiveReel}
          >
            Lock {activeReel ? `“${currentLetter}”` : 'letters'}
          </button>
        </div>
      </div>
    )
  }

  if (game.phase === 'transfer') {
    return (
      <div
        className="identity-theft-game identity-theft-stage"
        onContextMenu={(event) => {
          event.preventDefault()
          leaveTransfer()
        }}
      >
        <div className="identity-stage-content">
          <header className="identity-theft-heading">
            <div>
              <p className="card-kicker">ID THFT · TRANSFER IN PROGRESS</p>
              <h2>Keep the signal clear</h2>
            </div>
            <button className="identity-leave-button" type="button" onClick={leaveTransfer}>
              Leave
            </button>
          </header>
          <div className="identity-transfer-layout">
            <div
              className={`identity-timing-game${isTimingFailed ? ' failed' : ''}`}
            >
              <div className="identity-timing-toolbar">
                <p className="identity-section-label">SECURITY SYSTEM</p>
                <div className="identity-right-click-hint">
                  <svg viewBox="0 0 64 64" aria-hidden="true">
                    <path
                      className="identity-mouse-body"
                      d="M32 5C19.3 5 10 14.3 10 27v12c0 13 9 21 22 21s22-8 22-21V27C54 14.3 44.7 5 32 5Z"
                    />
                    <path
                      className="identity-mouse-right-button"
                      d="M33 7v23h19v-3C52 15.6 44.2 7 33 7Z"
                    />
                    <path className="identity-mouse-divider" d="M32 7v27M11 31h42" />
                    <path className="identity-mouse-exit-arrow" d="M40 45h14m-5-5 5 5-5 5" />
                  </svg>
                  <span>Right-click to leave early</span>
                </div>
              </div>
              <svg
                className="identity-timing-wheel"
                viewBox="0 0 200 200"
                role="img"
                aria-label={`Timing window ${Math.round(game.timingWindow)} degrees; press when the moving ball enters the glow`}
              >
                <circle className="identity-timing-track" cx="100" cy="100" r="72" />
                <path
                  className={`identity-timing-window${isTimingFailed ? ' failed' : ''}`}
                  d={targetArc}
                />
                <circle className="identity-timing-center" cx="100" cy="100" r="5" />
                <circle
                  className="identity-timing-ball"
                  cx={ballX}
                  cy={ballY}
                  r="7"
                />
              </svg>
            </div>
            <div className="identity-bank-panel">
              {game.matchedPositions === game.targetName.length && (
                <div className="identity-perfect-match" role="status">
                  100% Match
                </div>
              )}
              <div className="identity-account-card">
                <span>ACCOUNT HOLDER</span>
                <strong>{game.firstName} {game.lastName}</strong>
                <span>AVAILABLE BALANCE</span>
                <strong>{formatCurrency(transferAmount)}</strong>
                <small>Simulated game account · no real funds</small>
              </div>
              <div className="identity-progress-block">
                <div className="identity-progress-label">
                  <span>Transfer</span>
                  <strong>{game.transferProgress.toFixed(1)}%</strong>
                </div>
                <div className="identity-progress-track">
                  <span style={{ width: `${game.transferProgress}%` }} />
                </div>
                <div className="identity-progress-label identity-earnings-label">
                  <span>Current earnings</span>
                  <strong>
                    {formatCurrency(
                      Math.round(
                        transferAmount * (game.transferProgress / 100) * 100,
                      ) / 100,
                    )}
                  </strong>
                </div>
              </div>
              <div className="identity-progress-block">
                <div className="identity-progress-label">
                  <span>Security detected</span>
                  <strong>{game.securityProgress.toFixed(1)}%</strong>
                </div>
                <div className="identity-progress-track security">
                  <span style={{ width: `${game.securityProgress}%` }} />
                </div>
                <small className="identity-security-rate">
                  Alert rate ×{game.securityRateMultiplier}
                </small>
              </div>
            </div>
          </div>
          <p className="identity-game-instructions identity-transfer-instructions">
            Time Space while the dot is in the glowing arc to reverse it. Each
            success tightens the window and speeds up the dot; a miss doubles the
            alert rate. Right-click anywhere on this screen to opt out; your
            current earnings will appear on the results screen.
          </p>
        </div>
        <div className="identity-stage-action">
          <button
            className="identity-primary-button identity-timing-button"
            type="button"
            onClick={trySecurityTiming}
          >
            Press Space in the glow
          </button>
        </div>
      </div>
    )
  }

  const resultTitle =
    game.result === 'complete'
      ? 'Transfer complete'
      : game.result === 'caught'
        ? 'Security system triggered'
        : game.result === 'left'
          ? 'You left the transfer'
          : game.result === 'timeout'
            ? 'Time ran out'
            : 'Identity not matched'
  const resultMessage =
    game.result === 'complete'
      ? 'The full simulated transfer reached your game account.'
      : game.result === 'caught'
        ? 'The simulated account was flagged before the transfer finished.'
        : game.result === 'left'
          ? 'The transfer stopped when you chose to leave.'
          : game.result === 'timeout'
            ? 'The letter machine stopped before all slots were locked.'
            : 'The name did not match closely enough this time.'

  return (
    <div className="identity-theft-game identity-result">
      <p className="card-kicker">ID THFT · SESSION COMPLETE</p>
      <h2>{resultTitle}</h2>
      <p className="identity-game-instructions">{resultMessage}</p>
      {(game.result === 'left' || game.result === 'caught') && (
        <div className="identity-result-security">
          <span>
            {game.result === 'caught'
              ? 'Security level when kicked out'
              : 'Security level when you opted out'}
          </span>
          <strong>{game.securityProgress.toFixed(1)}%</strong>
        </div>
      )}
      {game.transferAmount !== null && (
        <div className="identity-result-account">
          <span>{game.firstName} {game.lastName} · account balance</span>
          <strong>{formatCurrency(game.transferAmount)}</strong>
        </div>
      )}
      <div className="identity-result-earnings">
        <span>Earnings to collect</span>
        <strong>{formatCurrency(currentEarnings)}</strong>
      </div>
      {game.threatIncrease > 0 && (
        <p className="identity-threat-notice" role="status">
          Threat increased by {game.threatIncrease}%.
        </p>
      )}
      <button
        className="identity-primary-button"
        type="button"
        onClick={() => onCollect(currentEarnings, game.threatIncrease)}
      >
        Collect {formatCurrency(currentEarnings)}
      </button>
    </div>
  )
}

function App() {
  const [saveLoadResult] = useState(loadSavedGame)
  const savedGame = saveLoadResult.savedGame
  const [storageError, setStorageError] = useState(saveLoadResult.error)
  const [siteNotice, setSiteNotice] = useState(saveLoadResult.warning)
  const [persistenceEnabled, setPersistenceEnabled] = useState(
    saveLoadResult.error === null,
  )
  const [activeTab, setActiveTab] = useState<Tab>(
    savedGame?.activeTab ?? 'Home',
  )
  const [isCasinoLobbyOpen, setIsCasinoLobbyOpen] = useState(false)
  const [casinoGame, setCasinoGame] = useState<PlayableCasinoGame | null>(null)
  const [isStockMarketOpen, setIsStockMarketOpen] = useState(false)
  const [contactSort, setContactSort] = useState<ContactSort>('newest')
  const [contactFilter, setContactFilter] = useState<ContactFilter>('All')
  const [marketFilter, setMarketFilter] = useState<MarketFilter>('all')
  const [marketSort, setMarketSort] = useState<MarketSort>('descending')
  const [contactReplyEmails, setContactReplyEmails] = useState<EmailMessage[]>(
    () => savedGame?.contactReplyEmails ?? [],
  )
  const emailMessages = [...contactReplyEmails, ...startingEmails]
  const canClearInbox = contactReplyEmails.some((email) => !isProtectedEmail(email))
  const [seenEmailIds, setSeenEmailIds] = useState<string[]>(
    () =>
      savedGame?.seenEmailIds ??
      (savedGame && !savedGame.hasUnreadEmail
        ? startingEmails.map((email) => email.id)
        : []),
  )
  const [hasUnreadEmail, setHasUnreadEmail] = useState(
    savedGame?.hasUnreadEmail ?? true,
  )
  const [hasUnreadReferrals, setHasUnreadReferrals] = useState(
    savedGame?.hasUnreadReferrals ?? true,
  )
  const [selectedEmailId, setSelectedEmailId] = useState(
    savedGame?.selectedEmailId ?? firstEmail.id,
  )
  const [openedUnreadEmail, setOpenedUnreadEmail] = useState(false)
  const selectedEmail =
    emailMessages.find((email) => email.id === selectedEmailId) ?? firstEmail
  const [alias, setAlias] = useState(savedGame?.alias ?? '')
  const [aliasCreated, setAliasCreated] = useState(
    savedGame?.aliasCreated ?? false,
  )
  const [bankBalance, setBankBalance] = useState(
    savedGame?.bankBalance ?? startingCash,
  )
  const casinoBalanceAtEntry = useRef(bankBalance)
  const casinoGameBalanceAtEntry = useRef(bankBalance)
  const leftCasinoGame = useRef(false)
  const playedCasinoGames = useRef(new Set<string>())
  const [casinoExitReport, setCasinoExitReport] =
    useState<CasinoExitReport | null>(null)
  const [rouletteHistory, setRouletteHistory] = useState<number[]>(
    () => savedGame?.rouletteHistory ?? [],
  )
  const [marketState, setMarketState] = useState<MarketState>(
    () =>
      refreshMarketQuotes(
        savedGame?.marketState ?? createMarketState(Date.now()),
      ),
  )
  const [mongooseDebtRemaining, setMongooseDebtRemaining] = useState(
    savedGame?.mongooseDebtRemaining ?? startingDebt,
  )
  const [isMongoosePaymentOpen, setIsMongoosePaymentOpen] = useState(false)
  const [jobDialogBusiness, setJobDialogBusiness] = useState<string | null>(null)
  const [bobbyGame, setBobbyGame] = useState<BobbyGame | null>(null)
  const [isIdentityTheftGame, setIsIdentityTheftGame] = useState(false)
  const [isSwatRouletteGame, setIsSwatRouletteGame] = useState(false)
  const [workInfoOpportunity, setWorkInfoOpportunity] =
    useState<ContactOpportunity | null>(null)
  const [bobbyBoardFeedback, setBobbyBoardFeedback] =
    useState<BobbyBoardFeedback | null>(null)
  const [mongoosePaymentAmount, setMongoosePaymentAmount] = useState('0')
  const [mongoosePaymentError, setMongoosePaymentError] = useState('')
  const [isDevDialogOpen, setIsDevDialogOpen] = useState(false)
  const [isResetConfirmationOpen, setIsResetConfirmationOpen] = useState(false)
  const [devCashInput, setDevCashInput] = useState('')
  const [devThreatInput, setDevThreatInput] = useState('')
  const [devError, setDevError] = useState('')

  function openCasinoLobby() {
    casinoBalanceAtEntry.current = bankBalance
    leftCasinoGame.current = false
    playedCasinoGames.current.clear()
    setCasinoExitReport(null)
    setIsCasinoLobbyOpen(true)
  }

  function openCasinoGame(game: PlayableCasinoGame) {
    casinoGameBalanceAtEntry.current = bankBalance
    setCasinoExitReport(null)
    setCasinoGame(game)
  }

  function getCasinoNetChange(startingBalance: number) {
    return Math.round((bankBalance - startingBalance) * 100) / 100
  }

  function returnToCasinoLobby(refund = 0) {
    leftCasinoGame.current = true
    if (refund) setBankBalance((balance) => balance + refund)
    setCasinoExitReport(
      {
        ...createCasinoExitReport('game', getCasinoNetChange(casinoGameBalanceAtEntry.current) + refund),
        game: casinoGame ?? undefined,
      },
    )
    setCasinoGame(null)
  }

  function leaveCasino() {
    setCasinoExitReport(
      playedCasinoGames.current.size >= 2
        ? createCasinoExitReport(
            'casino',
            getCasinoNetChange(casinoBalanceAtEntry.current),
            leftCasinoGame.current,
          )
        : null,
    )
    setIsCasinoLobbyOpen(false)
    setCasinoGame(null)
  }
  const [sharkPatience, setSharkPatience] = useState<
    Record<SharkCompany, number>
  >(() => savedGame?.sharkPatience ?? createSharkPatience())
  const [sharkProspects, setSharkProspects] = useState<SharkProspect[]>(
    () =>
      savedGame?.sharkProspects ??
      createSharkProspects(
        startingCash,
        savedGame?.sharkDeals ?? [],
        savedGame?.sharkPatience ?? createSharkPatience(),
      ),
  )
  const [sharkDeals, setSharkDeals] = useState<SharkDeal[]>(
    () => savedGame?.sharkDeals ?? [],
  )
  const [openMarket, setOpenMarket] = useState<ContactOpportunity[]>(
    () => savedGame?.openMarket ?? createOpenMarket(),
  )
  const [referrals, setReferrals] = useState<ContactOpportunity[]>(
    () => savedGame?.referrals ?? [createBobbyReferral()],
  )
  const [drafts, setDrafts] = useState<ContactOpportunity[]>(
    () => savedGame?.drafts ?? [createIdThftDraft(), createSwatRouletteDraft()],
  )
  const [draftForm, setDraftForm] = useState({
    name: '',
    business: '',
    risk: 'Safe' as ContactRisk,
    riskPercentage: '0',
    minimumReputation: '1',
    minimumBalance: '0',
    payout: '100',
    payoutMax: '',
    jobCost: String(standardContactJobCost),
  })
  const [draftFormError, setDraftFormError] = useState('')
  const nextDraftId = useRef(0)
  const [contactRefreshAt, setContactRefreshAt] = useState(
    () => savedGame?.contactRefreshAt ?? Date.now() + contactRefreshInterval,
  )
  const [riskLevel, setRiskLevel] = useState(savedGame?.riskLevel ?? 0)
  const [completedContactIds, setCompletedContactIds] = useState<string[]>(
    () => savedGame?.completedContactIds ?? [],
  )
  const [bobbyReputationBonus, setBobbyReputationBonus] = useState(
    () => savedGame?.bobbyReputationBonus ?? 0,
  )
  const [contactSection, setContactSection] = useState<
    'market' | 'referrals' | 'drafts' | 'past-work'
  >('market')
  const [pastWorkSearch, setPastWorkSearch] = useState('')
  const [opportunityRiskFilter, setOpportunityRiskFilter] = useState('')
  const [opportunityLimits, setOpportunityLimits] = useState<
    Partial<Record<ContactNumericField, string>>
  >({})
  const [opportunitySort, setOpportunitySort] = useState('')
  const [opportunitySortDirection, setOpportunitySortDirection] = useState('ascending')
  const [workToRemove, setWorkToRemove] = useState<ContactOpportunity | null>(null)
  const [repaymentDealId, setRepaymentDealId] = useState<string | null>(null)
  const [repaymentAmount, setRepaymentAmount] = useState('0')
  const [repaymentError, setRepaymentError] = useState('')
  const [sharkRefreshAt, setSharkRefreshAt] = useState(
    () => savedGame?.sharkRefreshAt ?? Date.now() + sharkRefreshInterval,
  )
  const [sharkRefreshDue, setSharkRefreshDue] = useState(
    savedGame?.sharkRefreshDue ?? false,
  )
  const [waitingOnPendingReplies, setWaitingOnPendingReplies] = useState(
    savedGame?.waitingOnPendingReplies ?? false,
  )
  const [currentTime, setCurrentTime] = useState(Date.now)
  const bankBalanceRef = useRef(bankBalance)
  const paySwatBuyIn = useCallback((price: number) => {
    if (bankBalanceRef.current < price) return false
    const balance = bankBalanceRef.current - price * 0.1
    bankBalanceRef.current = balance
    setBankBalance(balance)
    return true
  }, [])
  const marketTiming = getMarketTiming(marketState.cycleStartedAt, currentTime)
  const portfolioValue = getPortfolioValue(marketState.stocks)
  const portfolioChangePercent =
    marketState.portfolioBaseline > 0
      ? ((portfolioValue - marketState.portfolioBaseline) /
          marketState.portfolioBaseline) *
        100
      : null
  const portfolioPerformanceTone =
    portfolioChangePercent === null || portfolioChangePercent === 0
      ? 'neutral'
      : portfolioChangePercent > 0
        ? 'positive'
        : 'negative'
  const repaymentDeal = sharkDeals.find((deal) => deal.id === repaymentDealId)
  const maximumPayment = repaymentDeal
    ? Math.min(bankBalance, repaymentDeal.outstanding)
    : 0
  const maximumMongoosePayment = Math.min(bankBalance, mongooseDebtRemaining)
  const pendingRequestCount = sharkProspects.filter(
    (prospect) => prospect.status === 'pending',
  ).length
  const pendingRequestLimitReached =
    pendingRequestCount >= maxPendingSharkRequests
  const activeSharkContacts = sharkDeals.filter((deal) => !deal.repaid)
  const hasAcceptedBobbyWork = referrals.some(
    (referral) =>
      referral.id === 'referral-bobby-shingles' &&
      (referral.status === 'accepted' || referral.status === 'completed'),
  )
  const reputation = getReputation(
    bankBalance,
    riskLevel,
    completedContactIds.length,
    hasAcceptedBobbyWork,
    bobbyReputationBonus,
  )
  const businessContacts = [...openMarket, ...referrals, ...drafts]
  const pastWorkContacts = businessContacts.filter((opportunity) => opportunity.pastWork)
  const pastWorkQuery = pastWorkSearch.trim().toLowerCase()
  const contactsBySection = { market: openMarket, referrals, drafts }
  const sectionOffers =
    contactSection === 'past-work'
      ? pastWorkContacts
      : contactsBySection[contactSection].filter((opportunity) => !opportunity.pastWork)
  const contactOffers = sectionOffers.filter((opportunity) =>
    (contactSection !== 'past-work' ||
      opportunity.name.toLowerCase().includes(pastWorkQuery) ||
      opportunity.business.toLowerCase().includes(pastWorkQuery)) &&
    (!opportunityRiskFilter || opportunity.risk === opportunityRiskFilter) &&
    contactNumericFields.every(({ key, getValue }) => {
      const limit = opportunityLimits[key]
      return !limit || getValue(opportunity) <= Number(limit)
    }),
  )
  const sortField = contactSortFields.find(({ key }) => key === opportunitySort)
  if (sortField) {
    const direction = opportunitySortDirection === 'descending' ? -1 : 1
    contactOffers.sort((left, right) =>
      direction * (sortField.getValue(left) - sortField.getValue(right)),
    )
  }
  const activeBusinessContacts = businessContacts.filter(
    (opportunity) =>
      !opportunity.pastWork &&
      (opportunity.status === 'pending' || opportunity.status === 'accepted'),
  )
  const bobbyGameOver =
    bobbyGame !== null &&
    (bobbyGame.lives === 0 || bobbyGame.coinsCollected === bobbyCoinCount)
  const homepageContacts = seenEmailIds.length > 0 ? contacts : []
  const contactEntries: ContactListEntry[] = [
    ...homepageContacts.map(
      (contact): ContactListEntry => ({
        id: `friend-${contact.name}`,
        name: contact.name,
        type: 'Friend',
        portrait: {
          background: contact.background,
          hair: contact.hair,
          shirt: contact.shirt,
        },
        acquiredAt: 0,
        relationship: contact.relationship,
        deal: null,
      }),
    ),
    ...activeSharkContacts.map(
      (deal): ContactListEntry => {
        const remainingRequests = Math.max(
          0,
          sharkPatienceRequestLimit -
            Math.floor(sharkPatience[deal.company]),
        )
        return {
          id: deal.id,
          name: deal.name,
          type: 'Shark',
          portrait: deal.portrait,
          acquiredAt: deal.acquiredAt ?? 0,
          deal,
          mood: getSharkMood(remainingRequests),
        }
      },
    ),
  ]
  const sortedContactEntries = contactEntries
    .filter(
      (contact) => contactFilter === 'All' || contact.type === contactFilter,
    )
    .sort((left, right) => {
      if (contactSort === 'newest') {
        return right.acquiredAt - left.acquiredAt
      }
      if (contactSort === 'oldest') {
        return left.acquiredAt - right.acquiredAt
      }
      return left.type === right.type
        ? left.name.localeCompare(right.name)
        : left.type === 'Friend'
          ? -1
          : 1
    })

  const totalDebt = startingDebt
  const remainingDebt = mongooseDebtRemaining
  const sharkDebtTotal = sharkDeals.reduce(
    (total, deal) => total + deal.outstanding,
    0,
  )
  const hasOutstandingDebt =
    remainingDebt > 0 || sharkDeals.some((deal) => deal.outstanding > 0)
  const paidDebt = totalDebt - remainingDebt
  const percentPaid = Math.round((paidDebt / totalDebt) * 100)
  const percentRemaining = 100 - percentPaid

  useEffect(() => {
    const intervalId = window.setInterval(() => setCurrentTime(Date.now()), 1000)
    return () => window.clearInterval(intervalId)
  }, [])

  useEffect(() => {
    const intervalId = window.setInterval(
      () => setMarketState((current) => refreshMarketQuotes(current)),
      marketUpdateInterval,
    )
    return () => window.clearInterval(intervalId)
  }, [])

  useEffect(() => {
    if (!siteNotice) return
    const timeoutId = window.setTimeout(
      () => setSiteNotice(null),
      siteNoticeDuration,
    )
    return () => window.clearTimeout(timeoutId)
  }, [siteNotice])

  useEffect(() => {
    if (storageError !== null) return

    let timeoutId: number
    const scheduleNextNotice = () => {
      timeoutId = window.setTimeout(
        () => {
          if (document.visibilityState === 'visible') {
            const messages = hasOutstandingDebt
              ? [...siteBehindTheScenesMessages, ...siteDebtMessages]
              : siteBehindTheScenesMessages
            const index = Math.floor(
              Math.random() * messages.length,
            )
            setSiteNotice(messages[index])
          }
          scheduleNextNotice()
        },
        60_000 + Math.random() * 60_000,
      )
    }

    scheduleNextNotice()
    return () => window.clearTimeout(timeoutId)
  }, [hasOutstandingDebt, storageError])

  useEffect(() => {
    bankBalanceRef.current = bankBalance
  }, [bankBalance])

  useEffect(() => {
    if (bobbyBoardFeedback === null) return
    const timeoutId = window.setTimeout(
      () => setBobbyBoardFeedback(null),
      2_000,
    )
    return () => window.clearTimeout(timeoutId)
  }, [bobbyBoardFeedback])

  useEffect(() => {
    if (!persistenceEnabled) return

    const savedState: SavedGame = {
      version: 1,
      activeTab,
      hasUnreadEmail,
      hasUnreadReferrals,
      seenEmailIds,
      contactReplyEmails,
      selectedEmailId: selectedEmail.id,
      alias,
      aliasCreated,
      bankBalance,
      rouletteHistory,
      mongooseDebtRemaining,
      sharkProspects,
      sharkDeals,
      sharkRefreshAt,
      sharkRefreshDue,
      waitingOnPendingReplies,
      marketState,
      sharkPatience,
      openMarket,
      referrals,
      drafts,
      draftDefaultsApplied: true,
      swatDraftApplied: true,
      contactRefreshAt,
      riskLevel,
      completedContactIds,
      bobbyReputationBonus,
    }

    let timeoutId: number | undefined
    try {
      window.localStorage.setItem(savedGameKey, JSON.stringify(savedState))
      if (storageError !== null) {
        timeoutId = window.setTimeout(() => setStorageError(null), 0)
      }
    } catch {
      timeoutId = window.setTimeout(
        () =>
          setStorageError(
            'Couldn’t save the site’s records. Your browser is being stingy with storage; check its site-storage settings or free up space. Changes may not persist.',
          ),
        0,
      )
    }

    return () => {
      if (timeoutId !== undefined) window.clearTimeout(timeoutId)
    }
  }, [
    activeTab,
    alias,
    aliasCreated,
    bankBalance,
    contactReplyEmails,
    hasUnreadEmail,
    hasUnreadReferrals,
    marketState,
    mongooseDebtRemaining,
    persistenceEnabled,
    rouletteHistory,
    selectedEmail.id,
    seenEmailIds,
    sharkDeals,
    sharkPatience,
    sharkProspects,
    sharkRefreshAt,
    sharkRefreshDue,
    storageError,
    waitingOnPendingReplies,
    openMarket,
    referrals,
    drafts,
    contactRefreshAt,
    riskLevel,
    completedContactIds,
    bobbyReputationBonus,
  ])

  useEffect(() => {
    const pending = sharkProspects.filter(
      (
        prospect,
      ): prospect is SharkProspect & {
        resolveAt: number
        trustAtRequest: number
      } =>
        prospect.status === 'pending' &&
        prospect.resolveAt !== undefined &&
        prospect.trustAtRequest !== undefined,
    )
    const timeoutIds = pending.map((prospect) =>
      window.setTimeout(() => {
        const approvalChance = getOfferApprovalChance(
          prospect.trustAtRequest,
          prospect.amount,
        )
        const approved = Math.random() * 100 < approvalChance
        if (sharkRefreshDue) setWaitingOnPendingReplies(true)
        setSharkProspects((current) =>
          current.map((item) =>
            item.id === prospect.id
              ? {
                  ...item,
                  status: approved ? 'approved' : 'declined',
                  resolveAt: undefined,
                  trustAtRequest: undefined,
                }
              : item,
          ),
        )

        const interestRate = prospect.interestRate ?? 25
        const repaymentDue =
          Math.round(prospect.amount * (1 + interestRate / 100) * 100) / 100
        const reply = createReplyEmail(
          `shark-reply:${prospect.id}:${prospect.resolveAt}`,
          prospect.name,
          prospect.company,
          prospect.resolveAt,
          approved,
          `Loan request ${approved ? 'approved' : 'declined'}`,
          approved
            ? `Your loan from ${prospect.company} was approved. ${formatCurrency(prospect.amount)} was deposited into your bank account. You can review the repayment details in Sharks.`
            : `Your loan request for ${formatCurrency(prospect.amount)} from ${prospect.company} was declined.`,
          [
            `Loan amount: ${formatCurrency(prospect.amount)}`,
            `Interest rate: ${interestRate}%`,
            `Total repayment under this offer: ${formatCurrency(repaymentDue)}`,
            `Best,\n${prospect.company}`,
          ],
        )
        setContactReplyEmails((current) => addReplyEmail(current, reply))
        setHasUnreadEmail(true)

        if (approved) {
          setBankBalance((balance) => balance + prospect.amount)
          setSharkDeals((current) =>
            current.some((deal) => deal.id === prospect.id)
              ? current
              : [
                  ...current,
                  {
                    id: prospect.id,
                    name: prospect.name,
                    company: prospect.company,
                    portrait: prospect.portrait,
                    acquiredAt: Date.now(),
                    amount: prospect.amount,
                    repaymentDue,
                    outstanding: repaymentDue,
                    repaid: false,
                  },
                ],
          )
        }
      }, Math.max(0, prospect.resolveAt - Date.now())),
    )

    return () => timeoutIds.forEach((timeoutId) => window.clearTimeout(timeoutId))
  }, [sharkDeals, sharkPatience, sharkProspects, sharkRefreshDue])

  useEffect(() => {
    const timeoutId = window.setTimeout(
      () => setSharkRefreshDue(true),
      Math.max(0, sharkRefreshAt - Date.now()),
    )
    return () => window.clearTimeout(timeoutId)
  }, [sharkRefreshAt])

  useEffect(() => {
    const pending = [
      ...openMarket.map((opportunity) => ({ opportunity, source: 'market' as const })),
      ...referrals.map((opportunity) => ({ opportunity, source: 'referrals' as const })),
      ...drafts.map((opportunity) => ({ opportunity, source: 'drafts' as const })),
    ].filter(
      (
        entry,
      ): entry is typeof entry & {
        opportunity: ContactOpportunity & {
          resolveAt: number
          acceptanceChanceAtRequest: number
        }
      } =>
        entry.opportunity.status === 'pending' &&
        entry.opportunity.resolveAt !== undefined &&
        entry.opportunity.acceptanceChanceAtRequest !== undefined,
    )
    const timeoutIds = pending.map(({ opportunity, source }) =>
      window.setTimeout(() => {
        const accepted =
          source === 'drafts' ||
          Math.random() * 100 < opportunity.acceptanceChanceAtRequest
        const status: ContactOpportunityStatus = accepted
          ? 'accepted'
          : 'declined'
        const update = (current: ContactOpportunity[]) =>
          current.map((item) =>
            item.id === opportunity.id &&
            item.status === 'pending' &&
            item.resolveAt === opportunity.resolveAt
              ? {
                  ...item,
                  status,
                  pastWork: accepted ? undefined : item.pastWork,
                  resolveAt: undefined,
                  acceptanceChanceAtRequest: undefined,
                }
              : item,
          )
        if (source === 'market') setOpenMarket(update)
        else if (source === 'referrals') setReferrals(update)
        else setDrafts(update)

        const preview = accepted
          ? `Your request to work with ${opportunity.business} was accepted. You can start a job from Get Rich Quick.`
          : `Your request to work with ${opportunity.business} was declined.`
        const payout = formatCurrency(opportunity.payout)
        const estimatedEarnings = opportunity.payoutMax === undefined
          ? payout
          : `${payout} to ${formatCurrency(opportunity.payoutMax)}`
        const reply = createReplyEmail(
          `contact-reply:${opportunity.id}:${opportunity.resolveAt}`,
          opportunity.name,
          opportunity.business,
          opportunity.resolveAt,
          accepted,
          `${opportunity.business} request ${status}`,
          preview,
          [
            `Estimated earnings per job: ${estimatedEarnings}`,
            `Cost to work: ${formatCurrency(getContactJobCost(opportunity))}`,
            `Best,\n${opportunity.business}`,
          ],
        )
        setContactReplyEmails((current) => addReplyEmail(current, reply))
        setHasUnreadEmail(true)
      }, Math.max(0, opportunity.resolveAt - Date.now())),
    )

    return () => timeoutIds.forEach((timeoutId) => window.clearTimeout(timeoutId))
  }, [openMarket, referrals, drafts])

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      setOpenMarket((current) => {
        const retained = current.filter(
          (opportunity) =>
            opportunity.pastWork ||
            opportunity.status === 'pending' ||
            opportunity.status === 'accepted',
        )
        const retainedMarketCount = retained.filter((item) => !item.pastWork).length
        return [
          ...retained,
          ...createOpenMarket().slice(
            0,
            Math.max(0, openMarketContactCount - retainedMarketCount),
          ),
        ]
      })
      setContactRefreshAt(Date.now() + contactRefreshInterval)
    }, Math.max(0, contactRefreshAt - Date.now()))

    return () => window.clearTimeout(timeoutId)
  }, [contactRefreshAt])

  useEffect(() => {
    if (!sharkRefreshDue) return

    const hasPendingReplies = sharkProspects.some(
      (prospect) => prospect.status === 'pending',
    )
    if (hasPendingReplies) return

    function refreshProspects() {
      setSharkProspects(
        createSharkProspects(bankBalanceRef.current, sharkDeals, sharkPatience),
      )
      setSharkRefreshAt(Date.now() + sharkRefreshInterval)
      setSharkRefreshDue(false)
      setWaitingOnPendingReplies(false)
    }

    if (waitingOnPendingReplies) {
      const timeoutId = window.setTimeout(refreshProspects, 10_000)
      return () => window.clearTimeout(timeoutId)
    }

    refreshProspects()
  }, [
    sharkDeals,
    sharkPatience,
    sharkRefreshDue,
    sharkProspects,
    waitingOnPendingReplies,
  ])

  function contactShark(prospect: SharkProspect) {
    const requiredBalance =
      sharkOfferRanges[prospect.customerType].minimumBalance
    if (
      prospect.status !== 'available' ||
      bankBalance < requiredBalance ||
      pendingRequestLimitReached
    ) {
      return
    }

    const activeCompanies = new Set(
      sharkDeals
        .filter((deal) => !deal.repaid && deal.outstanding > 0)
        .map((deal) => deal.company),
    )
    const patienceAfterContact = { ...sharkPatience }
    activeCompanies.forEach((company) => {
      patienceAfterContact[company] += 1
    })
    const trustAtRequest = getCompanyTrust(
      prospect.company,
      sharkDeals,
      patienceAfterContact,
    )
    const responseDelay = getSharkResponseDelay(prospect.customerType)
    setSharkPatience(patienceAfterContact)
    setSharkProspects((current) => {
      const currentPendingCount = current.filter(
        (item) => item.status === 'pending',
      ).length
      const currentProspect = current.find((item) => item.id === prospect.id)
      if (
        currentPendingCount >= maxPendingSharkRequests ||
        currentProspect?.status !== 'available'
      ) {
        return current
      }

      return current.map((item) =>
        item.id === prospect.id
          ? {
              ...item,
              status: 'pending',
              resolveAt: Date.now() + responseDelay,
              trustAtRequest,
            }
          : item,
      )
    })
  }

  function getContactSource(id: string) {
    if (openMarket.some((item) => item.id === id)) return 'market'
    if (referrals.some((item) => item.id === id)) return 'referrals'
    return 'drafts'
  }

  function removeWork(opportunity: ContactOpportunity) {
    const source = getContactSource(opportunity.id)
    const setter = source === 'market' ? setOpenMarket : source === 'referrals' ? setReferrals : setDrafts
    setter((current) =>
      current.map((item) =>
        item.id === opportunity.id
          ? {
              ...item,
              status: 'available',
              pastWork: true,
              resolveAt: undefined,
              acceptanceChanceAtRequest: undefined,
            }
          : item,
      ),
    )
    setWorkToRemove(null)
  }

  function contactOpportunity(
    opportunity: ContactOpportunity,
    source: 'market' | 'referrals' | 'drafts',
  ) {
    const opportunities = contactsBySection[source]
    const setter =
      source === 'market'
        ? setOpenMarket
        : source === 'referrals'
          ? setReferrals
          : setDrafts
    const aboveRequirements =
      reputation >= opportunity.minimumReputation &&
      bankBalance >= opportunity.minimumBalance
    if (
      (opportunity.status !== 'available' &&
        opportunity.status !== 'declined') ||
      !aboveRequirements
    ) {
      return
    }

    const reputationBonus = Math.min(
      16,
      Math.max(0, reputation - opportunity.minimumReputation) * 0.5,
    )
    const financialBonus =
      opportunity.minimumBalance > 0
        ? Math.min(
            18,
            Math.log10(bankBalance / opportunity.minimumBalance) * 8,
          )
        : 0
    const baseChance = source === 'market' ? 28 : 72
    const isBobbyFirstContact =
      source === 'referrals' &&
      opportunity.id === 'referral-bobby-shingles' &&
      opportunity.status === 'available'
    const acceptanceChanceAtRequest =
      source === 'drafts' || isBobbyFirstContact
        ? 100
        : Math.max(
            10,
            Math.min(95, baseChance + reputationBonus + financialBonus),
          )
    const currentOpportunity = opportunities.find(
      (item) => item.id === opportunity.id,
    )
    if (
      currentOpportunity?.status !== 'available' &&
      currentOpportunity?.status !== 'declined'
    ) {
      return
    }

    setter((current) =>
      current.map((item) =>
        item.id === opportunity.id
          ? {
              ...item,
              status: 'pending',
              resolveAt: Date.now() + 8_000,
              acceptanceChanceAtRequest,
            }
          : item,
      ),
    )
  }

  function openContactJob(opportunity: ContactOpportunity) {
    const source = drafts.some((item) => item.id === opportunity.id)
      ? drafts
      : referrals.some((item) => item.id === opportunity.id)
        ? referrals
        : openMarket
    if (
      opportunity.status !== 'accepted' ||
      !source.some((item) => item.id === opportunity.id && item.status === 'accepted')
    ) {
      return
    }

    const balance = bankBalanceRef.current
    const jobCost = getContactJobCost(opportunity)
    if (balance < jobCost) return

    const remainingBalance =
      Math.round((balance - jobCost) * 100) / 100
    bankBalanceRef.current = remainingBalance
    setBankBalance(remainingBalance)
    setJobDialogBusiness(opportunity.business)
    setIsIdentityTheftGame(opportunity.id === idThftDraftId)
    setIsSwatRouletteGame(opportunity.id === swatRouletteDraftId)
    setBobbyGame(
      opportunity.id === 'referral-bobby-shingles' ? createBobbyGame() : null,
    )
    setBobbyBoardFeedback(null)
  }

  function handleBobbyTileClick(index: number) {
    const game = bobbyGame
    if (
      game === null ||
      game.lives === 0 ||
      game.coinsCollected === bobbyCoinCount
    ) {
      return
    }

    const tile = game.tiles[index]
    if (tile === undefined || tile.revealed) return

    const tiles = [...game.tiles]
    tiles[index] = { ...tile, revealed: true }
    if (tile.kind === 'coin') {
      const coinsCollected = game.coinsCollected + 1
      setBobbyGame({ ...game, tiles, coinsCollected })
      setBobbyBoardFeedback((current) => ({
        kind: 'coin',
        sequence: (current?.sequence ?? 0) + 1,
      }))
    } else if (tile.kind === 'bomb') {
      setBobbyGame({ ...game, tiles, lives: game.lives - 1 })
      setBobbyBoardFeedback((current) => ({
        kind: 'bomb',
        sequence: (current?.sequence ?? 0) + 1,
      }))
    } else {
      const clue = getBobbyClue(index, game.tiles)
      tiles[index] = { ...tile, revealed: true, ...clue }
      setBobbyGame({ ...game, tiles })
    }
  }

  function closeJobDialog() {
    setJobDialogBusiness(null)
    setBobbyGame(null)
    setIsIdentityTheftGame(false)
    setIsSwatRouletteGame(false)
    setBobbyBoardFeedback(null)
  }

  function collectIdentityTheftEarnings(earnings: number, threatIncrease: number) {
    const balance =
      Math.round((bankBalanceRef.current + earnings) * 100) / 100
    bankBalanceRef.current = balance
    setBankBalance(balance)
    setRiskLevel((current) => Math.min(100, current + threatIncrease))
    closeJobDialog()
  }

  function finishBobbyGame() {
    if (bobbyGame && bobbyGame.lives > 0) {
      const earnings = bobbyGame.coinsCollected * bobbyCoinReward
      const balance =
        Math.round((bankBalanceRef.current + earnings) * 100) / 100
      bankBalanceRef.current = balance
      setBankBalance(balance)
      if (earnings >= 100) {
        setBobbyReputationBonus((current) =>
          Math.round((current + 0.1) * 10) / 10,
        )
      }
    }
    closeJobDialog()
  }

  function deleteReferral(opportunityId: string) {
    setReferrals((current) =>
      current.filter(
        (opportunity) =>
          opportunity.id !== opportunityId ||
          opportunity.status === 'pending' ||
          opportunity.status === 'accepted',
      ),
    )
  }

  function addDraftOpportunity(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const name = draftForm.name.trim()
    const business = draftForm.business.trim()
    const riskPercentage = Number(draftForm.riskPercentage)
    const minimumReputation = Number(draftForm.minimumReputation)
    const minimumBalance = Number(draftForm.minimumBalance)
    const payout = Number(draftForm.payout)
    const jobCost = Number(draftForm.jobCost)
    const payoutMax =
      draftForm.payoutMax.trim() === ''
        ? undefined
        : Number(draftForm.payoutMax)

    if (
      name.length === 0 ||
      name.length > 64 ||
      business.length === 0 ||
      business.length > 80 ||
      draftForm.riskPercentage.trim() === '' ||
      draftForm.minimumReputation.trim() === '' ||
      draftForm.minimumBalance.trim() === '' ||
      draftForm.payout.trim() === '' ||
      draftForm.jobCost.trim() === '' ||
      !Number.isFinite(riskPercentage) ||
      riskPercentage < 0 ||
      riskPercentage > 100 ||
      !Number.isFinite(minimumReputation) ||
      minimumReputation < 1 ||
      minimumReputation > 100 ||
      !Number.isFinite(minimumBalance) ||
      minimumBalance < 0 ||
      !Number.isFinite(payout) ||
      payout <= 0 ||
      !Number.isFinite(jobCost) ||
      jobCost < 0 ||
      (payoutMax !== undefined &&
        (!Number.isFinite(payoutMax) || payoutMax < payout))
    ) {
      setDraftFormError(
        'Enter valid names, risk from 0–100%, reputation from 1–100, a nonnegative minimum balance and work cost, and a positive payout range.',
      )
      return
    }

    const opportunity: ContactOpportunity = {
      id: `draft-${Date.now()}-${nextDraftId.current++}`,
      name,
      business,
      risk: draftForm.risk,
      riskPercentage,
      minimumReputation,
      minimumBalance,
      payout,
      ...(payoutMax === undefined ? {} : { payoutMax }),
      jobCost,
      portrait: createSharkPortrait(),
      status: 'available',
    }
    setDrafts((current) => [opportunity, ...current])
    setDraftForm({
      name: '',
      business: '',
      risk: 'Safe',
      riskPercentage: '0',
      minimumReputation: '1',
      minimumBalance: '0',
      payout: '100',
      payoutMax: '',
      jobCost: String(standardContactJobCost),
    })
    setDraftFormError('')
  }

  function deleteDraft(opportunityId: string) {
    setDrafts((current) =>
      current.filter(
        (opportunity) =>
          opportunity.id !== opportunityId ||
          opportunity.status === 'pending' ||
          opportunity.status === 'accepted',
      ),
    )
  }

  function openRepaymentDialog(dealId: string) {
    const deal = sharkDeals.find((item) => item.id === dealId)
    if (!deal || deal.repaid) return
    setRepaymentDealId(dealId)
    setRepaymentAmount('0')
    setRepaymentError('')
  }

  function openMongoosePaymentDialog() {
    setMongoosePaymentAmount(maximumMongoosePayment.toFixed(2))
    setMongoosePaymentError('')
    setIsMongoosePaymentOpen(true)
  }

  function closeMongoosePaymentDialog() {
    setIsMongoosePaymentOpen(false)
    setMongoosePaymentError('')
  }

  function handleMongoosePaymentSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const paymentCents = Math.round(Number(mongoosePaymentAmount) * 100)
    const maximumPaymentCents = Math.min(
      Math.round(bankBalance * 100),
      Math.round(mongooseDebtRemaining * 100),
    )
    if (!Number.isFinite(paymentCents) || paymentCents <= 0) {
      setMongoosePaymentError('Enter an amount greater than $0.00.')
      return
    }
    if (paymentCents > maximumPaymentCents) {
      setMongoosePaymentError(
        `Payment cannot exceed ${formatCurrency(maximumPaymentCents / 100)}.`,
      )
      return
    }

    setBankBalance((balance) =>
      Math.max(0, Math.round(balance * 100 - paymentCents) / 100),
    )
    setMongooseDebtRemaining((balance) =>
      Math.max(0, Math.round(balance * 100 - paymentCents) / 100),
    )
    closeMongoosePaymentDialog()
  }

  function closeRepaymentDialog() {
    setRepaymentDealId(null)
    setRepaymentError('')
  }

  function handleRepaymentSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!repaymentDeal) return

    const paymentCents = Math.round(Number(repaymentAmount) * 100)
    const maximumPaymentCents = Math.min(
      Math.round(bankBalance * 100),
      Math.round(repaymentDeal.outstanding * 100),
    )
    if (!Number.isFinite(paymentCents) || paymentCents <= 0) {
      setRepaymentError('Enter an amount greater than $0.00.')
      return
    }
    if (paymentCents > maximumPaymentCents) {
      setRepaymentError(
        `Payment cannot exceed ${formatCurrency(maximumPaymentCents / 100)}.`,
      )
      return
    }

    setBankBalance((balance) =>
      Math.max(0, Math.round(balance * 100 - paymentCents) / 100),
    )
    setSharkDeals((current) =>
      current.map((item) =>
        item.id === repaymentDeal.id
          ? {
              ...item,
              outstanding:
                Math.max(
                  0,
                  Math.round(item.outstanding * 100) - paymentCents,
                ) / 100,
              repaid:
                Math.round(item.outstanding * 100) - paymentCents === 0,
            }
          : item,
      ),
    )
    closeRepaymentDialog()
  }

  function buyStock(stockId: StockQuote['id']) {
    if (!getMarketTiming(marketState.cycleStartedAt, Date.now()).isOpen) return
    const stock = marketState.stocks.find((item) => item.id === stockId)
    if (!stock || bankBalance < stock.price) return

    const priceInCents = Math.round(stock.price * 100)
    setBankBalance((balance) =>
      Math.max(0, Math.round(balance * 100 - priceInCents) / 100),
    )
    setMarketState((current) => ({
      ...current,
      stocks: current.stocks.map((item) =>
        item.id === stockId
          ? { ...item, ownedShares: item.ownedShares + 1 }
          : item,
      ),
    }))
  }

  function sellStock(stockId: StockQuote['id']) {
    if (!getMarketTiming(marketState.cycleStartedAt, Date.now()).isOpen) return
    const stock = marketState.stocks.find((item) => item.id === stockId)
    if (!stock || stock.ownedShares === 0) return

    const proceedsInCents = Math.round(stock.price * 100)
    setBankBalance((balance) =>
      Math.round(balance * 100 + proceedsInCents) / 100,
    )
    setMarketState((current) => ({
      ...current,
      stocks: current.stocks.map((item) =>
        item.id === stockId
          ? { ...item, ownedShares: item.ownedShares - 1 }
          : item,
      ),
    }))
  }

  function handleAliasSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const trimmedAlias = alias.trim()
    if (!trimmedAlias) return
    setAlias(trimmedAlias)
    setAliasCreated(true)
  }

  function openDevDialog() {
    setDevCashInput(bankBalance.toFixed(2))
    setDevThreatInput(riskLevel.toString())
    setDevError('')
    setIsResetConfirmationOpen(false)
    setIsDevDialogOpen(true)
  }

  function handleDevBalanceSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const amount = Number(devCashInput)
    const amountInCents = Math.round(amount * 100)
    if (
      devCashInput.trim() === '' ||
      !Number.isFinite(amount) ||
      amount < 0 ||
      !Number.isSafeInteger(amountInCents)
    ) {
      setDevError('Enter a valid non-negative cash amount.')
      return
    }

    setBankBalance(amountInCents / 100)
    setDevCashInput((amountInCents / 100).toFixed(2))
    setDevError('')
  }

  function updateDevThreatLevel(level: number) {
    setRiskLevel(level)
    setDevThreatInput(level.toString())
    setDevError('')
  }

  function handleDevThreatSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const level = Number(devThreatInput)
    if (devThreatInput.trim() === '' || !Number.isInteger(level) || level < 0 || level > 100) {
      setDevError('Enter a whole threat percentage from 0 to 100.')
      return
    }

    updateDevThreatLevel(level)
  }

  function handleGameReset() {
    try {
      window.localStorage.removeItem(savedGameKey)
    } catch {
      const errorMessage =
        'Couldn’t clear this site’s records. Your browser seems oddly attached to them; check its site-storage settings and try again.'
      setStorageError(errorMessage)
      setDevError(errorMessage)
      return
    }

    setPersistenceEnabled(true)
    setStorageError(null)
    setSiteNotice(null)
    setActiveTab('Home')
    setIsStockMarketOpen(false)
    setIsIdentityTheftGame(false)
    setIsSwatRouletteGame(false)
    setContactSort('newest')
    setContactFilter('All')
    setContactSection('market')
    setPastWorkSearch('')
    setOpportunityRiskFilter('')
    setOpportunityLimits({})
    setOpportunitySort('')
    setOpportunitySortDirection('ascending')
    setMarketFilter('all')
    setMarketSort('descending')
    setSeenEmailIds([])
    setHasUnreadEmail(true)
    setOpenedUnreadEmail(false)
    setContactReplyEmails([])
    setSelectedEmailId(firstEmail.id)
    setAlias('')
    setAliasCreated(false)
    setBankBalance(startingCash)
    setRouletteHistory([])
    setMarketState(createMarketState(Date.now()))
    setMongooseDebtRemaining(startingDebt)
    setIsMongoosePaymentOpen(false)
    setMongoosePaymentAmount('0')
    setMongoosePaymentError('')
    bankBalanceRef.current = startingCash
    const resetSharkPatience = createSharkPatience()
    setSharkPatience(resetSharkPatience)
    setSharkProspects(
      createSharkProspects(startingCash, [], resetSharkPatience),
    )
    setSharkDeals([])
    setRepaymentDealId(null)
    setRepaymentAmount('0')
    setRepaymentError('')
    setSharkRefreshAt(Date.now() + sharkRefreshInterval)
    setSharkRefreshDue(false)
    setWaitingOnPendingReplies(false)
    setOpenMarket(createOpenMarket())
    setReferrals([createBobbyReferral()])
    setDrafts([createIdThftDraft(), createSwatRouletteDraft()])
    setHasUnreadReferrals(true)
    setContactRefreshAt(Date.now() + contactRefreshInterval)
    setRiskLevel(0)
    setCompletedContactIds([])
    setBobbyReputationBonus(0)
    setCurrentTime(Date.now())
    setDevCashInput(startingCash.toFixed(2))
    setDevError('')
    setIsResetConfirmationOpen(false)
    setIsDevDialogOpen(false)
  }

  function openInboxEmail(id: string) {
    setSelectedEmailId(id)
    setOpenedUnreadEmail(!seenEmailIds.includes(id))
    setSeenEmailIds((current) =>
      current.includes(id) ? current : [...current, id],
    )
  }

  function clearInbox() {
    const removedIds = new Set(
      contactReplyEmails.filter((email) => !isProtectedEmail(email)).map((email) => email.id),
    )
    setContactReplyEmails((current) => current.filter((email) => !removedIds.has(email.id)))
    setSeenEmailIds((current) =>
      current.filter((id) => !removedIds.has(id)),
    )
    setHasUnreadEmail(false)
    if (removedIds.has(selectedEmail.id)) {
      setSelectedEmailId(firstEmail.id)
      setOpenedUnreadEmail(false)
    }
  }

  function markInboxAsRead() {
    setSeenEmailIds((current) => [
      ...new Set([
        ...current,
        ...emailMessages.filter((email) => !requiresOpeningToMarkRead(email)).map((email) => email.id),
      ]),
    ])
    if (!requiresOpeningToMarkRead(selectedEmail)) setOpenedUnreadEmail(false)
    setHasUnreadEmail(false)
  }

  const replyRecipient = alias.trim() || 'Anonymous User'

  if (isStockMarketOpen) {
    return (
      <StockMarketPage
        marketState={marketState}
        bankBalance={bankBalance}
        marketOpen={marketTiming.isOpen}
        remainingSeconds={marketTiming.remainingSeconds}
        filter={marketFilter}
        sort={marketSort}
        onFilterChange={setMarketFilter}
        onSortChange={() =>
          setMarketSort((current) =>
            current === 'descending' ? 'ascending' : 'descending',
          )
        }
        onRefresh={() => setMarketState((current) => refreshMarketQuotes(current))}
        onBuy={buyStock}
        onSell={sellStock}
        onClose={() => setIsStockMarketOpen(false)}
      />
    )
  }

  if (isCasinoLobbyOpen) {
    if (casinoGame === 'Plinko') {
      return (
        <PlinkoPage
          balance={bankBalance}
          chipValues={rouletteChipValues}
          onBet={(wager) => {
            playedCasinoGames.current.add('Plinko')
            setBankBalance((balance) => balance - wager)
          }}
          onPayout={(payout) => setBankBalance((balance) => balance + payout)}
          onBackToLobby={() => returnToCasinoLobby()}
        />
      )
    }

    if (casinoGame === 'Craps') {
      return (
        <CrapsPage
          balance={bankBalance}
          chipValues={rouletteChipValues}
          onWager={(delta) => {
            playedCasinoGames.current.add('Craps')
            setBankBalance((balance) => balance + delta)
          }}
          onBackToLobby={returnToCasinoLobby}
        />
      )
    }

    if (casinoGame === 'Blackjack') {
      return (
        <BlackjackPage
          balance={bankBalance}
          chipValues={rouletteChipValues}
          onWager={(delta) => {
            playedCasinoGames.current.add('Blackjack')
            setBankBalance((balance) => balance + delta)
          }}
          onBackToLobby={returnToCasinoLobby}
        />
      )
    }

    if (casinoGame === 'Roulette') {
      return (
        <RoulettePage
          balance={bankBalance}
          onBalanceChange={setBankBalance}
          onPlayGame={() => {
            playedCasinoGames.current.add('Roulette')
          }}
          history={rouletteHistory}
          onRecordResult={(result) =>
            setRouletteHistory((current) => [result, ...current].slice(0, 10))
          }
          onBackToLobby={() => returnToCasinoLobby()}
        />
      )
    }

    return (
      <CasinoLobby
        onClose={leaveCasino}
        onOpenGame={openCasinoGame}
        report={casinoExitReport}
        onDismissReport={() => setCasinoExitReport(null)}
      />
    )
  }

  return (
    <div className="site-shell">
      {casinoExitReport && (
        <CasinoExitReportModal
          report={casinoExitReport}
          onDismiss={() => setCasinoExitReport(null)}
        />
      )}
      <div className="site-navigation">
        <header className="site-header">
          <div className="brand">
            <div className="brand-mark" aria-hidden="true">
              M
            </div>
            <div>
              <p className="brand-caption">Favor your odds.</p>
              <h1>Martingale</h1>
            </div>
          </div>
          <div className="header-actions">
            <dl className="header-finances" aria-label="Threat and account totals">
              <div className="header-threat-level">
                <dt>Threat level</dt>
                <dd style={{ color: `color-mix(in srgb, white, #b52b2b ${riskLevel}%)` }}>
                  {riskLevel.toFixed(0)}%
                </dd>
              </div>
              <div className="header-bank-account">
                <dt>Bank account</dt>
                <dd>{formatCurrency(bankBalance)}</dd>
              </div>
              <div>
                <dt>Shark debt</dt>
                <dd>{formatCurrency(sharkDebtTotal)}</dd>
              </div>
              <div>
                <dt>Mongoose debt</dt>
                <dd>{formatCurrency(mongooseDebtRemaining)}</dd>
              </div>
            </dl>
            <button className="dev-button" type="button" onClick={openDevDialog}>
              Dev
            </button>
          </div>
        </header>

        <nav className="tabs" aria-label="Main navigation">
          {tabs.map((tab) => (
            <button
              key={tab}
              className={`tab${activeTab === tab ? ' active' : ''}`}
              type="button"
              aria-current={activeTab === tab ? 'page' : undefined}
              aria-label={
                tab === 'Email' && hasUnreadEmail ? 'Email, unread' : tab
              }
              onClick={() => {
                setActiveTab(tab)
                if (tab === 'Home') {
                  setMarketState((current) => refreshMarketQuotes(current))
                }
                if (tab === 'Email') setHasUnreadEmail(false)
                if (tab === 'Email' && activeTab !== 'Email' && !requiresOpeningToMarkRead(selectedEmail)) {
                  openInboxEmail(selectedEmail.id)
                } else if (tab !== 'Email') {
                  setOpenedUnreadEmail(false)
                }
              }}
            >
              {tab}
              {tab === 'Email' && hasUnreadEmail && (
                <span className="unread-dot" aria-hidden="true" />
              )}
            </button>
          ))}
        </nav>
      </div>

      <main className="site-content">
        {storageError && (
          <p className="save-status error" role="alert">
            {storageError}
          </p>
        )}
        {siteNotice && storageError === null && (
          <p className="save-status site-notice" role="status" aria-live="polite">
            {siteNotice}
          </p>
        )}
        {activeTab === 'Home' ? (
          <>
            <div className="page-intro">
              <div>
                <p className="section-kicker">OVERVIEW</p>
                <h2>At a glance</h2>
              </div>
            </div>

            <div className="dashboard-grid">
              <section className="info-card debt-card" aria-labelledby="debt-title">
                <div className="card-heading">
                  <div>
                    <p className="card-kicker">MONGOOSE CO. DEBT</p>
                    <h3 id="debt-title">Total Debt Left</h3>
                  </div>
                  <span className="status-badge">
                    <span className="status-dot" />
                    {remainingDebt === 0 ? 'Paid off' : 'In progress'}
                  </span>
                </div>

                <p className="debt-amount">{formatCurrency(remainingDebt)}</p>
                <p className="supporting-copy">
                  remaining of {formatCurrency(totalDebt)} total debt
                </p>

                <div className="progress-summary">
                  <span>Debt remaining</span>
                  <strong>{percentRemaining}%</strong>
                </div>
                <div
                  className="debt-progress"
                  role="img"
                  aria-label={`${percentPaid}% paid off; ${percentRemaining}% of the debt remains`}
                >
                  <span
                    className="debt-progress-fill"
                    style={{ width: `${(remainingDebt / totalDebt) * 100}%` }}
                  />
                </div>
                <div className="progress-footer">
                  <span>{percentPaid}% paid off</span>
                  <span>{formatCurrency(paidDebt)} paid</span>
                </div>
                <button
                  className="shark-action debt-payment-button"
                  type="button"
                  disabled={maximumMongoosePayment <= 0}
                  onClick={openMongoosePaymentDialog}
                >
                  Pay Mongoose Co.
                </button>
              </section>

              <section
                className="info-card contacts-card"
                aria-labelledby="contacts-title"
              >
                <div className="card-heading">
                  <div>
                    <p className="card-kicker">YOUR PEOPLE</p>
                    <h3 id="contacts-title">Contacts</h3>
                  </div>
                  <span className="contact-count">
                    {homepageContacts.length + activeSharkContacts.length}
                  </span>
                </div>
                <div className="contact-controls">
                  <ContactDropdown
                    id="contact-sort"
                    label="Sort"
                    value={contactSort}
                    options={[
                      { value: 'newest', label: 'Recently acquired (newest)' },
                      { value: 'oldest', label: 'Recently acquired (oldest)' },
                      { value: 'relationship', label: 'Relationship type' },
                    ]}
                    onChange={setContactSort}
                  />
                  <ContactDropdown
                    id="contact-filter"
                    label="Filter by relationship"
                    value={contactFilter}
                    options={[
                      { value: 'All', label: 'All contacts' },
                      { value: 'Friend', label: 'Friend' },
                      { value: 'Shark', label: 'Shark' },
                    ]}
                    onChange={setContactFilter}
                  />
                </div>
                <ul className="contact-list">
                  {sortedContactEntries.length === 0 ? (
                    <li className="contact-empty">
                      {contactEntries.length === 0
                        ? 'No contacts yet. Check your email for new contacts.'
                        : 'No contacts match this relationship type.'}
                    </li>
                  ) : (
                    sortedContactEntries.map((contact) => (
                      <li
                        className={`contact-item${contact.type === 'Shark' ? ' shark-contact-item' : ''}`}
                        key={contact.id}
                      >
                        <div className="contact-person">
                          <ContactAvatar
                            {...contact.portrait}
                            name={contact.name}
                          />
                          {contact.type === 'Friend' ? (
                            <span className="contact-label">
                              <span className="contact-name">
                                {contact.name}
                              </span>
                              <small className="contact-type">Friend</small>
                            </span>
                          ) : (
                            <span className="contact-label shark-contact-label">
                              <span className="contact-name-row">
                                <span className="contact-name">
                                  {contact.name}
                                </span>
                                <small className="contact-type">Shark</small>
                              </span>
                              <small className="contact-company">
                                {contact.deal.company}
                              </small>
                              <small
                                className={`shark-contact-mood mood-${contact.mood.tone}`}
                                aria-label={`Shark patience: ${contact.mood.label}`}
                                title="Each Contact request while you owe this company reduces its patience. Pay them soon before they get too angry."
                              >
                                <span aria-hidden="true">{contact.mood.face}</span>
                                <span>{contact.mood.label}</span>
                              </small>
                            </span>
                          )}
                        </div>
                        {contact.type === 'Friend' ? (
                          <RelationshipMeter level={contact.relationship} />
                        ) : (
                          <div className="shark-contact-payment">
                            <span className="shark-contact-owed">
                              {formatCurrency(contact.deal.outstanding)} owed
                            </span>
                            <button
                              className="contact-pay-button"
                              type="button"
                              disabled={contact.deal.repaid}
                              onClick={() =>
                                openRepaymentDialog(contact.deal.id)
                              }
                            >
                              Pay
                            </button>
                          </div>
                        )}
                      </li>
                    ))
                  )}
                </ul>
              </section>

              <section
                className="info-card bank-card"
                aria-labelledby="bank-title"
              >
                <div className="card-heading">
                  <div>
                    <p className="card-kicker">CASH ON HAND</p>
                    <h3 id="bank-title">Bank Account</h3>
                  </div>
                  <span className="bank-icon" aria-hidden="true">
                    $
                  </span>
                </div>
                <p className="bank-balance">{formatCurrency(bankBalance)}</p>
                <p className="supporting-copy">Total available balance</p>
                <div className="bank-footer">
                  <span className="balance-indicator" />
                  Available cash
                </div>
                <div className="portfolio-summary">
                  <div className="portfolio-heading">
                    <span>Stock portfolio</span>
                    <strong className={`portfolio-value ${portfolioPerformanceTone}`}>
                      {formatCurrency(portfolioValue)}
                    </strong>
                  </div>
                  <p
                    className={`portfolio-performance ${portfolioPerformanceTone}`}
                    aria-label={
                      portfolioChangePercent === null
                        ? 'Portfolio performance will be available after the next quote update'
                        : `${Math.abs(portfolioChangePercent).toFixed(2)} percent ${
                            portfolioChangePercent >= 0 ? 'up' : 'down'
                          } since the last quote update`
                    }
                  >
                    {portfolioChangePercent === null ? (
                      'Performance available after quote update'
                    ) : (
                      <>
                        <span aria-hidden="true">
                          {portfolioChangePercent > 0
                            ? '↑'
                            : portfolioChangePercent < 0
                              ? '↓'
                              : '•'}
                        </span>
                        {portfolioChangePercent > 0 ? '+' : ''}
                        {portfolioChangePercent.toFixed(2)}% since last update
                      </>
                    )}
                  </p>
                </div>
              </section>
            </div>
          </>
        ) : activeTab === 'Email' ? (
          <section className="mail-app" aria-label="Email inbox">
            <header className="mail-toolbar">
              <div>
                <p className="mail-kicker">MAILBOX</p>
                <h2>Inbox</h2>
              </div>
              <div className="mail-toolbar-actions">
                <span className="mail-total">{emailMessages.length} messages</span>
                <button className="repayment-cancel" type="button" onClick={markInboxAsRead}>
                  Mark all as read
                </button>
                <button
                  className="repayment-cancel"
                  type="button"
                  onClick={clearInbox}
                  disabled={!canClearInbox}
                >
                  Clear inbox
                </button>
              </div>
            </header>

            <div className="mail-layout">
              <aside className="mail-list-pane" aria-label="Email list">
                <div className="mail-pane-heading">
                  <h3>Messages</h3>
                  <span>{emailMessages.length} emails</span>
                </div>
                <div className="mail-items">
                  {emailMessages.map((email) => {
                    const selected = selectedEmail.id === email.id
                    const unread = !seenEmailIds.includes(email.id) || (selected && openedUnreadEmail)
                    return (
                      <button
                        className={`mail-list-item${selected ? ' selected' : ''}${unread ? ' unread' : ''}`}
                        key={email.id}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => {
                          if (!selected || !seenEmailIds.includes(email.id)) openInboxEmail(email.id)
                        }}
                      >
                        <span className={`mail-avatar ${email.tone}`} aria-hidden="true">
                          {email.initials}
                        </span>
                        <span className="mail-item-content">
                          <span className="mail-item-topline">
                            <span className="mail-sender-name">
                              <span className="mail-sender">{email.sender}</span>
                              {isProtectedEmail(email) && (
                                <span className="mail-protected-flag" role="img" aria-label="Flagged mail">⚑</span>
                              )}
                            </span>
                            <span className="mail-date">{email.date}</span>
                          </span>
                          <strong className="mail-subject">{email.subject}</strong>
                          <span className="mail-preview">{email.preview}</span>
                          {unread && <span className="mail-unread-label">Unread</span>}
                        </span>
                      </button>
                    )
                  })}
                </div>
              </aside>

              <article className="mail-reader" aria-live="polite">
                <div className="reader-toolbar">
                  <div className="reader-toolbar-actions">
                    {isProtectedEmail(selectedEmail) ? (
                      <span>INBOX / MESSAGE</span>
                    ) : (
                      <button
                        className="repayment-cancel"
                        type="button"
                        onClick={() => {
                          setContactReplyEmails((current) =>
                            current.filter((email) => email.id !== selectedEmail.id),
                          )
                          setSeenEmailIds((current) =>
                            current.filter((id) => id !== selectedEmail.id),
                          )
                          setSelectedEmailId(firstEmail.id)
                          setOpenedUnreadEmail(false)
                        }}
                      >
                        Delete email
                      </button>
                    )}
                    {openedUnreadEmail && <span className="mail-unread-label">Unread</span>}
                  </div>
                  <time>{selectedEmail.date}</time>
                </div>
                <h3 className="reader-subject">{selectedEmail.subject}</h3>
                <div className="reader-sender">
                  <span
                    className={`mail-avatar reader-avatar ${selectedEmail.tone}`}
                    aria-hidden="true"
                  >
                    {selectedEmail.initials}
                  </span>
                  <div className="sender-details">
                    <strong>{selectedEmail.sender}</strong>
                    <span>{selectedEmail.address}</span>
                    <span>
                      To:{' '}
                      {originalRecipientEmailIds.has(selectedEmail.id)
                        ? 'anon@martingale.com'
                        : replyRecipient}
                    </span>
                  </div>
                </div>
                <div className="reader-body">
                  {!originalRecipientEmailIds.has(selectedEmail.id) && (
                    <p>Hello, {replyRecipient}.</p>
                  )}
                  {selectedEmail.body.map((paragraph) => (
                    <p key={paragraph}>
                      {originalRecipientEmailIds.has(selectedEmail.id)
                        ? paragraph
                        : paragraph.replace(/^Company: /, 'Best,\n')}
                    </p>
                  ))}
                  {selectedEmail.kind === 'alias-setup' && (
                    <form className="alias-form" onSubmit={handleAliasSubmit}>
                      <label htmlFor="alias-field">Choose your alias</label>
                      <div className="alias-controls">
                        <input
                          id="alias-field"
                          className="alias-input"
                          type="text"
                          value={alias}
                          onChange={(event) => {
                            setAlias(event.currentTarget.value)
                            setAliasCreated(false)
                          }}
                          placeholder="Enter your Alias"
                          autoComplete="off"
                          maxLength={32}
                          pattern=".*\S.*"
                          required
                        />
                        <button className="alias-confirm" type="submit">
                          Confirm
                        </button>
                      </div>
                      {aliasCreated && (
                        <p className="alias-success" role="status">
                          Alias successfully created
                        </p>
                      )}
                    </form>
                  )}
                </div>
              </article>
            </div>
          </section>
        ) : activeTab === 'Play the Odds' ? (
          <section className="odds-page" aria-labelledby="odds-title">
            <header className="page-intro">
              <div>
                <p className="section-kicker">CHOOSE YOUR GAME</p>
                <h2 id="odds-title">Play the Odds</h2>
              </div>
            </header>
            <div className="odds-grid">
              {oddsOptions.map((option) => {
                const contents = (
                  <>
                    <OddsIllustration game={option} />
                    <h3>{option}</h3>
                  </>
                )

                return option === 'Casino' ? (
                  <button
                    className="info-card odds-card odds-card-button"
                    key={option}
                    type="button"
                    onClick={openCasinoLobby}
                  >
                    {contents}
                  </button>
                ) : option === 'Stock Market' ? (
                  <button
                    className="info-card odds-card odds-card-button"
                    key={option}
                    type="button"
                    onClick={() => setIsStockMarketOpen(true)}
                  >
                    {contents}
                  </button>
                ) : (
                  <article className="info-card odds-card" key={option}>
                    {contents}
                  </article>
                )
              })}
            </div>
          </section>
        ) : activeTab === 'Get Rich Quick' ? (
          <section
            className="contacts-market-page"
            aria-labelledby="get-rich-quick-title"
          >
            <header className="contacts-market-header">
              <div>
                <p className="section-kicker">YOUR CONTACT NETWORK</p>
                <h2 id="get-rich-quick-title">Get Rich Quick</h2>
                <p>
                  Work with the businesses you have connected with through your
                  contacts.
                </p>
              </div>
            </header>
            <div className="contact-opportunity-grid get-rich-quick-list">
              {activeBusinessContacts.length === 0 ? (
                <p className="contact-market-empty">
                  No businesses yet. Contact someone through Contacts to get
                  started.
                </p>
              ) : (
                activeBusinessContacts.map((opportunity) => (
                  <article
                    className={`contact-opportunity get-rich-quick-business risk-${opportunity.risk
                      .toLowerCase()
                      .replace(' ', '-')}`}
                    key={opportunity.id}
                  >
                    <button
                      className="remove-referral remove-work-button"
                      type="button"
                      onClick={() => setWorkToRemove(opportunity)}
                    >
                      Remove Work
                    </button>
                    <ContactOpportunityImage opportunityId={opportunity.id} />
                    <WorkInfoButton
                      opportunity={opportunity}
                      onClick={setWorkInfoOpportunity}
                    />
                    <div className="get-rich-quick-company">
                      <div>
                        <h3>{opportunity.business}</h3>
                        <p>{opportunity.name}</p>
                        <div className="contact-opportunity-tags">
                          <span className="risk-tag">
                            {getContactRiskLabel(opportunity)}
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="get-rich-quick-business-info">
                      <dl className="opportunity-details get-rich-quick-details">
                        <div>
                          <dt>Estimated earnings per job</dt>
                          <dd>
                            {formatCurrency(opportunity.payout)}
                            {opportunity.payoutMax !== undefined &&
                              ` - ${formatCurrency(opportunity.payoutMax)}`}
                          </dd>
                        </div>
                        <div>
                          <dt>Cost to work</dt>
                          <dd>{formatCurrency(getContactJobCost(opportunity))}</dd>
                        </div>
                        {opportunity.id === idThftDraftId && (
                          <div>
                            <dt>Threat increase</dt>
                            <dd>
                              0% if fully transferred · +1% leaving at 90% or
                              less · +3% if caught or leaving above 90%
                            </dd>
                          </div>
                        )}
                      </dl>
                    </div>
                    <div className="get-rich-quick-actions">
                      {opportunity.status === 'pending' && (
                        <p className="contact-job-result">
                          Waiting for contact response.
                        </p>
                      )}
                      {opportunity.status === 'accepted' &&
                        bankBalance < getContactJobCost(opportunity) && (
                          <p className="contact-job-result">
                            Need {formatCurrency(getContactJobCost(opportunity))} to work.
                          </p>
                        )}
                      <button
                        className="contact-job-action"
                        type="button"
                        disabled={
                          opportunity.status !== 'accepted' ||
                          bankBalance < getContactJobCost(opportunity)
                        }
                        onClick={() => openContactJob(opportunity)}
                      >
                        Work
                      </button>
                    </div>
                  </article>
                ))
              )}
            </div>
          </section>
        ) : activeTab === 'Sharks' ? (
          <section className="sharks-page" aria-label="Shark offers">
            <header className="sharks-header">
              <div>
                <p className="section-kicker">PRIVATE LENDERS</p>
                <h2>Shark Offers</h2>
                <p className="sharks-description">
                  Contact a lender to request backing. Decisions are not
                  guaranteed.
                </p>
                <p className="shark-pending-summary">
                  Pending requests:{' '}
                  <strong>
                    {pendingRequestCount}/{maxPendingSharkRequests}
                  </strong>
                </p>
              </div>
              <p className="shark-refresh" aria-live="polite">
                {sharkRefreshDue &&
                sharkProspects.some(
                  (prospect) => prospect.status === 'pending',
                )
                  ? 'Waiting for pending decisions before refreshing'
                  : waitingOnPendingReplies
                    ? 'All decisions are in. Refreshing in 10 seconds'
                  : `New prospects in ${Math.floor(
                      Math.max(0, sharkRefreshAt - currentTime) / 60_000,
                    )}:${String(
                      Math.floor(
                        (Math.max(0, sharkRefreshAt - currentTime) % 60_000) /
                          1000,
                      ),
                    ).padStart(2, '0')}`}
              </p>
            </header>

            <section className="company-trust" aria-label="Company trust">
              <h3>Company standing</h3>
              <p className="company-standing-note">
                Every Contact attempt costs 1 standing point with each company
                holding an unpaid loan. Interest rises 1 point per standing
                point below 75% (25% minimum). Each additional outstanding
                loan halves standing; offer terms lock until new prospects
                arrive.
              </p>
              <div className="company-trust-list">
                {sharkCompanies.map((company) => {
                  const trust = getCompanyTrust(
                    company,
                    sharkDeals,
                    sharkPatience,
                  )
                  return (
                    <span
                      className="company-trust-item"
                      key={company}
                      style={{ color: getTrustColor(trust) }}
                      title={`${Math.round(trust)}% trust`}
                    >
                      {company}
                      <strong>{Math.round(trust)}%</strong>
                    </span>
                  )
                })}
              </div>
            </section>

            <div className="shark-grid">
              {sharkProspects.map((prospect) => {
                const requiredBalance =
                  sharkOfferRanges[prospect.customerType].minimumBalance
                const qualified = bankBalance >= requiredBalance
                const currentTrust = getCompanyTrust(
                  prospect.company,
                  sharkDeals,
                  sharkPatience,
                )
                const approvalChance = getOfferApprovalChance(
                  currentTrust,
                  prospect.amount,
                )
                const secondsLeft = prospect.resolveAt
                  ? Math.max(
                      1,
                      Math.ceil((prospect.resolveAt - currentTime) / 1000),
                    )
                  : 0

                return (
                  <article className="shark-card" key={prospect.id}>
                    <div className="shark-card-heading">
                      <ContactAvatar
                        {...prospect.portrait}
                        name={prospect.name}
                        className="shark-avatar"
                      />
                      <div className="shark-identity">
                        <h3>{prospect.name}</h3>
                        <p>{prospect.company}</p>
                      </div>
                    </div>

                    <dl className="shark-details">
                      <div>
                        <dt>Client Status</dt>
                        <dd>{prospect.customerType}</dd>
                      </div>
                      <div>
                        <dt>Offer</dt>
                        <dd className="shark-offer">
                          {formatCurrency(prospect.amount)}
                        </dd>
                      </div>
                      <div>
                        <dt>Interest rate</dt>
                        <dd className="shark-offer">
                          {prospect.interestRate ?? getInterestRate(currentTrust)}%
                        </dd>
                      </div>
                    </dl>

                    {(prospect.status === 'available' ||
                      prospect.status === 'pending') && (
                      <p className="shark-approval-chance">
                        Estimated approval: {Math.round(approvalChance)}%
                      </p>
                    )}

                    <p className={`shark-qualification${qualified ? ' qualified' : ''}`}>
                      {qualified
                        ? 'Qualified'
                        : `Not qualified — requires ${formatCurrency(requiredBalance)} in your account`}
                    </p>

                    {prospect.status === 'available' ? (
                      <button
                        className="shark-action"
                        type="button"
                        disabled={!qualified || pendingRequestLimitReached}
                        onClick={() => contactShark(prospect)}
                      >
                        {!qualified
                          ? 'Not qualified'
                          : pendingRequestLimitReached
                            ? 'Request limit reached'
                            : 'Contact'}
                      </button>
                    ) : prospect.status === 'pending' ? (
                      <button className="shark-action" type="button" disabled>
                        Under review · {formatCountdown(secondsLeft)}
                      </button>
                    ) : (
                      <p
                        className={`shark-result ${prospect.status}`}
                        role="status"
                      >
                        {prospect.status === 'approved'
                          ? 'Offer accepted'
                          : 'Request declined'}
                      </p>
                    )}
                  </article>
                )
              })}
            </div>

            {sharkDeals.length > 0 && (
              <section className="shark-deals">
                <div className="shark-deals-heading">
                  <div>
                    <p className="card-kicker">YOUR SHARK CONTACTS</p>
                    <h3>Loan history</h3>
                  </div>
                  <span>{sharkDeals.filter((deal) => !deal.repaid).length}</span>
                </div>
                <div className="shark-deal-list">
                  {sharkDeals.map((deal) => (
                    <article className="shark-deal" key={deal.id}>
                      <div>
                        <h4>{deal.name}</h4>
                        <p>{deal.company} · Shark contact</p>
                      </div>
                      <div className="shark-deal-balance">
                        <span>Offer: {formatCurrency(deal.amount)}</span>
                        <span>
                          Repayment due ({getRepaymentRate(deal)}%):{' '}
                          {formatCurrency(deal.repaymentDue)}
                        </span>
                        <span>
                          {formatCurrency(deal.outstanding)} remaining
                        </span>
                        <button
                          className="shark-action repay-action"
                          type="button"
                          disabled={deal.repaid}
                          onClick={() => openRepaymentDialog(deal.id)}
                        >
                          Pay
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              </section>
            )}
          </section>
        ) : activeTab === 'Contacts' ? (
          <section className="contacts-market-page" aria-labelledby="contacts-market-title">
            <header className="contacts-market-header">
              <div>
                <p className="section-kicker">LOCAL WORK & WORD OF MOUTH</p>
                <h2 id="contacts-market-title">Contact Network</h2>
                <p>
                  Pick up a job, earn a payout, and build your reputation.
                  Contacts may take a few seconds to decide whether to work
                  with you.
                </p>
              </div>
              <div className="contact-market-refresh" aria-live="polite">
                Open Market refreshes in{' '}
                <strong>
                  {formatCountdown(
                    Math.ceil(Math.max(0, contactRefreshAt - currentTime) / 1000),
                  )}
                </strong>
              </div>
            </header>

            <div className="contact-standing">
              <article>
                <span>Reputation</span>
                <strong>{reputation.toFixed(1)}%</strong>
                <small>
                  Based on your bank balance, risk level, and{' '}
                  {completedContactIds.length} credible contact
                  {completedContactIds.length === 1 ? '' : 's'}.
                </small>
              </article>
              <article>
                <span>Risk level</span>
                <strong>{riskLevel.toFixed(0)}%</strong>
                <small>
                  High-risk jobs raise exposure; philanthropic work can lower
                  it.
                </small>
              </article>
              <article>
                <span>Bank account</span>
                <strong>{formatCurrency(bankBalance)}</strong>
                <small>Higher balances improve acceptance odds.</small>
              </article>
            </div>

            <div className="contact-market-tabs" role="tablist" aria-label="Contact opportunities">
              <button
                type="button"
                role="tab"
                aria-selected={contactSection === 'market'}
                className={contactSection === 'market' ? 'selected' : ''}
                onClick={() => setContactSection('market')}
              >
                Open Market
                <span>{openMarket.filter((item) => !item.pastWork && item.status === 'available').length}</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={contactSection === 'referrals'}
                aria-label={
                  hasUnreadReferrals ? 'Referrals, unread' : 'Referrals'
                }
                className={contactSection === 'referrals' ? 'selected' : ''}
                onClick={() => {
                  setContactSection('referrals')
                  setHasUnreadReferrals(false)
                }}
              >
                Referrals
                <span>{referrals.filter((item) => !item.pastWork).length}</span>
                {hasUnreadReferrals && (
                  <span className="unread-dot" aria-hidden="true" />
                )}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={contactSection === 'drafts'}
                className={contactSection === 'drafts' ? 'selected' : ''}
                onClick={() => setContactSection('drafts')}
              >
                Drafts
                <span>{drafts.filter((item) => !item.pastWork).length}</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={contactSection === 'past-work'}
                className={contactSection === 'past-work' ? 'selected' : ''}
                onClick={() => setContactSection('past-work')}
              >
                Past Work
                <span>{pastWorkContacts.length}</span>
              </button>
            </div>

            {contactSection === 'past-work' && (
              <input
                className="past-work-search"
                type="search"
                aria-label="Search past work by contact or business name"
                placeholder="Search by contact or business name"
                value={pastWorkSearch}
                onChange={(event) => setPastWorkSearch(event.currentTarget.value)}
              />
            )}

            <div className="contact-opportunity-controls draft-opportunity-form-fields">
              <label>
                Risk type
                <select
                  value={opportunityRiskFilter}
                  onChange={(event) => setOpportunityRiskFilter(event.currentTarget.value)}
                >
                  <option value="">All risk types</option>
                  {contactRisks.map((risk) => <option key={risk}>{risk}</option>)}
                </select>
              </label>
              {contactNumericFields.map(({ key, limitLabel }) => (
                <label key={key}>
                  {limitLabel}
                  <input
                    type="number"
                    min="0"
                    step="any"
                    placeholder="Any"
                    value={opportunityLimits[key] ?? ''}
                    onChange={(event) => {
                      const { value } = event.currentTarget
                      setOpportunityLimits((current) => ({ ...current, [key]: value }))
                    }}
                  />
                </label>
              ))}
              <label>
                Sort by
                <select
                  value={opportunitySort}
                  onChange={(event) => setOpportunitySort(event.currentTarget.value)}
                >
                  <option value="">Default order</option>
                  {contactSortFields.map(({ key, label }) => (
                    <option key={key} value={key}>{label}</option>
                  ))}
                </select>
              </label>
              <label>
                Sort direction
                <select
                  value={opportunitySortDirection}
                  onChange={(event) => setOpportunitySortDirection(event.currentTarget.value)}
                  disabled={!opportunitySort}
                >
                  <option value="ascending">Least to greatest</option>
                  <option value="descending">Greatest to least</option>
                </select>
              </label>
              <button
                type="button"
                className="contact-job-action"
                onClick={() => {
                  setOpportunityRiskFilter('')
                  setOpportunityLimits({})
                }}
              >
                Clear filters
              </button>
            </div>

            {contactSection === 'drafts' && (
              <form
                className="draft-opportunity-form"
                onSubmit={addDraftOpportunity}
                noValidate
              >
                <div className="draft-opportunity-form-heading">
                  <div>
                    <p className="card-kicker">PRIVATE TEST CONTACTS</p>
                    <h3>Add a draft business</h3>
                  </div>
                  <p>
                    Drafts are saved with your game and use the same contact
                    response flow as referrals.
                  </p>
                </div>
                <div className="draft-opportunity-form-fields">
                  <label>
                    Contact name
                    <input
                      type="text"
                      required
                      maxLength={64}
                      value={draftForm.name}
                      onChange={(event) => {
                        setDraftForm({ ...draftForm, name: event.currentTarget.value })
                        setDraftFormError('')
                      }}
                    />
                  </label>
                  <label>
                    Business name
                    <input
                      type="text"
                      required
                      maxLength={80}
                      value={draftForm.business}
                      onChange={(event) => {
                        setDraftForm({
                          ...draftForm,
                          business: event.currentTarget.value,
                        })
                        setDraftFormError('')
                      }}
                    />
                  </label>
                  <label>
                    Risk level
                    <select
                      value={draftForm.risk}
                      onChange={(event) => {
                        const risk = event.currentTarget.value
                        if (isOneOf(contactRisks, risk)) {
                          setDraftForm({ ...draftForm, risk })
                        }
                        setDraftFormError('')
                      }}
                    >
                      {contactRisks.map((risk) => (
                        <option key={risk} value={risk}>
                          {risk}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Risk percentage
                    <input
                      type="number"
                      required
                      min="0"
                      max="100"
                      step="0.1"
                      value={draftForm.riskPercentage}
                      onChange={(event) => {
                        setDraftForm({
                          ...draftForm,
                          riskPercentage: event.currentTarget.value,
                        })
                        setDraftFormError('')
                      }}
                    />
                  </label>
                  <label>
                    Minimum reputation
                    <input
                      type="number"
                      required
                      min="1"
                      max="100"
                      step="1"
                      value={draftForm.minimumReputation}
                      onChange={(event) => {
                        setDraftForm({
                          ...draftForm,
                          minimumReputation: event.currentTarget.value,
                        })
                        setDraftFormError('')
                      }}
                    />
                  </label>
                  <label>
                    Minimum bank balance
                    <input
                      type="number"
                      required
                      min="0"
                      step="0.01"
                      value={draftForm.minimumBalance}
                      onChange={(event) => {
                        setDraftForm({
                          ...draftForm,
                          minimumBalance: event.currentTarget.value,
                        })
                        setDraftFormError('')
                      }}
                    />
                  </label>
                  <label>
                    Cost to work
                    <input
                      type="number"
                      required
                      min="0"
                      step="0.01"
                      value={draftForm.jobCost}
                      onChange={(event) => {
                        setDraftForm({
                          ...draftForm,
                          jobCost: event.currentTarget.value,
                        })
                        setDraftFormError('')
                      }}
                    />
                  </label>
                  <label>
                    Estimated earnings per job
                    <input
                      type="number"
                      required
                      min="0.01"
                      step="0.01"
                      value={draftForm.payout}
                      onChange={(event) => {
                        setDraftForm({
                          ...draftForm,
                          payout: event.currentTarget.value,
                        })
                        setDraftFormError('')
                      }}
                    />
                  </label>
                  <label>
                    Maximum profit (optional)
                    <input
                      type="number"
                      min={draftForm.payout}
                      step="0.01"
                      value={draftForm.payoutMax}
                      onChange={(event) => {
                        setDraftForm({
                          ...draftForm,
                          payoutMax: event.currentTarget.value,
                        })
                        setDraftFormError('')
                      }}
                    />
                  </label>
                </div>
                {draftFormError && (
                  <p className="draft-opportunity-form-error" role="alert">
                    {draftFormError}
                  </p>
                )}
                <button className="contact-job-action" type="submit">
                  Add draft
                </button>
              </form>
            )}

            <div className="contact-opportunity-grid">
              {contactOffers.length === 0 ? (
                <p className="contact-market-empty">
                  {sectionOffers.length > 0
                    ? 'No contacts match your search or filters.'
                    : contactSection === 'drafts'
                    ? 'No draft businesses yet. Add one above to test its contact flow.'
                    : contactSection === 'past-work'
                      ? 'No past work yet.'
                      : 'No referrals yet. Complete jobs and contacts may send someone your way.'}
                </p>
              ) : (
                contactOffers.map((opportunity) => {
                  const source = contactSection === 'past-work'
                    ? getContactSource(opportunity.id)
                    : contactSection
                  const meetsReputation =
                    reputation >= opportunity.minimumReputation
                  const meetsBalance = bankBalance >= opportunity.minimumBalance
                  const qualified = meetsReputation && meetsBalance
                  const secondsLeft = opportunity.resolveAt
                    ? Math.max(
                        1,
                        Math.ceil((opportunity.resolveAt - currentTime) / 1000),
                      )
                    : 0
                  const canRemoveOpportunity =
                    (contactSection === 'referrals' ||
                      contactSection === 'drafts') &&
                    opportunity.status !== 'pending' &&
                    opportunity.status !== 'accepted'

                  return (
                    <article
                      className={`contact-opportunity risk-${opportunity.risk
                        .toLowerCase()
                        .replace(' ', '-')}`}
                      key={opportunity.id}
                    >
                      <WorkInfoButton
                        opportunity={opportunity}
                        onClick={setWorkInfoOpportunity}
                      />
                      <div className="contact-opportunity-heading">
                        <ContactOpportunityImage
                          opportunityId={opportunity.id}
                        />
                        <div>
                          <h3>{opportunity.name}</h3>
                          <p>{opportunity.business}</p>
                        </div>
                        {canRemoveOpportunity && (
                          <button
                            className="remove-referral"
                            type="button"
                            aria-label={`Remove ${contactSection === 'drafts' ? 'draft' : 'referral'} for ${opportunity.name}`}
                            onClick={() => {
                              if (contactSection === 'drafts') {
                                deleteDraft(opportunity.id)
                              } else {
                                deleteReferral(opportunity.id)
                              }
                            }}
                          >
                            Remove
                          </button>
                        )}
                      </div>

                      <div className="contact-opportunity-tags">
                        <span className="risk-tag">
                          {getContactRiskLabel(opportunity)}
                        </span>
                        {opportunity.referredBy && (
                          <span className="referral-tag">
                            Referred by {opportunity.referredBy}
                          </span>
                        )}
                      </div>

                      <dl className="opportunity-details">
                        <div>
                          <dt>Estimated earnings per job</dt>
                          <dd>
                            {formatCurrency(opportunity.payout)}
                            {opportunity.payoutMax !== undefined &&
                              ` - ${formatCurrency(opportunity.payoutMax)}`}
                          </dd>
                        </div>
                        <div>
                          <dt>Minimum reputation</dt>
                          <dd>{opportunity.minimumReputation}%</dd>
                        </div>
                        <div>
                          <dt>Minimum bank balance</dt>
                          <dd>{formatCurrency(opportunity.minimumBalance)}</dd>
                        </div>
                        <div>
                          <dt>Cost to work</dt>
                          <dd>{formatCurrency(getContactJobCost(opportunity))}</dd>
                        </div>
                        <div>
                          <dt>Initial risk</dt>
                          <dd>{getContactInitialRisk(opportunity)}%</dd>
                        </div>
                        <div>
                          <dt>Risk per work</dt>
                          <dd>
                            {opportunity.id === idThftDraftId ? '+1–3%' : '+0%'}
                          </dd>
                        </div>
                      </dl>

                      <p className={`opportunity-qualification${qualified ? ' qualified' : ''}`}>
                        {!meetsReputation
                          ? `Needs ${opportunity.minimumReputation}% reputation`
                          : !meetsBalance
                            ? `Needs ${formatCurrency(opportunity.minimumBalance)} in your account`
                            : 'You meet the requirements'}
                      </p>

                      {opportunity.status === 'pending' ? (
                        <button className="contact-job-action" type="button" disabled>
                          Waiting for reply · {formatCountdown(secondsLeft)}
                        </button>
                      ) : opportunity.status === 'accepted' ? (
                        <p className="contact-job-result completed" role="status">
                          Ready to work in Get Rich Quick.
                        </p>
                      ) : opportunity.status === 'completed' ? (
                        <p className="contact-job-result completed" role="status">
                          Job complete · {formatCurrency(opportunity.payout)} earned
                        </p>
                      ) : (
                        <>
                          {opportunity.status === 'declined' && (
                            <p className="contact-job-result declined" role="status">
                              They passed on the last request. You can try again.
                            </p>
                          )}
                          <button
                            className="contact-job-action"
                            type="button"
                            disabled={!qualified}
                            onClick={() =>
                              contactOpportunity(opportunity, source)
                            }
                          >
                            {!qualified
                              ? 'Requirements not met'
                              : opportunity.status === 'declined' || opportunity.pastWork
                                ? 'Contact again'
                                : 'Contact'}
                          </button>
                          <small className="acceptance-note">
                            {source === 'market'
                              ? 'Open-market requests are less likely to accept than referrals and drafts.'
                              : source === 'drafts'
                                ? 'Draft contacts have a 100% acceptance rate.'
                                : 'Referrals are more likely to accept than open-market requests.'}
                          </small>
                        </>
                      )}
                    </article>
                  )
                })
              )}
            </div>
          </section>
        ) : (
          <section className="coming-soon-card" aria-live="polite">
            <p className="section-kicker">MARTINGALE</p>
            <h2>{activeTab}</h2>
            <p>This section is ready for your content.</p>
          </section>
        )}
      </main>
      {jobDialogBusiness !== null && (
        <div className="repayment-backdrop">
          <section
            className={`repayment-dialog job-dialog${bobbyGame ? ' bobby-game-dialog' : ''}${isIdentityTheftGame ? ' identity-theft-dialog' : ''}${isSwatRouletteGame ? ' swat-roulette-dialog' : ''}`}
            role="dialog"
            aria-modal="true"
            aria-label={`Work on ${jobDialogBusiness}`}
          >
            {!bobbyGame && !isIdentityTheftGame && !isSwatRouletteGame && (
              <button
                className="repayment-close"
                type="button"
                aria-label="Close job window"
                onClick={closeJobDialog}
              >
                ×
              </button>
            )}
            {isSwatRouletteGame && (
              <SwatRouletteTables
                balance={bankBalance}
                riskLevel={riskLevel}
                onBuyIn={paySwatBuyIn}
                onResult={(winner, price, risk) => {
                  if (winner === 'p') setBankBalance((balance) => balance + price)
                  else setRiskLevel((current) => Math.min(100, current + risk))
                }}
                onClose={closeJobDialog}
              />
            )}
            {isIdentityTheftGame && (
              <IdentityTheftMinigame
                onClose={closeJobDialog}
                onCollect={collectIdentityTheftEarnings}
              />
            )}
            {bobbyGame && (
              <div className="bobby-minigame">
                <header className="bobby-game-heading">
                  <p className="card-kicker">QUECOIN MINING OPERATION</p>
                  <h2>Coin Sweep</h2>
                </header>
                <p className="bobby-game-instructions">
                  Find all {bobbyCoinCount} Q coins and avoid the malware. Each
                  coin is worth {formatCurrency(bobbyCoinReward)}. Arrows point
                  toward the nearest coin in a straight or diagonal line,
                  including coins you’ve already found; a dot means no coin
                  lines up. You have {bobbyStartingLives} lives. Finish
                  anytime to take your earnings and leave; lose both lives and
                  you forfeit all collected coins.
                </p>
                <div className="bobby-game-stats" aria-live="polite">
                  <div>
                    <span>Earnings</span>
                    <strong className="bobby-earnings">
                      {formatCurrency(
                        bobbyGame.lives > 0
                          ? bobbyGame.coinsCollected * bobbyCoinReward
                          : 0,
                      )}
                    </strong>
                  </div>
                  <div>
                    <span>Lives</span>
                    <div
                      className="bobby-life-icons"
                      role="img"
                      aria-label={`${bobbyGame.lives} of ${bobbyStartingLives} lives remaining`}
                    >
                      {Array.from({ length: bobbyStartingLives }, (_value, index) => (
                        <svg
                          className={`bobby-heart${index < bobbyGame.lives ? ' filled' : ' vacant'}`}
                          key={index}
                          viewBox="0 0 24 24"
                          aria-hidden="true"
                        >
                          <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z" />
                        </svg>
                      ))}
                    </div>
                  </div>
                  <div>
                    <span>Coins</span>
                    <div
                      className="bobby-coin-indicators"
                      role="img"
                      aria-label={`${bobbyGame.coinsCollected} of ${bobbyCoinCount} coins collected`}
                    >
                      {Array.from({ length: bobbyCoinCount }, (_value, index) => (
                        <span
                          className={`bobby-coin-indicator${index < bobbyGame.coinsCollected ? ' collected' : ''}`}
                          key={index}
                          aria-hidden="true"
                        >
                          {index < bobbyGame.coinsCollected ? 'Q' : ''}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
                <div
                  key={bobbyBoardFeedback?.sequence ?? 0}
                  className={`bobby-minigame-board${
                    bobbyBoardFeedback
                      ? ` bobby-feedback-${bobbyBoardFeedback.kind}`
                      : ''
                  }`}
                  aria-label="Four by four coin sweep board"
                  role="group"
                >
                  {bobbyGame.tiles.map((tile, index) => {
                    const row = Math.floor(index / bobbyGridSize) + 1
                    const column = (index % bobbyGridSize) + 1
                    return (
                      <button
                        className={`bobby-tile${
                          tile.revealed ? ` bobby-tile-${tile.kind}` : ''
                        }`}
                        key={index}
                        type="button"
                        disabled={tile.revealed || bobbyGameOver}
                        aria-label={
                          !tile.revealed
                            ? `Reveal row ${row}, column ${column}`
                            : tile.kind === 'coin'
                              ? 'Q coin collected'
                              : tile.kind === 'bomb'
                                ? 'Malware'
                                : tile.direction
                                  ? `Arrow ${tile.direction}, distance ${tile.distance}`
                                  : 'No coin in line with this tile'
                        }
                        onClick={() => handleBobbyTileClick(index)}
                      >
                        {!tile.revealed ? (
                          <svg
                            className="bobby-pickaxe"
                            viewBox="0 0 24 24"
                            aria-hidden="true"
                          >
                            <path
                              className="bobby-pickaxe-handle"
                              d="M12 12 7 21.5"
                              fill="none"
                              stroke="currentColor"
                              strokeLinecap="round"
                              strokeWidth="3"
                            />
                            <path
                              className="bobby-pickaxe-head"
                              d="M7 15 Q12 9 17 15"
                              fill="none"
                              stroke="currentColor"
                              strokeLinecap="round"
                              strokeWidth="2.8"
                              transform="rotate(28 12 12)"
                            />
                          </svg>
                        ) : tile.kind === 'coin' ? (
                          <span className="bobby-coin" aria-hidden="true">
                            Q
                          </span>
                        ) : tile.kind === 'bomb' ? (
                          <span aria-hidden="true">✹</span>
                        ) : tile.direction ? (
                          <span className="bobby-arrow" aria-hidden="true">
                            {bobbyArrowSymbols[tile.direction]}
                          </span>
                        ) : (
                          <span className="bobby-arrow" aria-hidden="true">
                            ·
                          </span>
                        )}
                      </button>
                    )
                  })}
                </div>
                <p className="bobby-game-status" role="status" aria-live="polite">
                  {bobbyGameOver
                    ? bobbyGame.coinsCollected === bobbyCoinCount
                      ? 'All four coins collected! Finish to take your earnings.'
                      : 'Out of lives. Your collected coins are forfeited.'
                    : 'Find the coins before you run out of lives.'}
                </p>
                <button
                  className="bobby-finish-button"
                  type="button"
                  onClick={finishBobbyGame}
                >
                  Finish
                  {bobbyGame.lives > 0 &&
                    ` · Take ${formatCurrency(bobbyGame.coinsCollected * bobbyCoinReward)}`}
                </button>
              </div>
            )}
          </section>
        </div>
      )}
      {workToRemove !== null && (
        <div
          className="repayment-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setWorkToRemove(null)
          }}
          onKeyDown={(event) => {
            if (event.key === 'Escape') setWorkToRemove(null)
          }}
        >
          <section
            className="repayment-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="remove-work-title"
            aria-describedby="remove-work-description"
          >
            <header className="repayment-dialog-heading">
              <h2 id="remove-work-title">Remove Work</h2>
            </header>
            <div className="work-info-copy" id="remove-work-description">
              <p>Are you sure you want to remove {workToRemove.business} from your current work?</p>
              <p>To work with them again, reach out from the Past Work tab in Contacts.</p>
            </div>
            <div className="dev-actions">
              <button className="repayment-cancel" type="button" autoFocus onClick={() => setWorkToRemove(null)}>
                Cancel
              </button>
              <button className="dev-reset-button" type="button" onClick={() => removeWork(workToRemove)}>
                Remove Work
              </button>
            </div>
          </section>
        </div>
      )}
      {workInfoOpportunity !== null && (
        <div
          className="repayment-backdrop work-info-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setWorkInfoOpportunity(null)
            }
          }}
        >
          <section
            className="repayment-dialog work-info-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="work-info-title"
          >
            <header className="repayment-dialog-heading">
              <div>
                <p className="card-kicker">WORK INFORMATION</p>
                <h2 id="work-info-title">{workInfoOpportunity.business}</h2>
                <p className="work-info-contact-name">
                  {workInfoOpportunity.name}
                </p>
              </div>
              <button
                className="repayment-close"
                type="button"
                aria-label="Close work information"
                onClick={() => setWorkInfoOpportunity(null)}
              >
                ×
              </button>
            </header>
            <div className="work-info-copy">
              {getWorkInformation(workInfoOpportunity.id)?.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              )) ?? <p>Work Information is not available</p>}
            </div>
            <button
              className="contact-job-action"
              type="button"
              onClick={() => setWorkInfoOpportunity(null)}
            >
              Close
            </button>
          </section>
        </div>
      )}
      {isMongoosePaymentOpen && (
        <div
          className="repayment-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closeMongoosePaymentDialog()
            }
          }}
        >
          <section
            className="repayment-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="mongoose-payment-title"
          >
            <header className="repayment-dialog-heading">
              <div>
                <p className="card-kicker">MONGOOSE CO. PAYMENT</p>
                <h2 id="mongoose-payment-title">Pay Mongoose Co.</h2>
              </div>
              <button
                className="repayment-close"
                type="button"
                aria-label="Close Mongoose Co. payment dialog"
                onClick={closeMongoosePaymentDialog}
              >
                ×
              </button>
            </header>

            <dl className="repayment-summary">
              <div>
                <dt>Debt remaining</dt>
                <dd>{formatCurrency(mongooseDebtRemaining)}</dd>
              </div>
              <div>
                <dt>Available cash</dt>
                <dd>{formatCurrency(bankBalance)}</dd>
              </div>
            </dl>

            <form
              className="repayment-form"
              onSubmit={handleMongoosePaymentSubmit}
              noValidate
            >
              <label htmlFor="mongoose-payment-amount">
                Enter an amount to pay
              </label>
              <div className="repayment-input-wrap">
                <span aria-hidden="true">$</span>
                <input
                  id="mongoose-payment-amount"
                  type="number"
                  min="0.01"
                  max={maximumMongoosePayment.toFixed(2)}
                  step="0.01"
                  value={mongoosePaymentAmount}
                  onChange={(event) => {
                    setMongoosePaymentAmount(event.currentTarget.value)
                    setMongoosePaymentError('')
                  }}
                  inputMode="decimal"
                />
              </div>
              {mongoosePaymentError && (
                <p className="repayment-error" role="alert">
                  {mongoosePaymentError}
                </p>
              )}
              {maximumMongoosePayment === 0 && (
                <p className="repayment-error" role="status">
                  There is no available cash to pay Mongoose Co.
                </p>
              )}
              <div className="repayment-actions">
                <button
                  className="repayment-cancel"
                  type="button"
                  onClick={closeMongoosePaymentDialog}
                >
                  Cancel
                </button>
                <button
                  className="shark-action"
                  type="submit"
                  disabled={maximumMongoosePayment === 0}
                >
                  Pay {formatCurrency(Number(mongoosePaymentAmount) || 0)}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
      {repaymentDeal && (
        <div
          className="repayment-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeRepaymentDialog()
          }}
        >
          <section
            className="repayment-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="repayment-title"
          >
            <header className="repayment-dialog-heading">
              <div>
                <p className="card-kicker">SHARK PAYMENT</p>
                <h2 id="repayment-title">Pay {repaymentDeal.name}</h2>
              </div>
              <button
                className="repayment-close"
                type="button"
                aria-label="Close payment dialog"
                onClick={closeRepaymentDialog}
              >
                ×
              </button>
            </header>

            <p className="repayment-company">{repaymentDeal.company}</p>
            <dl className="repayment-summary">
              <div>
                <dt>Original offer</dt>
                <dd>{formatCurrency(repaymentDeal.amount)}</dd>
              </div>
              <div>
                <dt>Total due ({getRepaymentRate(repaymentDeal)}%)</dt>
                <dd>{formatCurrency(repaymentDeal.repaymentDue)}</dd>
              </div>
              <div>
                <dt>Still owed</dt>
                <dd>{formatCurrency(repaymentDeal.outstanding)}</dd>
              </div>
              <div>
                <dt>Available cash</dt>
                <dd>{formatCurrency(bankBalance)}</dd>
              </div>
            </dl>

            <form
              className="repayment-form"
              onSubmit={handleRepaymentSubmit}
              noValidate
            >
              <label htmlFor="repayment-slider">
                Choose an amount to pay
              </label>
              <input
                id="repayment-slider"
                className="repayment-slider"
                type="range"
                min="0"
                max={maximumPayment.toFixed(2)}
                step="0.01"
                value={Math.min(
                  maximumPayment,
                  Math.max(0, Number(repaymentAmount) || 0),
                )}
                onChange={(event) => {
                  setRepaymentAmount(event.currentTarget.value)
                  setRepaymentError('')
                }}
                aria-label={`Payment amount, from zero to ${formatCurrency(maximumPayment)}`}
              />
              <div className="repayment-limits">
                <span>$0.00</span>
                <span>Maximum {formatCurrency(maximumPayment)}</span>
              </div>
              <label htmlFor="repayment-amount">Or enter an exact amount</label>
              <div className="repayment-input-wrap">
                <span aria-hidden="true">$</span>
                <input
                  id="repayment-amount"
                  type="number"
                  min="0.01"
                  max={maximumPayment.toFixed(2)}
                  step="0.01"
                  value={repaymentAmount}
                  onChange={(event) => {
                    setRepaymentAmount(event.currentTarget.value)
                    setRepaymentError('')
                  }}
                  inputMode="decimal"
                />
              </div>
              {repaymentError && (
                <p className="repayment-error" role="alert">
                  {repaymentError}
                </p>
              )}
              {maximumPayment === 0 && (
                <p className="repayment-error" role="status">
                  There is no available cash to pay this agreement.
                </p>
              )}
              <div className="repayment-actions">
                <button
                  className="repayment-cancel"
                  type="button"
                  onClick={closeRepaymentDialog}
                >
                  Cancel
                </button>
                <button
                  className="shark-action"
                  type="submit"
                  disabled={maximumPayment === 0}
                >
                  Pay {formatCurrency(Number(repaymentAmount) || 0)}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
      {isDevDialogOpen && (
        <div
          className="dev-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setIsDevDialogOpen(false)
              setIsResetConfirmationOpen(false)
              setDevError('')
            }
          }}
        >
          <section
            className="dev-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="dev-title"
          >
            <header className="dev-dialog-heading">
              <div>
                <p className="card-kicker">TEMPORARY CONTROLS</p>
                <h2 id="dev-title">Developer tools</h2>
              </div>
              <button
                className="repayment-close"
                type="button"
                aria-label="Close developer tools"
                onClick={() => {
                  setIsDevDialogOpen(false)
                  setIsResetConfirmationOpen(false)
                  setDevError('')
                }}
              >
                ×
              </button>
            </header>

            {isResetConfirmationOpen ? (
              <div className="dev-reset-confirmation">
                <p>
                  This permanently clears the site’s records in this browser
                  and starts a fresh profile. Are you sure?
                </p>
                <div className="dev-actions">
                  <button
                    className="repayment-cancel"
                    type="button"
                    onClick={() => {
                      setIsResetConfirmationOpen(false)
                      setDevError('')
                    }}
                  >
                    Cancel
                  </button>
                  <button
                    className="dev-reset-button"
                    type="button"
                    onClick={handleGameReset}
                  >
                    Reset profile
                  </button>
                </div>
              </div>
            ) : (
              <>
                <form
                  className="dev-balance-form"
                  onSubmit={handleDevBalanceSubmit}
                  noValidate
                >
                  <label htmlFor="dev-bank-balance">Bank account balance</label>
                  <div className="dev-balance-controls">
                    <div className="repayment-input-wrap">
                      <span aria-hidden="true">$</span>
                      <input
                        id="dev-bank-balance"
                        type="number"
                        min="0"
                        step="0.01"
                        value={devCashInput}
                        onChange={(event) => {
                          setDevCashInput(event.currentTarget.value)
                          setDevError('')
                        }}
                        inputMode="decimal"
                      />
                    </div>
                    <button className="shark-action" type="submit">
                      Set balance
                    </button>
                  </div>
                </form>

                <form
                  className="dev-balance-form dev-threat-form"
                  onSubmit={handleDevThreatSubmit}
                  noValidate
                >
                  <label htmlFor="dev-threat-level">Threat level (%)</label>
                  <div className="dev-balance-controls">
                    <div className="repayment-input-wrap">
                      <input
                        id="dev-threat-level"
                        type="number"
                        min="0"
                        max="100"
                        value={devThreatInput}
                        onChange={(event) => {
                          setDevThreatInput(event.currentTarget.value)
                          setDevError('')
                        }}
                        inputMode="numeric"
                      />
                    </div>
                    <button className="shark-action" type="submit">
                      Set threat
                    </button>
                    <button
                      className="repayment-cancel"
                      type="button"
                      onClick={() => updateDevThreatLevel(0)}
                    >
                      Reset to 0%
                    </button>
                  </div>
                </form>

                <div className="dev-reset-section">
                  <p>Clear all saved site records from this browser.</p>
                  <button
                    className="dev-reset-button"
                    type="button"
                    onClick={() => {
                      setIsResetConfirmationOpen(true)
                      setDevError('')
                    }}
                  >
                    Clear site records
                  </button>
                </div>
              </>
            )}

            {devError && (
              <p className="repayment-error" role="alert">
                {devError}
              </p>
            )}
          </section>
        </div>
      )}
    </div>
  )
}

export default App
