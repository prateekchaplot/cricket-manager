import type { Fixture, Season } from '../domain/types'
import {
  getCurrentFixture,
  getManagerFixtures,
  getManagerTeam,
} from '../engine/game'
import { DecisionsPanel } from './DecisionsPanel'

interface Props {
  season: Season
  onNewGame: () => void
  onSeasonChange: (season: Season) => void
}

export function SeasonScreen({ season, onNewGame, onSeasonChange }: Props) {
  const managerTeam = getManagerTeam(season)
  const current = getCurrentFixture(season)
  const fixtures = getManagerFixtures(season)

  return (
    <main className="screen">
      <header className="season-header">
        <div>
          <h1>{managerTeam.name}</h1>
          <p className="muted">
            Season · Week {season.currentWeek} · Seed{' '}
            <code>{season.seed}</code>
          </p>
        </div>
        <button
          type="button"
          className="secondary"
          onClick={() => {
            if (window.confirm('Start a new Season? Your current Season will be lost.')) {
              onNewGame()
            }
          }}
        >
          New game
        </button>
      </header>

      <section className="panel">
        <h2>Current Fixture</h2>
        {current ? (
          <FixtureLine season={season} fixture={current} />
        ) : (
          <p className="muted">No Fixture scheduled this week.</p>
        )}
      </section>

      {current && (
        <DecisionsPanel
          season={season}
          fixture={current}
          onSeasonChange={onSeasonChange}
        />
      )}

      <section className="panel">
        <h2>Full Fixture List</h2>
        <ol className="fixtures">
          {fixtures.map((fixture) => (
            <li
              key={fixture.id}
              className={fixture.week === season.currentWeek ? 'current' : undefined}
            >
              <span className="week">Week {fixture.week}</span>
              <FixtureLine season={season} fixture={fixture} />
            </li>
          ))}
        </ol>
      </section>
    </main>
  )
}

function FixtureLine({ season, fixture }: { season: Season; fixture: Fixture }) {
  const isHome = fixture.homeTeamId === season.managerTeamId
  const opponentId = isHome ? fixture.awayTeamId : fixture.homeTeamId
  const opponent = season.teams.find((team) => team.id === opponentId)

  return (
    <span className="fixture-line">
      <strong>
        {isHome ? 'vs' : 'at'} {opponent?.name ?? opponentId}
      </strong>
      <span className="muted">{isHome ? 'Home' : 'Away'}</span>
    </span>
  )
}
