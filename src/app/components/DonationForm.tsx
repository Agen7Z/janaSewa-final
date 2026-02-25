import { useState } from 'react';
import { useWallet } from '@solana/wallet-adapter-react';
import { WalletMultiButton } from '@solana/wallet-adapter-react-ui';
import { useDonate } from '@/hooks/useDonate';
import toast from 'react-hot-toast';
import confetti from 'canvas-confetti';

const PRESET_AMOUNTS = [0.1, 0.5, 1, 5];

export function DonationForm() {
    const { connected } = useWallet();
    const { donate, loading } = useDonate();
    const [amount, setAmount] = useState<number>(0.5);
    const [customAmount, setCustomAmount] = useState<string>('');
    const [donorName, setDonorName] = useState<string>('');
    const [message, setMessage] = useState<string>('');
    const [useCustom, setUseCustom] = useState(false);
    const [showNameField, setShowNameField] = useState(false);

    const handleConfetti = () => {
        // Fire confetti from the center
        const duration = 2000;
        const animationEnd = Date.now() + duration;

        // Create confetti burst function
        const randomInRange = (min: number, max: number) => Math.random() * (max - min) + min;

        const interval: any = setInterval(function () {
            const timeLeft = animationEnd - Date.now();

            if (timeLeft <= 0) {
                return clearInterval(interval);
            }

            const particleCount = 50 * (timeLeft / duration);
            // since particles fall down, start a bit higher than random
            confetti({
                startVelocity: 30,
                spread: 360,
                ticks: 60,
                zIndex: 9999, // Ensure it's on top of modals/toasts
                particleCount,
                origin: { x: randomInRange(0.1, 0.3), y: Math.random() - 0.2 },
                colors: ['#DC143C', '#003893', '#FFFFFF', '#CB4154', '#22A35D'] // Nepal theme colors
            });
            confetti({
                startVelocity: 30,
                spread: 360,
                ticks: 60,
                zIndex: 9999,
                particleCount,
                origin: { x: randomInRange(0.7, 0.9), y: Math.random() - 0.2 },
                colors: ['#DC143C', '#003893', '#FFFFFF', '#CB4154', '#22A35D']
            });
        }, 250);
    };

    const handleDonate = async () => {
        const donationAmount = useCustom ? parseFloat(customAmount) : amount;

        if (isNaN(donationAmount) || donationAmount <= 0) {
            toast.error('Please enter a valid amount');
            return;
        }

        const tx = await donate(donationAmount, message);

        if (tx) {
            // Fire confetti on success!
            handleConfetti();

            // Reset form
            setMessage('');
            setDonorName('');
            setShowNameField(false);
            setCustomAmount('');
            setUseCustom(false);
            setAmount(0.5);
        }
    };

    if (!connected) {
        return (
            <div className="mx-auto max-w-md rounded-2xl border border-emerald-100 bg-white/90 p-8 text-center shadow-md">
                <h3 className="mb-4 text-2xl font-bold text-slate-900">Support This Cause</h3>
                <p className="mb-6 text-sm text-slate-600">
                    Connect your wallet to make a secure donation on Solana.
                </p>
                <div className="flex justify-center">
                    <WalletMultiButton className="!h-11 !rounded-full !bg-emerald-600 !px-6 !text-sm !font-semibold hover:!bg-emerald-700 transition hover:scale-[1.02] active:scale-95 shadow-md" />
                </div>
            </div>
        );
    }

    return (
        <div className="relative mx-auto max-w-md overflow-hidden rounded-2xl border border-emerald-100 bg-white/95 p-8 shadow-lg">
            {/* Background decoration */}
            <div className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-bl-full bg-emerald-200/50" />

            <h2 className="relative z-10 mb-6 text-center text-3xl font-bold text-slate-900">Make a Donation</h2>

            {/* Preset Amounts */}
            <div className="relative z-10 mb-6">
                <label className="mb-3 block text-sm font-medium text-slate-700">
                    Select Amount (SOL)
                </label>
                <div className="grid grid-cols-4 gap-3">
                    {PRESET_AMOUNTS.map((preset) => (
                        <button
                            key={preset}
                            onClick={() => {
                                setAmount(preset);
                                setUseCustom(false);
                            }}
                            className={`rounded-lg border-2 py-3 px-4 text-sm font-semibold transition-all duration-200 active:scale-95 ${
                                !useCustom && amount === preset
                                    ? 'border-emerald-500 bg-emerald-50 text-emerald-700 shadow-sm scale-[1.02]'
                                    : 'border-slate-200 bg-white text-slate-600 hover:border-emerald-300 hover:text-emerald-700'
                            }`}
                        >
                            {preset} ◎
                        </button>
                    ))}
                </div>
            </div>

            {/* Custom Amount */}
            <div className="relative z-10 mb-6">
                <label className="flex items-center mb-2 cursor-pointer group">
                    <input
                        type="checkbox"
                        checked={useCustom}
                        onChange={(e) => setUseCustom(e.target.checked)}
                        className="mr-2 w-4 h-4 rounded transition-colors accent-[#DC143C]"
                    />
                    <span className="text-sm font-medium text-slate-700 group-hover:text-emerald-700 transition-colors">
                        Enter Custom Amount
                    </span>
                </label>

                <div className={`overflow-hidden transition-all duration-300 ease-in-out ${useCustom ? 'max-h-20 opacity-100 mt-2' : 'max-h-0 opacity-0'}`}>
                    <div className="relative">
                        <input
                            type="number"
                            value={customAmount}
                            onChange={(e) => setCustomAmount(e.target.value)}
                            placeholder="0.00"
                            step="0.01"
                            min="0.0001"
                            className="w-full rounded-lg border-2 border-slate-200 bg-white py-3 pl-4 pr-12 font-mono text-sm text-slate-900 outline-none ring-emerald-200 placeholder:text-slate-400 focus:border-emerald-400 focus:ring-2"
                        />
                        <span className="absolute right-4 top-1/2 -translate-y-1/2 font-bold text-slate-400">
                            SOL
                        </span>
                    </div>
                </div>
            </div>

            {/* Donor Name (Optional) */}
            <div className="relative z-10 mb-4">
                <label className="flex items-center mb-2 cursor-pointer group">
                    <input
                        type="checkbox"
                        checked={showNameField}
                        onChange={(e) => setShowNameField(e.target.checked)}
                        className="mr-2 w-4 h-4 rounded transition-colors accent-[#DC143C]"
                    />
                    <span className="text-sm font-medium text-slate-700 group-hover:text-emerald-700 transition-colors">
                        Add your name (appears publicly)
                    </span>
                </label>

                <div className={`overflow-hidden transition-all duration-300 ease-in-out ${showNameField ? 'max-h-20 opacity-100 mt-2' : 'max-h-0 opacity-0'}`}>
                    <input
                        type="text"
                        value={donorName}
                        onChange={(e) => setDonorName(e.target.value.slice(0, 50))}
                        placeholder="Your name or nickname"
                        maxLength={50}
                        className="w-full rounded-lg border-2 border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none ring-emerald-200 placeholder:text-slate-400 focus:border-emerald-400 focus:ring-2 transition-all"
                    />
                </div>
            </div>

            {/* Message */}
            <div className="relative z-10 mb-8">
                <label className="mb-2 block text-sm font-medium text-slate-700">
                    Message to Fund (Optional)
                </label>
                <textarea
                    value={message}
                    onChange={(e) => setMessage(e.target.value.slice(0, 280))}
                    placeholder="Share your support... / आफ्नो सहयोग साझा गर्नुहोस्..."
                    maxLength={280}
                    rows={3}
                    className="w-full resize-none rounded-lg border-2 border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none ring-emerald-200 placeholder:text-slate-400 focus:border-emerald-400 focus:ring-2 transition-all"
                />
                <div className="mt-1 flex justify-end">
                    <span
                        className={`text-xs ${
                            message.length > 250 ? 'font-bold text-amber-600' : 'text-slate-400'
                        }`}
                    >
                        {message.length}/280
                    </span>
                </div>
            </div>

            {/* Donate Button */}
            <button
                onClick={handleDonate}
                disabled={loading}
                className="group relative w-full overflow-hidden rounded-xl bg-gradient-to-r from-emerald-600 to-teal-500 py-4 px-6 text-lg font-bold text-white shadow-lg transition-all duration-300 hover:-translate-y-1 hover:from-emerald-700 hover:to-teal-600 active:translate-y-0 disabled:from-slate-300 disabled:to-slate-400 disabled:cursor-not-allowed"
                aria-busy={loading}
            >
                <div className="absolute inset-0 h-full w-full bg-white opacity-0 transition-opacity duration-300 group-hover:opacity-10" />
                {loading ? (
                    <span className="flex items-center justify-center">
                        <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        Processing Transaction...
                    </span>
                ) : (
                    <span className="flex items-center justify-center gap-2">
                        <span>✨ Donate {useCustom ? customAmount || '0' : amount} SOL</span>
                    </span>
                )}
            </button>

            <p className="mt-6 flex cursor-help items-center justify-center gap-1 text-center text-xs text-slate-400">
                <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="opacity-70 group-hover:opacity-100 transition-opacity">
                    <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
                    <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                </svg>
                Secured by Solana Blockchain
            </p>
        </div>
    );
}
