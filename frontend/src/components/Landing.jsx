import React from "react";

export default function Landing({ account, connecting, onConnect, electionState, setActiveTab }) {
  const stateLabels = ["Not Started", "Ongoing", "Ended"];

  return (
    <div className="landing">
      <div className="hero">
        <h1>Transparent. Secure. One Person, One Vote.</h1>
        <p>
          The Student Association's annual elections, now running on the Ethereum
          blockchain. Every registration, vote, and result is recorded on-chain and
          publicly verifiable &mdash; no one can alter the outcome.
        </p>

        {electionState !== null && (
          <div className="status-badge">
            Election status: <strong>{stateLabels[electionState]}</strong>
          </div>
        )}

        {!account ? (
          <button className="btn btn-primary btn-lg" onClick={onConnect} disabled={connecting}>
            {connecting ? "Connecting..." : "Connect MetaMask to Get Started"}
          </button>
        ) : (
          <button className="btn btn-primary btn-lg" onClick={() => setActiveTab("vote")}>
            Go to Voting Page
          </button>
        )}
      </div>

      <div className="feature-grid">
        <div className="feature-card">
          <h3>🔒 Secure</h3>
          <p>Only registered wallet addresses can vote. Access is enforced by on-chain role-based control.</p>
        </div>
        <div className="feature-card">
          <h3>🔍 Transparent</h3>
          <p>Every vote emits a blockchain event. Results are computed live from on-chain data, not a private server.</p>
        </div>
        <div className="feature-card">
          <h3>✅ One Vote Each</h3>
          <p>The smart contract enforces one vote per registered address &mdash; permanently and provably.</p>
        </div>
      </div>
    </div>
  );
}
