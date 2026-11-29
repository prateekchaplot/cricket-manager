import { useState } from 'react'
import type { FormEvent } from 'react'
import {
  AGGRESSION_LEVELS,
  ATTRIBUTES,
  TRAINING_FOCUSES,
} from '../domain/types'
import type {
  Aggression,
  Decisions,
  Fixture,
  Season,
  TrainingFocus,
} from '../domain/types'
import { getDecisions, getManagerTeam, submitDecisions } from '../engine/game'

type BowlingRole = 'none' | 'opener' | 'rotation'

interface Props {
  season: Season
  fixture: Fixture
  onSeasonChange: (season: Season) => void
}

export function DecisionsPanel({ season, fixture, onSeasonChange }: Props) {
  const saved = getDecisions(season, fixture.id)
  const squad = getManagerTeam(season).squad

  const [playingXi, setPlayingXi] = useState<string[]>(saved?.playingXi ?? [])
  const [battingOrder, setBattingOrder] = useState<string[]>(
    saved?.tactics.battingOrder ?? [],
  )
  const [bowlingRoles, setBowlingRoles] = useState<Record<string, BowlingRole>>(
    () => {
      const roles: Record<string, BowlingRole> = {}
      for (const id of saved?.tactics.bowlingAttack.openers ?? []) roles[id] = 'opener'
      for (const id of saved?.tactics.bowlingAttack.rotation ?? []) roles[id] = 'rotation'
      return roles
    },
  )
  const [aggression, setAggression] = useState<Aggression>(
    saved?.tactics.aggression ?? 'balanced',
  )
  const [training, setTraining] = useState<TrainingFocus | null>(
    saved?.training ?? null,
  )
  const [error, setError] = useState<string | null>(null)
  const [savedMessage, setSavedMessage] = useState(false)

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
    if (target < 0 || target >= battingOrder.length) {
      return
    }
    const next = [...battingOrder]
    const player = next[index]
    next[index] = next[target]
    next[target] = player
    setBattingOrder(next)
    setSavedMessage(false)
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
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
      const next = submitDecisions(season, fixture.id, decisions)
      onSeasonChange(next)
      setError(null)
      setSavedMessage(true)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not save decisions')
      setSavedMessage(false)
    }
  }

  const playerName = (id: string) =>
    squad.find((player) => player.id === id)?.name ?? id

  return (
    <>
      <section className="panel">
        <h2>Squad</h2>
        <table>
          <thead>
            <tr>
              <th>Player</th>
              <th>Role</th>
              <th>Age</th>
              {ATTRIBUTES.map((attribute) => (
                <th key={attribute}>{formatLabel(attribute)}</th>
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
      </section>

      <form className="panel" onSubmit={save}>
        <h2>Weekly decisions</h2>
        <p className="muted">
          Playing XI: {playingXi.length} of 11 selected. Decisions are saved for
          this Fixture and can be changed before the week is advanced.
        </p>

        <fieldset>
          <legend>Playing XI</legend>
          <div className="grid">
            {squad.map((player) => (
              <label className="choice" key={player.id}>
                <input
                  type="checkbox"
                  checked={playingXi.includes(player.id)}
                  onChange={() => togglePlayer(player.id)}
                />
                {player.name} · {formatLabel(player.role)}
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend>Batting order</legend>
          {battingOrder.length === 0 ? (
            <p className="muted small">Select Players to set their batting order.</p>
          ) : (
            <ol className="order-list">
              {battingOrder.map((id, index) => (
                <li className="order-row" key={id}>
                  <span>
                    {index + 1}. {playerName(id)}
                  </span>
                  <button
                    type="button"
                    className="secondary"
                    aria-label={`Move ${playerName(id)} up`}
                    disabled={index === 0}
                    onClick={() => moveOrder(index, -1)}
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    className="secondary"
                    aria-label={`Move ${playerName(id)} down`}
                    disabled={index === battingOrder.length - 1}
                    onClick={() => moveOrder(index, 1)}
                  >
                    ↓
                  </button>
                </li>
              ))}
            </ol>
          )}
        </fieldset>

        <fieldset>
          <legend>Bowling attack</legend>
          <p className="muted small">Choose exactly two opening bowlers.</p>
          {battingOrder.map((id) => (
            <div className="bowl-row" key={id}>
              <span>{playerName(id)}</span>
              <select
                aria-label={`Bowling role for ${playerName(id)}`}
                value={bowlingRoles[id] ?? 'none'}
                onChange={(event) => {
                  const role = event.target.value as BowlingRole
                  setBowlingRoles((roles) => ({ ...roles, [id]: role }))
                  setSavedMessage(false)
                }}
              >
                <option value="none">Not bowling</option>
                <option value="opener">Opener</option>
                <option value="rotation">Rotation</option>
              </select>
            </div>
          ))}
        </fieldset>

        <RadioFieldset
          name="aggression"
          legend="Aggression"
          options={AGGRESSION_LEVELS}
          value={aggression}
          onChange={(level) => {
            setAggression(level)
            setSavedMessage(false)
          }}
        />

        <RadioFieldset
          name="training"
          legend="Training focus"
          options={TRAINING_FOCUSES}
          value={training}
          onChange={(focus) => {
            setTraining(focus)
            setSavedMessage(false)
          }}
        />

        {error && <p className="error" role="alert">{error}</p>}
        {savedMessage && <p className="notice">Decisions saved.</p>}
        <button type="submit">Save decisions</button>
      </form>
    </>
  )
}

interface RadioFieldsetProps<T extends string> {
  name: string
  legend: string
  options: readonly T[]
  value: T | null
  onChange: (value: T) => void
}

function RadioFieldset<T extends string>({
  name,
  legend,
  options,
  value,
  onChange,
}: RadioFieldsetProps<T>) {
  return (
    <fieldset>
      <legend>{legend}</legend>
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
    </fieldset>
  )
}

function formatLabel(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1).replace('-', ' ')
}
