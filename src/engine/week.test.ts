import { describe, expect, it } from 'vitest'
import type { Aggression, Decisions, Season } from '../domain/types'
import {
  advanceWeek,
  createGame,
  getCurrentFixture,
  getFixtureSummary,
  getManagerTeam,
  getTeamDecisions,
  listTeams,
  submitDecisions,
} from './game'

const seed = 'simulation-season'
const managerTeamId = listTeams()[0].id

function validDecisions(season: Season): Decisions {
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

describe('advanceWeek', () => {
  it('refuses to advance when the Manager has not submitted decisions', () => {
    const season = createGame(seed, managerTeamId)
    expect(getCurrentFixture(season)).toBeDefined()

    expect(() => advanceWeek(season)).toThrow(/decisions/i)
  })

  it('plays all four Fixtures of the week, including AI-vs-AI, and advances the week', () => {
    const season = createGame(seed, managerTeamId)
    const fixture = getCurrentFixture(season)!
    const submitted = submitDecisions(season, fixture.id, validDecisions(season))
    const weekOne = submitted.fixtures.filter((candidate) => candidate.week === 1)

    expect(weekOne).toHaveLength(4)

    const next = advanceWeek(submitted)

    expect(next.currentWeek).toBe(2)
    for (const played of next.fixtures.filter((candidate) => candidate.week === 1)) {
      expect(played.summary).toBeDefined()
      expect(played.summary?.innings).toHaveLength(2)
      expect(['win', 'loss', 'tie', 'no result']).toContain(played.summary?.result)
    }
    expect(
      next.fixtures.filter((candidate) => candidate.week === 2).every((candidate) => candidate.summary === undefined),
    ).toBe(true)
  })

  it('AI Teams field a valid Playing XI with balanced Tactics', () => {
    const season = createGame(seed, managerTeamId)
    const fixture = getCurrentFixture(season)!
    const submitted = submitDecisions(season, fixture.id, validDecisions(season))

    for (const played of submitted.fixtures.filter((candidate) => candidate.week === 1)) {
      for (const teamId of [played.homeTeamId, played.awayTeamId]) {
        if (teamId === managerTeamId) continue
        const decisions = getTeamDecisions(submitted, played.id, teamId)
        const team = submitted.teams.find((candidate) => candidate.id === teamId)!
        const squadIds = new Set(team.squad.map((player) => player.id))

        expect(decisions.playingXi).toHaveLength(11)
        expect(new Set(decisions.playingXi).size).toBe(11)
        expect(decisions.playingXi.every((id) => squadIds.has(id))).toBe(true)
        expect(decisions.tactics.aggression).toBe('balanced')
        expect([...decisions.tactics.battingOrder].sort()).toEqual([...decisions.playingXi].sort())
        expect(decisions.tactics.bowlingAttack.openers).toHaveLength(2)
      }
    }
  })

  it('exposes a Manager-perspective summary with no ball-by-ball Scorecard', () => {
    const season = createGame(seed, managerTeamId)
    const fixture = getCurrentFixture(season)!
    const submitted = submitDecisions(season, fixture.id, validDecisions(season))
    const next = advanceWeek(submitted)

    const summary = getFixtureSummary(next, fixture.id)!

    expect(['win', 'loss', 'tie', 'no result']).toContain(summary.result)
    expect(summary.innings).toHaveLength(2)
    expect(summary.innings.every((innings) => innings.ballsFaced <= 120)).toBe(true)
    expect(summary.topPerformers.length).toBeGreaterThanOrEqual(2)
    expect(new Set(summary.topPerformers.map((performer) => performer.teamId)).size).toBe(2)
    expect(summary.keyMoments.length).toBeGreaterThanOrEqual(3)
    expect(summary.keyMoments.length).toBeLessThanOrEqual(5)
    expect(Object.keys(summary).some((key) => key.toLowerCase().includes('scorecard'))).toBe(false)
    expect(JSON.stringify(summary)).not.toContain('batterId')

    const managerInnings = summary.innings.find((innings) => innings.teamId === managerTeamId)!
    const opponentInnings = summary.innings.find((innings) => innings.teamId !== managerTeamId)!
    const expected =
      managerInnings.runs > opponentInnings.runs
        ? 'win'
        : managerInnings.runs < opponentInnings.runs
          ? 'loss'
          : 'tie'
    expect(summary.result).toBe(expected)
  })

  it('replays a Match identically from the same seed and decisions', () => {
    const first = createGame(seed, managerTeamId)
    const second = createGame(seed, managerTeamId)
    const firstFixture = getCurrentFixture(first)!
    const secondFixture = getCurrentFixture(second)!
    const decisions = validDecisions(first)

    const playedFirst = advanceWeek(submitDecisions(first, firstFixture.id, decisions))
    const playedSecond = advanceWeek(submitDecisions(second, secondFixture.id, decisions))

    expect(getFixtureSummary(playedFirst, firstFixture.id)).toEqual(
      getFixtureSummary(playedSecond, secondFixture.id),
    )
  })

  it('produces higher totals from stronger Attributes and more aggressive Tactics', () => {
    const seeds = ['tactics-a', 'tactics-b', 'tactics-c', 'tactics-d', 'tactics-e', 'tactics-f']
    const managerRuns = (aggression: Aggression, boostBatting: boolean) =>
      seeds.map((candidateSeed) => {
        let season = createGame(candidateSeed, managerTeamId)
        if (boostBatting) {
          season = {
            ...season,
            teams: season.teams.map((team) =>
              team.id === managerTeamId
                ? {
                    ...team,
                    squad: team.squad.map((player) => ({
                      ...player,
                      attributes: { ...player.attributes, batting: 100 },
                    })),
                  }
                : team,
            ),
          }
        }
        const fixture = getCurrentFixture(season)!
        const decisions = validDecisions(season)
        decisions.tactics.aggression = aggression
        const next = advanceWeek(submitDecisions(season, fixture.id, decisions))
        const summary = getFixtureSummary(next, fixture.id)!
        return summary.innings.find((innings) => innings.teamId === managerTeamId)!.runs
      })
    const average = (values: number[]) =>
      values.reduce((total, value) => total + value, 0) / values.length

    expect(average(managerRuns('aggressive', false))).toBeGreaterThan(
      average(managerRuns('conservative', false)),
    )
    expect(average(managerRuns('balanced', true))).toBeGreaterThan(
      average(managerRuns('balanced', false)),
    )
  })

  it('uses the chosen batting order, not selection order, during the Simulation', () => {
    const seeds = ['order-a', 'order-b', 'order-c', 'order-d', 'order-e', 'order-f']
    const managerRuns = (strongestFirst: boolean) =>
      seeds.map((candidateSeed) => {
        const season = createGame(candidateSeed, managerTeamId)
        const fixture = getCurrentFixture(season)!
        const xi = [...getManagerTeam(season).squad]
          .sort(
            (left, right) =>
              right.attributes.batting - left.attributes.batting ||
              left.id.localeCompare(right.id),
          )
          .slice(0, 11)
          .map((player) => player.id)
        const decisions: Decisions = {
          playingXi: xi,
          tactics: {
            battingOrder: strongestFirst ? xi : [...xi].reverse(),
            bowlingAttack: { openers: [xi[0], xi[1]], rotation: [xi[2], xi[3], xi[4]] },
            aggression: 'balanced',
          },
          training: 'batting',
        }
        const next = advanceWeek(submitDecisions(season, fixture.id, decisions))
        const summary = getFixtureSummary(next, fixture.id)!
        return summary.innings.find((innings) => innings.teamId === managerTeamId)!.runs
      })
    const average = (values: number[]) =>
      values.reduce((total, value) => total + value, 0) / values.length

    expect(average(managerRuns(true))).toBeGreaterThan(average(managerRuns(false)))
  })
})
