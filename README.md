# Blockchain Electronic Voting System
**Group 4 Capstone Project**

A decentralized voting platform for a student association's annual elections,
built to guarantee **transparency**, **security**, and **one-person-one-vote**
using Ethereum smart contracts.

---

## 1. Project Structure

```
voting-dapp/
├── contracts/
│   └── Voting.sol            # Main smart contract (RBAC, candidates, voting, events)
├── scripts/
│   └── deploy.js             # Sepolia / local deployment script
├── test/
│   └── Voting.test.js        # Hardhat test suite
├── hardhat.config.js
├── package.json
├── .env.example               # Copy to .env and fill in your keys
└── frontend/
    ├── src/
    │   ├── components/
    │   │   ├── Navbar.jsx
    │   │   ├── Landing.jsx
    │   │   ├── CandidateList.jsx
    │   │   ├── VotingPage.jsx
    │   │   ├── ResultsDashboard.jsx
    │   │   └── AdminPanel.jsx
    │   ├── contractConfig.js  # Paste deployed contract address here
    │   ├── useVotingContract.js
    │   ├── Voting.abi.json
    │   ├── App.jsx
    │   ├── main.jsx
    │   └── index.css
    ├── index.html
    ├── vite.config.js
    └── package.json
```

## 2. How it Meets the Requirements

| Requirement | Implementation |
|---|---|
| Candidate registration | `registerCandidate()` — admin-only, before election starts |
| Voter registration | `registerVoter()` / `registerVotersBatch()` — admin-only, before election starts |
| Voting | `vote(candidateId)` — one vote per registered address, enforced on-chain |
| Election deadline | `startElection(durationInMinutes)` sets `electionDeadline`; votes revert once passed |
| Vote counting | `getResults()` returns live, on-chain vote tallies for every candidate |
| RBAC | OpenZeppelin `AccessControl` with `ADMIN_ROLE` (Election Commission) |
| Event logging | `CandidateRegistered`, `VoterRegistered`, `ElectionStarted`, `VoteCast`, `ElectionEnded` |
| Landing page | `Landing.jsx` |
| MetaMask login | `useVotingContract.js` (`connectWallet`, network detection/switching) |
| Voter registration (frontend) | `AdminPanel.jsx` |
| Candidate list | `CandidateList.jsx` |
| Voting page | `VotingPage.jsx` |
| Election results dashboard | `ResultsDashboard.jsx` |
| Live vote count | Polling (8s) + on-chain event listeners refresh results automatically |

## 3. Smart Contract Design Notes

- **Roles:** the deployer receives both `DEFAULT_ADMIN_ROLE` (can grant/revoke roles
  to other Election Commission members) and `ADMIN_ROLE` (day-to-day election
  administration). Use `grantRole(ADMIN_ROLE, address)` to add commission members.
- **Lifecycle:** `NotStarted → Ongoing → Ended`. Candidates and voters can only be
  registered in `NotStarted`. Voting is only possible in `Ongoing` and before
  `electionDeadline`. Anyone can call `endElection()` once the deadline passes
  (keeps on-chain state consistent even with no admin action); the admin can also
  call `forceEndElection()` to close early.
- **One-person-one-vote:** enforced by a `hasVoted` flag per address — a registered
  wallet can only ever vote once, and the transaction reverts on a second attempt.
- **Transparency:** `getResults()` is a public view function — anyone (not just
  voters) can read live vote counts directly from the blockchain, and every write
  action emits an event, which is also visible on Etherscan.

## 4. Setup & Local Testing

```bash
# from the project root
npm install
npx hardhat compile
npx hardhat test
```

> Note: this sandbox environment could not reach `binaries.soliditylang.org` to
> download the native Solidity compiler, so compilation here was verified with the
> `solc` npm package directly (successful — see `Voting.abi.json` output). Once you
> run this on a machine with normal internet access, `npx hardhat compile` and
> `npx hardhat test` will work directly and the full test suite in
> `test/Voting.test.js` should pass.

## 5. Deploying to Sepolia Testnet

1. Get a free Sepolia RPC URL (Alchemy or Infura) and some Sepolia test ETH from a
   faucet (e.g. `sepoliafaucet.com`).
2. Copy `.env.example` to `.env` and fill in `SEPOLIA_RPC_URL` and `PRIVATE_KEY`
   (use a **test wallet**, never your main wallet's key).
3. Deploy:
   ```bash
   npm run deploy:sepolia
   ```
4. Copy the printed contract address into
   `frontend/src/contractConfig.js` → `CONTRACT_ADDRESS`.
5. (Optional) verify on Etherscan:
   ```bash
   npx hardhat verify --network sepolia <contract_address>
   ```

## 6. Running the Frontend

```bash
cd frontend
npm install
npm run dev
```

Open the printed local URL, install/open MetaMask, switch to the **Sepolia Test
Network**, and connect. The account used to deploy the contract is the Election
Commission admin and will see the extra **Admin** tab.

### Typical demo flow
1. Connect as the admin account → **Admin** tab → register 2+ candidates → register
   voter wallet addresses → start the election (set duration in minutes).
2. Switch MetaMask to a registered voter account → **Vote** tab → select a
   candidate → **Submit Vote** (confirms in MetaMask, then on-chain).
3. **Results** tab shows the live, auto-refreshing tally.
4. After the deadline, anyone can call `endElection()` (or the admin can
   `forceEndElection()`) to formally close the election.

## 7. Remaining Deliverables Checklist

- [x] Solidity smart contract(s)
- [x] Responsive frontend integrated with MetaMask
- [x] RBAC implementation
- [x] Blockchain event logging
- [ ] IPFS integration — optional per the brief ("where applicable"); candidate
      photos/manifestos could be stored on IPFS and referenced by CID if you want
      to add this (see suggestion below)
- [ ] NFT integration — optional per the brief; a "voting receipt" NFT minted to
      each voter is a natural fit if you want to add this
- [ ] Deploy to Sepolia (run the steps in section 5 with your own RPC key/wallet)
- [ ] GitHub repository with all source code
- [ ] System architecture diagram
- [ ] User manual
- [ ] Technical report (15–20 pages)
- [ ] 15–20 minute live demo

Happy to help with any of these next — the architecture diagram, user manual, or
technical report, or adding the optional IPFS/NFT features.
