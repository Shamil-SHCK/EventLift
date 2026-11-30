import { useNavigate } from 'react-router-dom';
import ThemeToggle from './ThemeToggle';
import { ArrowLeft, HeartHandshake, Users } from 'lucide-react';

const TEAM_MEMBERS = [
    'Muhammed Fawas K',
    'Shamil Hanan C K',
    'Nuhman Ashraf',
    'Afrah Shad E K',
];

const AboutPage = () => {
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

            {/* Center-Aligned About Content */}
            <main className="flex-1 flex items-center justify-center px-6 py-16">
                <article className="max-w-3xl w-full bg-white rounded-3xl border border-slate-200 shadow-sm p-8 sm:p-14 text-center space-y-8 animate-fadeIn">
                    <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-blue-50 text-blue-600 mx-auto">
                        <HeartHandshake className="w-7 h-7" />
                    </div>

                    <div className="space-y-3">
                        <h1 className="text-4xl sm:text-5xl font-bold font-heading text-slate-900">
                            About Us
                        </h1>
                        <p className="text-lg sm:text-xl font-semibold text-blue-600">
                            It started as an academic project. It grew into a dream.
                        </p>
                    </div>

                    <div className="space-y-5 text-base sm:text-lg text-slate-700 leading-relaxed max-w-2xl mx-auto">
                        <p>
                            EventLift began as our B.Tech mini project at Government Engineering College Idukki. We saw that our college clubs often had great ideas for events but struggled to find the support to bring them to life. At the same time, businesses and alumni wanted to reach students and give back, but didn&apos;t always know where to begin.
                        </p>
                        <p>
                            So we set out to build a bridge between them: a platform where clubs can showcase their events, sponsors can discover and support them, and everyone can see the difference that support makes.
                        </p>
                        <p>
                            What began as coursework is now something we want to take further. Our goal is to make campus sponsorship simple, transparent and trustworthy, so that no good event is held back by a lack of connections.
                        </p>
                    </div>

                    <div className="pt-6 border-t border-slate-200 space-y-5">
                        <div className="inline-flex items-center justify-center gap-2 text-xl font-bold font-heading text-slate-900">
                            <Users className="w-5 h-5 text-blue-600" />
                            <h2>Meet the Team</h2>
                        </div>

                        <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-lg mx-auto">
                            {TEAM_MEMBERS.map((member) => (
                                <li
                                    key={member}
                                    className="px-4 py-3 rounded-xl bg-slate-50 border border-slate-200 font-semibold text-slate-800"
                                >
                                    {member}
                                </li>
                            ))}
                        </ul>
                    </div>

                    <p className="pt-4 text-base sm:text-lg font-semibold text-slate-800">
                        From a classroom project to a platform for campuses. We&apos;re just getting started.
                    </p>
                </article>
            </main>
        </div>
    );
};

export default AboutPage;
