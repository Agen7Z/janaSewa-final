"use client";

import { useState, useRef, useEffect } from "react";
import { useWallet } from "@solana/wallet-adapter-react";
import { useWalletModal } from "@solana/wallet-adapter-react-ui";
import { useSimulationWallet } from "@/app/contexts/SimulationWalletContext";
import toast from "react-hot-toast";

const DEMO_BALANCE = 100;

function truncate(str: string) {
    return `${str.slice(0, 4)}...${str.slice(-4)}`;
}

export default function WalletConnect() {
    const [showConnectModal, setShowConnectModal] = useState(false);
    const [showDropdown, setShowDropdown] = useState(false);
    const dropdownRef = useRef<HTMLDivElement>(null);
    const connectButtonRef = useRef<HTMLButtonElement>(null);

    const { publicKey, connected, disconnect } = useWallet();
    const { setVisible: setWalletModalVisible } = useWalletModal();
    const sim = useSimulationWallet();

    const isSimulation = sim?.isActive && sim.address;
    const effectiveConnected = connected || isSimulation;
    const displayAddress = isSimulation ? sim!.address! : publicKey?.toString();
    const displayBalance = isSimulation ? sim!.balance : null;

    // Persist the effective user identifier (wallet address or simulation address)
    useEffect(() => {
        if (typeof window === "undefined") return;

        if (effectiveConnected && displayAddress) {
            window.localStorage.setItem("janasewa_user_id", displayAddress);
        } else {
            window.localStorage.removeItem("janasewa_user_id");
        }
    }, [effectiveConnected, displayAddress]);

    useEffect(() => {
        function handleClickOutside(e: MouseEvent) {
            const target = e.target as HTMLElement;
            
            // Handle dropdown menu
            if (dropdownRef.current && !dropdownRef.current.contains(target)) {
                setShowDropdown(false);
            }
            
            // Handle connect modal
            if (showConnectModal) {
                const modal = target.closest(".wallet-connect-modal-dropdown");
                const button = connectButtonRef.current;
                const isButtonClick = target.closest("button")?.closest(".wallet-connect-modal-dropdown");
                
                // Don't close if clicking inside modal (including buttons) or on the trigger button
                if (!modal && !isButtonClick && !button?.contains(target)) {
                    setShowConnectModal(false);
                }
            }
        }
        
        if (showConnectModal || showDropdown) {
            // Use click instead of mousedown to avoid conflicts with button clicks
            document.addEventListener("click", handleClickOutside, true);
            return () => {
                document.removeEventListener("click", handleClickOutside, true);
            };
        }
    }, [showConnectModal, showDropdown]);

    const handleCopyAddress = () => {
        if (displayAddress) {
            navigator.clipboard.writeText(displayAddress);
            toast.success("Address copied!");
            setShowDropdown(false);
        }
    };

    const handleChangeWallet = () => {
        setShowDropdown(false);
        if (isSimulation) {
            sim?.disconnectSimulation();
        } else {
            disconnect();
        }
        if (typeof window !== "undefined") {
            window.localStorage.removeItem("janasewa_user_id");
        }
        setShowConnectModal(true);
    };

    const handleDisconnect = () => {
        setShowDropdown(false);
        if (isSimulation) {
            sim?.disconnectSimulation();
        } else {
            disconnect();
        }
        if (typeof window !== "undefined") {
            window.localStorage.removeItem("janasewa_user_id");
        }
    };

    const handleSimulationConnect = (e: React.MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();
        if (sim) {
            sim.connectSimulation();
        }
        setShowConnectModal(false);
    };

    const handleRealWallet = (e: React.MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();
        setShowConnectModal(false);
        // Small delay to ensure modal closes before opening wallet adapter modal
        setTimeout(() => {
            setWalletModalVisible(true);
        }, 100);
    };

    if (effectiveConnected && displayAddress) {
        return (
            <div className="wallet-connect-wrapper" ref={dropdownRef}>
                <div className="wallet-info-group">
                    <button
                        type="button"
                        className="wallet-connect-trigger"
                        onClick={() => setShowDropdown((v) => !v)}
                        aria-expanded={showDropdown}
                        aria-haspopup="true"
                    >
                        <span className="wallet-connected-dot" />
                        <span className="wallet-addr">{truncate(displayAddress)}</span>
                        <svg className="wallet-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M6 9l6 6 6-6" />
                        </svg>
                    </button>
                    {displayBalance !== null && isSimulation && (
                        <div className="wallet-balance-box">
                            <span className="wallet-balance-label">Balance:</span>
                            <span className="wallet-balance-amount">{displayBalance.toFixed(2)} demo SOL</span>
                        </div>
                    )}
                </div>

                {showDropdown && (
                    <div className="wallet-dropdown" role="menu">
                        <button type="button" onClick={handleCopyAddress} className="wallet-dropdown-item" role="menuitem">
                            Copy address
                        </button>
                        <button type="button" onClick={handleChangeWallet} className="wallet-dropdown-item" role="menuitem">
                            Change wallet
                        </button>
                        <button type="button" onClick={handleDisconnect} className="wallet-dropdown-item wallet-dropdown-disconnect" role="menuitem">
                            Disconnect
                        </button>
                    </div>
                )}
            </div>
        );
    }

    return (
        <div className="wallet-connect-wrapper" ref={dropdownRef}>
            <button
                ref={connectButtonRef}
                type="button"
                className="wallet-button wallet-connect-btn"
                onClick={() => setShowConnectModal(true)}
                aria-label="Connect wallet"
            >
                Connect Wallet
            </button>

            {showConnectModal && (
                <div className="wallet-connect-modal-dropdown">
                    <h3 className="wallet-modal-title">Select wallet</h3>
                    <div className="wallet-connect-options">
                        <button
                            type="button"
                            className="wallet-option"
                            onClick={(e) => {
                                e.stopPropagation();
                                handleRealWallet(e);
                            }}
                        >
                            <span className="wallet-option-icon">🦊</span>
                            <span>Phantom / Solflare</span>
                            <span className="wallet-option-desc">Use browser wallet</span>
                        </button>
                        <button
                            type="button"
                            className="wallet-option wallet-option-sim"
                            onClick={(e) => {
                                e.stopPropagation();
                                handleSimulationConnect(e);
                            }}
                        >
                            <span className="wallet-option-icon">🧪</span>
                            <span>Simulation Wallet</span>
                            <span className="wallet-option-desc">
                                Get a random ID + {DEMO_BALANCE} demo SOL for testing
                            </span>
                        </button>
                    </div>
                    <button
                        type="button"
                        className="wallet-modal-close"
                        onClick={() => setShowConnectModal(false)}
                    >
                        Cancel
                    </button>
                </div>
            )}
        </div>
    );
}
