import { describe, expect, it } from 'vitest'
import { TRAINING_FOCUSES } from '../domain/types'
import type { Decisions, Season } from '../domain/types'
import {
  createGame,
  getCurrentFixture,
  getDecisions,
  getManagerTeam,
  listTeams,
  submitDecisions,
} from './game'

const seed = 'decisions-season'
const managerTeamId = listTeams()[0].id

function newSeason(): Season {
  return createGame(seed, managerTeamId)
}

function playingEleven(season: Season): string[] {
  return getManagerTeam(season).squad.slice(0, 11).map((player) => player.id)
}

function validDecisions(season: Season): Decisions {
  const xi = playingEleven(season)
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

describe('weekly manager decisions', () => {
  it('stores a valid set of decisions against the current Fixture', () => {
    const season = newSeason()
    const fixture = getCurrentFixture(season)!
    const decisions = validDecisions(season)

    const next = submitDecisions(season, fixture.id, decisions)

    expect(getDecisions(next, fixture.id)).toEqual(decisions)
  })

  it('rejects a Playing XI with fewer than eleven Players', () => {
    const season = newSeason()
    const fixture = getCurrentFixture(season)!
    const decisions = validDecisions(season)
    decisions.playingXi = decisions.playingXi.slice(0, 10)

    expect(() => submitDecisions(season, fixture.id, decisions)).toThrow(
      /exactly eleven Players/,
    )
  })

  it('rejects a Playing XI with more than eleven Players', () => {
    const season = newSeason()
    const fixture = getCurrentFixture(season)!
    const decisions = validDecisions(season)
    decisions.playingXi = [...decisions.playingXi, 'extra-player']

    expect(() => submitDecisions(season, fixture.id, decisions)).toThrow(
      /exactly eleven Players/,
    )
  })

  it('rejects a duplicate Player in the Playing XI by name', () => {
    const season = newSeason()
    const fixture = getCurrentFixture(season)!
    const decisions = validDecisions(season)
    const duplicate = decisions.playingXi[0]
    decisions.playingXi = [...decisions.playingXi.slice(0, 10), duplicate]

    expect(() => submitDecisions(season, fixture.id, decisions)).toThrow(duplicate)
    expect(() => submitDecisions(season, fixture.id, decisions)).toThrow(
      getManagerTeam(season).squad[0].name,
    )
    expect(() => submitDecisions(season, fixture.id, decisions)).toThrow(/duplicate/i)
  })

  it('rejects a Player outside the Manager Squad by name', () => {
    const season = newSeason()
    const fixture = getCurrentFixture(season)!
    const decisions = validDecisions(season)
    decisions.playingXi = [...decisions.playingXi.slice(0, 10), 'not-in-squad']

    expect(() => submitDecisions(season, fixture.id, decisions)).toThrow('not-in-squad')
    expect(() => submitDecisions(season, fixture.id, decisions)).toThrow(
      /not in the Manager's Squad/,
    )
  })

  it('stores batting order, bowling attack and an aggression level against the Fixture', () => {
    const season = newSeason()
    const fixture = getCurrentFixture(season)!
    const xi = playingEleven(season)
    const decisions = validDecisions(season)
    decisions.tactics = {
      battingOrder: [xi[10], ...xi.slice(0, 10)],
      bowlingAttack: { openers: [xi[1], xi[2]], rotation: [xi[3], xi[4]] },
      aggression: 'aggressive',
    }

    const next = submitDecisions(season, fixture.id, decisions)

    expect(getDecisions(next, fixture.id)).toEqual(decisions)
  })

  it('rejects an unsupported aggression level with a clear reason', () => {
    const season = newSeason()
    const fixture = getCurrentFixture(season)!
    const decisions = validDecisions(season)
    decisions.tactics.aggression = 'reckless' as Decisions['tactics']['aggression']

    expect(() => submitDecisions(season, fixture.id, decisions)).toThrow(
      /conservative, balanced or aggressive/,
    )
  })

  it('rejects a batting order that is not the Playing XI with a clear reason', () => {
    const season = newSeason()
    const fixture = getCurrentFixture(season)!
    const decisions = validDecisions(season)
    decisions.tactics.battingOrder = ['not-in-xi', ...decisions.tactics.battingOrder.slice(1)]

    expect(() => submitDecisions(season, fixture.id, decisions)).toThrow(/batting order/i)
  })

  it('rejects a bowling attack that uses Players outside the Playing XI', () => {
    const season = newSeason()
    const fixture = getCurrentFixture(season)!
    const decisions = validDecisions(season)
    decisions.tactics.bowlingAttack.openers = ['not-in-xi', decisions.playingXi[1]]

    expect(() => submitDecisions(season, fixture.id, decisions)).toThrow(/bowling attack/i)
  })

  it('accepts each of the four Training focuses', () => {
    const season = newSeason()
    const fixture = getCurrentFixture(season)!

    for (const training of TRAINING_FOCUSES) {
      const decisions = validDecisions(season)
      decisions.training = training

      const next = submitDecisions(season, fixture.id, decisions)

      expect(getDecisions(next, fixture.id)?.training).toBe(training)
    }
  })

  it('rejects an unsupported Training focus with a clear reason', () => {
    const season = newSeason()
    const fixture = getCurrentFixture(season)!
    const decisions = validDecisions(season)
    decisions.training = 'leadership' as Decisions['training']

    expect(() => submitDecisions(season, fixture.id, decisions)).toThrow(
      /Batting, Bowling, Fielding or Fitness/,
    )
  })

  it('reads back saved decisions and replaces them when revised', () => {
    const season = newSeason()
    const fixture = getCurrentFixture(season)!
    const original = validDecisions(season)
    const revised = validDecisions(season)
    revised.tactics.aggression = 'conservative'
    revised.tactics.battingOrder = [...revised.tactics.battingOrder].reverse()
    revised.training = 'fitness'

    const afterFirst = submitDecisions(season, fixture.id, original)
    const afterRevision = submitDecisions(afterFirst, fixture.id, revised)

    expect(getDecisions(afterFirst, fixture.id)).toEqual(original)
    expect(getDecisions(afterRevision, fixture.id)).toEqual(revised)
    expect(getDecisions(season, fixture.id)).toBeUndefined()
  })

  it('leaves the Squad untouched when decisions are submitted', () => {
    const season = newSeason()
    const fixture = getCurrentFixture(season)!
    const squadBefore = structuredClone(getManagerTeam(season).squad)

    const next = submitDecisions(season, fixture.id, validDecisions(season))

    expect(getManagerTeam(next).squad).toEqual(squadBefore)
    expect(getManagerTeam(season).squad).toEqual(squadBefore)
  })

  it('stores decisions only against the targeted Fixture', () => {
    const season = newSeason()
    const fixture = getCurrentFixture(season)!
    const otherFixture = season.fixtures.find(
      (candidate) =>
        candidate.id !== fixture.id &&
        (candidate.homeTeamId === managerTeamId || candidate.awayTeamId === managerTeamId),
    )!

    const next = submitDecisions(season, fixture.id, validDecisions(season))

    expect(getDecisions(next, otherFixture.id)).toBeUndefined()
  })

  it('rejects decisions for an unknown Fixture', () => {
    const season = newSeason()

    expect(() =>
      submitDecisions(season, 'not-a-fixture', validDecisions(season)),
    ).toThrow(/Fixture/)
  })

  it('rejects decisions for a Fixture that does not involve the Manager Team', () => {
    const season = newSeason()
    const otherFixture = season.fixtures.find(
      (fixture) =>
        fixture.homeTeamId !== managerTeamId && fixture.awayTeamId !== managerTeamId,
    )!

    expect(() =>
      submitDecisions(season, otherFixture.id, validDecisions(season)),
    ).toThrow(/Manager/)
  })
})
