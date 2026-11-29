import { describe, expect, it } from 'vitest'
import type { Fixture, MatchSummary, Result, Season } from '../domain/types'
import {
  advanceWeek,
  createGame,
  getCurrentFixture,
  getLeagueTable,
  getManagerTeam,
  listTeams,
  submitDecisions,
} from './game'

const seed = 'league-table-season'
const managerTeamId = listTeams()[0].id

function rowFor(table: ReturnType<typeof getLeagueTable>, teamId: string) {
  const row = table.find((candidate) => candidate.teamId === teamId)
  if (!row) throw new Error(`No League Table row for ${teamId}`)
  return row
}

function withSummary(season: Season, fixtureId: string, summary: MatchSummary): Season {
  return {
    ...season,
    fixtures: season.fixtures.map((fixture) =>
      fixture.id === fixtureId ? { ...fixture, summary } : fixture,
    ),
  }
}

function fixturesBetween(season: Season, firstId: string, secondId: string) {
  const fixtures = season.fixtures.filter(
    (fixture) =>
      [fixture.homeTeamId, fixture.awayTeamId].includes(firstId) &&
      [fixture.homeTeamId, fixture.awayTeamId].includes(secondId),
  )
  if (fixtures.length !== 2) throw new Error(`Expected two Fixtures between ${firstId} and ${secondId}`)
  return {
    firstHome: fixtures.find((fixture) => fixture.homeTeamId === firstId)!,
    secondHome: fixtures.find((fixture) => fixture.homeTeamId === secondId)!,
  }
}

function summaryFor(
  fixture: Fixture,
  homeRuns: number,
  awayRuns: number,
  result: Result,
  homeBalls = 120,
  awayBalls = 120,
): MatchSummary {
  return {
    fixtureId: fixture.id,
    result,
    resultNote: '',
    innings: [
      { teamId: fixture.homeTeamId, runs: homeRuns, wickets: 0, ballsFaced: homeBalls },
      { teamId: fixture.awayTeamId, runs: awayRuns, wickets: 0, ballsFaced: awayBalls },
    ],
    topPerformers: [],
    keyMoments: [],
  }
}

