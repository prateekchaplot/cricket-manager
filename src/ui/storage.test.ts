import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createGame, listTeams } from '../engine/game'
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
})
