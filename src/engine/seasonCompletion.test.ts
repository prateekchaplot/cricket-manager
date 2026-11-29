import { describe, expect, it } from 'vitest'
import type { Decisions, Season } from '../domain/types'
import {
  advanceWeek,
  createGame,
  getCurrentFixture,
  getChampion,
  getLeagueTable,
  getManagerFixtures,
  getManagerSeasonSummary,
  getManagerTeam,
  isSeasonComplete,
  listTeams,
  submitDecisions,
} from './game'

const seed = 'season-completion'
const managerTeamId = listTeams()[0].id

export function validDecisions(season: Season): Decisions {
  const xi = getManagerTeam(season).squad.slice(0, 11).map((player) => player.id)
  return {
    playingXi: xi,
    tactics: {
      battingOrder: [...xi],
      bowlingAttack: { openers: [xi[0], xi[1]], rotation: [xi[2], xi[3], xi[4]] },
      aggression: 'balanced',
    },
    training: 'batting',
  }
}

export function playWeeks(season: Season, weeks: number): Season {
  let current = season
  for (let week = 0; week < weeks; week += 1) {
    const fixture = getCurrentFixture(current)
    if (!fixture) break
    current = advanceWeek(submitDecisions(current, fixture.id, validDecisions(current)))
  }
  return current
}

describe('season completion', () => {
  it('completes only when every Team has played all fourteen Fixtures', () => {
    const season = createGame(seed, managerTeamId)

    expect(isSeasonComplete(season)).toBe(false)
    expect(isSeasonComplete(playWeeks(season, 13))).toBe(false)

    const completed = playWeeks(season, 14)
    expect(isSeasonComplete(completed)).toBe(true)
    for (const team of completed.teams) {
      const teamFixtures = completed.fixtures.filter(
        (fixture) =>
          fixture.homeTeamId === team.id || fixture.awayTeamId === team.id,
      )
      expect(teamFixtures).toHaveLength(14)
      expect(teamFixtures.every((fixture) => fixture.summary !== undefined)).toBe(true)
    }
  })

  it('names the Team ranked first in the final League Table as Champion only once complete', () => {
    const season = createGame(seed, managerTeamId)
    expect(getChampion(season)).toBeUndefined()

    const completed = playWeeks(season, 14)
    const table = getLeagueTable(completed)
    const champion = getChampion(completed)

    expect(champion).toBeDefined()
    expect(champion?.teamId).toBe(table[0].teamId)
    expect(champion?.teamName).toBe(table[0].teamName)
    expect(champion?.points).toBe(table[0].points)
    expect(champion?.netRunRate).toBe(table[0].netRunRate)
  })

  it('summarises the Manager Team from its final League Table position', () => {
    const season = createGame(seed, managerTeamId)
    expect(getManagerSeasonSummary(season)).toBeUndefined()

    const completed = playWeeks(season, 14)
    const table = getLeagueTable(completed)
    const index = table.findIndex((row) => row.teamId === managerTeamId)
    const row = table[index]
    const summary = getManagerSeasonSummary(completed)

    expect(summary).toBeDefined()
    expect(summary?.teamId).toBe(managerTeamId)
    expect(summary?.teamName).toBe(row.teamName)
    expect(summary?.rank).toBe(index + 1)
    expect(summary?.rank).toBeGreaterThanOrEqual(1)
    expect(summary?.rank).toBeLessThanOrEqual(8)
    expect(summary?.played).toBe(14)
    expect(summary?.won).toBe(row.won)
    expect(summary?.tied).toBe(row.tied)
    expect(summary?.lost).toBe(row.lost)
    expect(summary?.noResults).toBe(row.noResults)
    expect(summary?.points).toBe(row.points)
    expect(summary?.netRunRate).toBe(row.netRunRate)
    expect(summary?.champion).toBe(getChampion(completed)?.teamId === managerTeamId)
  })

  it('cannot advance a completed Season, even with a stale week counter', () => {
    const completed = playWeeks(createGame(seed, managerTeamId), 14)
    const staleWeek = { ...completed, currentWeek: 1 }

    expect(advanceWeek(staleWeek)).toEqual(staleWeek)
  })

  it('does not accept changed decisions after the Season is complete', () => {
    const completed = playWeeks(createGame(seed, managerTeamId), 14)
    const changed = { ...validDecisions(completed), training: 'fielding' as const }

    expect(
      submitDecisions(completed, getManagerFixtures(completed)[0].id, changed),
    ).toEqual(completed)
  })
})
