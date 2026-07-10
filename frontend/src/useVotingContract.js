import { useState, useEffect, useCallback } from "react";
import { BrowserProvider, Contract } from "ethers";
import { CONTRACT_ADDRESS, CONTRACT_ABI, SEPOLIA_CHAIN_ID_HEX, SEPOLIA_CHAIN_ID_DEC } from "./contractConfig";

export function useVotingContract() {
  const [account, setAccount] = useState(null);
  const [provider, setProvider] = useState(null);
  const [contract, setContract] = useState(null);
  const [chainId, setChainId] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [error, setError] = useState(null);
  const [connecting, setConnecting] = useState(false);

  const hasMetaMask = typeof window !== "undefined" && window.ethereum;

  const setupContract = useCallback(async (browserProvider, userAddress) => {
    const signer = await browserProvider.getSigner();
    const votingContract = new Contract(CONTRACT_ADDRESS, CONTRACT_ABI, signer);
    setContract(votingContract);

    try {
      const adminStatus = await votingContract.isAdmin(userAddress);
      setIsAdmin(adminStatus);
    } catch (e) {
      setIsAdmin(false);
    }
  }, []);

  const connectWallet = useCallback(async () => {
    setError(null);
    if (!hasMetaMask) {
      setError("MetaMask is not installed. Please install it to use this app.");
      return;
    }
    setConnecting(true);
    try {
      const accounts = await window.ethereum.request({ method: "eth_requestAccounts" });
      const browserProvider = new BrowserProvider(window.ethereum);
      const network = await browserProvider.getNetwork();

      setProvider(browserProvider);
      setAccount(accounts[0]);
      setChainId(Number(network.chainId));

      if (Number(network.chainId) !== SEPOLIA_CHAIN_ID_DEC) {
        setError("Please switch MetaMask to the Sepolia Test Network.");
      } else {
        await setupContract(browserProvider, accounts[0]);
      }
    } catch (e) {
      setError(e.message || "Failed to connect wallet.");
    } finally {
      setConnecting(false);
    }
  }, [hasMetaMask, setupContract]);

  const switchToSepolia = useCallback(async () => {
    if (!hasMetaMask) return;
    try {
      await window.ethereum.request({
        method: "wallet_switchEthereumChain",
        params: [{ chainId: SEPOLIA_CHAIN_ID_HEX }],
      });
    } catch (e) {
      setError("Could not switch network automatically. Please switch to Sepolia manually in MetaMask.");
    }
  }, [hasMetaMask]);

  useEffect(() => {
    if (!hasMetaMask) return;

    const handleAccountsChanged = (accounts) => {
      if (accounts.length === 0) {
        setAccount(null);
        setContract(null);
        setIsAdmin(false);
      } else {
        connectWallet();
      }
    };

    const handleChainChanged = () => {
      window.location.reload();
    };

    window.ethereum.on("accountsChanged", handleAccountsChanged);
    window.ethereum.on("chainChanged", handleChainChanged);

    return () => {
      window.ethereum.removeListener("accountsChanged", handleAccountsChanged);
      window.ethereum.removeListener("chainChanged", handleChainChanged);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasMetaMask]);

  return {
    account,
    provider,
    contract,
    chainId,
    isAdmin,
    error,
    connecting,
    hasMetaMask,
    connectWallet,
    switchToSepolia,
    isCorrectNetwork: chainId === SEPOLIA_CHAIN_ID_DEC,
  };
}
