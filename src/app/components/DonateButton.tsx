"use client";

import { useState, useCallback, useEffect } from "react";
import { useWallet } from "@solana/wallet-adapter-react";
import { useSimulationWallet } from "@/app/contexts/SimulationWalletContext";
import toast from "react-hot-toast";
import confetti from "canvas-confetti";

interface DonateButtonProps {
    campaignId: string;
    walletAddress: string;
    campaignTitle: string;
    campaignRaised?: number;
    campaignGoal?: number;
    onDonationSuccess?: (amount: number, newRaisedTotal?: number) => void;
}

// Validation constants
const MIN_DONATION_SOL = 0.001;
const MAX_DONATION_SOL = 500;
const DEMO_STARTING_BALANCE = 100;

const DonateButton = ({
    campaignId,
    walletAddress,
    campaignTitle,
    campaignRaised = 0,
    campaignGoal = 1,
    onDonationSuccess,
}: DonateButtonProps) => {
    const [amount, setAmount] = useState<string>("");
    const [donorName, setDonorName] = useState<string>("");
    const [donorMessage, setDonorMessage] = useState<string>("");
    const [anonymous, setAnonymous] = useState<boolean>(false);
    const [isLoading, setIsLoading] = useState<boolean>(false);
    const [txPhase, setTxPhase] = useState<string>("");
    const [demoBalance, setDemoBalance] = useState<number>(DEMO_STARTING_BALANCE);

    const { publicKey, connected } = useWallet();
    const sim = useSimulationWallet();

    const isSimulation = sim?.isActive && sim?.address;
    const effectiveConnected = isSimulation || (connected && !!publicKey);
    const effectiveAddress = isSimulation ? sim!.address! : publicKey?.toString();
    const effectiveBalance = isSimulation ? sim!.balance : demoBalance;
    const isFunded = campaignGoal > 0 && campaignRaised >= campaignGoal;

    // Quick amount buttons
    const quickAmounts = [0.1, 0.5, 1, 2];

    // Initialize local demo balance (100 "SOL points" per browser)
    useEffect(() => {
        if (typeof window === "undefined") return;
        const stored = window.localStorage.getItem("janasewa_demo_balance");
        if (stored) {
            const parsed = parseFloat(stored);
            if (!isNaN(parsed)) {
                setDemoBalance(parsed);
                return;
            }
        }
        window.localStorage.setItem("janasewa_demo_balance", DEMO_STARTING_BALANCE.toString());
        setDemoBalance(DEMO_STARTING_BALANCE);
    }, []);

    const fireConfetti = () => {
        const duration = 2000;
        const animationEnd = Date.now() + duration;
        const randomInRange = (min: number, max: number) => Math.random() * (max - min) + min;

        const interval = setInterval(() => {
            const timeLeft = animationEnd - Date.now();
            if (timeLeft <= 0) return clearInterval(interval);
            const particleCount = 50 * (timeLeft / duration);
            confetti({
                startVelocity: 30, spread: 360, ticks: 60, zIndex: 9999,
                particleCount,
                origin: { x: randomInRange(0.1, 0.3), y: Math.random() - 0.2 },
                colors: ['#DC143C', '#003893', '#FFFFFF', '#22A35D', '#F7B32B']
            });
            confetti({
                startVelocity: 30, spread: 360, ticks: 60, zIndex: 9999,
                particleCount,
                origin: { x: randomInRange(0.7, 0.9), y: Math.random() - 0.2 },
                colors: ['#DC143C', '#003893', '#FFFFFF', '#22A35D', '#F7B32B']
            });
        }, 250);
    };

    const handleDonate = useCallback(async () => {
        // Step 0: Campaign already funded
        if (isFunded) {
            toast.error("This campaign has reached its goal. No more donations accepted.", { icon: "✅" });
            return;
        }

        // Step 1: Check if wallet is connected
        if (!effectiveConnected || !effectiveAddress) {
            toast.error("Please connect your wallet first!", {
                icon: "🔗",
                style: {
                    background: "#0A0E1A",
                    color: "#fff",
                    border: "1px solid #DC143C",
                },
            });
            return;
        }

        // Step 2: Validate amount
        const donationAmount = parseFloat(amount);
        if (!amount || donationAmount <= 0 || isNaN(donationAmount)) {
            toast.error("Please enter a valid amount", {
                icon: "⚠️",
                style: {
                    background: "#0A0E1A",
                    color: "#fff",
                    border: "1px solid #DC143C",
                },
            });
            return;
        }

        // Step 3: Validate min/max bounds
        if (donationAmount < MIN_DONATION_SOL) {
            toast.error(`Minimum donation is ${MIN_DONATION_SOL} SOL`, {
                icon: "💰",
                style: {
                    background: "#0A0E1A",
                    color: "#fff",
                    border: "1px solid #DC143C",
                },
            });
            return;
        }

        if (donationAmount > MAX_DONATION_SOL) {
            toast.error(`Maximum donation is ${MAX_DONATION_SOL} SOL per transaction`, {
                icon: "🐋",
                style: {
                    background: "#0A0E1A",
                    color: "#fff",
                    border: "1px solid #DC143C",
                },
            });
            return;
        }

        // Step 4: Check local demo balance
        if (donationAmount > effectiveBalance) {
            toast.error(
                `Not enough demo SOL points. You have ${effectiveBalance.toFixed(2)} but tried to donate ${donationAmount.toFixed(2)}.`,
                {
                    icon: "💸",
                    style: {
                        background: "#0A0E1A",
                        color: "#fff",
                        border: "1px solid #DC143C",
                    },
                }
            );
            return;
        }

        // Step 5: Simulate donation (no real Solana transaction)
        setIsLoading(true);
        setTxPhase("preparing");
        const loadingToast = toast.loading("Simulating donation...", {
            style: {
                background: "#0A0E1A",
                color: "#fff",
                border: "1px solid #003893",
            },
        });

        try {
            // Fake transaction signature for demo purposes
            const fakeSignature = `demo-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

            // Record donation in our simulated backend (Mongo)
            let newRaisedTotal: number | undefined = undefined;
            try {
                const res = await fetch('/api/submit-donation', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        campaignId,
                        donorWallet: effectiveAddress,
                        donorName: anonymous ? null : donorName || null,
                        donorMessage: donorMessage || null,
                        amountSol: donationAmount,
                        txSignature: fakeSignature,
                        isAnonymous: anonymous || false,
                    }),
                });

                if (res.ok) {
                    const data = await res.json();
                    if (typeof data.newRaisedTotal === 'number') {
                        newRaisedTotal = data.newRaisedTotal;
                    }
                } else {
                    console.warn("Failed to record donation in database (simulated mode)");
                }
            } catch {
                console.warn("Failed to record donation in database (network error)");
            }

            // Deduct from demo balance
            if (isSimulation && sim) {
                sim.deductBalance(donationAmount);
            } else {
                const updatedBalance = demoBalance - donationAmount;
                setDemoBalance(updatedBalance);
                if (typeof window !== "undefined") {
                    window.localStorage.setItem("janasewa_demo_balance", updatedBalance.toString());
                }
            }

            // Fire optional callback so parent can update progress UI
            if (onDonationSuccess) {
                onDonationSuccess(donationAmount, newRaisedTotal);
            }

            // Show success UI
            toast.dismiss(loadingToast);
            fireConfetti();
            toast.success(
                <div className="toast-success-content">
                    <p>
                        <strong>🌺 Donation successful!</strong>
                    </p>
                    <p>You donated {donationAmount} SOL to {campaignTitle}</p>
                    <p className="text-xs opacity-80">Simulated on local demo (no real SOL used)</p>
                </div>,
                {
                    duration: 6000,
                    icon: "🇳🇵",
                    style: {
                        background: "#0A0E1A",
                        color: "#fff",
                        border: "1px solid #22A35D",
                    },
                }
            );

            setAmount("");
            setDonorName("");
            setDonorMessage("");
            setAnonymous(false);
        } catch (error: unknown) {
            toast.dismiss(loadingToast);

            const errStr = error instanceof Error ? error.message : String(error);

            toast.error(errStr || "Donation failed. Please try again.", {
                icon: "❌",
                duration: 5000,
                style: {
                    background: "#0A0E1A",
                    color: "#fff",
                    border: "1px solid #DC143C",
                },
            });
        } finally {
            setIsLoading(false);
            setTxPhase("");
        }
    }, [
        effectiveConnected,
        effectiveAddress,
        effectiveBalance,
        demoBalance,
        isSimulation,
        sim,
        isFunded,
        amount,
        donorName,
        donorMessage,
        anonymous,
        campaignId,
        campaignTitle,
        onDonationSuccess,
    ]);

    // Get loading phase text
    const getLoadingText = () => {
        switch (txPhase) {
            case "checking": return "Checking demo balance...";
            case "building": return "Preparing donation...";
            case "signing": return "Confirming donation...";
            case "confirming": return "Finalizing...";
            default: return "Processing...";
        }
    };

    return (
        <div className="donate-section">
            <h4 className="donate-title">Make a Donation</h4>

            {/* Quick Amount Buttons */}
            <div className="quick-amounts">
                {quickAmounts.map((quickAmount) => (
                    <button
                        key={quickAmount}
                        type="button"
                        className={`quick-amount-btn ${amount === quickAmount.toString() ? "active" : ""
                            }`}
                        onClick={() => setAmount(quickAmount.toString())}
                        disabled={isLoading}
                        aria-label={`Set donation amount to ${quickAmount} SOL`}
                    >
                        {quickAmount} SOL
                    </button>
                ))}
            </div>

            {/* Amount Input with validation hints */}
            <div className="amount-input-container">
                <input
                    type="number"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder={`Min ${MIN_DONATION_SOL} — Max ${MAX_DONATION_SOL} SOL`}
                    className="amount-input"
                    min={MIN_DONATION_SOL}
                    max={MAX_DONATION_SOL}
                    step="0.01"
                    disabled={isLoading}
                    aria-label="Donation amount in SOL"
                />
                <span className="sol-suffix">SOL</span>
            </div>

            {/* Validation hint */}
            {amount && parseFloat(amount) > 0 && parseFloat(amount) < MIN_DONATION_SOL && (
                <p className="donation-hint error">Minimum donation: {MIN_DONATION_SOL} SOL</p>
            )}
            {amount && parseFloat(amount) > MAX_DONATION_SOL && (
                <p className="donation-hint error">Maximum donation: {MAX_DONATION_SOL} SOL per transaction</p>
            )}

            {/* Donor Info */}
            <div className="donor-info-section">
                <p className="donor-section-label">🙏 Donor Info <span>(optional)</span></p>
                <label className="anonymous-toggle">
                    <input
                        type="checkbox"
                        checked={anonymous}
                        onChange={(e) => {
                            setAnonymous(e.target.checked);
                            if (e.target.checked) setDonorName('');
                        }}
                        disabled={isLoading}
                    />
                    <span>Donate anonymously</span>
                </label>
                {!anonymous && (
                    <input
                        type="text"
                        value={donorName}
                        onChange={(e) => setDonorName(e.target.value)}
                        placeholder="Your name (shown publicly)"
                        className="donor-input"
                        disabled={isLoading}
                    />
                )}
                <input
                    type="text"
                    value={donorMessage}
                    onChange={(e) => setDonorMessage(e.target.value)}
                    placeholder="Leave a message of support..."
                    className="donor-input"
                    disabled={isLoading}
                    maxLength={200}
                />
            </div>

            {/* Donate Button with loading states */}
            <button
                type="button"
                onClick={handleDonate}
                disabled={isLoading || isFunded || !amount || !effectiveConnected || parseFloat(amount) < MIN_DONATION_SOL || parseFloat(amount) > MAX_DONATION_SOL}
                className={`donate-button ${isLoading ? "loading" : ""}`}
                aria-busy={isLoading}
                aria-disabled={isLoading || isFunded || !amount || !effectiveConnected}
            >
                {isLoading ? (
                    <span className="loading-content">
                        <svg className="spinner" viewBox="0 0 24 24">
                            <circle
                                cx="12"
                                cy="12"
                                r="10"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="3"
                                strokeLinecap="round"
                                strokeDasharray="60"
                                strokeDashoffset="45"
                            />
                        </svg>
                        {getLoadingText()}
                    </span>
                ) : (
                    <span className="donate-content">
                        <svg
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            className="heart-icon"
                        >
                            <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
                        </svg>
                        Donate {amount ? `${amount} SOL` : "Now"}
                    </span>
                )}
            </button>

            {/* Wallet Status */}
            {!effectiveConnected && (
                <p className="wallet-hint">
                    <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        className="info-icon"
                    >
                        <circle cx="12" cy="12" r="10" />
                        <line x1="12" y1="16" x2="12" y2="12" />
                        <line x1="12" y1="8" x2="12.01" y2="8" />
                    </svg>
                    Connect your wallet to donate
                </p>
            )}
            {effectiveConnected && !isFunded && (
                <p className="wallet-hint">
                    You have <strong>{effectiveBalance.toFixed(2)} demo SOL</strong> available for testing.
                </p>
            )}
            {isFunded && (
                <p className="wallet-hint" style={{ color: "var(--nepal-success)" }}>
                    ✅ This campaign is fully funded!
                </p>
            )}
        </div>
    );
};

export default DonateButton;
