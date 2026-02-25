"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import Navbar from "../../components/Navbar";
import DonateButton from "../../components/DonateButton";
import { Toaster } from "react-hot-toast";

interface Campaign {
    id: string;
    title: string;
    description: string;
    goal: number;
    raised: number;
    image: string;
    walletAddress: string;
    category: string;
    endDate: string;
    organizer: string;
    location: string;
    beneficiaries?: number;
    verified?: boolean;
    tags?: string[];
    representativeName?: string;
    representativeRole?: string;
    representativePhoto?: string;
}

function getDaysRemaining(endDate: string): number {
    const end = new Date(endDate);
    const now = new Date();
    const diff = end.getTime() - now.getTime();
    return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
}

export default function CampaignDetailPage() {
    const params = useParams();
    const router = useRouter();
    const campaignId = params?.id as string;

    const [campaign, setCampaign] = useState<Campaign | null>(null);
    const [loading, setLoading] = useState(true);
    const [currentRaised, setCurrentRaised] = useState(0);

    useEffect(() => {
        if (!campaignId) {
            setLoading(false);
            return;
        }

        let cancelled = false;

        fetch("/api/campaigns")
            .then((res) => res.json())
            .then((data) => {
                if (!cancelled && Array.isArray(data.campaigns)) {
                    const found = data.campaigns.find((c: Campaign) => c.id === campaignId);
                    if (found) {
                        setCampaign(found);
                        setCurrentRaised(found.raised);
                    }
                }
            })
            .catch(() => {
                if (!cancelled) setCampaign(null);
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });

        return () => {
            cancelled = true;
        };
    }, [campaignId]);

    const handleDonationSuccess = (amount: number, newRaisedTotal?: number) => {
        if (newRaisedTotal !== undefined) {
            setCurrentRaised(newRaisedTotal);
            if (campaign) {
                setCampaign({ ...campaign, raised: newRaisedTotal });
            }
        } else if (campaign) {
            setCurrentRaised((prev) => prev + amount);
            setCampaign({ ...campaign, raised: campaign.raised + amount });
        }
    };

    if (loading) {
        return (
            <>
                <Navbar
                    onLogoClick={() => router.push("/")}
                    onStartCampaignClick={() => router.push("/#start")}
                    onBrowseCampaignsClick={() => router.push("/#campaigns")}
                />
                <main className="min-h-screen bg-slate-50/60">
                    <div className="max-w-7xl mx-auto px-4 py-12">
                        <div className="text-center py-20">
                            <p className="text-slate-600">Loading campaign...</p>
                        </div>
                    </div>
                </main>
            </>
        );
    }

    if (!campaign) {
        return (
            <>
                <Navbar
                    onLogoClick={() => router.push("/")}
                    onStartCampaignClick={() => router.push("/#start")}
                    onBrowseCampaignsClick={() => router.push("/#campaigns")}
                />
                <main className="min-h-screen bg-slate-50/60">
                    <div className="max-w-7xl mx-auto px-4 py-12">
                        <div className="text-center py-20">
                            <h1 className="text-2xl font-bold text-slate-900 mb-4">Campaign not found</h1>
                            <p className="text-slate-600 mb-6">The campaign you're looking for doesn't exist or has been removed.</p>
                            <Link
                                href="/"
                                className="inline-block px-6 py-3 bg-emerald-600 text-white rounded-lg font-medium hover:bg-emerald-700 transition"
                            >
                                Browse Campaigns
                            </Link>
                        </div>
                    </div>
                </main>
            </>
        );
    }

    const progress = campaign.goal > 0 ? Math.min((currentRaised / campaign.goal) * 100, 100) : 0;
    const daysRemaining = getDaysRemaining(campaign.endDate);

    return (
        <>
            <Toaster position="top-right" />
            <main className="min-h-screen bg-slate-50/60">
                <Navbar
                    onLogoClick={() => router.push("/")}
                    onStartCampaignClick={() => router.push("/#start")}
                    onBrowseCampaignsClick={() => router.push("/#campaigns")}
                />

                <div className="max-w-7xl mx-auto px-4 py-8">
                    {/* Back Button */}
                    <button
                        onClick={() => router.back()}
                        className="mb-6 flex items-center gap-2 text-slate-600 hover:text-slate-900 transition"
                        aria-label="Go back"
                    >
                        <svg
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            className="w-5 h-5"
                        >
                            <path d="M19 12H5M12 19l-7-7 7-7" />
                        </svg>
                        Back
                    </button>

                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                        {/* Left Column - Image & Info */}
                        <div className="lg:col-span-2">
                            <div className="bg-white rounded-xl overflow-hidden shadow-sm">
                                <div className="relative w-full h-96 bg-slate-100">
                                    <Image
                                        src={campaign.image}
                                        alt={campaign.title}
                                        fill
                                        className="object-cover"
                                        priority
                                    />
                                </div>

                                <div className="p-6">
                                    <div className="flex items-center gap-3 mb-4">
                                        <span className="px-3 py-1 text-xs font-semibold rounded-full bg-emerald-100 text-emerald-700">
                                            {campaign.category}
                                        </span>
                                        {campaign.verified && (
                                            <span className="px-3 py-1 text-xs font-semibold rounded-full bg-blue-100 text-blue-700 flex items-center gap-1">
                                                ✓ Verified
                                            </span>
                                        )}
                                    </div>

                                    <h1 className="text-3xl font-bold text-slate-900 mb-4">{campaign.title}</h1>

                                    <div className="flex flex-wrap gap-4 mb-6 text-sm text-slate-600">
                                        <div className="flex items-center gap-2">
                                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4">
                                                <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                                                <circle cx="12" cy="10" r="3" />
                                            </svg>
                                            <span>{campaign.location}</span>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4">
                                                <circle cx="12" cy="12" r="10" />
                                                <polyline points="12 6 12 12 16 14" />
                                            </svg>
                                            <span>{daysRemaining} days left</span>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-4 h-4">
                                                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                                                <circle cx="12" cy="7" r="4" />
                                            </svg>
                                            <span>by {campaign.organizer}</span>
                                        </div>
                                    </div>

                                    <p className="text-slate-700 leading-relaxed mb-6">{campaign.description}</p>

                                    {/* Representative Info */}
                                    {campaign.representativeName && (
                                        <div className="border-t border-slate-200 pt-6">
                                            <div className="flex items-center gap-4">
                                                {campaign.representativePhoto && (
                                                    <div className="w-16 h-16 rounded-full overflow-hidden bg-slate-100">
                                                        <Image
                                                            src={campaign.representativePhoto}
                                                            alt={campaign.representativeName}
                                                            width={64}
                                                            height={64}
                                                            className="w-full h-full object-cover"
                                                        />
                                                    </div>
                                                )}
                                                <div>
                                                    <p className="font-semibold text-slate-900">{campaign.representativeName}</p>
                                                    {campaign.representativeRole && (
                                                        <p className="text-sm text-slate-600">{campaign.representativeRole}</p>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* Right Column - Donation Card */}
                        <div className="lg:col-span-1">
                            <div className="bg-white rounded-xl shadow-sm p-6 sticky top-8">
                                <div className="mb-6">
                                    <div className="flex justify-between text-sm mb-2">
                                        <span className="text-slate-600">Raised</span>
                                        <span className="text-slate-600">Goal</span>
                                    </div>
                                    <div className="flex justify-between items-baseline mb-3">
                                        <span className="text-3xl font-bold text-emerald-600">{currentRaised.toFixed(2)} SOL</span>
                                        <span className="text-xl font-semibold text-slate-900">{campaign.goal} SOL</span>
                                    </div>
                                    <div className="h-3 bg-slate-100 rounded-full overflow-hidden">
                                        <div
                                            className="h-full bg-emerald-500 rounded-full transition-all duration-300"
                                            style={{ width: `${progress}%` }}
                                        />
                                    </div>
                                    <p className="text-xs text-slate-500 mt-2 text-center">
                                        {progress.toFixed(1)}% funded
                                    </p>
                                </div>

                                <DonateButton
                                    campaignId={campaign.id}
                                    walletAddress={campaign.walletAddress}
                                    campaignTitle={campaign.title}
                                    campaignRaised={currentRaised}
                                    campaignGoal={campaign.goal}
                                    onDonationSuccess={handleDonationSuccess}
                                />
                            </div>
                        </div>
                    </div>
                </div>
            </main>
        </>
    );
}
