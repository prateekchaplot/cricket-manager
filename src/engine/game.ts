import type { Fixture, Season, Team } from '../domain/types'
import { generateFixtures, generateSquad, listTeams } from './generateSeason'
import { createRng } from './rng'

export { listTeams } from './generateSeason'
export { getDecisions, submitDecisions } from './decisions'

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

function involvesManager(season: Season, fixture: Fixture): boolean {
  return (
    fixture.homeTeamId === season.managerTeamId ||
    fixture.awayTeamId === season.managerTeamId
  )
}
