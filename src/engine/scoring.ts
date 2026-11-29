import type { Player } from '../domain/types'

/** Attribute-based scores used by AI selection and by the Simulation. */
export function battingScore(player: Player): number {
  return (
    player.attributes.batting * 0.7 +
    player.attributes.form * 0.2 +
    player.attributes.fitness * 0.1
  )
}

export function bowlingScore(player: Player): number {
  return (
    player.attributes.bowling * 0.75 +
    player.attributes.form * 0.15 +
    player.attributes.fitness * 0.1
  )
}

function descending(score: (player: Player) => number) {
  return (left: Player, right: Player): number =>
    score(right) - score(left) || left.id.localeCompare(right.id)
}

export const byBattingScore = descending(battingScore)
export const byBowlingScore = descending(bowlingScore)
export const byFielding = descending((player) => player.attributes.fielding)
