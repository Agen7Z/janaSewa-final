"use client";

import { useState, useEffect, useCallback } from "react";
import Image from "next/image";
import Link from "next/link";
import LanguageToggle from "./LanguageToggle";
import WalletConnect from "./WalletConnect";

interface NavbarProps {
    onLogoClick?: () => void;
    onStartCampaignClick?: () => void;
    onBrowseCampaignsClick?: () => void;
}

const Navbar = ({ onLogoClick, onStartCampaignClick, onBrowseCampaignsClick }: NavbarProps) => {
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

    const handleLogoClick = () => {
        if (onLogoClick) onLogoClick();
        setMobileMenuOpen(false);
        window.scrollTo({ top: 0, behavior: "smooth" });
    };

    const toggleMobileMenu = useCallback(() => {
        setMobileMenuOpen(prev => !prev);
    }, []);

    // Close mobile menu on escape or resize
    useEffect(() => {
        const handleEsc = (e: KeyboardEvent) => { if (e.key === "Escape") setMobileMenuOpen(false); };
        const handleResize = () => { if (window.innerWidth > 768) setMobileMenuOpen(false); };
        document.addEventListener("keydown", handleEsc);
        window.addEventListener("resize", handleResize);
        return () => { document.removeEventListener("keydown", handleEsc); window.removeEventListener("resize", handleResize); };
    }, []);

    // Prevent body scroll when mobile menu is open
    useEffect(() => {
        document.body.style.overflow = mobileMenuOpen ? "hidden" : "";
        return () => { document.body.style.overflow = ""; };
    }, [mobileMenuOpen]);

    return (
        <nav className="navbar" role="navigation" aria-label="Main navigation">
            <div className="navbar-container">
                {/* Left: Nav links (desktop) + hamburger (mobile) */}
                <div className="navbar-left">
                    <button
                        type="button"
                        className={`hamburger-btn ${mobileMenuOpen ? "active" : ""}`}
                        onClick={toggleMobileMenu}
                        aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
                        aria-expanded={mobileMenuOpen}
                        aria-controls="navbar-mobile-menu"
                    >
                        <span className="hamburger-line" />
                        <span className="hamburger-line" />
                        <span className="hamburger-line" />
                    </button>

                    <div className="navbar-links-desktop">
                        <button
                            onClick={onBrowseCampaignsClick}
                            className="navbar-link"
                        >
                            Browse Campaigns
                        </button>
                        <button
                            onClick={onStartCampaignClick}
                            className="navbar-link"
                        >
                            Start Campaign
                        </button>
                        <Link href="/dashboard" className="navbar-link">
                            Dashboard
                        </Link>
                        <Link href="/verify" className="navbar-link">
                            Verify
                        </Link>
                    </div>
                </div>

                {/* Center: Logo */}
                <div className="navbar-center">
                    <Link href="/" className="navbar-brand" onClick={handleLogoClick} aria-label="Go to homepage">
                        <div className="logo-icon">
                            <Image src="/logo.png" alt="JanaSewa" width={56} height={56} className="logo-img" priority />
                        </div>
                        <span className="logo-text">JanaSewa</span>
                    </Link>
                </div>

                {/* Right: Language + wallet */}
                <div className="navbar-right">
                    <LanguageToggle />
                    <WalletConnect />
                </div>

                {/* Mobile Menu Overlay */}
                {mobileMenuOpen && (
                    <div className="mobile-menu-overlay" onClick={() => setMobileMenuOpen(false)} aria-hidden="true" />
                )}

                {/* Mobile Menu Panel */}
                <div id="navbar-mobile-menu" className={`mobile-menu ${mobileMenuOpen ? "open" : ""}`} role="dialog" aria-label="Mobile navigation menu">
                    <div className="mobile-menu-content">
                        <div className="mobile-menu-actions">
                            <button
                                onClick={() => { onBrowseCampaignsClick && onBrowseCampaignsClick(); setMobileMenuOpen(false); }}
                                className="mobile-nav-link text-left"
                            >
                                🔍 Browse Campaigns
                            </button>
                            <button
                                onClick={() => { onStartCampaignClick && onStartCampaignClick(); setMobileMenuOpen(false); }}
                                className="mobile-nav-link text-left"
                            >
                                🚀 Start Campaign
                            </button>
                            <Link href="/verify" className="mobile-nav-link" onClick={() => setMobileMenuOpen(false)}>
                                ✅ Verify Campaign
                            </Link>
                            <Link href="/dashboard" className="mobile-nav-link" onClick={() => setMobileMenuOpen(false)}>
                                📊 Dashboard
                            </Link>
                            <LanguageToggle />
                        </div>
                        <div className="mobile-wallet-connect">
                            <WalletConnect />
                        </div>
                    </div>
                </div>
            </div>
        </nav>
    );
};

export default Navbar;
