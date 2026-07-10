import React, { useState, useEffect, useCallback } from "react";
import Navbar from "./components/Navbar.jsx";
import Landing from "./components/Landing.jsx";
import CandidateList from "./components/CandidateList.jsx";
import VotingPage from "./components/VotingPage.jsx";
import ResultsDashboard from "./components/ResultsDashboard.jsx";
import AdminPanel from "./components/AdminPanel.jsx";
import { useVotingContract } from "./useVotingContract.js";

function formatDuration(seconds) {
  if (seconds <= 0) return "Election closed";
  const d = Math.floor(seconds / 86400);
  const h = Math.floor((seconds % 86400) / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  if (d > 0) return `${d}d ${h}h ${m}m`;
  if (h > 0) return `${h}h ${m}m ${s}s`;
  return `${m}m ${s}s`;
}

export default function App() {
  const {
    account,
    contract,
    isAdmin,
    error,
    connecting,
    hasMetaMask,
    connectWallet,
    switchToSepolia,
    isCorrectNetwork,
    chainId,
  } = useVotingContract();

  const [activeTab, setActiveTab] = useState("home");
  const [candidates, setCandidates] = useState([]);
  const [electionState, setElectionState] = useState(null);
  const [voterStatus, setVoterStatus] = useState(null);
  const [totalVotes, setTotalVotes] = useState(0);
  const [registeredVoterCount, setRegisteredVoterCount] = useState(0);
  const [timeRemaining, setTimeRemaining] = useState(null);
  const [loading, setLoading] = useState(false);
  const [txStatus, setTxStatus] = useState(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(null);

  const refreshData = useCallback(async () => {
    if (!contract) return;
    setLoading(true);
    try {
      const [ids, names, voteCounts] = await contract.getResults();
      const list = ids.map((id, i) => ({
        id: Number(id),
        name: names[i],
        voteCount: Number(voteCounts[i]),
      }));

      // manifestos aren't returned by getResults, fetch individually
      const withManifestos = await Promise.all(
        list.map(async (c) => {
          const details = await contract.getCandidate(c.id);
          return { ...c, manifesto: details.manifesto };
        })
      );

      setCandidates(withManifestos);

      const state = await contract.state();
      setElectionState(Number(state));

      const total = await contract.totalVotesCast();
      setTotalVotes(Number(total));

      const voterCount = await contract.registeredVoterCount();
      setRegisteredVoterCount(Number(voterCount));

      const remaining = await contract.timeRemaining();
      setTimeRemaining(Number(remaining));

      if (account) {
        const status = await contract.getVoterStatus(account);
        setVoterStatus({
          isRegistered: status.isRegistered,
          hasVoted: status.hasVoted,
          votedCandidateId: Number(status.votedCandidateId),
        });
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [contract, account]);

  useEffect(() => {
    refreshData();
    const interval = setInterval(refreshData, 8000); // poll for "live" updates
    return () => clearInterval(interval);
  }, [refreshData]);

  useEffect(() => {
    if (!contract) return;
    const onVoteCast = () => refreshData();
    const onCandidateRegistered = () => refreshData();
    const onVoterRegistered = () => refreshData();
    const onElectionStarted = () => refreshData();
    const onElectionEnded = () => refreshData();
    const onElectionReset = () => refreshData();

    contract.on("VoteCast", onVoteCast);
    contract.on("CandidateRegistered", onCandidateRegistered);
    contract.on("VoterRegistered", onVoterRegistered);
    contract.on("ElectionStarted", onElectionStarted);
    contract.on("ElectionEnded", onElectionEnded);
    contract.on("ElectionReset", onElectionReset);

    return () => {
      contract.off("VoteCast", onVoteCast);
      contract.off("CandidateRegistered", onCandidateRegistered);
      contract.off("VoterRegistered", onVoterRegistered);
      contract.off("ElectionStarted", onElectionStarted);
      contract.off("ElectionEnded", onElectionEnded);
      contract.off("ElectionReset", onElectionReset);
    };
  }, [contract, refreshData]);

  const handleVote = async (candidateId) => {
    if (!contract) return;
    setTxStatus("pending");
    try {
      const tx = await contract.vote(candidateId);
      await tx.wait();
      setTxStatus("success");
      await refreshData();
    } catch (e) {
      console.error(e);
      setTxStatus("error");
    }
  };

  const withBusy = (fn) => async (...args) => {
    setBusy(true);
    setNotice(null);
    try {
      const tx = await fn(...args);
      await tx.wait();
      await refreshData();
      setNotice({ type: "success", text: "Transaction confirmed on-chain." });
    } catch (e) {
      console.error(e);
      setNotice({ type: "error", text: e.reason || e.message || "Transaction failed." });
    } finally {
      setBusy(false);
    }
  };

  const handleRegisterCandidate = withBusy((name, manifesto) =>
    contract.registerCandidate(name, manifesto)
  );
  const handleRegisterVoter = withBusy((address) => contract.registerVoter(address));
  const handleStartElection = withBusy((minutes) => contract.startElection(minutes));
  const handleForceEndElection = withBusy(() => contract.forceEndElection());
  const handleResetElection = withBusy(() => contract.resetElection());

  return (
    <div className="app">
      <Navbar
        account={account}
        isAdmin={isAdmin}
        connecting={connecting}
        onConnect={connectWallet}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
      />

      <main className="main-content">
        {!hasMetaMask && (
          <p className="alert alert-warn">
            MetaMask was not detected. Please install the MetaMask browser extension to use this app.
          </p>
        )}
        {error && <p className="alert alert-warn">{error}</p>}
        {account && !isCorrectNetwork && (
          <p className="alert alert-warn">
            Wrong network detected (chain id {chainId}).{" "}
            <button className="link-btn" onClick={switchToSepolia}>Switch to Sepolia</button>
          </p>
        )}
        {notice && <p className={`alert alert-${notice.type}`}>{notice.text}</p>}

        {activeTab === "home" && (
          <Landing
            account={account}
            connecting={connecting}
            onConnect={connectWallet}
            electionState={electionState}
            setActiveTab={setActiveTab}
          />
        )}

        {activeTab === "candidates" && <CandidateList candidates={candidates} loading={loading} />}

        {activeTab === "vote" && (
          <VotingPage
            account={account}
            candidates={candidates}
            voterStatus={voterStatus}
            electionState={electionState}
            timeRemaining={timeRemaining !== null ? formatDuration(timeRemaining) : null}
            onVote={handleVote}
            txStatus={txStatus}
          />
        )}

        {activeTab === "results" && (
          <ResultsDashboard
            results={candidates}
            totalVotes={totalVotes}
            electionState={electionState}
            timeRemaining={timeRemaining !== null ? formatDuration(timeRemaining) : null}
          />
        )}

        {activeTab === "admin" && isAdmin && (
          <AdminPanel
            electionState={electionState}
            candidateCount={candidates.length}
            registeredVoterCount={registeredVoterCount}
            onRegisterCandidate={handleRegisterCandidate}
            onRegisterVoter={handleRegisterVoter}
            onStartElection={handleStartElection}
            onForceEndElection={handleForceEndElection}
            onResetElection={handleResetElection}
            busy={busy}
          />
        )}
      </main>

      <footer className="footer">
        Student Association Blockchain Voting &middot; Deployed on Sepolia Testnet
      </footer>
    </div>
  );
}
