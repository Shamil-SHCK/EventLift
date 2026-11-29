import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Rocket, Calendar, MapPin, Share2, X, Copy, Check } from 'lucide-react';
import { createSponsorLink, getEventSponsorLinks } from '../services/api';

const ClubEventList = ({ events, handleViewSponsors, handleEditEvent, handleDeleteEvent, openCreateModal }) => {
    const navigate = useNavigate();
    const [linkModalEvent, setLinkModalEvent] = useState(null);
    const [existingLinks, setExistingLinks] = useState([]);
    const [linkForm, setLinkForm] = useState({ sponsorName: '', offerTitle: '', amount: '' });
    const [creatingLink, setCreatingLink] = useState(false);
    const [copiedId, setCopiedId] = useState(null);

    const openSponsorLinkModal = async (event) => {
        setLinkModalEvent(event);
        setLinkForm({ sponsorName: '', offerTitle: '', amount: '' });
        try {
            const links = await getEventSponsorLinks(event._id);
            setExistingLinks(links || []);
        } catch {
            setExistingLinks([]);
        }
    };

    const handleCreateLink = async (e) => {
        e.preventDefault();
        if (!linkModalEvent) return;
        try {
            setCreatingLink(true);
            const created = await createSponsorLink({
                eventId: linkModalEvent._id,
                sponsorName: linkForm.sponsorName,
                offerTitle: linkForm.offerTitle,
                amount: Number(linkForm.amount)
            });
            setExistingLinks((prev) => [created, ...prev]);
            setLinkForm({ sponsorName: '', offerTitle: '', amount: '' });
        } finally {
            setCreatingLink(false);
        }
    };

    const copySponsorUrl = (token, id) => {
        const url = `${window.location.origin}/s/${token}`;
        navigator.clipboard.writeText(url);
        setCopiedId(id);
        setTimeout(() => setCopiedId(null), 2000);
    };
    if (events.length === 0) {
        return (
            <div className="bg-white rounded-2xl p-12 text-center border dashed border-slate-200">
                <div className="w-16 h-16 bg-slate-50 text-slate-400 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Rocket className="w-8 h-8" />
                </div>
                <h3 className="text-lg font-bold text-slate-900 mb-2">Create Your First Event</h3>
                <p className="text-slate-500 max-w-md mx-auto mb-6">Start by creating an event to attract sponsors and manage your fundraising campaigns effectively.</p>
                <button onClick={openCreateModal} className="px-6 py-2.5 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700 transition-colors shadow-lg shadow-blue-500/20">
                    Create Event
                </button>
            </div>
        );
    }

    return (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {events.map(event => (
                <div key={event._id} className="bg-white rounded-2xl border border-slate-100 overflow-hidden hover:shadow-xl transition-all group">
                    <div className="h-48 bg-slate-100 relative overflow-hidden">
                        {event.poster ? (
                            <img src={`${event.poster}`} alt={event.title} className="w-full h-full object-cover" />
                        ) : (
                            <div className="w-full h-full flex items-center justify-center bg-slate-200 text-slate-400">
                                <Rocket className="w-12 h-12" />
                            </div>
                        )}
                        <div className="absolute top-4 right-4 bg-white/90 backdrop-blur text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider text-slate-700">
                            {event.category}
                        </div>
                    </div>
                    <div className="p-6">
                        <h3 className="text-xl font-bold font-heading text-slate-900 mb-2 truncate" title={event.title}>{event.title}</h3>
                        <div className="flex items-center gap-4 text-sm text-slate-500 mb-4">
                            <div className="flex items-center gap-1"><Calendar className="w-4 h-4" /> {new Date(event.date).toLocaleDateString()}</div>
                            <div className="flex items-center gap-1"><MapPin className="w-4 h-4" /> {event.location}</div>
                        </div>
                        <div className="mb-6">
                            <div className="flex justify-between text-sm font-semibold mb-1">
                                <span className="text-slate-700">₹{event.raised || 0} raised</span>
                                <span className="text-slate-400">Target: ₹{event.budget}</span>
                            </div>
                            <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                                <div
                                    className="h-full bg-blue-600 rounded-full"
                                    style={{ width: `${Math.min(100, ((event.raised || 0) / event.budget) * 100)}%` }}
                                ></div>
                            </div>
                        </div>
                        <div className="flex gap-2">
                            <button
                                onClick={() => handleViewSponsors(event)}
                                className="flex-1 py-2.5 rounded-lg border border-slate-200 font-semibold text-slate-600 hover:bg-slate-50 transition-colors"
                            >
                                Sponsors
                            </button>
                            <button
                                onClick={() => handleEditEvent(event)}
                                className="flex-1 py-2.5 rounded-lg bg-slate-900 text-white font-semibold hover:bg-slate-800 transition-colors"
                            >
                                Edit
                            </button>
                        </div>
                        <button
                            onClick={() => navigate(`/events/${event._id}/impact`)}
                            className="w-full mt-2 py-2.5 rounded-lg bg-teal-600 text-white font-semibold hover:bg-teal-700 transition-colors shadow-lg shadow-teal-500/20"
                        >
                            Manage Impact & Transparency
                        </button>
                        <button
                            onClick={() => openSponsorLinkModal(event)}
                            className="w-full mt-2 py-2.5 rounded-lg bg-indigo-50 text-indigo-700 font-semibold hover:bg-indigo-100 transition-colors text-sm flex items-center justify-center gap-1.5"
                        >
                            <Share2 className="w-4 h-4" /> WhatsApp Sponsor Link
                        </button>
                        {event.sponsors && event.sponsors.length > 0 ? (
                            <button
                                disabled
                                className="w-full mt-2 py-2 rounded-lg bg-slate-100 text-slate-400 font-semibold cursor-not-allowed text-sm"
                                title="Cannot delete events that have received sponsorships"
                            >
                                Deletion Locked (Sponsored)
                            </button>
                        ) : (
                            <button
                                onClick={() => handleDeleteEvent(event._id)}
                                className="w-full mt-2 py-2 rounded-lg bg-red-50 text-red-600 font-semibold hover:bg-red-100 transition-colors text-sm"
                            >
                                Delete Event
                            </button>
                        )}
                    </div>
                </div>
            ))}

            {linkModalEvent && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
                    <div className="bg-white rounded-2xl w-full max-w-lg p-6 shadow-2xl max-h-[90vh] overflow-y-auto space-y-4">
                        <div className="flex items-center justify-between">
                            <div>
                                <h3 className="text-lg font-bold text-slate-900">WhatsApp Sponsor Link</h3>
                                <p className="text-xs text-slate-500">{linkModalEvent.title}</p>
                            </div>
                            <button onClick={() => setLinkModalEvent(null)} className="p-2 rounded-full bg-slate-100 hover:bg-slate-200">
                                <X className="w-4 h-4 text-slate-600" />
                            </button>
                        </div>

                        <form onSubmit={handleCreateLink} className="space-y-3 bg-slate-50 p-4 rounded-xl border border-slate-100">
                            <input
                                type="text" required placeholder="Local Business Name (e.g. Brew House Café)"
                                value={linkForm.sponsorName} onChange={(e) => setLinkForm({ ...linkForm, sponsorName: e.target.value })}
                                className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm outline-none focus:border-indigo-600"
                            />
                            <input
                                type="text" required placeholder="Student Offer (e.g. 15% off with event pass)"
                                value={linkForm.offerTitle} onChange={(e) => setLinkForm({ ...linkForm, offerTitle: e.target.value })}
                                className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm outline-none focus:border-indigo-600"
                            />
                            <div className="flex gap-2">
                                <input
                                    type="number" required min="1" placeholder="Amount (₹)"
                                    value={linkForm.amount} onChange={(e) => setLinkForm({ ...linkForm, amount: e.target.value })}
                                    className="flex-1 px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm outline-none focus:border-indigo-600"
                                />
                                <button
                                    type="submit" disabled={creatingLink}
                                    className="px-4 py-2 bg-indigo-600 text-white text-sm font-bold rounded-lg hover:bg-indigo-700 disabled:opacity-50"
                                >
                                    {creatingLink ? 'Creating...' : 'Create Link'}
                                </button>
                            </div>
                        </form>

                        <div className="space-y-2">
                            {existingLinks.map((item) => (
                                <div key={item._id} className="p-3 rounded-xl border border-slate-200 space-y-1.5">
                                    <div className="flex items-center justify-between">
                                        <span className="font-bold text-sm text-slate-900">{item.sponsorName} · ₹{item.amount}</span>
                                        <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${item.paymentStatus === 'paid' ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'}`}>
                                            {item.paymentStatus}
                                        </span>
                                    </div>
                                    <p className="text-xs text-slate-500">{item.offerTitle} · Shop PIN: <span className="font-mono font-bold text-slate-800">{item.shopPin}</span></p>
                                    <div className="flex items-center gap-2 text-xs text-slate-500">
                                        <span>Scans: <strong>{item.scanCount}</strong></span>
                                        <span>Redemptions: <strong>{item.redemptionCount}</strong></span>
                                        <button
                                            onClick={() => copySponsorUrl(item.token, item._id)}
                                            className="ml-auto inline-flex items-center gap-1 px-2.5 py-1 bg-slate-900 text-white rounded-md font-bold"
                                        >
                                            {copiedId === item._id ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                                            {copiedId === item._id ? 'Copied' : 'Copy Link'}
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default ClubEventList;
