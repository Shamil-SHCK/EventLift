import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getEvents } from '../services/api';
import ThemeToggle from './ThemeToggle';
import { Calendar, MapPin, Building2, Users, Search, ArrowRight, ArrowLeft } from 'lucide-react';

const PublicEvents = () => {
    const navigate = useNavigate();
    const [events, setEvents] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [search, setSearch] = useState('');
    const [selectedCategory, setSelectedCategory] = useState('All');

    useEffect(() => {
        const loadEvents = async () => {
            try {
                setLoading(true);
                const data = await getEvents();
                const startOfToday = new Date();
                startOfToday.setHours(0, 0, 0, 0);

                const upcoming = (Array.isArray(data) ? data : [])
                    .filter((ev) => {
                        if (ev.status === 'completed' || ev.status === 'cancelled') return false;
                        if (!ev.date) return true;
                        const evDate = new Date(ev.date);
                        return !Number.isNaN(evDate.getTime()) && evDate >= startOfToday;
                    })
                    .sort((a, b) => new Date(a.date) - new Date(b.date));

                setEvents(upcoming);
            } catch (err) {
                setError(err.message || 'Unable to load upcoming events.');
            } finally {
                setLoading(false);
            }
        };

        loadEvents();
    }, []);

    const categories = useMemo(() => {
        const set = new Set(['All']);
        events.forEach((ev) => {
            if (ev.category) set.add(ev.category);
        });
        return Array.from(set);
    }, [events]);

    const filteredEvents = useMemo(() => {
        const q = search.trim().toLowerCase();
        return events.filter((ev) => {
            const matchesCategory = selectedCategory === 'All' || ev.category === selectedCategory;
            if (!matchesCategory) return false;
            if (!q) return true;
            const title = (ev.title || '').toLowerCase();
            const club = (ev.organizer?.clubName || ev.organizer?.name || '').toLowerCase();
            const college = (ev.organizer?.collegeName || '').toLowerCase();
            const location = (ev.location || '').toLowerCase();
            return title.includes(q) || club.includes(q) || college.includes(q) || location.includes(q);
        });
    }, [events, search, selectedCategory]);

    return (
        <div className="min-h-screen bg-slate-50 text-slate-900 font-sans">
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

            <main className="max-w-7xl mx-auto px-6 py-10">
                <div className="mb-8">
                    <h1 className="text-3xl lg:text-4xl font-bold font-heading text-slate-900 mb-2">
                        Upcoming Campus Events
                    </h1>
                    <p className="text-slate-600">
                        Explore current upcoming events, see which college and club is hosting each one, and sign in to view full details or sponsor.
                    </p>
                </div>

                {/* Search & Category Filter */}
                <div className="bg-white rounded-2xl border border-slate-200 p-4 mb-8 flex flex-col md:flex-row gap-4 items-stretch md:items-center justify-between">
                    <div className="relative flex-1 max-w-md">
                        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search by event, club, or college..."
                            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm outline-none"
                        />
                    </div>

                    <div className="flex flex-wrap gap-2">
                        {categories.map((cat) => (
                            <button
                                key={cat}
                                type="button"
                                onClick={() => setSelectedCategory(cat)}
                                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                                    selectedCategory === cat
                                        ? 'bg-blue-600 text-white'
                                        : 'bg-slate-100 text-slate-700 hover:text-slate-900'
                                }`}
                            >
                                {cat}
                            </button>
                        ))}
                    </div>
                </div>

                {error && (
                    <div className="mb-6 p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm font-medium">
                        {error}
                    </div>
                )}

                {loading ? (
                    <div className="flex justify-center py-16">
                        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
                    </div>
                ) : filteredEvents.length === 0 ? (
                    <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
                        <p className="text-slate-600 font-medium mb-4">
                            No upcoming events match your search right now.
                        </p>
                        <button
                            type="button"
                            onClick={() => navigate('/login')}
                            className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-xl transition-all cursor-pointer"
                        >
                            Sign In to Explore More
                        </button>
                    </div>
                ) : (
                    <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-7">
                        {filteredEvents.map((event) => {
                            const budget = Number(event.budget) || 0;
                            const raised = Number(event.raised) || 0;
                            const percent = budget > 0 ? Math.min(100, Math.round((raised / budget) * 100)) : 0;
                            const clubName = event.organizer?.clubName || event.organizer?.name || 'Student Club';
                            const collegeName = event.organizer?.collegeName || 'College Campus';

                            return (
                                <div
                                    key={event._id}
                                    className="bg-white rounded-2xl overflow-hidden border border-slate-200 shadow-sm hover:shadow-lg transition-all duration-300 flex flex-col"
                                >
                                    <div className="h-44 bg-slate-100 relative overflow-hidden">
                                        {event.poster?.url || (typeof event.poster === 'string' && event.poster) ? (
                                            <img
                                                src={event.poster?.url || event.poster}
                                                alt={event.title}
                                                className="w-full h-full object-cover"
                                            />
                                        ) : (
                                            <div
                                                className="w-full h-full flex items-center justify-center px-6 text-center"
                                                style={{
                                                    background: 'linear-gradient(135deg, #2b5b84 0%, #1d3c57 100%)',
                                                    color: '#ece9e1',
                                                }}
                                            >
                                                <span className="font-heading font-bold text-lg line-clamp-2">{event.title}</span>
                                            </div>
                                        )}
                                        {event.category && (
                                            <div className="absolute top-3 right-3 bg-white/90 backdrop-blur-sm px-2.5 py-1 rounded-md text-xs font-bold text-slate-800 uppercase tracking-wide border border-slate-200">
                                                {event.category}
                                            </div>
                                        )}
                                    </div>

                                    <div className="p-6 flex-1 flex flex-col justify-between gap-5">
                                        <div className="space-y-3">
                                            <h2 className="text-xl font-bold font-heading text-slate-900 line-clamp-1">
                                                {event.title}
                                            </h2>

                                            <div className="space-y-1.5 text-sm">
                                                <div className="flex items-center gap-2 text-slate-700 font-medium">
                                                    <Building2 className="w-4 h-4 text-blue-600 shrink-0" />
                                                    <span className="truncate">{collegeName}</span>
                                                </div>
                                                <div className="flex items-center gap-2 text-slate-600">
                                                    <Users className="w-4 h-4 text-slate-500 shrink-0" />
                                                    <span className="truncate">Hosted by {clubName}</span>
                                                </div>
                                                {event.date && (
                                                    <div className="flex items-center gap-2 text-slate-600">
                                                        <Calendar className="w-4 h-4 text-slate-500 shrink-0" />
                                                        <span>
                                                            {new Date(event.date).toLocaleDateString(undefined, {
                                                                day: 'numeric',
                                                                month: 'short',
                                                                year: 'numeric',
                                                            })}
                                                        </span>
                                                    </div>
                                                )}
                                                {event.location && (
                                                    <div className="flex items-center gap-2 text-slate-600">
                                                        <MapPin className="w-4 h-4 text-slate-500 shrink-0" />
                                                        <span className="truncate">{event.location}</span>
                                                    </div>
                                                )}
                                            </div>

                                            <div className="pt-2 space-y-2">
                                                <div className="flex justify-between text-xs font-semibold">
                                                    <span className="text-slate-700">₹{raised.toLocaleString()} raised</span>
                                                    <span className="text-slate-500">of ₹{budget.toLocaleString()}</span>
                                                </div>
                                                <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                                                    <div
                                                        className="h-full bg-blue-600 rounded-full"
                                                        style={{ width: `${percent}%` }}
                                                    ></div>
                                                </div>
                                                <div className="text-right text-xs text-slate-500 font-medium">
                                                    {percent}% Funded
                                                </div>
                                            </div>
                                        </div>

                                        <button
                                            type="button"
                                            onClick={() => navigate('/login')}
                                            className="w-full py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-all inline-flex items-center justify-center gap-2 cursor-pointer"
                                        >
                                            View Further Details <ArrowRight className="w-4 h-4" />
                                        </button>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </main>
        </div>
    );
};

export default PublicEvents;
