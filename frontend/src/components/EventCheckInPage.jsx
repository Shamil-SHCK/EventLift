import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { checkInEvent } from '../services/api';
import { CheckCircle2, Loader2, Users } from 'lucide-react';

const getVisitorId = () => {
    const key = 'eventlift_visitor_id';
    let id = localStorage.getItem(key);
    if (!id) {
        id = (crypto?.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`);
        localStorage.setItem(key, id);
    }
    return id;
};

const EventCheckInPage = () => {
    const { id } = useParams();
    const [info, setInfo] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        const run = async () => {
            try {
                const res = await checkInEvent(id, getVisitorId());
                setInfo(res);
            } catch (err) {
                setError(err.message || 'Check-in failed');
            } finally {
                setLoading(false);
            }
        };
        run();
    }, [id]);

    if (loading) {
        return (
            <div className="min-h-screen bg-slate-50 flex items-center justify-center">
                <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
            </div>
        );
    }

    if (error || !info) {
        return (
            <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
                <div className="bg-white rounded-2xl p-8 border border-slate-200 max-w-sm w-full text-center font-semibold text-slate-700">
                    {error || 'Event not found'}
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl border border-slate-200 p-8 max-w-md w-full text-center space-y-4 shadow-sm">
                <div className="w-14 h-14 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto">
                    <CheckCircle2 className="w-8 h-8" />
                </div>
                <h1 className="text-2xl font-bold text-slate-900">
                    {info.alreadyCheckedIn ? 'Already Checked In' : 'Checked In!'}
                </h1>
                <p className="text-slate-600 text-sm">
                    {info.title} · {info.location}
                </p>
                <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-50 text-blue-800 text-sm font-bold">
                    <Users className="w-4 h-4" /> {info.checkedFootfall} Checked-In Attendees
                </div>
            </div>
        </div>
    );
};

export default EventCheckInPage;
