import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Decisions } from '../domain/types'
import {
  advanceWeek,
  createGame,
  getChampion,
  getCurrentFixture,
  getManagerTeam,
  isSeasonComplete,
  listTeams,
  submitDecisions,
} from '../engine/game'
import { playWeeks } from '../engine/seasonCompletion.test'
import { clearGame, loadGame, saveGame } from './storage'

const STORAGE_KEY = 'cricket-manager:season:v1'

function memoryStorage() {
  const values = new Map<string, string>()
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => {
      values.set(key, value)
    },
    removeItem: (key: string) => {
      values.delete(key)
    },
  }
}

describe('Season storage', () => {
  beforeEach(() => {
    vi.stubGlobal('localStorage', memoryStorage())
  })

  it('restores a Season after a save', () => {
    const season = createGame('reload-seed', listTeams()[0].id)

    saveGame(season)

    expect(loadGame()).toEqual(season)
  })

  it('returns null when nothing is saved', () => {
    clearGame()

    expect(loadGame()).toBeNull()
  })

  it('ignores corrupt saved data', () => {
    localStorage.setItem(STORAGE_KEY, '{not json')

    expect(loadGame()).toBeNull()
  })

  it('ignores saved data with an unexpected shape', () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ version: 1, seed: 'x', teams: [], fixtures: [] }),
    )

    expect(loadGame()).toBeNull()
  })

  it('ignores saved data whose manager Team is missing', () => {
    const season = createGame('reload-seed', listTeams()[0].id)
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ ...season, managerTeamId: 'not-a-team' }),
    )

    expect(loadGame()).toBeNull()
  })

  it('restores saved decisions with the Season', () => {
    const season = createGame('decisions-reload-seed', listTeams()[0].id)
    const fixture = getCurrentFixture(season)!
    const xi = getManagerTeam(season).squad.slice(0, 11).map((player) => player.id)
    const decisions: Decisions = {
      playingXi: xi,
      tactics: {
        battingOrder: [...xi],
        bowlingAttack: { openers: [xi[0], xi[1]], rotation: [xi[2], xi[3]] },
        aggression: 'aggressive',
      },
      training: 'fielding',
    }
    const updated = submitDecisions(season, fixture.id, decisions)

    saveGame(updated)

    expect(loadGame()).toEqual(updated)
  })

  it('ignores saved data with malformed decisions', () => {
    const season = createGame('decisions-reload-seed', listTeams()[0].id)
    const fixture = getCurrentFixture(season)!
    const withDecisions = {
      ...season,
      fixtures: season.fixtures.map((candidate) =>
        candidate.id === fixture.id
          ? { ...candidate, decisions: { training: 'leadership' } }
          : candidate,
      ),
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(withDecisions))

    expect(loadGame()).toBeNull()
  })

  it('restores played Match summaries with the Season', () => {
    const season = createGame('sim-reload-seed', listTeams()[0].id)
    const fixture = getCurrentFixture(season)!
    const xi = getManagerTeam(season).squad.slice(0, 11).map((player) => player.id)
    const decisions: Decisions = {
      playingXi: xi,
      tactics: {
        battingOrder: [...xi],
        bowlingAttack: { openers: [xi[0], xi[1]], rotation: [xi[2], xi[3]] },
        aggression: 'balanced',
      },
      training: 'batting',
    }
    const played = advanceWeek(submitDecisions(season, fixture.id, decisions))

    saveGame(played)

    expect(loadGame()).toEqual(played)
  })

  it('ignores saved data with a malformed Match summary', () => {
    const season = createGame('sim-reload-seed', listTeams()[0].id)
    const fixture = getCurrentFixture(season)!
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        ...season,
        fixtures: season.fixtures.map((candidate) =>
          candidate.id === fixture.id ? { ...candidate, summary: { result: 'win' } } : candidate,
        ),
      }),
    )

    expect(loadGame()).toBeNull()
  })

  it('restores a completed Season unchanged and keeps it terminal', () => {
    const season = playWeeks(
      createGame('completed-reload-seed', listTeams()[0].id),
      14,
    )

    saveGame(season)
    const loaded = loadGame()

    expect(loaded).toEqual(season)
    expect(loaded && isSeasonComplete(loaded)).toBe(true)
    expect(loaded && getChampion(loaded)?.teamId).toBe(getChampion(season)?.teamId)
    expect(loaded && advanceWeek(loaded)).toEqual(loaded)
  })
})
