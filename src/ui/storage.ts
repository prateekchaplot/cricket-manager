import { ATTRIBUTES } from '../domain/types'
import type { Season } from '../domain/types'

const STORAGE_KEY = 'cricket-manager:season:v1'

interface StorageLike {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
  removeItem(key: string): void
}

function getStorage(): StorageLike | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage
  } catch {
    return null
  }
}

export function saveGame(season: Season): void {
  getStorage()?.setItem(STORAGE_KEY, JSON.stringify(season))
}

export function loadGame(): Season | null {
  const raw = getStorage()?.getItem(STORAGE_KEY)
  if (!raw) {
    return null
  }

  try {
    const parsed: unknown = JSON.parse(raw)
    return isSeason(parsed) ? parsed : null
  } catch {
    return null
  }
}

export function clearGame(): void {
  getStorage()?.removeItem(STORAGE_KEY)
}

function isSeason(value: unknown): value is Season {
  if (!value || typeof value !== 'object') {
    return false
  }

  const season = value as Partial<Season>
  if (
    season.version !== 1 ||
    typeof season.seed !== 'string' ||
    typeof season.managerTeamId !== 'string' ||
    typeof season.currentWeek !== 'number' ||
    !Array.isArray(season.teams) ||
    season.teams.length === 0 ||
    !Array.isArray(season.fixtures)
  ) {
    return false
  }

  const teamIds = new Set<string>()
  let managerTeams = 0
  for (const team of season.teams) {
    if (
      !team ||
      typeof team.id !== 'string' ||
      typeof team.name !== 'string' ||
      typeof team.controlledBy !== 'string' ||
      !Array.isArray(team.squad)
    ) {
      return false
    }

    teamIds.add(team.id)
    if (team.controlledBy === 'manager') {
      managerTeams += 1
    }

    for (const player of team.squad) {
      if (
        !player ||
        typeof player.id !== 'string' ||
        typeof player.name !== 'string' ||
        typeof player.age !== 'number' ||
        !player.attributes ||
        !ATTRIBUTES.every(
          (attribute) => typeof player.attributes[attribute] === 'number',
        )
      ) {
        return false
      }
    }
  }

  if (managerTeams !== 1 || !teamIds.has(season.managerTeamId)) {
    return false
  }

  return season.fixtures.every(
    (fixture) =>
      !!fixture &&
      typeof fixture.id === 'string' &&
      typeof fixture.week === 'number' &&
      teamIds.has(fixture.homeTeamId) &&
      teamIds.has(fixture.awayTeamId),
  )
}
