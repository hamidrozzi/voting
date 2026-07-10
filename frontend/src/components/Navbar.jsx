import React from "react";

function shortAddress(addr) {
  if (!addr) return "";
  return `${addr.slice(0, 6)}...${addr.slice(-4)}`;
}

export default function Navbar({ account, isAdmin, connecting, onConnect, activeTab, setActiveTab }) {
  const tabs = [
    { id: "home", label: "Home" },
    { id: "candidates", label: "Candidates" },
    { id: "vote", label: "Vote" },
    { id: "results", label: "Results" },
  ];
  if (isAdmin) tabs.push({ id: "admin", label: "Admin" });

  return (
    <nav className="navbar">
      <div className="navbar-brand" onClick={() => setActiveTab("home")}>
        🗳️ <span>Student Council Vote</span>
      </div>
      <div className="navbar-tabs">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            className={activeTab === tab.id ? "nav-tab active" : "nav-tab"}
            onClick={() => setActiveTab(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>
      <div className="navbar-wallet">
        {account ? (
          <span className="wallet-pill">
            {isAdmin && <span className="admin-badge">Admin</span>}
            {shortAddress(account)}
          </span>
        ) : (
          <button className="btn btn-primary" onClick={onConnect} disabled={connecting}>
            {connecting ? "Connecting..." : "Connect MetaMask"}
          </button>
        )}
      </div>
    </nav>
  );
}
