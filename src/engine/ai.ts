import type { Decisions, Player, Season, Tactics } from '../domain/types'
import { validateDecisionsForTeam } from './decisions'
import { byBattingScore, byBowlingScore, byFielding } from './scoring'

/**
 * AI Teams pick a Playing XI by Role and Attributes, then use fixed balanced
 * Tactics. The result goes through the same validation as a Manager's decisions.
 */
export function chooseAiDecisions(season: Season, teamId: string): Decisions {
  const team = season.teams.find((candidate) => candidate.id === teamId)
  if (!team) {
    throw new Error(`Unknown Team: ${teamId}`)
  }

  const byBatting = [...team.squad].sort(byBattingScore)
  const byBowling = [...team.squad].sort(byBowlingScore)
  const byFieldingScore = [...team.squad].sort(byFielding)

  const chosen: Player[] = []
  const addPlayers = (players: Player[]) => {
    for (const player of players) {
      if (chosen.length < 11 && !chosen.some((current) => current.id === player.id)) {
        chosen.push(player)
      }
    }
  }
  addPlayers(byBatting.filter((player) => player.role === 'batter').slice(0, 5))
  addPlayers(byBowling.filter((player) => player.role === 'bowler').slice(0, 4))
  addPlayers(
    team.squad
      .filter((player) => player.role === 'all-rounder')
      .sort(
        (left, right) =>
          right.attributes.batting +
            right.attributes.bowling -
            (left.attributes.batting + left.attributes.bowling) ||
          left.id.localeCompare(right.id),
      )
      .slice(0, 1),
  )
  addPlayers(byFieldingScore.filter((player) => player.role === 'wicketkeeper').slice(0, 1))
  addPlayers(byBatting)
  addPlayers(byBowling)

  const bowlersByAttribute = [...chosen].sort(byBowlingScore)
  const tactics: Tactics = {
    battingOrder: [...chosen].sort(byBattingScore).map((player) => player.id),
    bowlingAttack: {
      openers: bowlersByAttribute.slice(0, 2).map((player) => player.id),
      rotation: bowlersByAttribute.slice(2, 7).map((player) => player.id),
    },
    aggression: 'balanced',
  }
  const decisions: Decisions = {
    playingXi: chosen.map((player) => player.id),
    tactics,
    training: 'batting',
  }

  validateDecisionsForTeam(season, teamId, decisions)
  return decisions
}
