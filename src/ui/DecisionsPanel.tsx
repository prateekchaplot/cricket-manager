import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { ATTRIBUTES } from '../domain/types'
import type {
  Aggression,
  Decisions,
  Fixture,
  Season,
  TrainingFocus,
} from '../domain/types'
import { getDecisions, getManagerTeam, submitDecisions } from '../engine/game'

type BowlingRole = 'none' | 'opener' | 'rotation'

interface UseWeeklyDecisionsArgs {
  season: Season
  fixture: Fixture
  onSeasonChange: (season: Season) => void
}

/**
 * All weekly decision state lives here so the Season screen can show one step
 * at a time without losing selections. Saving still goes through the engine.
 */
export function useWeeklyDecisions({
  season,
  fixture,
  onSeasonChange,
}: UseWeeklyDecisionsArgs) {
  const squad = getManagerTeam(season).squad
  const saved = getDecisions(season, fixture.id)

  const [playingXi, setPlayingXi] = useState<string[]>(saved?.playingXi ?? [])
  const [battingOrder, setBattingOrder] = useState<string[]>(
    saved?.tactics.battingOrder ?? [],
  )
  const [bowlingRoles, setBowlingRoles] = useState<Record<string, BowlingRole>>(
    () => rolesFrom(saved),
  )
  const [aggression, setAggressionState] = useState<Aggression>(
    saved?.tactics.aggression ?? 'balanced',
  )
  const [training, setTrainingState] = useState<TrainingFocus | null>(
    saved?.training ?? null,
  )
  const [error, setError] = useState<string | null>(null)
  const [savedMessage, setSavedMessage] = useState(false)

  // A new Fixture means a new week: start from its saved decisions, if any.
  useEffect(() => {
    const next = getDecisions(season, fixture.id)
    setPlayingXi(next?.playingXi ?? [])
    setBattingOrder(next?.tactics.battingOrder ?? [])
    setBowlingRoles(rolesFrom(next))
    setAggressionState(next?.tactics.aggression ?? 'balanced')
    setTrainingState(next?.training ?? null)
    setError(null)
    setSavedMessage(false)
    // Only the Fixture identity should reset the form; saving updates `season`.
  }, [fixture.id]) // eslint-disable-line react-hooks/exhaustive-deps

  function togglePlayer(playerId: string) {
    const wasSelected = playingXi.includes(playerId)
    const nextXi = wasSelected
      ? playingXi.filter((id) => id !== playerId)
      : [...playingXi, playerId]

    setPlayingXi(nextXi)
    setBattingOrder((order) => [
      ...order.filter((id) => nextXi.includes(id)),
      ...nextXi.filter((id) => !order.includes(id)),
    ])
    setBowlingRoles((roles) => {
      const next = { ...roles }
      if (wasSelected) {
        delete next[playerId]
      } else {
        next[playerId] = 'none'
      }
      return next
    })
    setError(null)
    setSavedMessage(false)
  }

  function moveOrder(index: number, direction: -1 | 1) {
    const target = index + direction
    if (target < 0 || target >= battingOrder.length) return
    const next = [...battingOrder]
    const player = next[index]
    next[index] = next[target]
    next[target] = player
    setBattingOrder(next)
    setSavedMessage(false)
  }

  function save(event?: FormEvent) {
    event?.preventDefault()
    if (training === null) {
      setError('Choose exactly one Training focus.')
      setSavedMessage(false)
      return
    }

    const decisions: Decisions = {
      playingXi,
      tactics: {
        battingOrder,
        bowlingAttack: {
          openers: battingOrder.filter((id) => bowlingRoles[id] === 'opener'),
          rotation: battingOrder.filter((id) => bowlingRoles[id] === 'rotation'),
        },
        aggression,
      },
      training,
    }

    try {
      onSeasonChange(submitDecisions(season, fixture.id, decisions))
      setError(null)
      setSavedMessage(true)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not save decisions')
      setSavedMessage(false)
    }
  }

  return {
    squad,
    playingXi,
    battingOrder,
    bowlingRoles,
    aggression,
    training,
    error,
    savedMessage,
    playerName: (id: string) => squad.find((player) => player.id === id)?.name ?? id,
    togglePlayer,
    moveOrder,
    setBowlingRole: (id: string, role: BowlingRole) => {
      setBowlingRoles((roles) => ({ ...roles, [id]: role }))
      setSavedMessage(false)
    },
    setAggression,
    setTraining,
    save,
  }

  function setAggression(value: Aggression) {
    setAggressionState(value)
    setSavedMessage(false)
  }

  function setTraining(value: TrainingFocus) {
    setTrainingState(value)
    setSavedMessage(false)
  }
}

export type WeeklyDecisions = ReturnType<typeof useWeeklyDecisions>

