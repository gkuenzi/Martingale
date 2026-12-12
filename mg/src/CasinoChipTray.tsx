import type { DragEvent } from 'react'

export default function CasinoChipTray({
  values, selected, locked, onSelect, onChipDrag,
}: {
  values: readonly number[]
  selected: number
  locked: boolean
  onSelect: (value: number) => void
  onChipDrag?: (event: DragEvent<HTMLButtonElement>, value: number) => void
}) {
  return (
    <div className="casino-chip-tray" role="group" aria-label="Chip denomination">
      {values.map((value) => (
        <button
          className={`roulette-selected-chip roulette-chip-value-${value}`}
          key={value}
          type="button"
          aria-label={`${value} chip`}
          aria-pressed={value === selected}
          disabled={locked}
          draggable={Boolean(onChipDrag) && !locked}
          onClick={() => onSelect(value)}
          onDragStart={onChipDrag ? (event) => onChipDrag(event, value) : undefined}
        >
          <span className="roulette-chip-mark" aria-hidden="true">M</span>
          <span className="roulette-chip-amount">{value}</span>
        </button>
      ))}
    </div>
  )
}
