import { useEffect, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { getSponsorLinkByToken, createSponsorLinkCheckout } from '../services/api';
import { CheckCircle2, Clock, QrCode, Users, ShoppingBag, ExternalLink, Copy, Check, Globe, ShieldCheck } from 'lucide-react';

const COPY = {
    en: {
        badge: 'No-Login Sponsor View',
        paid: 'Sponsorship Paid',
        unpaid: 'Awaiting Payment',
        sponsorBtn: 'Sponsor',
        viaStripe: 'via Stripe',
        processing: 'Redirecting to Stripe...',
        paymentBanner: 'Payment received! Thank you for supporting this campus event.',
        claimedVsChecked: 'Claimed vs. Checked Results',
        honestyNote: 'Metrics reflect QR check-ins, 1 scan per device, and PIN-confirmed shop redemptions.',
        claimedFootfall: 'Claimed Footfall',
        checkedFootfall: 'Checked-In (QR)',
        offerScans: 'Offer Scans',
        redemptions: 'Shop Redemptions',
        deliverablesTitle: 'Deliverables (Claimed vs. Checked)',
        noDeliverables: 'No deliverables listed for this event.',
        checked: 'Checked',
        pending: 'Pending',
        viewProof: 'View Proof',
        offerCardTitle: 'Your Student Offer QR Link',
        offerCardDesc: 'Students scan this link at the event to unlock your offer; your staff confirms redemptions with the 4-digit shop PIN.',
        copyLink: 'Copy Offer Link',
        copied: 'Copied',
        openOffer: 'Open Offer Page',
        notFound: 'Sponsor link not found or expired.',
        loading: 'Loading sponsor summary...',
    },
    ml: {
        badge: 'ലോഗിൻ ഇല്ലാതെ സ്പോൺസർ പേജ്',
        paid: 'സ്പോൺസർഷിപ്പ് പണം അടച്ചു',
        unpaid: 'പേയ്‌മെന്റ് ബാക്കി',
        sponsorBtn: 'സ്പോൺസർ ചെയ്യുക',
        viaStripe: 'Stripe വഴി',
        processing: 'Stripe പേജിലേക്ക് പോകുന്നു...',
        paymentBanner: 'പേയ്‌മെന്റ് ലഭിച്ചു! ഈ കോളേജ് ഇവന്റിനെ പിന്തുണച്ചതിന് നന്ദി.',
        claimedVsChecked: 'വാഗ്ദാനം ചെയ്തതും പരിശോധിച്ചതുമായ ഫലങ്ങൾ',
        honestyNote: 'QR ചെക്ക്-ഇൻ, ഒരു ഡിവൈസിൽ ഒരു സ്കാൻ, ഷോപ്പ് PIN വഴി സ്ഥിരീകരിച്ച റിഡംപ്ഷൻ എന്നിവയാണ് ഇവിടെ കാണിക്കുന്നത്.',
        claimedFootfall: 'പ്രതീക്ഷിച്ച പങ്കാളിത്തം',
        checkedFootfall: 'QR ചെക്ക്-ഇൻ ചെയ്തവർ',
        offerScans: 'ഓഫർ സ്കാനുകൾ',
        redemptions: 'ഷോപ്പ് റിഡംപ്ഷനുകൾ',
        deliverablesTitle: 'ഡെലിവറബിളുകൾ (വാഗ്ദാനം vs തെളിവ്)',
        noDeliverables: 'ഈ ഇവന്റിന് ഡെലിവറബിളുകൾ നൽകിയിട്ടില്ല.',
        checked: 'പരിശോധിച്ചു',
        pending: 'ബാക്കി',
        viewProof: 'തെളിവ് കാണുക',
        offerCardTitle: 'നിങ്ങളുടെ സ്റ്റുഡന്റ് ഓഫർ QR ലിങ്ക്',
        offerCardDesc: 'ഇവന്റിൽ വിദ്യാർത്ഥികൾ ഈ ലിങ്ക് സ്കാൻ ചെയ്ത് ഓഫർ നേടും; കടയിൽ 4-അക്ക PIN ഉപയോഗിച്ച് സ്ഥിരീകരിക്കാം.',
        copyLink: 'ഓഫർ ലിങ്ക് കോപ്പി ചെയ്യുക',
        copied: 'കോപ്പി ചെയ്തു',
        openOffer: 'ഓഫർ പേജ് തുറക്കുക',
        notFound: 'സ്പോൺസർ ലിങ്ക് കണ്ടെത്തിയില്ല.',
        loading: 'വിവരങ്ങൾ ലോഡ് ചെയ്യുന്നു...',
    }
};

const SponsorLinkView = () => {
    const { token } = useParams();
    const [searchParams] = useSearchParams();
    const [lang, setLang] = useState('en');
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [paying, setPaying] = useState(false);
    const [copied, setCopied] = useState(false);
    const [error, setError] = useState('');

    const t = COPY[lang];
    const paidRedirect = searchParams.get('paid') === '1';
    const sessionId = searchParams.get('session_id');

    useEffect(() => {
        const load = async () => {
            try {
                setLoading(true);
                const res = await getSponsorLinkByToken(token, sessionId);
                setData(res);
            } catch (err) {
                setError(err.message || t.notFound);
            } finally {
                setLoading(false);
            }
        };
        load();
    }, [token, sessionId]);

    const handlePay = async () => {
        try {
            setPaying(true);
            const { url } = await createSponsorLinkCheckout(token);
            window.location.href = url;
        } catch (err) {
            setError(err.message || 'Unable to start payment');
            setPaying(false);
        }
    };

    const offerUrl = data ? `${window.location.origin}/o/${data.offerCode}` : '';

    const handleCopyOffer = () => {
        if (!offerUrl) return;
        navigator.clipboard.writeText(offerUrl);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    if (loading) {
        return <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6 text-slate-600 font-medium">{t.loading}</div>;
    }

    if (error || !data) {
        return (
            <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
                <div className="bg-white rounded-2xl border border-slate-200 p-8 max-w-md w-full text-center">
                    <p className="text-slate-700 font-semibold">{error || t.notFound}</p>
                </div>
            </div>
        );
    }

    const event = data.event || {};
    const club = data.club || {};
    const deliverables = event.deliverables || [];

    return (
        <div className="min-h-screen bg-slate-50 py-8 px-4">
            <div className="max-w-2xl mx-auto space-y-6">
                {/* Top Bar + EN/ML Toggle */}
                <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 text-xs font-bold border border-indigo-100">
                        <ShieldCheck className="w-3.5 h-3.5" /> {t.badge}
                    </span>
                    <button
                        onClick={() => setLang(lang === 'en' ? 'ml' : 'en')}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-100"
                    >
                        <Globe className="w-3.5 h-3.5 text-blue-600" />
                        {lang === 'en' ? 'മലയാളം' : 'English'}
                    </button>
                </div>

                {paidRedirect && (
                    <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl p-4 text-sm font-semibold flex items-center gap-2">
                        <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                        <span>{t.paymentBanner}</span>
                    </div>
                )}

                {/* Main Event & Sponsor Card */}
                <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                            <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                                {club.clubName} · {club.collegeName}
                            </p>
                            <h1 className="text-2xl font-bold text-slate-900 mt-1">{event.title}</h1>
                            <p className="text-sm text-slate-500 mt-1">
                                {event.date ? new Date(event.date).toLocaleDateString() : ''} · {event.location}
                            </p>
                        </div>
                        <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${
                            data.paymentStatus === 'paid'
                                ? 'bg-green-100 text-green-700'
                                : 'bg-amber-100 text-amber-800'
                        }`}>
                            {data.paymentStatus === 'paid' ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Clock className="w-3.5 h-3.5" />}
                            {data.paymentStatus === 'paid' ? t.paid : t.unpaid}
                        </span>
                    </div>

                    <div className="bg-slate-50 rounded-xl p-4 border border-slate-100 flex flex-wrap items-center justify-between gap-4">
                        <div>
                            <p className="text-xs text-slate-500 font-semibold">{data.sponsorName}</p>
                            <p className="text-base font-bold text-slate-900">{data.offerTitle}</p>
                        </div>
                        <div className="text-right">
                            <p className="text-xl font-extrabold text-slate-900">₹{Number(data.amount || 0).toLocaleString()}</p>
                        </div>
                    </div>

                    {data.paymentStatus !== 'paid' && (
                        <button
                            onClick={handlePay}
                            disabled={paying}
                            className="w-full py-3.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-bold rounded-xl shadow-md shadow-blue-500/20 transition-all"
                        >
                            {paying ? t.processing : `${t.sponsorBtn} ₹${Number(data.amount || 0).toLocaleString()} ${t.viaStripe}`}
                        </button>
                    )}
                </div>

                {/* Claimed vs Checked Results Card */}
                <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
                    <div>
                        <h2 className="text-lg font-bold text-slate-900">{t.claimedVsChecked}</h2>
                        <p className="text-xs text-slate-500 mt-0.5">{t.honestyNote}</p>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                        <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                            <p className="text-xs text-slate-500 font-semibold">{t.claimedFootfall}</p>
                            <p className="text-2xl font-extrabold text-slate-900 mt-1">{event.claimedFootfall || 0}</p>
                        </div>
                        <div className="p-3.5 rounded-xl bg-blue-50 border border-blue-100">
                            <p className="text-xs text-blue-700 font-semibold flex items-center gap-1">
                                <Users className="w-3.5 h-3.5" /> {t.checkedFootfall}
                            </p>
                            <p className="text-2xl font-extrabold text-blue-900 mt-1">{event.checkedFootfall || 0}</p>
                        </div>
                        <div className="p-3.5 rounded-xl bg-indigo-50 border border-indigo-100">
                            <p className="text-xs text-indigo-700 font-semibold flex items-center gap-1">
                                <QrCode className="w-3.5 h-3.5" /> {t.offerScans}
                            </p>
                            <p className="text-2xl font-extrabold text-indigo-900 mt-1">{data.scanCount || 0}</p>
                        </div>
                        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-100">
                            <p className="text-xs text-emerald-700 font-semibold flex items-center gap-1">
                                <ShoppingBag className="w-3.5 h-3.5" /> {t.redemptions}
                            </p>
                            <p className="text-2xl font-extrabold text-emerald-900 mt-1">{data.redemptionCount || 0}</p>
                        </div>
                    </div>

                    <div className="pt-2 border-t border-slate-100">
                        <h3 className="text-sm font-bold text-slate-800 mb-2">{t.deliverablesTitle}</h3>
                        {deliverables.length === 0 ? (
                            <p className="text-xs text-slate-500">{t.noDeliverables}</p>
                        ) : (
                            <ul className="space-y-2">
                                {deliverables.map((item, idx) => (
                                    <li key={idx} className="flex items-center justify-between text-sm bg-slate-50 px-3 py-2 rounded-lg border border-slate-100">
                                        <span className="font-medium text-slate-800">{item.title}</span>
                                        <div className="flex items-center gap-2">
                                            {item.proofUrl && (
                                                <a href={item.proofUrl} target="_blank" rel="noreferrer" className="text-xs font-bold text-blue-600 hover:underline inline-flex items-center gap-1">
                                                    {t.viewProof} <ExternalLink className="w-3 h-3" />
                                                </a>
                                            )}
                                            <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${
                                                item.completed ? 'bg-green-100 text-green-700' : 'bg-slate-200 text-slate-600'
                                            }`}>
                                                {item.completed ? t.checked : t.pending}
                                            </span>
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>
                </div>

                {/* Offer QR Link Card */}
                <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-3">
                    <h2 className="text-base font-bold text-slate-900">{t.offerCardTitle}</h2>
                    <p className="text-xs text-slate-500">{t.offerCardDesc}</p>
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 font-mono text-xs text-slate-700 break-all">
                        {offerUrl}
                    </div>
                    <div className="flex flex-wrap gap-2">
                        <button
                            onClick={handleCopyOffer}
                            className="inline-flex items-center gap-1.5 px-4 py-2 bg-slate-900 text-white text-xs font-bold rounded-lg hover:bg-slate-800"
                        >
                            {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                            {copied ? t.copied : t.copyLink}
                        </button>
                        <a
                            href={offerUrl}
                            className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-50 text-blue-700 text-xs font-bold rounded-lg hover:bg-blue-100"
                        >
                            {t.openOffer} <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default SponsorLinkView;
