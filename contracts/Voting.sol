// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/access/AccessControl.sol";

/// @title Voting
/// @notice A transparent, role-gated one-person-one-vote election contract for
///         a student association's annual elections.
/// @dev RBAC is implemented with OpenZeppelin AccessControl.
///      ADMIN_ROLE      -> the Election Commission: registers candidates/voters,
///                          starts and closes the election.
///      DEFAULT_ADMIN_ROLE (deployer) can grant/revoke ADMIN_ROLE to other
///      commission members.
contract Voting is AccessControl {
    bytes32 public constant ADMIN_ROLE = keccak256("ADMIN_ROLE");

    enum ElectionState {
        NotStarted,
        Ongoing,
        Ended
    }

    struct Candidate {
        uint256 id;
        string name;
        string manifesto; // short description / platform
        uint256 voteCount;
        bool exists;
    }

    struct Voter {
        bool isRegistered;
        bool hasVoted;
        uint256 votedCandidateId;
    }

    ElectionState public state;
    uint256 public electionStart;
    uint256 public electionDeadline; // unix timestamp

    uint256 public electionId;

    mapping(uint256 => uint256) private _candidateCounters;
    mapping(uint256 => mapping(uint256 => Candidate)) private _candidates;
    mapping(uint256 => uint256[]) private _candidateIds;

    mapping(uint256 => mapping(address => Voter)) private _voters;
    uint256 public registeredVoterCount;
    uint256 public totalVotesCast;

    // ----------------------------------------------------------------------
    // Events (blockchain event logging requirement)
    // ----------------------------------------------------------------------
    event CandidateRegistered(uint256 indexed candidateId, string name);
    event VoterRegistered(address indexed voter);
    event ElectionStarted(uint256 startTime, uint256 deadline);
    event VoteCast(address indexed voter, uint256 indexed candidateId, uint256 timestamp);
    event ElectionEnded(uint256 endTime, uint256 totalVotes);
    event ElectionReset(uint256 indexed newElectionId);

    // ----------------------------------------------------------------------
    // Modifiers
    // ----------------------------------------------------------------------
    modifier onlyBeforeStart() {
        require(state == ElectionState.NotStarted, "Voting: election already started");
        _;
    }

    modifier onlyDuringElection() {
        require(state == ElectionState.Ongoing, "Voting: election is not ongoing");
        require(block.timestamp <= electionDeadline, "Voting: election deadline has passed");
        _;
    }

    constructor() {
        // Deployer is both the super-admin and the first Election Commission member.
        _grantRole(DEFAULT_ADMIN_ROLE, msg.sender);
        _grantRole(ADMIN_ROLE, msg.sender);
        state = ElectionState.NotStarted;
        electionId = 1;
    }

    // ----------------------------------------------------------------------
    // Candidate registration (Election Commission only, before election starts)
    // ----------------------------------------------------------------------
    function registerCandidate(string calldata name, string calldata manifesto)
        external
        onlyRole(ADMIN_ROLE)
        onlyBeforeStart
        returns (uint256)
    {
        require(bytes(name).length > 0, "Voting: name required");

        _candidateCounters[electionId]++;
        uint256 candidateId = _candidateCounters[electionId];

        _candidates[electionId][candidateId] = Candidate({
            id: candidateId,
            name: name,
            manifesto: manifesto,
            voteCount: 0,
            exists: true
        });
        _candidateIds[electionId].push(candidateId);

        emit CandidateRegistered(candidateId, name);
        return candidateId;
    }

    // ----------------------------------------------------------------------
    // Voter registration (Election Commission only, before election starts)
    // ----------------------------------------------------------------------
    function registerVoter(address voterAddress) external onlyRole(ADMIN_ROLE) onlyBeforeStart {
        require(voterAddress != address(0), "Voting: zero address");
        require(!_voters[electionId][voterAddress].isRegistered, "Voting: voter already registered");

        _voters[electionId][voterAddress].isRegistered = true;
        registeredVoterCount++;

        emit VoterRegistered(voterAddress);
    }

    function registerVotersBatch(address[] calldata voterAddresses) external onlyRole(ADMIN_ROLE) onlyBeforeStart {
        for (uint256 i = 0; i < voterAddresses.length; i++) {
            address voterAddress = voterAddresses[i];
            if (voterAddress != address(0) && !_voters[electionId][voterAddress].isRegistered) {
                _voters[electionId][voterAddress].isRegistered = true;
                registeredVoterCount++;
                emit VoterRegistered(voterAddress);
            }
        }
    }

    // ----------------------------------------------------------------------
    // Election lifecycle
    // ----------------------------------------------------------------------
    function startElection(uint256 durationInMinutes) external onlyRole(ADMIN_ROLE) onlyBeforeStart {
        require(_candidateIds[electionId].length >= 2, "Voting: need at least 2 candidates");
        require(durationInMinutes > 0, "Voting: duration must be > 0");

        electionStart = block.timestamp;
        electionDeadline = block.timestamp + (durationInMinutes * 1 minutes);
        state = ElectionState.Ongoing;

        emit ElectionStarted(electionStart, electionDeadline);
    }

    /// @notice Anyone can call this once the deadline has passed to formally close
    ///         the election on-chain (keeps state consistent even without admin action).
    function endElection() external {
        require(state == ElectionState.Ongoing, "Voting: election not ongoing");
        require(block.timestamp > electionDeadline, "Voting: deadline not yet reached");

        state = ElectionState.Ended;
        emit ElectionEnded(block.timestamp, totalVotesCast);
    }

    /// @notice Election Commission can force-close the election early (e.g. emergency).
    function forceEndElection() external onlyRole(ADMIN_ROLE) {
        require(state == ElectionState.Ongoing, "Voting: election not ongoing");
        state = ElectionState.Ended;
        emit ElectionEnded(block.timestamp, totalVotesCast);
    }

    /// @notice Resets the election state and increments electionId, allowing a new round to begin.
    function resetElection() external onlyRole(ADMIN_ROLE) {
        require(state == ElectionState.Ended, "Voting: election not ended");

        state = ElectionState.NotStarted;
        electionStart = 0;
        electionDeadline = 0;
        totalVotesCast = 0;
        registeredVoterCount = 0;

        electionId++;

        emit ElectionReset(electionId);
    }

    // ----------------------------------------------------------------------
    // Voting (one person, one vote)
    // ----------------------------------------------------------------------
    function vote(uint256 candidateId) external onlyDuringElection {
        Voter storage sender = _voters[electionId][msg.sender];

        require(sender.isRegistered, "Voting: not a registered voter");
        require(!sender.hasVoted, "Voting: address has already voted");
        require(_candidates[electionId][candidateId].exists, "Voting: candidate does not exist");

        sender.hasVoted = true;
        sender.votedCandidateId = candidateId;

        _candidates[electionId][candidateId].voteCount++;
        totalVotesCast++;

        emit VoteCast(msg.sender, candidateId, block.timestamp);
    }

    // ----------------------------------------------------------------------
    // Views
    // ----------------------------------------------------------------------
    function getCandidate(uint256 candidateId)
        external
        view
        returns (uint256 id, string memory name, string memory manifesto, uint256 voteCount)
    {
        require(_candidates[electionId][candidateId].exists, "Voting: candidate does not exist");
        Candidate storage c = _candidates[electionId][candidateId];
        return (c.id, c.name, c.manifesto, c.voteCount);
    }

    function getAllCandidateIds() external view returns (uint256[] memory) {
        return _candidateIds[electionId];
    }

    function getCandidateCount() external view returns (uint256) {
        return _candidateIds[electionId].length;
    }

    function getVoterStatus(address voterAddress)
        external
        view
        returns (bool isRegistered, bool hasVoted, uint256 votedCandidateId)
    {
        Voter storage v = _voters[electionId][voterAddress];
        return (v.isRegistered, v.hasVoted, v.votedCandidateId);
    }

    /// @notice Live, transparent vote tally - viewable by anyone at any time.
    function getResults()
        external
        view
        returns (uint256[] memory ids, string[] memory names, uint256[] memory voteCounts)
    {
        uint256 len = _candidateIds[electionId].length;
        ids = new uint256[](len);
        names = new string[](len);
        voteCounts = new uint256[](len);

        for (uint256 i = 0; i < len; i++) {
            uint256 cid = _candidateIds[electionId][i];
            Candidate storage c = _candidates[electionId][cid];
            ids[i] = c.id;
            names[i] = c.name;
            voteCounts[i] = c.voteCount;
        }
    }

    function timeRemaining() external view returns (uint256) {
        if (state != ElectionState.Ongoing || block.timestamp >= electionDeadline) {
            return 0;
        }
        return electionDeadline - block.timestamp;
    }

    function isAdmin(address account) external view returns (bool) {
        return hasRole(ADMIN_ROLE, account);
    }
}
