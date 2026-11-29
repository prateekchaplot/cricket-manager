import { useState } from 'react'
import type { Fixture, Season } from '../domain/types'
import {
  advanceWeek,
  getDecisions,
  getCurrentFixture,
  getLatestManagerSummary,
  getManagerFixtures,
  getManagerTeam,
  getWeekFixtures,
  isSeasonComplete,
} from '../engine/game'
import { DecisionsPanel } from './DecisionsPanel'
import { LeagueTable } from './LeagueTable'
import { PostMatchSummary } from './PostMatchSummary'
import { SeasonComplete } from './SeasonComplete'

interface Props {
  season: Season
  onNewGame: () => void
  onSeasonChange: (season: Season) => void
}

export function SeasonScreen({ season, onNewGame, onSeasonChange }: Props) {
  const managerTeam = getManagerTeam(season)
  const complete = isSeasonComplete(season)
  const current = getCurrentFixture(season)
  const fixtures = getManagerFixtures(season)
  const weekFixtures = getWeekFixtures(season)
  const decisionsSaved = current ? getDecisions(season, current.id) !== undefined : false

  const [showSummary, setShowSummary] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const summary = getLatestManagerSummary(season)
  const summaryFixture = summary
    ? season.fixtures.find((fixture) => fixture.id === summary.fixtureId)
    : undefined
  const postMatchSummary =
    summary && summaryFixture && showSummary ? (
      <PostMatchSummary
        season={season}
        fixture={summaryFixture}
        summary={summary}
        onDismiss={() => setShowSummary(false)}
      />
    ) : null

  function advance() {
    try {
      onSeasonChange(advanceWeek(season))
      setShowSummary(true)
      setError(null)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not advance the week')
    }
  }

  return (
    <main className="screen">
      <header className="season-header">
        <div>
          <h1>{managerTeam.name}</h1>
          <p className="muted">
            {complete ? 'Season complete' : `Season · Week ${season.currentWeek}`} · Seed{' '}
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

      {postMatchSummary}

      {complete ? (
        <SeasonComplete season={season} />
      ) : (
        <>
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
            <h2>Advance the week</h2>
            {weekFixtures.length === 0 ? (
              <p className="muted">All Fixtures have been played.</p>
            ) : (
              <>
                <p className="muted">
                  All {weekFixtures.length} Fixtures in Week {season.currentWeek} will be played.
                </p>
                {!decisionsSaved && (
                  <p className="muted small">Save your decisions before advancing.</p>
                )}
                {error && <p className="error" role="alert">{error}</p>}
                <button type="button" disabled={!decisionsSaved} onClick={advance}>
                  Play week {season.currentWeek}
                </button>
              </>
            )}
          </section>

          <LeagueTable season={season} />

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
        </>
      )}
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
