import teamsJson from '../data/teams.json'
import playersJson from '../data/players.json'
import { ATTRIBUTES } from '../domain/types'
import type {
  Attribute,
  Fixture,
  Player,
  Role,
  Squad,
  TeamData,
} from '../domain/types'
import { shuffle } from './rng'
import type { Rng } from './rng'

interface NamePool {
  firstNames: string[]
  lastNames: string[]
}

interface PlayerData {
  age: { min: number; max: number }
  roleDistribution: Role[]
  roleProfiles: Record<Role, Record<Attribute, [number, number]>>
  regions: Record<string, NamePool>
}

const TEAM_DATA = teamsJson as TeamData[]
const PLAYER_DATA = playersJson as unknown as PlayerData

export function listTeams(): TeamData[] {
  return TEAM_DATA.map((team) => ({ ...team }))
}

export function generateSquad(teamId: string, region: string, rng: Rng): Squad {
  const namePool = PLAYER_DATA.regions[region]
  if (!namePool) {
    throw new Error(`No player names defined for region: ${region}`)
  }

  const usedNames = new Set<string>()
  return PLAYER_DATA.roleDistribution.map((role, index): Player => {
    const profile = PLAYER_DATA.roleProfiles[role]
    const attributes = {} as Record<Attribute, number>
    for (const attribute of ATTRIBUTES) {
      const [min, max] = profile[attribute]
      attributes[attribute] = rng.int(min, max)
    }

    return {
      id: `${teamId}-player-${index + 1}`,
      name: pickUniqueName(namePool, rng, usedNames),
      role,
      age: rng.int(PLAYER_DATA.age.min, PLAYER_DATA.age.max),
      attributes,
    }
  })
}

function pickUniqueName(pool: NamePool, rng: Rng, used: Set<string>): string {
  for (let attempt = 0; attempt < 50; attempt += 1) {
    const name = `${rng.pick(pool.firstNames)} ${rng.pick(pool.lastNames)}`
    if (!used.has(name)) {
      used.add(name)
      return name
    }
  }

  for (const first of pool.firstNames) {
    for (const last of pool.lastNames) {
      const name = `${first} ${last}`
      if (!used.has(name)) {
        used.add(name)
        return name
      }
    }
  }

  throw new Error('Player name pool exhausted')
}

export function generateFixtures(teamIds: readonly string[], rng: Rng): Fixture[] {
  const order = shuffle(teamIds, rng)
  const firstLeg = buildRounds(order).flat()
  const secondLeg = firstLeg.map(([home, away]): [string, string] => [away, home])
  const matchesPerWeek = order.length / 2

  return [...firstLeg, ...secondLeg].map(([homeTeamId, awayTeamId], index) => ({
    id: `fixture-${index + 1}`,
    week: Math.floor(index / matchesPerWeek) + 1,
    homeTeamId,
    awayTeamId,
  }))
}

function buildRounds(teamIds: readonly string[]): Array<Array<[string, string]>> {
  const rotating = [...teamIds]
  const rounds: Array<Array<[string, string]>> = []

  for (let round = 0; round < rotating.length - 1; round += 1) {
    const pairs: Array<[string, string]> = []
    for (let index = 0; index < rotating.length / 2; index += 1) {
      pairs.push([rotating[index], rotating[rotating.length - 1 - index]])
    }
    rounds.push(pairs)

    const last = rotating.pop()
    if (last !== undefined) {
      rotating.splice(1, 0, last)
    }
  }

  return rounds
}
