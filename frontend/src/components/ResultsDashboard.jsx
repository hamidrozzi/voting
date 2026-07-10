import React from "react";

export default function ResultsDashboard({ results, totalVotes, electionState, timeRemaining }) {
  const stateLabels = ["Not Started", "Ongoing", "Ended"];
  const maxVotes = Math.max(1, ...results.map((r) => r.voteCount));
  const sorted = [...results].sort((a, b) => b.voteCount - a.voteCount);

  return (
    <div className="panel">
      <div className="results-header">
        <h2>Election Results Dashboard</h2>
        <span className="status-pill">{stateLabels[electionState] ?? "-"}</span>
      </div>

      {electionState === 1 && timeRemaining !== null && (
        <p className="countdown">Live &mdash; time remaining: <strong>{timeRemaining}</strong></p>
      )}

      <div className="stat-row">
        <div className="stat-box">
          <span className="stat-value">{totalVotes}</span>
          <span className="stat-label">Total Votes Cast</span>
        </div>
        <div className="stat-box">
          <span className="stat-value">{results.length}</span>
          <span className="stat-label">Candidates</span>
        </div>
      </div>

      <div className="results-bars">
        {sorted.map((r) => (
          <div key={r.id} className="result-row">
            <div className="result-label">
              <span>{r.name}</span>
              <span>{r.voteCount} votes</span>
            </div>
            <div className="result-bar-bg">
              <div
                className="result-bar-fill"
                style={{ width: `${(r.voteCount / maxVotes) * 100}%` }}
              />
            </div>
          </div>
        ))}
      </div>

      <p className="results-note">
        This tally is read live from the smart contract's on-chain vote counts and updates
        automatically as new votes are confirmed &mdash; the same data anyone can verify on
        Etherscan.
      </p>
    </div>
  );
}
