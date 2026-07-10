const { expect } = require("chai");
const { ethers } = require("hardhat");
const { time } = require("@nomicfoundation/hardhat-toolbox/network-helpers");

describe("Voting", function () {
  let voting;
  let admin, voter1, voter2, voter3, outsider;

  beforeEach(async function () {
    [admin, voter1, voter2, voter3, outsider] = await ethers.getSigners();
    const Voting = await ethers.getContractFactory("Voting");
    voting = await Voting.deploy();
    await voting.waitForDeployment();
  });

  it("grants ADMIN_ROLE to the deployer", async function () {
    expect(await voting.isAdmin(admin.address)).to.equal(true);
    expect(await voting.isAdmin(outsider.address)).to.equal(false);
  });

  it("allows admin to register candidates before election starts", async function () {
    await expect(voting.registerCandidate("Alice", "Better campus life"))
      .to.emit(voting, "CandidateRegistered")
      .withArgs(1, "Alice");

    await voting.registerCandidate("Bob", "More funding for clubs");
    expect(await voting.getCandidateCount()).to.equal(2);
  });

  it("blocks non-admins from registering candidates", async function () {
    await expect(
      voting.connect(outsider).registerCandidate("Eve", "Should fail")
    ).to.be.reverted;
  });

  it("registers voters and prevents duplicate registration", async function () {
    await expect(voting.registerVoter(voter1.address))
      .to.emit(voting, "VoterRegistered")
      .withArgs(voter1.address);

    await expect(voting.registerVoter(voter1.address)).to.be.revertedWith(
      "Voting: voter already registered"
    );
    expect(await voting.registeredVoterCount()).to.equal(1);
  });

  it("requires at least 2 candidates to start the election", async function () {
    await voting.registerCandidate("Alice", "");
    await expect(voting.startElection(60)).to.be.revertedWith(
      "Voting: need at least 2 candidates"
    );
  });

  it("runs a full election: registration -> voting -> tally -> deadline", async function () {
    await voting.registerCandidate("Alice", "Manifesto A");
    await voting.registerCandidate("Bob", "Manifesto B");

    await voting.registerVoter(voter1.address);
    await voting.registerVoter(voter2.address);
    await voting.registerVoter(voter3.address);

    await expect(voting.startElection(1)) // 1 minute election
      .to.emit(voting, "ElectionStarted");

    await voting.connect(voter1).vote(1);
    await voting.connect(voter2).vote(1);
    await voting.connect(voter3).vote(2);

    const results = await voting.getResults();
    expect(results.voteCounts[0]).to.equal(2); // Alice
    expect(results.voteCounts[1]).to.equal(1); // Bob
    expect(await voting.totalVotesCast()).to.equal(3);

    // A voter cannot vote twice
    await expect(voting.connect(voter1).vote(2)).to.be.revertedWith(
      "Voting: address has already voted"
    );

    // Unregistered address cannot vote
    await expect(voting.connect(outsider).vote(1)).to.be.revertedWith(
      "Voting: not a registered voter"
    );

    // Fast-forward past the deadline and close the election
    await time.increase(61);
    await expect(voting.connect(outsider).vote(1)).to.be.revertedWith(
      "Voting: election deadline has passed"
    );

    await expect(voting.endElection()).to.emit(voting, "ElectionEnded");
  });

  it("allows the admin to force-end an election early", async function () {
    await voting.registerCandidate("Alice", "");
    await voting.registerCandidate("Bob", "");
    await voting.registerVoter(voter1.address);
    await voting.startElection(60);

    await voting.forceEndElection();
    await expect(voting.connect(voter1).vote(1)).to.be.revertedWith(
      "Voting: election is not ongoing"
    );
  });

  it("allows the admin to reset the election, incrementing electionId and running a second election", async function () {
    // Round 1
    await voting.registerCandidate("Alice", "");
    await voting.registerCandidate("Bob", "");
    await voting.registerVoter(voter1.address);
    await voting.startElection(60);
    await voting.connect(voter1).vote(1);
    await voting.forceEndElection();

    expect(await voting.electionId()).to.equal(1);
    expect(await voting.state()).to.equal(2); // Ended

    // Resetting as non-admin is blocked
    await expect(voting.connect(outsider).resetElection()).to.be.reverted;

    // Resetting as admin
    await expect(voting.resetElection())
      .to.emit(voting, "ElectionReset")
      .withArgs(2);

    expect(await voting.electionId()).to.equal(2);
    expect(await voting.state()).to.equal(0); // NotStarted
    expect(await voting.totalVotesCast()).to.equal(0);
    expect(await voting.registeredVoterCount()).to.equal(0);
    expect(await voting.getCandidateCount()).to.equal(0);

    // Round 2 setup
    await voting.registerCandidate("Charlie", "");
    await voting.registerCandidate("Dave", "");
    await voting.registerVoter(voter2.address);

    // Voter 1 was registered in Round 1, but is not automatically registered in Round 2
    const voter1Status = await voting.getVoterStatus(voter1.address);
    expect(voter1Status.isRegistered).to.equal(false);

    // Register voter1 for Round 2
    await voting.registerVoter(voter1.address);

    await voting.startElection(10);

    // Both voter1 and voter2 vote in Round 2
    await voting.connect(voter1).vote(1); // votes for Charlie
    await voting.connect(voter2).vote(2); // votes for Dave

    const results = await voting.getResults();
    expect(results.names[0]).to.equal("Charlie");
    expect(results.voteCounts[0]).to.equal(1);
    expect(results.names[1]).to.equal("Dave");
    expect(results.voteCounts[1]).to.equal(1);
    expect(await voting.totalVotesCast()).to.equal(2);
  });
});
