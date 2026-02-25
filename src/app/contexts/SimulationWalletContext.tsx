"use client";

import React, { createContext, useContext, useCallback, useState, useEffect } from "react";
import bs58 from "bs58";

const STORAGE_KEY = "janasewa_simulation";
const SAVED_ACCOUNT_KEY = "janasewa_simulation_saved"; // Persistent: survives disconnect
const DEMO_BALANCE = 100;

function generateSimulationAddress(): string {
    const bytes = crypto.getRandomValues(new Uint8Array(32));
    return bs58.encode(bytes);
}

interface SimulationState {
    address: string | null;
    balance: number;
    isActive: boolean;
}

interface SimulationWalletContextType extends SimulationState {
    connectSimulation: () => void;
    disconnectSimulation: () => void;
    updateBalance: (newBalance: number) => void;
    deductBalance: (amount: number) => void;
}

const defaultState: SimulationState = {
    address: null,
    balance: DEMO_BALANCE,
    isActive: false,
};

const SimulationWalletContext = createContext<SimulationWalletContextType | null>(null);

export function SimulationWalletProvider({ children }: { children: React.ReactNode }) {
    const [state, setState] = useState<SimulationState>(() => {
        if (typeof window === "undefined") return defaultState;
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (!raw) return defaultState;
            const parsed = JSON.parse(raw);
            if (parsed?.address && typeof parsed.balance === "number") {
                return {
                    address: parsed.address,
                    balance: parsed.balance,
                    isActive: true,
                };
            }
        } catch {
            /* ignore */
        }
        return defaultState;
    });

    useEffect(() => {
        if (!state.isActive || !state.address) return;
        const data = JSON.stringify({ address: state.address, balance: state.balance });
        localStorage.setItem(STORAGE_KEY, data);
        localStorage.setItem(SAVED_ACCOUNT_KEY, data);
        localStorage.setItem("janasewa_demo_balance", state.balance.toString());
    }, [state.isActive, state.address, state.balance]);

    const connectSimulation = useCallback(() => {
        if (typeof window === "undefined") {
            const address = generateSimulationAddress();
            setState({ address, balance: DEMO_BALANCE, isActive: true });
            return;
        }
        try {
            const raw = localStorage.getItem(SAVED_ACCOUNT_KEY);
            if (raw) {
                const parsed = JSON.parse(raw);
                if (parsed?.address && typeof parsed.balance === "number") {
                    setState({
                        address: parsed.address,
                        balance: parsed.balance,
                        isActive: true,
                    });
                    return;
                }
            }
        } catch {
            /* ignore */
        }
        const address = generateSimulationAddress();
        setState({
            address,
            balance: DEMO_BALANCE,
            isActive: true,
        });
    }, []);

    const disconnectSimulation = useCallback(() => {
        if (typeof window !== "undefined" && state.address && state.isActive) {
            try {
                localStorage.setItem(
                    SAVED_ACCOUNT_KEY,
                    JSON.stringify({ address: state.address, balance: state.balance })
                );
            } catch {
                /* ignore */
            }
        }
        setState(defaultState);
        localStorage.removeItem(STORAGE_KEY);
        localStorage.removeItem("janasewa_demo_balance");
    }, [state.address, state.balance, state.isActive]);

    const updateBalance = useCallback((newBalance: number) => {
        setState((prev) => (prev.isActive ? { ...prev, balance: newBalance } : prev));
    }, []);

    const deductBalance = useCallback((amount: number) => {
        setState((prev) => {
            if (!prev.isActive) return prev;
            return { ...prev, balance: Math.max(0, prev.balance - amount) };
        });
    }, []);

    const value: SimulationWalletContextType = {
        ...state,
        connectSimulation,
        disconnectSimulation,
        updateBalance,
        deductBalance,
    };

    return (
        <SimulationWalletContext.Provider value={value}>
            {children}
        </SimulationWalletContext.Provider>
    );
}

export function useSimulationWallet(): SimulationWalletContextType | null {
    return useContext(SimulationWalletContext);
}
