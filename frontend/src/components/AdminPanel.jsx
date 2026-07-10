import React, { useState } from "react";

export default function AdminPanel({
  electionState,
  candidateCount,
  registeredVoterCount,
  onRegisterCandidate,
  onRegisterVoter,
  onStartElection,
  onForceEndElection,
  onResetElection,
  busy,
}) {
  const [candidateName, setCandidateName] = useState("");
  const [manifesto, setManifesto] = useState("");
  const [voterAddress, setVoterAddress] = useState("");
  const [durationMinutes, setDurationMinutes] = useState(60 * 24 * 3); // default 3 days

  const canConfigure = electionState === 0;

  return (
    <div className="panel">
      <h2>Election Commission Admin Panel</h2>
      <p className="alert alert-info">
        Candidate and voter registration is only possible before the election starts.
      </p>

      <div className="admin-grid">
        <div className="admin-card">
          <h3>Register Candidate</h3>
          <input
            type="text"
            placeholder="Candidate name"
            value={candidateName}
            onChange={(e) => setCandidateName(e.target.value)}
            disabled={!canConfigure}
          />
          <textarea
            placeholder="Short manifesto (optional)"
            value={manifesto}
            onChange={(e) => setManifesto(e.target.value)}
            disabled={!canConfigure}
          />
          <button
            className="btn btn-primary"
            disabled={!canConfigure || !candidateName || busy}
            onClick={() => {
              onRegisterCandidate(candidateName, manifesto);
              setCandidateName("");
              setManifesto("");
            }}
          >
            Register Candidate
          </button>
          <p className="admin-stat">Registered candidates: {candidateCount}</p>
        </div>

        <div className="admin-card">
          <h3>Register Voter</h3>
          <input
            type="text"
            placeholder="Voter wallet address (0x...)"
            value={voterAddress}
            onChange={(e) => setVoterAddress(e.target.value)}
            disabled={!canConfigure}
          />
          <button
            className="btn btn-primary"
            disabled={!canConfigure || !voterAddress || busy}
            onClick={() => {
              onRegisterVoter(voterAddress);
              setVoterAddress("");
            }}
          >
            Register Voter
          </button>
          <p className="admin-stat">Registered voters: {registeredVoterCount}</p>
        </div>

        <div className="admin-card">
          <h3>Election Control</h3>
          {canConfigure ? (
            <>
              <label>Duration (minutes)</label>
              <input
                type="number"
                min="1"
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(Number(e.target.value))}
              />
              <button
                className="btn btn-primary"
                disabled={candidateCount < 2 || busy}
                onClick={() => onStartElection(durationMinutes)}
              >
                Start Election
              </button>
              {candidateCount < 2 && <p className="hint">Need at least 2 candidates to start.</p>}
            </>
          ) : electionState === 1 ? (
            <button className="btn btn-danger" disabled={busy} onClick={onForceEndElection}>
              Force End Election
            </button>
          ) : (
            <div className="reset-section" style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              <p style={{ margin: 0 }}>Election has ended.</p>
              <button className="btn btn-primary" disabled={busy} onClick={onResetElection}>
                Reset Election
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
