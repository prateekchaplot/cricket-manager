import { describe, expect, it } from 'vitest'
import type { Decisions, Season, TrainingFocus } from '../domain/types'
import {
  advanceWeek,
  createGame,
  getCurrentFixture,
  getManagerTeam,
  listTeams,
  submitDecisions,
} from './game'

const seed = 'development-season'
const managerTeamId = listTeams()[0].id

function decisionsFor(season: Season, training: TrainingFocus): Decisions {
  const xi = getManagerTeam(season).squad.slice(0, 11).map((player) => player.id)
  return {
    playingXi: xi,
    tactics: {
      battingOrder: [...xi],
      bowlingAttack: { openers: [xi[0], xi[1]], rotation: [xi[2], xi[3], xi[4]] },
      aggression: 'balanced',
    },
    training,
  }
}

function playWeek(season: Season, training: TrainingFocus = 'batting'): Season {
  const fixture = getCurrentFixture(season)!
  return advanceWeek(submitDecisions(season, fixture.id, decisionsFor(season, training)))
}

function playWeeks(season: Season, weeks: number, training: TrainingFocus): Season {
  let current = season
  for (let week = 0; week < weeks; week += 1) {
    current = playWeek(current, training)
  }
  return current
}

function sum(values: number[]): number {
  return values.reduce((total, value) => total + value, 0)
}

function withManagerSquad(
  season: Season,
  change: (player: Season['teams'][number]['squad'][number]) => Season['teams'][number]['squad'][number],
): Season {
  return {
    ...season,
    teams: season.teams.map((team) =>
      team.id === managerTeamId
        ? { ...team, squad: team.squad.map(change) }
        : team,
    ),
  }
}

describe('weekly player development', () => {
  it('a week of Batting training raises the Batting of every Player in the Squad', () => {
    const prepared = withManagerSquad(createGame(seed, managerTeamId), (player) => ({
      ...player,
      age: 20,
      attributes: { ...player.attributes, potential: 100 },
    }))
    const before = getManagerTeam(prepared).squad.map((player) => player.attributes.batting)

    const after = getManagerTeam(playWeek(prepared, 'batting')).squad

    after.forEach((player, index) => {
      expect(player.attributes.batting).toBeGreaterThan(before[index])
    })
  })

  it('never raises a trained Attribute above the Player\'s Potential', () => {
    const prepared = withManagerSquad(createGame(seed, managerTeamId), (player) => ({
      ...player,
      age: 20,
      attributes: { ...player.attributes, potential: player.attributes.batting },
    }))

    const developed = playWeeks(prepared, 4, 'batting')

    for (const player of getManagerTeam(developed).squad) {
      expect(player.attributes.batting).toBeLessThanOrEqual(player.attributes.potential)
    }
  })

  it('gives younger Players more growth than older Players from the same decisions', () => {
    const created = createGame(seed, managerTeamId)
    const battingGain = (age: number) => {
      const prepared = withManagerSquad(created, (player) => ({
        ...player,
        age,
        attributes: { ...player.attributes, potential: 100 },
      }))
      const before = sum(getManagerTeam(prepared).squad.map((player) => player.attributes.batting))
      const after = sum(
        getManagerTeam(playWeeks(prepared, 4, 'batting')).squad.map(
          (player) => player.attributes.batting,
        ),
      )
      return after - before
    }

    expect(battingGain(20)).toBeGreaterThan(battingGain(34))
  })

  it('raises the Form of Players who contribute to a Match, but not of those who sit out', () => {
    const created = createGame(seed, managerTeamId)
    const contributorId = getManagerTeam(created).squad[0].id
    const spectatorId = getManagerTeam(created).squad[11].id
    const prepared = withManagerSquad(created, (player) => ({
      ...player,
      age: 20,
      attributes: {
        ...player.attributes,
        potential: 100,
        form: 50,
        batting: player.id === contributorId ? 100 : player.attributes.batting,
      },
    }))

    const developed = getManagerTeam(playWeek(prepared, 'batting')).squad
    const contributor = developed.find((player) => player.id === contributorId)!
    const spectator = developed.find((player) => player.id === spectatorId)!

    expect(contributor.attributes.form).toBeGreaterThan(50)
    expect(spectator.attributes.form).toBe(50)
  })

  it('Fitness falls for Players who play a Match and stays put for those who do not', () => {
    const prepared = withManagerSquad(createGame(seed, managerTeamId), (player) => ({
      ...player,
      age: 20,
      attributes: { ...player.attributes, potential: 100, fitness: 80 },
    }))

    const developed = getManagerTeam(playWeek(prepared, 'batting')).squad

    expect(developed.slice(0, 11).every((player) => player.attributes.fitness < 80)).toBe(true)
    expect(developed.slice(11).every((player) => player.attributes.fitness === 80)).toBe(true)
  })

  it('Fitness training restores Fitness even for older Players who played', () => {
    const prepared = withManagerSquad(createGame(seed, managerTeamId), (player) => ({
      ...player,
      age: 34,
      attributes: { ...player.attributes, potential: 55, fitness: 60 },
    }))

    const developed = getManagerTeam(playWeek(prepared, 'fitness')).squad

    expect(developed.every((player) => player.attributes.fitness > 60)).toBe(true)
  })

  it('produces identical Squad development from the same seed and decisions', () => {
    const first = playWeek(createGame(seed, managerTeamId), 'batting')
    const replay = playWeek(createGame(seed, managerTeamId), 'batting')

    expect(first.teams).toEqual(replay.teams)
  })

  it('keeps every Attribute an integer between 1 and 100 across the Season', () => {
    const developed = playWeeks(createGame(seed, managerTeamId), 6, 'fitness')

    for (const team of developed.teams) {
      for (const player of team.squad) {
        for (const value of Object.values(player.attributes)) {
          expect(Number.isInteger(value)).toBe(true)
          expect(value).toBeGreaterThanOrEqual(1)
          expect(value).toBeLessThanOrEqual(100)
        }
      }
    }
  })

  it('produces no injury status or injury events during the Season', () => {
    const developed = playWeeks(createGame(seed, managerTeamId), 14, 'batting')

    expect(JSON.stringify(developed).toLowerCase()).not.toContain('injur')
  })
})
