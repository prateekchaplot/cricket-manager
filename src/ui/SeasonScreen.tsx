import { useEffect, useState } from 'react'
import type { Fixture, Season, Team } from '../domain/types'
import { AGGRESSION_LEVELS, TRAINING_FOCUSES } from '../domain/types'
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
import {
  BattingOrderStep,
  BowlingStep,
  DecisionsFeedback,
  PlayingXiStep,
  RadioGroup,
  SquadTable,
  useWeeklyDecisions,
} from './DecisionsPanel'
import { LeagueTable } from './LeagueTable'
import { PostMatchSummary } from './PostMatchSummary'
import { SeasonComplete } from './SeasonComplete'

const STEPS = ['Fixture', 'Playing XI', 'Tactics', 'Training & advance'] as const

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

  const [showSummary, setShowSummary] = useState(true)
  const [fixturesOpen, setFixturesOpen] = useState(false)

  const summary = getLatestManagerSummary(season)
  const summaryFixture = summary
    ? season.fixtures.find((fixture) => fixture.id === summary.fixtureId)
    : undefined

  useEffect(() => {
    if (!fixturesOpen) return
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setFixturesOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [fixturesOpen])

  return (
    <main className="screen screen-wide season-screen">
      <header className="season-header">
        <div>
          <p className="eyebrow">
            {complete ? 'Season complete' : `Season · Week ${season.currentWeek}`}
          </p>
          <h1>
            <TeamChip team={managerTeam} />
          </h1>
          <p className="meta">
            Seed <code>{season.seed}</code>
          </p>
        </div>
        <div className="header-actions">
          <button type="button" className="secondary" onClick={() => setFixturesOpen(true)}>
            Fixtures
          </button>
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
        </div>
      </header>

      {showSummary && summary && summaryFixture && (
        <PostMatchSummary
          season={season}
          fixture={summaryFixture}
          summary={summary}
          onDismiss={() => setShowSummary(false)}
        />
      )}

      <div className="cockpit">
        <div className="work">
          {complete ? (
            <SeasonComplete season={season} />
          ) : current ? (
            <WeekWorkspace
              key={current.id}
              season={season}
              fixture={current}
              weekFixtures={weekFixtures}
              onSeasonChange={onSeasonChange}
            />
          ) : (
            <section className="panel">
              <h2>No Fixture scheduled this week.</h2>
            </section>
          )}
        </div>

        <aside className="rail" aria-label="Season reference">
          <LeagueTable season={season} />
        </aside>
      </div>

      {fixturesOpen && (
        <div className="modal-overlay" onClick={() => setFixturesOpen(false)}>
          <div
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-label="Full Fixture List"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="modal-head">
              <h2>Full Fixture List</h2>
              <button
                type="button"
                className="icon-button"
                aria-label="Close"
                onClick={() => setFixturesOpen(false)}
              >
                ✕
              </button>
            </div>
            <ol className="fixture-list">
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
          </div>
        </div>
      )}
    </main>
  )
}

interface WorkspaceProps {
  season: Season
  fixture: Fixture
  weekFixtures: Fixture[]
  onSeasonChange: (season: Season) => void
}

function WeekWorkspace({
  season,
  fixture,
  weekFixtures,
  onSeasonChange,
}: WorkspaceProps) {
  const decisions = useWeeklyDecisions({ season, fixture, onSeasonChange })
  const saved = getDecisions(season, fixture.id) !== undefined
  const [step, setStep] = useState(0)
  const [error, setError] = useState<string | null>(null)

  function advance() {
    try {
      onSeasonChange(advanceWeek(season))
      setError(null)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not advance the week')
    }
  }

  return (
    <>
      <nav className="stepper" aria-label="Weekly decisions progress">
        <ol>
          {STEPS.map((name, index) => (
            <li key={name}>
              <button
                type="button"
                className={index === step ? 'active' : undefined}
                aria-current={index === step ? 'step' : undefined}
                onClick={() => setStep(index)}
              >
                <span className="step-number">{index + 1}</span>
                {name}
              </button>
            </li>
          ))}
        </ol>
      </nav>

      <section className="panel step-panel">
        {step === 0 && (
          <>
            <h2>Current Fixture</h2>
            <FixtureLine season={season} fixture={fixture} />
            <details className="disclosure">
              <summary>View squad</summary>
              <SquadTable season={season} />
            </details>
            <button type="button" onClick={() => setStep(1)}>
              Set Playing XI
            </button>
          </>
        )}

        {step === 1 && (
          <>
            <PlayingXiStep decisions={decisions} />
            <button
              type="button"
              onClick={() => setStep(2)}
              disabled={decisions.playingXi.length !== 11}
            >
              Continue to Tactics
            </button>
          </>
        )}

        {step === 2 && (
          <>
            <h2>Tactics</h2>
            <div className="tactics-grid">
              <div>
                <h3>Batting order</h3>
                <BattingOrderStep decisions={decisions} />
              </div>
              <div>
                <h3>Bowling attack</h3>
                <BowlingStep decisions={decisions} />
              </div>
            </div>
            <RadioGroup
              name="aggression"
              legend="Aggression"
              options={AGGRESSION_LEVELS}
              value={decisions.aggression}
              onChange={decisions.setAggression}
            />
            <button type="button" onClick={() => setStep(3)}>
              Continue
            </button>
          </>
        )}

        {step === 3 && (
          <>
            <h2>Training &amp; advance</h2>
            <RadioGroup
              name="training"
              legend="Training focus"
              options={TRAINING_FOCUSES}
              value={decisions.training}
              onChange={decisions.setTraining}
            />
            <DecisionsFeedback decisions={decisions} />
          </>
        )}
      </section>

      <div className="action-bar">
        <button type="button" onClick={() => decisions.save()}>
          Save decisions
        </button>
        <button
          type="button"
          className="secondary"
          disabled={!saved || weekFixtures.length === 0}
          onClick={advance}
        >
          Play week {season.currentWeek}
        </button>
        <span className="muted">Save first, then advance — always two steps.</span>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
      </div>
    </>
  )
}

function TeamChip({ team }: { team: Team }) {
  return (
    <span className="team-chip">
      <span className="dot" style={{ backgroundColor: team.colour }} aria-hidden="true" />
      {team.name}
    </span>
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
      <span className="muted">
        {isHome ? 'Home' : 'Away'}
      </span>
    </span>
  )
}
