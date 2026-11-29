import { useState } from 'react'
import { listTeams } from '../engine/game'

interface Props {
  onStart: (seed: string, teamId: string) => void
}

export function NewGameScreen({ onStart }: Props) {
  const teams = listTeams()
  const [teamId, setTeamId] = useState(teams[0].id)
  const [seed, setSeed] = useState('')
  const canStart = seed.trim().length > 0

  return (
    <main className="screen">
      <h1>Cricket Manager</h1>
      <p className="lede">
        Start a new Season. Choose the Team you will manage and a seed for the
        League.
      </p>

      <form
        className="panel"
        onSubmit={(event) => {
          event.preventDefault()
          if (canStart) {
            onStart(seed.trim(), teamId)
          }
        }}
      >
        <label>
          <span>Your Team</span>
          <select
            value={teamId}
            onChange={(event) => setTeamId(event.target.value)}
          >
            {teams.map((team) => (
              <option key={team.id} value={team.id}>
                {team.name}
              </option>
            ))}
          </select>
        </label>

        <label>
          <span>Seed</span>
          <input
            value={seed}
            onChange={(event) => setSeed(event.target.value)}
            placeholder="e.g. 2026-season"
            autoComplete="off"
          />
        </label>

        <p className="muted">
          The same Team and seed always generate the same eight Teams, Squads
          and Fixtures.
        </p>

        <button type="submit" disabled={!canStart}>
          Start season
        </button>
      </form>
    </main>
  )
}