describe('getLeagueTable', () => {
  it('shows all Teams with zero Points before any Match is played', () => {
    const season = createGame(seed, managerTeamId)
    const table = getLeagueTable(season)

    expect(table).toHaveLength(8)
    expect(table.map((row) => row.teamId).sort()).toEqual(
      season.teams.map((team) => team.id).sort(),
    )
    expect(
      table.every(
        (row) => row.played === 0 && row.points === 0 && row.netRunRate === 0,
      ),
    ).toBe(true)
  })

  it('awards three Points to the winner and none to the loser', () => {
    const season = createGame(seed, managerTeamId)
    const fixture = season.fixtures[0]
    const played = withSummary(season, fixture.id, summaryFor(fixture, 180, 150, 'win'))
    const table = getLeagueTable(played)

    expect(rowFor(table, fixture.homeTeamId).points).toBe(3)
    expect(rowFor(table, fixture.awayTeamId).points).toBe(0)
  })

  it('awards one Point each for a Tie without a super over', () => {
    const season = createGame(seed, managerTeamId)
    const fixture = season.fixtures[0]
    const played = withSummary(season, fixture.id, summaryFor(fixture, 160, 160, 'tie'))
    const summary = played.fixtures.find((candidate) => candidate.id === fixture.id)!.summary!
    const table = getLeagueTable(played)

    expect(summary.result).toBe('tie')
    expect(summary).not.toHaveProperty('superOver')
    expect(rowFor(table, fixture.homeTeamId).points).toBe(1)
    expect(rowFor(table, fixture.awayTeamId).points).toBe(1)
  })

  it('awards one Point each for a no result', () => {
    const season = createGame(seed, managerTeamId)
    const fixture = season.fixtures[0]
    const played = withSummary(season, fixture.id, summaryFor(fixture, 180, 120, 'no result'))
    const table = getLeagueTable(played)

    expect(rowFor(table, fixture.homeTeamId).points).toBe(1)
    expect(rowFor(table, fixture.awayTeamId).points).toBe(1)
  })

  it('calculates Net Run Rate from runs and overs across completed Matches', () => {
    const season = createGame(seed, managerTeamId)
    const [teamA, teamB] = season.teams
    const { firstHome, secondHome } = fixturesBetween(season, teamA.id, teamB.id)

    let played = withSummary(season, firstHome.id, summaryFor(firstHome, 180, 120, 'win', 120, 120))
    played = withSummary(played, secondHome.id, summaryFor(secondHome, 150, 100, 'win', 120, 100))
    const table = getLeagueTable(played)
    const a = rowFor(table, teamA.id)
    const b = rowFor(table, teamB.id)

    // A scored 280 from 220 balls and conceded 270 from 240 balls.
    expect(a.runsScored).toBe(280)
    expect(a.ballsFaced).toBe(220)
    expect(a.runsConceded).toBe(270)
    expect(a.ballsBowled).toBe(240)
    expect(a.netRunRate).toBeCloseTo(0.886, 3)

    // B's rate is the mirror image of A's across the same two Matches.
    expect(b.netRunRate).toBeCloseTo(-0.886, 3)
  })

  it('ranks Teams with more Points above earlier Teams', () => {
    const season = createGame(seed, managerTeamId)
    const [teamA, teamB] = season.teams
    const { firstHome, secondHome } = fixturesBetween(season, teamA.id, teamB.id)

    // B beats A in both Fixtures; no other Team earns any Points.
    let played = withSummary(season, firstHome.id, summaryFor(firstHome, 100, 150, 'loss'))
    played = withSummary(played, secondHome.id, summaryFor(secondHome, 120, 110, 'win'))
    const table = getLeagueTable(played)

    expect(table[0].teamId).toBe(teamB.id)
    expect(rowFor(table, teamA.id).points).toBe(0)
    expect(rowFor(table, teamB.id).points).toBe(6)
  })

  it('separates Teams level on Points by Net Run Rate', () => {
    const season = createGame(seed, managerTeamId)
    const [teamA, teamB] = season.teams
    const { firstHome, secondHome } = fixturesBetween(season, teamA.id, teamB.id)

    let played = withSummary(season, firstHome.id, summaryFor(firstHome, 120, 110, 'win'))
    played = withSummary(played, secondHome.id, summaryFor(secondHome, 200, 100, 'win'))
    const table = getLeagueTable(played)

    // Both earned three Points; B's +2.25 rate beats A's -2.25.
    expect(table[0].teamId).toBe(teamB.id)
    expect(table[1].teamId).toBe(teamA.id)
    expect(rowFor(table, teamA.id).netRunRate).toBeCloseTo(-2.25, 3)
    expect(rowFor(table, teamB.id).netRunRate).toBeCloseTo(2.25, 3)
  })

  it('counts played, won, tied, lost and no-result Matches', () => {
    const season = createGame(seed, managerTeamId)
    const [teamA, teamB] = season.teams
    const { firstHome, secondHome } = fixturesBetween(season, teamA.id, teamB.id)
    const otherFixture = season.fixtures.find(
      (fixture) =>
        fixture.homeTeamId === teamA.id &&
        ![teamA.id, teamB.id].includes(fixture.awayTeamId),
    )!

    let played = withSummary(season, firstHome.id, summaryFor(firstHome, 150, 150, 'tie'))
    played = withSummary(played, secondHome.id, summaryFor(secondHome, 160, 120, 'no result'))
    played = withSummary(played, otherFixture.id, summaryFor(otherFixture, 180, 100, 'win'))
    const a = rowFor(getLeagueTable(played), teamA.id)

    expect(a.played).toBe(3)
    expect(a.won).toBe(1)
    expect(a.tied).toBe(1)
    expect(a.lost).toBe(0)
    expect(a.noResults).toBe(1)
    expect(a.points).toBe(5)
  })

  it('awards Points by innings totals when the Manager is the away Team', () => {
    const season = createGame(seed, managerTeamId)
    const fixture = season.fixtures.find(
      (candidate) => candidate.awayTeamId === managerTeamId,
    )!
    // The stored Result for a Manager away Fixture is the Manager's perspective.
    const played = withSummary(season, fixture.id, summaryFor(fixture, 120, 180, 'loss'))
    const table = getLeagueTable(played)

    expect(rowFor(table, managerTeamId).points).toBe(3)
    expect(rowFor(table, fixture.homeTeamId).points).toBe(0)
  })

  it('reflects only completed Matches once a week has been played', () => {
    const season = createGame(seed, managerTeamId)
    const fixture = getCurrentFixture(season)!
    const xi = getManagerTeam(season).squad.slice(0, 11).map((player) => player.id)
    const submitted = submitDecisions(season, fixture.id, {
      playingXi: xi,
      tactics: {
        battingOrder: [...xi],
        bowlingAttack: { openers: [xi[0], xi[1]], rotation: [xi[2], xi[3], xi[4]] },
        aggression: 'balanced',
      },
      training: 'batting',
    })
    const next = advanceWeek(submitted)
    const table = getLeagueTable(next)

    expect(getLeagueTable(season).every((row) => row.played === 0)).toBe(true)
    expect(table.every((row) => row.played === 1)).toBe(true)
    const points = table.reduce((total, row) => total + row.points, 0)
    expect(points).toBeGreaterThanOrEqual(8)
    expect(points).toBeLessThanOrEqual(12)
  })
})
