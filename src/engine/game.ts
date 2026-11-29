import type {
  Decisions,
  Fixture,
  MatchSummary,
  Result,
  Season,
  Team,
  TrainingFocus,
} from '../domain/types'
import { chooseAiDecisions } from './ai'
import { validateDecisionsForTeam } from './decisions'
import { developSquads } from './development'
import type { MatchContext } from './development'
import { generateFixtures, generateSquad, listTeams } from './generateSeason'
import { createRng } from './rng'
import { simulateMatch } from './simulation'

export { listTeams } from './generateSeason'
export { getDecisions, submitDecisions } from './decisions'
export { getLeagueTable } from './leagueTable'

export function createGame(seed: string, managerTeamId: string): Season {
  if (!seed.trim()) {
    throw new Error('A seed is required')
  }

  const teamData = listTeams()
  if (!teamData.some((team) => team.id === managerTeamId)) {
    throw new Error(`Unknown team: ${managerTeamId}`)
  }

  const rng = createRng(seed)
  const teams: Team[] = teamData.map((team) => ({
    ...team,
    squad: generateSquad(team.id, team.region, rng),
    controlledBy: team.id === managerTeamId ? 'manager' : 'ai',
  }))

  const fixtures = generateFixtures(
    teams.map((team) => team.id),
    rng,
  )

  return {
    version: 1,
    seed,
    managerTeamId,
    teams,
    fixtures,
    currentWeek: 1,
  }
}

export function getManagerTeam(season: Season): Team {
  const team = season.teams.find((candidate) => candidate.id === season.managerTeamId)
  if (!team) {
    throw new Error('Season has no manager-controlled Team')
  }
  return team
}

export function getCurrentFixture(season: Season): Fixture | undefined {
  return season.fixtures.find(
    (fixture) =>
      fixture.week === season.currentWeek && involvesManager(season, fixture),
  )
}

export function getManagerFixtures(season: Season): Fixture[] {
  return season.fixtures
    .filter((fixture) => involvesManager(season, fixture))
    .sort((left, right) => left.week - right.week)
}

/** Manager decisions when submitted, otherwise the AI's deterministic choices. */
export function getTeamDecisions(
  season: Season,
  fixtureId: string,
  teamId: string,
): Decisions {
  const fixture = season.fixtures.find((candidate) => candidate.id === fixtureId)
  if (!fixture) {
    throw new Error(`Unknown Fixture: ${fixtureId}`)
  }
  if (teamId !== fixture.homeTeamId && teamId !== fixture.awayTeamId) {
    throw new Error(`Team ${teamId} is not in Fixture ${fixtureId}`)
  }
  if (teamId === season.managerTeamId) {
    if (!fixture.decisions) {
      throw new Error(`Manager decisions have not been submitted for Fixture ${fixtureId}`)
    }
    return fixture.decisions
  }
  return chooseAiDecisions(season, teamId)
}

export function getWeekFixtures(season: Season): Fixture[] {
  return season.fixtures.filter((fixture) => fixture.week === season.currentWeek)
}

export function advanceWeek(season: Season): Season {
  const weekFixtures = getWeekFixtures(season)
  if (weekFixtures.length === 0) return season
  for (const fixture of weekFixtures) {
    if (involvesManager(season, fixture)) {
      getTeamDecisions(season, fixture.id, season.managerTeamId)
    }
  }

  const summaries = new Map<string, MatchSummary>()
  const matches: MatchContext[] = []
  const trainingByTeam = new Map<string, TrainingFocus>()
  for (const fixture of weekFixtures) {
    const home = getTeam(season, fixture.homeTeamId)
    const away = getTeam(season, fixture.awayTeamId)
    const homeDecisions = getTeamDecisions(season, fixture.id, home.id)
    const awayDecisions = getTeamDecisions(season, fixture.id, away.id)
    validateDecisionsForTeam(season, home.id, homeDecisions)
    validateDecisionsForTeam(season, away.id, awayDecisions)
    trainingByTeam.set(home.id, homeDecisions.training)
    trainingByTeam.set(away.id, awayDecisions.training)

    const { summary, scorecard } = simulateMatch({
      fixtureId: fixture.id,
      home,
      away,
      homeDecisions,
      awayDecisions,
      rng: createRng(`${season.seed}:fixture:${fixture.id}`),
    })
    matches.push({ home, away, homeDecisions, awayDecisions, scorecard })
    summaries.set(
      fixture.id,
      fixture.awayTeamId === season.managerTeamId
        ? { ...summary, result: invertResult(summary.result) }
        : summary,
    )
  }

  return {
    ...season,
    currentWeek: season.currentWeek + 1,
    teams: developSquads(
      season,
      matches,
      trainingByTeam,
      createRng(`${season.seed}:development:${season.currentWeek}`),
    ),
    fixtures: season.fixtures.map((fixture) => {
      const summary = summaries.get(fixture.id)
      return summary ? { ...fixture, summary } : fixture
    }),
  }
}

/** Summary of a played Fixture. Manager Fixtures already carry the Manager's Result. */
export function getFixtureSummary(season: Season, fixtureId: string): MatchSummary | undefined {
  return season.fixtures.find((candidate) => candidate.id === fixtureId)?.summary
}

export function getLatestManagerSummary(season: Season): MatchSummary | undefined {
  const played = season.fixtures
    .filter((fixture) => involvesManager(season, fixture) && fixture.summary)
    .sort((left, right) => right.week - left.week)
  return played[0] ? getFixtureSummary(season, played[0].id) : undefined
}

function invertResult(result: Result): Result {
  if (result === 'win') return 'loss'
  if (result === 'loss') return 'win'
  return result
}

function getTeam(season: Season, teamId: string): Team {
  const team = season.teams.find((candidate) => candidate.id === teamId)
  if (!team) {
    throw new Error(`Unknown Team: ${teamId}`)
  }
  return team
}

function involvesManager(season: Season, fixture: Fixture): boolean {
  return (
    fixture.homeTeamId === season.managerTeamId ||
    fixture.awayTeamId === season.managerTeamId
  )
}
