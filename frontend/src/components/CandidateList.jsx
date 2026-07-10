import React from "react";

export default function CandidateList({ candidates, loading }) {
  return (
    <div className="panel">
      <h2>Registered Candidates</h2>
      {loading && <p>Loading candidates...</p>}
      {!loading && candidates.length === 0 && <p>No candidates have been registered yet.</p>}

      <div className="candidate-grid">
        {candidates.map((c) => (
          <div key={c.id} className="candidate-card">
            <div className="candidate-avatar">{c.name.charAt(0).toUpperCase()}</div>
            <h3>{c.name}</h3>
            <p>{c.manifesto || "No manifesto provided."}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
