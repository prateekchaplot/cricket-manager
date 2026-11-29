import { useState } from 'react'
import type { Season } from '../domain/types'
import { createGame } from '../engine/game'
import { NewGameScreen } from './NewGameScreen'
import { SeasonScreen } from './SeasonScreen'
import { clearGame, loadGame, saveGame } from './storage'

export function App() {
  const [season, setSeason] = useState<Season | null>(() => loadGame())

  const startGame = (seed: string, teamId: string) => {
    const created = createGame(seed, teamId)
    saveGame(created)
    setSeason(created)
  }

  const startNewGame = () => {
    clearGame()
    setSeason(null)
  }

  const changeSeason = (next: Season) => {
    saveGame(next)
    setSeason(next)
  }

  return season ? (
    <SeasonScreen
      season={season}
      onNewGame={startNewGame}
      onSeasonChange={changeSeason}
    />
  ) : (
    <NewGameScreen onStart={startGame} />
  )
}
