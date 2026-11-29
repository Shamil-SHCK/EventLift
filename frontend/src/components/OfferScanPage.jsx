import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { scanSponsorOffer, redeemSponsorOffer } from '../services/api';
import { Tag, CheckCircle2, Store, Loader2 } from 'lucide-react';

const getVisitorId = () => {
    const key = 'eventlift_visitor_id';
    let id = localStorage.getItem(key);
    if (!id) {
        id = (crypto?.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`);
        localStorage.setItem(key, id);
    }
    return id;
};

const OfferScanPage = () => {
    const { offerCode } = useParams();
    const [offer, setOffer] = useState(null);
    const [loading, setLoading] = useState(true);
    const [shopPin, setShopPin] = useState('');
    const [redeeming, setRedeeming] = useState(false);
    const [redeemMsg, setRedeemMsg] = useState('');
    const [error, setError] = useState('');

    useEffect(() => {
        const recordScan = async () => {
            try {
                setLoading(true);
                const res = await scanSponsorOffer(offerCode, getVisitorId());
                setOffer(res);
            } catch (err) {
                setError(err.message || 'Offer not found');
            } finally {
                setLoading(false);
            }
        };
        recordScan();
    }, [offerCode]);

    const handleRedeem = async (e) => {
        e.preventDefault();
        setError('');
        setRedeemMsg('');
        try {
            setRedeeming(true);
            const res = await redeemSponsorOffer(offerCode, shopPin);
            setRedeemMsg(`Redemption confirmed! Total redemptions: ${res.redemptionCount}`);
            setOffer((prev) => prev ? { ...prev, redemptionCount: res.redemptionCount } : prev);
            setShopPin('');
        } catch (err) {
            setError(err.message || 'Invalid PIN');
        } finally {
            setRedeeming(false);
        }
    };

    if (loading) {
        return (
            <div className="min-h-screen bg-slate-50 flex items-center justify-center">
                <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
            </div>
        );
    }

    if (!offer) {
        return (
            <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
                <div className="bg-white rounded-2xl p-8 border border-slate-200 text-center max-w-sm w-full">
                    <p className="font-bold text-slate-800">{error || 'Offer not found'}</p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-slate-50 py-10 px-4">
            <div className="max-w-md mx-auto space-y-5">
                <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm text-center space-y-3">
                    <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto">
                        <Tag className="w-6 h-6" />
                    </div>
                    <p className="text-xs font-bold uppercase tracking-wider text-indigo-600">{offer.sponsorName}</p>
                    <h1 className="text-2xl font-extrabold text-slate-900">{offer.offerTitle}</h1>
                    <p className="text-sm text-slate-500">
                        Event: <span className="font-semibold text-slate-700">{offer.event?.title}</span>
                    </p>
                    <div className="inline-block px-4 py-1.5 rounded-full bg-slate-100 font-mono text-xs font-bold text-slate-700">
                        CODE: {offer.offerCode}
                    </div>
                    <p className="text-xs text-slate-400">
                        Show this screen at {offer.sponsorName} to redeem. ({offer.scanCount} scans · {offer.redemptionCount} redeemed)
                    </p>
                </div>

                <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-3">
                    <div className="flex items-center gap-2 text-slate-900 font-bold text-sm">
                        <Store className="w-4 h-4 text-emerald-600" />
                        Shop Staff: Confirm Redemption
                    </div>
                    {redeemMsg && (
                        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-2">
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                            {redeemMsg}
                        </div>
                    )}
                    {error && (
                        <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-bold">
                            {error}
                        </div>
                    )}
                    <form onSubmit={handleRedeem} className="flex gap-2">
                        <input
                            type="password"
                            inputMode="numeric"
                            maxLength={4}
                            required
                            value={shopPin}
                            onChange={(e) => setShopPin(e.target.value)}
                            placeholder="4-digit PIN"
                            className="flex-1 px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold tracking-widest outline-none focus:border-emerald-600"
                        />
                        <button
                            type="submit"
                            disabled={redeeming}
                            className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold rounded-xl disabled:opacity-50"
                        >
                            {redeeming ? '...' : 'Confirm'}
                        </button>
                    </form>
                </div>
            </div>
        </div>
    );
};

export default OfferScanPage;