function rolesFrom(decisions: Decisions | undefined): Record<string, BowlingRole> {
  const roles: Record<string, BowlingRole> = {}
  for (const id of decisions?.tactics.bowlingAttack.openers ?? []) roles[id] = 'opener'
  for (const id of decisions?.tactics.bowlingAttack.rotation ?? []) roles[id] = 'rotation'
  return roles
}

/* ------------------------------------------------------------- step contents */

export function SquadTable({ season }: { season: Season }) {
  const squad = getManagerTeam(season).squad
  return (
    <div className="table-scroll">
      <table className="data-table">
        <thead>
          <tr>
            <th scope="col">Player</th>
            <th scope="col">Role</th>
            <th scope="col">Age</th>
            {ATTRIBUTES.map((attribute) => (
              <th scope="col" key={attribute}>
                {formatLabel(attribute)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {squad.map((player) => (
            <tr key={player.id}>
              <td>{player.name}</td>
              <td>{formatLabel(player.role)}</td>
              <td>{player.age}</td>
              {ATTRIBUTES.map((attribute) => (
                <td key={attribute}>{player.attributes[attribute]}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function PlayingXiStep({ decisions }: { decisions: WeeklyDecisions }) {
  return (
    <>
      <div className="step-heading">
        <h2>Playing XI</h2>
        <span className="tag">{decisions.playingXi.length} of 11 selected</span>
      </div>
      <div className="xi-grid">
        {decisions.squad.map((player) => (
          <label className="choice" key={player.id}>
            <input
              type="checkbox"
              checked={decisions.playingXi.includes(player.id)}
              onChange={() => decisions.togglePlayer(player.id)}
            />
            <span>
              {player.name} <span className="muted">· {formatLabel(player.role)}</span>
            </span>
          </label>
        ))}
      </div>
    </>
  )
}

export function BattingOrderStep({ decisions }: { decisions: WeeklyDecisions }) {
  if (decisions.battingOrder.length === 0) {
    return <p className="muted">Select Players to set their batting order.</p>
  }
  return (
    <ol className="order-list">
      {decisions.battingOrder.map((id, index) => (
        <li key={id}>
          <span>
            {index + 1}. {decisions.playerName(id)}
          </span>
          <button
            type="button"
            className="icon-button"
            aria-label={`Move ${decisions.playerName(id)} up`}
            disabled={index === 0}
            onClick={() => decisions.moveOrder(index, -1)}
          >
            ↑
          </button>
          <button
            type="button"
            className="icon-button"
            aria-label={`Move ${decisions.playerName(id)} down`}
            disabled={index === decisions.battingOrder.length - 1}
            onClick={() => decisions.moveOrder(index, 1)}
          >
            ↓
          </button>
        </li>
      ))}
    </ol>
  )
}

export function BowlingStep({ decisions }: { decisions: WeeklyDecisions }) {
  if (decisions.battingOrder.length === 0) {
    return <p className="muted">Select Players first.</p>
  }
  return (
    <>
      <p className="muted">Choose exactly two opening bowlers.</p>
      <div className="bowling-list">
        {decisions.battingOrder.map((id) => (
          <label className="bowl-row" key={id}>
            <span>{decisions.playerName(id)}</span>
            <select
              aria-label={`Bowling role for ${decisions.playerName(id)}`}
              value={decisions.bowlingRoles[id] ?? 'none'}
              onChange={(event) =>
                decisions.setBowlingRole(id, event.target.value as BowlingRole)
              }
            >
              <option value="none">Not bowling</option>
              <option value="opener">Opener</option>
              <option value="rotation">Rotation</option>
            </select>
          </label>
        ))}
      </div>
    </>
  )
}

export function RadioGroup<T extends string>({
  name,
  legend,
  options,
  value,
  onChange,
}: {
  name: string
  legend: string
  options: readonly T[]
  value: T | null
  onChange: (value: T) => void
}) {
  return (
    <fieldset className="field-group">
      <legend>{legend}</legend>
      <div className="radio-row">
        {options.map((option) => (
          <label className="choice" key={option}>
            <input
              type="radio"
              name={name}
              value={option}
              checked={value === option}
              onChange={() => onChange(option)}
            />
            {formatLabel(option)}
          </label>
        ))}
      </div>
    </fieldset>
  )
}

export function DecisionsFeedback({ decisions }: { decisions: WeeklyDecisions }) {
  return (
    <>
      {decisions.error && (
        <p className="error" role="alert">
          {decisions.error}
        </p>
      )}
      {decisions.savedMessage && (
        <p className="notice" role="status">
          Decisions saved.
        </p>
      )}
    </>
  )
}

function formatLabel(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1).replace('-', ' ')
}
