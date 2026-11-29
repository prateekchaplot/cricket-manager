import type { Fixture, MatchSummary, Season } from '../domain/types'

interface Props {
  season: Season
  fixture: Fixture
  summary: MatchSummary
  onDismiss?: () => void
}

const RESULT_LABEL: Record<MatchSummary['result'], string> = {
  win: 'Won',
  loss: 'Lost',
  tie: 'Tied',
  'no result': 'No result',
}

function formatOvers(ballsFaced: number): string {
  return `${Math.floor(ballsFaced / 6)}.${ballsFaced % 6}`
}

export function PostMatchSummary({ season, fixture, summary, onDismiss }: Props) {
  const teamName = (teamId: string) =>
    season.teams.find((team) => team.id === teamId)?.name ?? teamId
  const teamShortName = (teamId: string) =>
    season.teams.find((team) => team.id === teamId)?.shortName ?? teamId

  return (
    <section className="panel summary">
      <div className="summary-heading">
        <div>
          <h2>Match summary · Week {fixture.week}</h2>
          <p className="muted">
            {teamName(fixture.homeTeamId)} vs {teamName(fixture.awayTeamId)}
          </p>
        </div>
        {onDismiss && (
          <button type="button" className="secondary" onClick={onDismiss}>
            Dismiss
          </button>
        )}
      </div>

      <p className={`result ${summary.result}`}>
        <strong>
          {RESULT_LABEL[summary.result]} {summary.resultNote}
        </strong>
      </p>

      <h3>Innings</h3>
      <table>
        <thead>
          <tr>
            <th>Team</th>
            <th>Runs</th>
            <th>Wickets</th>
            <th>Overs</th>
          </tr>
        </thead>
        <tbody>
          {summary.innings.map((innings, index) => (
            <tr key={`${innings.teamId}-${index}`}>
              <td>{teamName(innings.teamId)}</td>
              <td>{innings.runs}</td>
              <td>{innings.wickets}</td>
              <td>{formatOvers(innings.ballsFaced)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <h3>Top performers</h3>
      <ul className="performers">
        {summary.topPerformers.map((performer, index) => (
          <li key={`${performer.playerId}-${index}`}>
            <strong>{performer.name}</strong> · {teamShortName(performer.teamId)} ·{' '}
            {performer.role} · {performer.kind} · {performer.stat}
          </li>
        ))}
      </ul>

      <h3>Key moments</h3>
      <ol className="moments">
        {summary.keyMoments.map((moment, index) => (
          <li key={`${moment.description}-${index}`}>
            {moment.description}
            {moment.over !== undefined && <span className="muted"> · Over {moment.over}</span>}
          </li>
        ))}
      </ol>
    </section>
  )
}
