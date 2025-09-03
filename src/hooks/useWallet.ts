import { useState, useCallback,useEffect } from 'react';
import { WalletState } from '@/types/wallet';
import { formatEther  } from "ethers";

export const useWallet = () => {
  const [walletState, setWalletState] = useState<WalletState>({
    address: null,
    isConnected: false,
    isConnecting: false,
    error: null,
    chainId: null,
    balance: null,
  });

  // TODO: Implement MetaMask detection
// Check if MetaMask is installed
const isMetamaskInstalled = typeof window !== 'undefined' && typeof window.ethereum !== 'undefined' &&
  window.ethereum.isMetaMask;

  // TODO: Implement wallet connection
  const connect = useCallback(async () => {
 // 1. Check if MetaMask is installed
  if (!isMetamaskInstalled) {
    setWalletState((prev) => ({
      ...prev,
      error: 'MetaMask is not installed',
    }));
    return;
  }

  try {
    setWalletState((prev) => ({ ...prev, isConnecting: true, error: null }));

    // 2. Request account access using eth_requestAccounts
    const accounts: string[] = await window.ethereum!.request({
      method: 'eth_requestAccounts',
    });
    const address = accounts[0];

    // 3. Get account address and chain ID
    const chainId: string = await window.ethereum!.request({
      method: 'eth_chainId',
    });

    // 4. Get account balance using eth_getBalance
    const balanceHex: string = await window.ethereum!.request({
      method: 'eth_getBalance',
      params: [address, 'latest'],
    });
// convert balance from hex to ETH string
const balance = formatEther(balanceHex);

    // 5. Update wallet state
    setWalletState({
      address,
      isConnected: true,
      isConnecting: false,
      error: null,
      chainId,
      balance,
    });
  } catch (err: any) {
    // 6. Handle errors appropriately
    setWalletState((prev) => ({
      ...prev,
      isConnecting: false,
      error: err?.message || 'Failed to connect',
    }));
  }
}, [isMetamaskInstalled]);

  // TODO: Implement wallet disconnection
  const disconnect = useCallback(() => {
    // Reset wallet state to initial values
  setWalletState({
    address: null,
    isConnected: false,
    isConnecting: false,
    error: null,
    chainId: null,
    balance: null,
  });

   // Clear localStorage flag 
    localStorage.removeItem("walletConnected");

    console.log('wallet disconnected');
  }, []);

  // Handle MetaMask events for account and network change
useEffect(() => {
  if (!window.ethereum) return;

  // when user switches account
  const handleAccountsChanged =async  (accounts: string[]) => {
    if (accounts.length === 0) {
      disconnect(); // wallet disconnected
    } else {
   const address = accounts[0];
    // fetch fresh balance for new account
    const balanceHex: string = await window.ethereum!.request({
      method: "eth_getBalance",
      params: [address, "latest"],
    });

const balance = formatEther(balanceHex);

    setWalletState((prev) => ({ ...prev, address, balance }));
    }
  };

  // when user switches network
const handleChainChanged = async (chainId: string) => {
  // lowercase chain ID
  const lowercaseChainId = chainId.toLowerCase();

  // Fetch current account to update balance
  const accounts: string[] = await window.ethereum!.request({
    method: 'eth_accounts',
  });
  const address = accounts[0];
  if (!address) return;

  // Fetch updated balance on new network
  const balanceHex: string = await window.ethereum!.request({
    method: 'eth_getBalance',
    params: [address, 'latest'],
  });
  const balance = formatEther(balanceHex);

  setWalletState((prev) => ({
    ...prev,
    chainId: lowercaseChainId,
    balance,
  }));
};



  window.ethereum.on("accountsChanged", handleAccountsChanged);
  window.ethereum.on("chainChanged", handleChainChanged);

  // save connection state in localStorage
  if (walletState.isConnected) {
    localStorage.setItem("walletConnected", "true");
  } else {
    localStorage.removeItem("walletConnected");
  }

  return () => {
    window.ethereum?.removeListener("accountsChanged", handleAccountsChanged);
    window.ethereum?.removeListener("chainChanged", handleChainChanged);
  };
}, [walletState.isConnected, connect, disconnect]);

//tried to implement autorefresh functionality
useEffect(() => {
  const timer = setTimeout(() => {
    if (window.ethereum && localStorage.getItem("walletConnected") === "true") {
      connect();
    }
  }, 500); // wait 500ms for MetaMask to inject

  return () => clearTimeout(timer);
}, [connect]);



  return {
    ...walletState,
    isMetamaskInstalled,
    connect,
    disconnect,
  };

};
