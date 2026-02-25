"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import Navbar from "../components/Navbar";
import { useWallet } from "@solana/wallet-adapter-react";
import { useSimulationWallet } from "@/app/contexts/SimulationWalletContext";
import { Toaster } from "react-hot-toast";

interface Campaign {
    id: string;
    title: string;
    description: string;
    goal: number;
    raised: number;
    image: string;
    category: string;
    location: string;
    organizer: string;
    ownerWallet?: string;
}

export default function DashboardPage() {
    const { publicKey, connected } = useWallet();
    const sim = useSimulationWallet();

    const effectiveAddress = (sim?.isActive && sim?.address)
        ? sim.address
        : (connected && publicKey)
            ? publicKey.toString()
            : null;

    const [campaigns, setCampaigns] = useState<Campaign[]>([]);
    const [loading, setLoading] = useState(true);
    const [updatingId, setUpdatingId] = useState<string | null>(null);

    useEffect(() => {
        if (!effectiveAddress) {
            setLoading(false);
            setCampaigns([]);
            return;
        }
        let cancelled = false;
        fetch(`/api/campaigns?ownerWallet=${encodeURIComponent(effectiveAddress)}`)
            .then((res) => res.json())
            .then((data) => {
                if (!cancelled && Array.isArray(data.campaigns)) {
                    setCampaigns(data.campaigns);
                }
            })
            .catch(() => {
                if (!cancelled) setCampaigns([]);
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });
        return () => { cancelled = true; };
    }, [effectiveAddress]);

    const handleDelete = async (id: string) => {
        if (!effectiveAddress) return;
        const campaign = campaigns.find((c) => c.id === id);
        if (!campaign) return;
        const isFunded = campaign.raised >= campaign.goal;
        if (isFunded) return;

        const confirmed = window.confirm("Are you sure you want to delete this campaign? This cannot be undone.");
        if (!confirmed) return;

        try {
            setUpdatingId(id);
            const res = await fetch("/api/campaigns", {
                method: "DELETE",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ id, ownerWallet: effectiveAddress }),
            });
            if (!res.ok) {
                console.error("Failed to delete campaign");
                return;
            }
            setCampaigns((prev) => prev.filter((c) => c.id !== id));
        } finally {
            setUpdatingId(null);
        }
    };

    const handleEdit = async (id: string) => {
        if (!effectiveAddress) return;
        const campaign = campaigns.find((c) => c.id === id);
        if (!campaign) return;
        const isFunded = campaign.raised >= campaign.goal;
        if (isFunded) return;

        const newTitle = window.prompt("Update campaign title:", campaign.title);
        if (!newTitle || newTitle.trim() === campaign.title.trim()) return;
        const newDescription = window.prompt("Update campaign description:", campaign.description);
        if (!newDescription || newDescription.trim() === campaign.description.trim()) return;

        try {
            setUpdatingId(id);
            const res = await fetch("/api/campaigns", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    id,
                    ownerWallet: effectiveAddress,
                    title: newTitle,
                    description: newDescription,
                }),
            });
            if (!res.ok) {
                console.error("Failed to update campaign");
                return;
            }
            const data = await res.json();
            if (data?.campaign) {
                setCampaigns((prev) =>
                    prev.map((c) => (c.id === id ? { ...c, ...data.campaign } : c))
                );
            }
        } finally {
            setUpdatingId(null);
        }
    };

    const totalRaised = campaigns.reduce((sum, c) => sum + c.raised, 0);

    return (
        <>
            <Toaster position="top-right" />
            <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-emerald-50/30">
                <Navbar
                    onLogoClick={() => window.location.href = "/"}
                    onStartCampaignClick={() => window.location.href = "/#start"}
                    onBrowseCampaignsClick={() => window.location.href = "/#campaigns"}
                />

                <main className="dashboard-main pt-32 sm:pt-36 pb-20">
                    <div className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-12">
                        {/* Header Section */}
                        <div className="mb-12 sm:mb-16">
                            <div className="flex items-center gap-4 mb-6">
                                <div className="w-1.5 h-16 bg-gradient-to-b from-emerald-500 via-emerald-400 to-emerald-600 rounded-full shadow-lg shadow-emerald-200"></div>
                                <div className="flex-1">
                                    <h1 className="text-5xl sm:text-6xl font-extrabold bg-gradient-to-r from-slate-900 via-emerald-700 to-emerald-600 bg-clip-text text-transparent mb-3 tracking-tight">
                                        Dashboard
                                    </h1>
                                    <p className="text-slate-600 text-lg sm:text-xl font-semibold">
                                        Manage your campaigns and track your impact
                                    </p>
                                </div>
                            </div>
                        </div>

                        {!effectiveAddress && (
                            <div className="bg-gradient-to-br from-amber-50 via-orange-50 to-yellow-50 border-2 border-amber-300/80 rounded-3xl p-10 sm:p-12 text-center mb-12 shadow-2xl shadow-amber-200/60">
                                <div className="inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-gradient-to-br from-amber-200 to-orange-200 mb-6 shadow-lg">
                                    <svg className="w-10 h-10 text-amber-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                                    </svg>
                                </div>
                                <p className="text-amber-900 font-extrabold mb-3 text-2xl sm:text-3xl">Connect your wallet</p>
                                <p className="text-amber-800 text-base sm:text-lg max-w-lg mx-auto font-medium leading-relaxed">
                                    Connect your wallet to view and manage your campaigns. Use Phantom, Solflare, or Simulation Wallet.
                                </p>
                            </div>
                        )}

                        {effectiveAddress && (
                            <>
                                {/* Stats Cards */}
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8 mb-12 sm:mb-16">
                                    <div className="group relative bg-gradient-to-br from-white via-emerald-50/80 to-emerald-100/40 rounded-3xl border-2 border-emerald-200/60 p-8 sm:p-10 shadow-2xl shadow-emerald-200/40 hover:shadow-3xl hover:shadow-emerald-300/50 transition-all duration-500 hover:-translate-y-2 overflow-hidden">
                                        <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-200/30 rounded-full blur-3xl"></div>
                                        <div className="absolute bottom-0 left-0 w-24 h-24 bg-emerald-100/40 rounded-full blur-2xl"></div>
                                        <div className="relative z-10">
                                            <div className="flex items-center gap-4 mb-4">
                                                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-emerald-500 via-emerald-400 to-emerald-600 flex items-center justify-center shadow-xl shadow-emerald-300/50">
                                                    <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                                    </svg>
                                                </div>
                                                <p className="text-emerald-700 text-sm font-bold uppercase tracking-wider">Total Raised</p>
                                            </div>
                                            <p className="text-5xl sm:text-6xl font-extrabold bg-gradient-to-r from-emerald-600 via-emerald-500 to-emerald-700 bg-clip-text text-transparent mb-3 leading-tight">
                                                {totalRaised.toFixed(2)}
                                            </p>
                                            <p className="text-emerald-600 font-bold text-xl mb-2">SOL</p>
                                            <p className="text-slate-600 text-sm sm:text-base font-semibold">Across all your campaigns</p>
                                        </div>
                                    </div>
                                    <div className="group relative bg-gradient-to-br from-white via-blue-50/80 to-blue-100/40 rounded-3xl border-2 border-blue-200/60 p-8 sm:p-10 shadow-2xl shadow-blue-200/40 hover:shadow-3xl hover:shadow-blue-300/50 transition-all duration-500 hover:-translate-y-2 overflow-hidden">
                                        <div className="absolute top-0 right-0 w-32 h-32 bg-blue-200/30 rounded-full blur-3xl"></div>
                                        <div className="absolute bottom-0 left-0 w-24 h-24 bg-blue-100/40 rounded-full blur-2xl"></div>
                                        <div className="relative z-10">
                                            <div className="flex items-center gap-4 mb-4">
                                                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-blue-500 via-blue-400 to-blue-600 flex items-center justify-center shadow-xl shadow-blue-300/50">
                                                    <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                                                    </svg>
                                                </div>
                                                <p className="text-blue-700 text-sm font-bold uppercase tracking-wider">Campaigns</p>
                                            </div>
                                            <p className="text-5xl sm:text-6xl font-extrabold bg-gradient-to-r from-blue-600 via-blue-500 to-blue-700 bg-clip-text text-transparent mb-3 leading-tight">
                                                {campaigns.length}
                                            </p>
                                            <p className="text-blue-600 font-bold text-xl mb-2">Active</p>
                                            <p className="text-slate-600 text-sm sm:text-base font-semibold">Total campaigns created</p>
                                        </div>
                                    </div>
                                </div>

                                {/* Campaigns Section Header */}
                                <div className="mb-8 sm:mb-10">
                                    <div className="flex items-center justify-between mb-4">
                                        <div>
                                            <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 mb-2">Your Campaigns</h2>
                                            <div className="h-1.5 w-32 bg-gradient-to-r from-emerald-500 via-emerald-400 to-emerald-300 rounded-full shadow-lg shadow-emerald-200"></div>
                                        </div>
                                        <div className="hidden sm:flex items-center gap-2.5 px-5 py-2.5 bg-gradient-to-r from-emerald-50 to-emerald-100 rounded-full border-2 border-emerald-200 shadow-md">
                                            <div className="w-2.5 h-2.5 bg-emerald-500 rounded-full animate-pulse shadow-sm"></div>
                                            <span className="text-sm font-bold text-emerald-700">{campaigns.length} Active</span>
                                        </div>
                                    </div>
                                </div>

                                {loading && (
                                    <div className="py-20 sm:py-24 text-center">
                                        <div className="inline-flex items-center gap-4 px-6 py-4 bg-white rounded-2xl shadow-lg">
                                            <div className="w-10 h-10 border-4 border-emerald-100 border-t-emerald-600 rounded-full animate-spin"></div>
                                            <p className="text-slate-700 text-lg sm:text-xl font-semibold">Loading your campaigns...</p>
                                        </div>
                                    </div>
                                )}

                                {!loading && campaigns.length === 0 && (
                                    <div className="bg-gradient-to-br from-white via-slate-50 to-emerald-50/30 rounded-3xl border-2 border-slate-300/60 p-14 sm:p-20 text-center shadow-2xl">
                                        <div className="inline-flex items-center justify-center w-24 h-24 rounded-3xl bg-gradient-to-br from-slate-200 via-emerald-100 to-emerald-200 mb-8 shadow-xl">
                                            <svg className="w-12 h-12 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 4v16m8-8H4" />
                                            </svg>
                                        </div>
                                        <h3 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mb-4">No campaigns yet</h3>
                                        <p className="text-slate-600 text-lg sm:text-xl mb-8 max-w-lg mx-auto font-medium leading-relaxed">
                                            Start your first campaign and begin making a difference in your community.
                                        </p>
                                        <Link
                                            href="/"
                                            className="inline-flex items-center gap-3 px-8 py-4 bg-gradient-to-r from-emerald-600 via-emerald-500 to-emerald-700 text-white rounded-2xl font-bold text-lg hover:from-emerald-700 hover:via-emerald-600 hover:to-emerald-800 transition-all shadow-xl shadow-emerald-300/50 hover:shadow-2xl hover:-translate-y-1"
                                        >
                                            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 4v16m8-8H4" />
                                            </svg>
                                            Start Your First Campaign
                                        </Link>
                                    </div>
                                )}

                                {!loading && campaigns.length > 0 && (
                                    <div className="space-y-6 sm:space-y-8">
                                        {campaigns.map((c) => {
                                            const progress = c.goal > 0 ? Math.min((c.raised / c.goal) * 100, 100) : 0;
                                            const isFunded = c.raised >= c.goal;
                                            const isBusy = updatingId === c.id;
                                            return (
                                                <div
                                                    key={c.id}
                                                    className="group bg-gradient-to-br from-white via-slate-50/50 to-white rounded-3xl border-2 border-slate-300/60 p-8 sm:p-10 shadow-2xl shadow-slate-200/50 hover:border-emerald-400/80 hover:shadow-3xl hover:shadow-emerald-200/60 transition-all duration-500 hover:-translate-y-2 overflow-hidden"
                                                >
                                                    <div className="absolute inset-0 bg-gradient-to-br from-emerald-50/0 via-emerald-50/0 to-emerald-50/0 group-hover:from-emerald-50/30 group-hover:via-emerald-50/20 group-hover:to-emerald-50/10 transition-all duration-500 pointer-events-none"></div>
                                                    <div className="relative flex flex-col sm:flex-row gap-6 sm:gap-8">
                                                        <Link
                                                            href={`/campaigns/${c.id}`}
                                                            className="relative w-full sm:w-48 h-64 sm:h-48 rounded-2xl overflow-hidden flex-shrink-0 bg-gradient-to-br from-slate-100 via-slate-200 to-emerald-100 group-hover:scale-105 transition-transform duration-500 shadow-xl"
                                                        >
                                                            <Image
                                                                src={c.image}
                                                                alt={c.title}
                                                                fill
                                                                className="object-cover"
                                                                sizes="(max-width: 640px) 100vw, 192px"
                                                            />
                                                            <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-black/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                                                            <div className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity duration-500">
                                                                <div className="bg-white/90 backdrop-blur-sm rounded-lg px-2 py-1">
                                                                    <svg className="w-5 h-5 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                                                                    </svg>
                                                                </div>
                                                            </div>
                                                        </Link>
                                                        <div className="flex-1 min-w-0">
                                                            <div className="flex items-start justify-between gap-4 mb-4">
                                                                <div className="flex-1 min-w-0">
                                                                    <Link
                                                                        href={`/campaigns/${c.id}`}
                                                                        className="block group-hover:text-emerald-600 transition-colors duration-300"
                                                                    >
                                                                        <h3 className="font-extrabold text-2xl sm:text-3xl text-slate-900 mb-3 line-clamp-2 leading-tight">{c.title}</h3>
                                                                    </Link>
                                                                    <div className="flex items-center gap-3 flex-wrap mb-4">
                                                                        <span className="inline-flex items-center gap-2 px-4 py-1.5 bg-gradient-to-r from-emerald-50 to-emerald-100 text-emerald-700 rounded-xl text-sm font-bold shadow-md border border-emerald-200">
                                                                            <span className="w-2 h-2 bg-emerald-500 rounded-full shadow-sm"></span>
                                                                            {c.category}
                                                                        </span>
                                                                        <span className="text-slate-600 text-sm sm:text-base font-semibold flex items-center gap-2">
                                                                            <svg className="w-5 h-5 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                                                                            </svg>
                                                                            {c.location}
                                                                        </span>
                                                                    </div>
                                                                </div>
                                                                {isFunded && (
                                                                    <span className="inline-flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-emerald-100 to-emerald-200 text-emerald-700 rounded-xl text-sm font-extrabold shadow-lg border-2 border-emerald-300">
                                                                        <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                                                                            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                                                                        </svg>
                                                                        Funded
                                                                    </span>
                                                                )}
                                                            </div>
                                                            
                                                            <div className="mb-6 bg-gradient-to-br from-slate-50 to-white rounded-2xl p-5 border border-slate-200 shadow-inner">
                                                                <div className="flex justify-between items-baseline mb-4">
                                                                    <div>
                                                                        <p className="text-3xl sm:text-4xl font-extrabold bg-gradient-to-r from-emerald-600 to-emerald-700 bg-clip-text text-transparent">{c.raised.toFixed(1)}</p>
                                                                        <p className="text-xs text-slate-600 font-bold mt-1">SOL raised</p>
                                                                    </div>
                                                                    <div className="text-right">
                                                                        <p className="text-2xl sm:text-3xl font-extrabold text-slate-800">{c.goal}</p>
                                                                        <p className="text-xs text-slate-600 font-bold mt-1">SOL goal</p>
                                                                    </div>
                                                                </div>
                                                                <div className="relative h-4 bg-slate-200 rounded-full overflow-hidden shadow-inner">
                                                                    <div
                                                                        className={`h-full rounded-full transition-all duration-700 ${
                                                                            isFunded 
                                                                                ? 'bg-gradient-to-r from-emerald-500 via-emerald-400 to-emerald-600' 
                                                                                : 'bg-gradient-to-r from-emerald-400 via-emerald-500 to-emerald-600'
                                                                        }`}
                                                                        style={{ width: `${progress}%` }}
                                                                    />
                                                                    <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent animate-shimmer"></div>
                                                                </div>
                                                                <p className="text-sm text-slate-600 mt-3 font-bold text-center">{progress.toFixed(1)}% funded</p>
                                                            </div>
                                                            
                                                            {!isFunded && (
                                                                <div className="flex flex-wrap gap-3">
                                                                    <button
                                                                        type="button"
                                                                        onClick={(e) => {
                                                                            e.stopPropagation();
                                                                            handleEdit(c.id);
                                                                        }}
                                                                        disabled={isBusy}
                                                                        className="inline-flex items-center gap-2.5 px-5 py-3 text-sm font-bold rounded-xl border-2 border-slate-400 text-slate-700 bg-white hover:bg-gradient-to-r hover:from-slate-50 hover:to-slate-100 hover:border-slate-500 disabled:opacity-60 transition-all shadow-md hover:shadow-lg hover:-translate-y-0.5"
                                                                    >
                                                                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                                                        </svg>
                                                                        Edit
                                                                    </button>
                                                                    <button
                                                                        type="button"
                                                                        onClick={(e) => {
                                                                            e.stopPropagation();
                                                                            handleDelete(c.id);
                                                                        }}
                                                                        disabled={isBusy}
                                                                        className="inline-flex items-center gap-2.5 px-5 py-3 text-sm font-bold rounded-xl border-2 border-red-400 text-red-700 bg-white hover:bg-gradient-to-r hover:from-red-50 hover:to-red-100 hover:border-red-500 disabled:opacity-60 transition-all shadow-md hover:shadow-lg hover:-translate-y-0.5"
                                                                    >
                                                                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                                                        </svg>
                                                                        Delete
                                                                    </button>
                                                                </div>
                                                            )}
                                                        </div>
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                )}
                            </>
                        )}
                    </div>
                </main>
            </div>
        </>
    );
}
