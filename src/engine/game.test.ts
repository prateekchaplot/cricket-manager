import { describe, expect, it } from 'vitest'
import { ATTRIBUTES, ROLES } from '../domain/types'
import {
  createGame,
  getCurrentFixture,
  getManagerFixtures,
  getManagerTeam,
  listTeams,
} from './game'

const managerTeamId = listTeams()[0].id
const seed = 'season-2026'

describe('createGame', () => {
  it('generates identical Teams, Squads and Fixtures for the same seed', () => {
    expect(createGame(seed, managerTeamId)).toEqual(
      createGame(seed, managerTeamId),
    )
  })

  it('generates different output for a different seed', () => {
    expect(createGame('seed-a', managerTeamId)).not.toEqual(
      createGame('seed-b', managerTeamId),
    )
  })

  it('generates eight Teams with fifteen Players each', () => {
    const season = createGame(seed, managerTeamId)

    expect(season.teams).toHaveLength(8)
    for (const team of season.teams) {
      expect(team.squad).toHaveLength(15)
      const playerIds = team.squad.map((player) => player.id)
      const playerNames = team.squad.map((player) => player.name)
      expect(new Set(playerIds).size).toBe(15)
      expect(new Set(playerNames).size).toBe(15)
    }
  })

  it('describes each Player with a Role, an Age and six Attributes', () => {
    const season = createGame(seed, managerTeamId)

    for (const team of season.teams) {
      for (const player of team.squad) {
        expect(ROLES).toContain(player.role)
        expect(Number.isInteger(player.age)).toBe(true)
        expect(player.age).toBeGreaterThanOrEqual(18)
        expect(player.age).toBeLessThanOrEqual(35)

        expect(Object.keys(player.attributes).sort()).toEqual(
          [...ATTRIBUTES].sort(),
        )
        for (const attribute of ATTRIBUTES) {
          const value = player.attributes[attribute]
          expect(Number.isInteger(value)).toBe(true)
          expect(value).toBeGreaterThanOrEqual(1)
          expect(value).toBeLessThanOrEqual(100)
        }
      }
    }
  })

  it('gives every Team fourteen Fixtures, two against each other Team', () => {
    const season = createGame(seed, managerTeamId)

    expect(season.fixtures).toHaveLength(56)
    expect(new Set(season.fixtures.map((fixture) => fixture.id)).size).toBe(56)

    for (const team of season.teams) {
      const teamFixtures = season.fixtures.filter(
        (fixture) =>
          fixture.homeTeamId === team.id || fixture.awayTeamId === team.id,
      )
      expect(teamFixtures).toHaveLength(14)

      for (const other of season.teams.filter((candidate) => candidate.id !== team.id)) {
        const against = teamFixtures.filter(
          (fixture) =>
            fixture.homeTeamId === other.id || fixture.awayTeamId === other.id,
        )
        expect(against).toHaveLength(2)
        expect(against.filter((fixture) => fixture.homeTeamId === team.id)).toHaveLength(1)
        expect(against.filter((fixture) => fixture.awayTeamId === team.id)).toHaveLength(1)
      }
    }
  })

  it('organises Fixtures into fourteen weeks of four matches', () => {
    const season = createGame(seed, managerTeamId)

    for (let week = 1; week <= 14; week += 1) {
      expect(season.fixtures.filter((fixture) => fixture.week === week)).toHaveLength(4)
    }
    expect(season.currentWeek).toBe(1)
  })

  it('makes exactly one Team manager-controlled and seven AI-controlled', () => {
    const season = createGame(seed, managerTeamId)

    expect(season.teams.filter((team) => team.controlledBy === 'manager')).toHaveLength(1)
    expect(season.teams.filter((team) => team.controlledBy === 'ai')).toHaveLength(7)
    expect(getManagerTeam(season).id).toBe(managerTeamId)
  })

  it('rejects an unknown manager Team and an empty seed', () => {
    expect(() => createGame(seed, 'not-a-team')).toThrow('Unknown team')
    expect(() => createGame('   ', managerTeamId)).toThrow('A seed is required')
  })
})

describe('manager Fixture reads', () => {
  const season = createGame(seed, managerTeamId)

  it('returns the current week Fixture for the manager Team', () => {
    const current = getCurrentFixture(season)

    expect(current).toBeDefined()
    expect(current?.week).toBe(season.currentWeek)
    expect([current?.homeTeamId, current?.awayTeamId]).toContain(managerTeamId)
  })

  it('returns all fourteen manager Fixtures in week order', () => {
    const fixtures = getManagerFixtures(season)

    expect(fixtures).toHaveLength(14)
    expect(fixtures.map((fixture) => fixture.week)).toEqual(
      [...fixtures.map((fixture) => fixture.week)].sort((left, right) => left - right),
    )
    expect(
      fixtures.every(
        (fixture) =>
          fixture.homeTeamId === managerTeamId ||
          fixture.awayTeamId === managerTeamId,
      ),
    ).toBe(true)
  })
})
