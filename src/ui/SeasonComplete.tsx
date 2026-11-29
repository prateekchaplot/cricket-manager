import type { Season } from '../domain/types'
import { getChampion, getManagerSeasonSummary } from '../engine/game'
import { formatNetRunRate, LeagueTable } from './LeagueTable'

export function SeasonComplete({ season }: { season: Season }) {
  const champion = getChampion(season)
  const manager = getManagerSeasonSummary(season)
  if (!champion || !manager) return null

  return (
    <>
      <section className="panel champion">
        <h2>Season complete</h2>
        <p className="muted">
          All fourteen Matches have been played. This Season is over.
        </p>
        <p className="champion-name">
          <strong>{champion.teamName}</strong> · Champion
        </p>
      </section>

      <section className="panel">
        <h2>Your Season · {manager.teamName}</h2>
        <dl className="season-stats">
          <div>
            <dt>Final position</dt>
            <dd>
              {manager.rank} of {season.teams.length}
            </dd>
          </div>
          <div>
            <dt>Points</dt>
            <dd>{manager.points}</dd>
          </div>
          <div>
            <dt>Played</dt>
            <dd>{manager.played}</dd>
          </div>
          <div>
            <dt>Won</dt>
            <dd>{manager.won}</dd>
          </div>
          <div>
            <dt>Tied</dt>
            <dd>{manager.tied}</dd>
          </div>
          <div>
            <dt>Lost</dt>
            <dd>{manager.lost}</dd>
          </div>
          <div>
            <dt>No result</dt>
            <dd>{manager.noResults}</dd>
          </div>
          <div>
            <dt>Net Run Rate</dt>
            <dd>{formatNetRunRate(manager.netRunRate)}</dd>
          </div>
        </dl>
        {manager.champion && <p className="notice">You are the Champion.</p>}
      </section>

      <LeagueTable season={season} />
    </>
  )
}
