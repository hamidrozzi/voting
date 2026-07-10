import React, { useState } from "react";

export default function VotingPage({
  account,
  candidates,
  voterStatus,
  electionState,
  timeRemaining,
  onVote,
  txStatus,
}) {
  const [selectedId, setSelectedId] = useState(null);

  if (!account) {
    return (
      <div className="panel">
        <h2>Cast Your Vote</h2>
        <p>Connect your MetaMask wallet first to check your voter status.</p>
      </div>
    );
  }

  if (!voterStatus) {
    return (
      <div className="panel">
        <h2>Cast Your Vote</h2>
        <p>Loading your voter status...</p>
      </div>
    );
  }

  if (!voterStatus.isRegistered) {
    return (
      <div className="panel">
        <h2>Cast Your Vote</h2>
        <p className="alert alert-warn">
          Your wallet address is not registered as a voter. Please contact the Election
          Commission to be added to the voter roll.
        </p>
      </div>
    );
  }

  if (voterStatus.hasVoted) {
    const votedCandidate = candidates.find((c) => c.id === voterStatus.votedCandidateId);
    return (
      <div className="panel">
        <h2>Cast Your Vote</h2>
        <p className="alert alert-success">
          You already voted for <strong>{votedCandidate ? votedCandidate.name : `candidate #${voterStatus.votedCandidateId}`}</strong>.
          Thank you for participating &mdash; your vote is permanently recorded on-chain.
        </p>
      </div>
    );
  }

  if (electionState === 0) {
    return (
      <div className="panel">
        <h2>Cast Your Vote</h2>
        <p className="alert alert-warn">The election has not started yet. Please check back soon.</p>
      </div>
    );
  }

  if (electionState === 2) {
    return (
      <div className="panel">
        <h2>Cast Your Vote</h2>
        <p className="alert alert-warn">Voting has closed. See the Results tab for the final tally.</p>
      </div>
    );
  }

  return (
    <div className="panel">
      <h2>Cast Your Vote</h2>
      {timeRemaining !== null && (
        <p className="countdown">Time remaining: <strong>{timeRemaining}</strong></p>
      )}
      <p>Select one candidate below. This action cannot be undone.</p>

      <div className="candidate-grid">
        {candidates.map((c) => (
          <label
            key={c.id}
            className={selectedId === c.id ? "candidate-select-card selected" : "candidate-select-card"}
          >
            <input
              type="radio"
              name="candidate"
              value={c.id}
              checked={selectedId === c.id}
              onChange={() => setSelectedId(c.id)}
            />
            <div>
              <h3>{c.name}</h3>
              <p>{c.manifesto}</p>
            </div>
          </label>
        ))}
      </div>

      <button
        className="btn btn-primary btn-lg"
        disabled={!selectedId || txStatus === "pending"}
        onClick={() => onVote(selectedId)}
      >
        {txStatus === "pending" ? "Submitting to blockchain..." : "Submit Vote"}
      </button>

      {txStatus === "error" && <p className="alert alert-error">Transaction failed. Please try again.</p>}
    </div>
  );
}
