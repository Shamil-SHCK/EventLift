import { useNavigate } from 'react-router-dom';
import ThemeToggle from './ThemeToggle';
import {
    ArrowLeft,
    ShieldCheck,
    QrCode,
    Lock,
    FileCheck2,
    IndianRupee,
    ArrowRight,
} from 'lucide-react';

const PILLARS = [
    {
        icon: IndianRupee,
        title: 'Verified Payment & Transaction Trail',
        description:
            'Every sponsorship and gig payment is processed through Stripe Checkout and recorded with an atomic, deduplicated transaction log so contributions are never double-counted or lost.',
    },
    {
        icon: Lock,
        title: 'Funded-Before-Work Gig Protection',
        description:
            'For club-delivered sponsorship gigs, funds are held in platform escrow before work begins and only released after work is submitted, reviewed, and approved.',
    },
    {
        icon: QrCode,
        title: 'Claimed vs. Checked Proof',
        description:
            'Instead of relying only on estimates, EventLift separates claimed footfall from QR check-ins, deduplicates student offer scans (1 per device), and requires a 4-digit shop PIN for offer redemptions.',
    },
    {
        icon: FileCheck2,
        title: 'Deliverable Proof & Impact Reports',
        description:
            'Clubs upload deliverable proofs and post-event impact summaries directly to the event record so sponsors and alumni can verify outcomes in one place.',
    },
];

const TransparencyPromisePage = () => {
    const navigate = useNavigate();

    return (
        <div className="min-h-screen bg-slate-50 text-slate-900 font-sans flex flex-col">
            {/* Navbar */}
            <nav className="sticky top-0 z-40 bg-white/80 backdrop-blur-md border-b border-slate-200">
                <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-4">
                        <button
                            type="button"
                            onClick={() => navigate('/')}
                            className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
                        >
                            <ArrowLeft className="w-4 h-4" /> Home
                        </button>
                        <div
                            onClick={() => navigate('/')}
                            className="text-xl font-bold font-heading text-blue-600 tracking-tight cursor-pointer"
                        >
                            EventLift
                        </div>
                    </div>

                    <div className="flex items-center gap-3">
                        <ThemeToggle compact />
                        <button
                            type="button"
                            onClick={() => navigate('/events')}
                            className="hidden sm:inline-flex px-3.5 py-2 text-sm font-semibold text-slate-700 hover:text-slate-900 rounded-lg transition-colors cursor-pointer"
                        >
                            Browse Events
                        </button>
                        <button
                            type="button"
                            onClick={() => navigate('/about')}
                            className="hidden sm:inline-flex px-3.5 py-2 text-sm font-semibold text-slate-700 hover:text-slate-900 rounded-lg transition-colors cursor-pointer"
                        >
                            About
                        </button>
                        <button
                            type="button"
                            onClick={() => navigate('/login')}
                            className="px-4 py-2 text-sm font-semibold text-blue-600 hover:bg-blue-50 rounded-lg transition-colors cursor-pointer"
                        >
                            Login
                        </button>
                        <button
                            type="button"
                            onClick={() => navigate('/register')}
                            className="px-4 py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-sm transition-all cursor-pointer"
                        >
                            Register
                        </button>
                    </div>
                </div>
            </nav>

            {/* Main Content */}
            <main className="flex-1 px-6 py-16">
                <div className="max-w-4xl mx-auto space-y-10 animate-fadeIn">
                    <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-8 sm:p-12 text-center space-y-4">
                        <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-blue-50 text-blue-600 mx-auto">
                            <ShieldCheck className="w-7 h-7" />
                        </div>
                        <h1 className="text-4xl sm:text-5xl font-bold font-heading text-slate-900">
                            Our Transparency Promise
                        </h1>
                        <p className="text-base sm:text-lg text-slate-600 max-w-2xl mx-auto leading-relaxed">
                            Campus sponsorship works best when clubs, businesses, and alumni share the same verified picture of where funds go and what outcomes were delivered.
                        </p>
                    </div>

                    <div className="grid sm:grid-cols-2 gap-6">
                        {PILLARS.map((pillar) => (
                            <div
                                key={pillar.title}
                                className="bg-white rounded-2xl border border-slate-200 p-7 shadow-sm space-y-3"
                            >
                                <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                                    <pillar.icon className="w-5 h-5" />
                                </div>
                                <h2 className="text-lg font-bold font-heading text-slate-900">
                                    {pillar.title}
                                </h2>
                                <p className="text-sm text-slate-600 leading-relaxed">
                                    {pillar.description}
                                </p>
                            </div>
                        ))}
                    </div>

                    <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center space-y-4">
                        <h2 className="text-xl font-bold font-heading text-slate-900">
                            See Verified Campus Events in Action
                        </h2>
                        <p className="text-sm text-slate-600 max-w-xl mx-auto">
                            Browse upcoming college events or sign in to sponsor, track deliverables, and view impact reports.
                        </p>
                        <div className="flex flex-wrap justify-center gap-3 pt-2">
                            <button
                                type="button"
                                onClick={() => navigate('/events')}
                                className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-all inline-flex items-center gap-2 cursor-pointer"
                            >
                                Browse Events <ArrowRight className="w-4 h-4" />
                            </button>
                            <button
                                type="button"
                                onClick={() => navigate('/login')}
                                className="px-6 py-2.5 rounded-xl border border-slate-200 text-slate-700 hover:text-slate-900 text-sm font-semibold transition-all cursor-pointer"
                            >
                                Sign In
                            </button>
                        </div>
                    </div>
                </div>
            </main>
        </div>
    );
};

export default TransparencyPromisePage;
