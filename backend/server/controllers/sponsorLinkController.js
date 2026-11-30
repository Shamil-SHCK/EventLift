import crypto from 'crypto';
import Stripe from 'stripe';
import SponsorOffer from '../models/SponsorOffer.js';
import Event from '../models/Event.js';
import Transaction from '../models/Transaction.js';
import { getUserProfile } from '../utils/UserProfilesHandler.js';
import { fulfillSponsorLinkSession } from './webhookController.js';

/**
 * Create a no-login WhatsApp sponsor link + trackable QR offer for a club event.
 * @route POST /api/sponsor-links
 * @access Private (club-admin)
 */
export const createSponsorLink = async (req, res) => {
    try {
        const { eventId, sponsorName, sponsorPhone, offerTitle, amount, shopPin } = req.body;
        const parsedAmount = Number(amount);

        if (!eventId || !sponsorName || !offerTitle || !Number.isFinite(parsedAmount) || parsedAmount <= 0) {
            return res.status(400).json({ message: 'eventId, sponsorName, offerTitle, and positive amount are required' });
        }

        const clubProfile = await getUserProfile(req.user);
        if (!clubProfile) {
            return res.status(404).json({ message: 'Club profile not found' });
        }

        const event = await Event.findById(eventId);
        if (!event || event.organizer.toString() !== clubProfile._id.toString()) {
            return res.status(403).json({ message: 'Not authorized to create sponsor links for this event' });
        }

        const token = crypto.randomBytes(16).toString('hex');
        const offerCode = crypto.randomBytes(4).toString('hex').toUpperCase();
        const pin = shopPin && /^\d{4}$/.test(String(shopPin))
            ? String(shopPin)
            : String(Math.floor(1000 + Math.random() * 9000));

        const sponsorOffer = await SponsorOffer.create({
            token,
            offerCode,
            event: event._id,
            club: clubProfile._id,
            sponsorName: sponsorName.trim(),
            sponsorPhone: sponsorPhone || '',
            offerTitle: offerTitle.trim(),
            amount: parsedAmount,
            shopPin: pin
        });

        return res.status(201).json(sponsorOffer);
    } catch (error) {
        console.error('createSponsorLink error:', error);
        return res.status(500).json({ message: error.message || 'Server Error' });
    }
};

/**
 * List all sponsor links/offers for a club event.
 * @route GET /api/sponsor-links/event/:eventId
 * @access Private (club-admin)
 */
export const getEventSponsorLinks = async (req, res) => {
    try {
        const clubProfile = await getUserProfile(req.user);
        if (!clubProfile) {
            return res.status(404).json({ message: 'Club profile not found' });
        }

        const offers = await SponsorOffer.find({
            event: req.params.eventId,
            club: clubProfile._id
        }).sort({ createdAt: -1 });

        return res.json(offers);
    } catch (error) {
        console.error('getEventSponsorLinks error:', error);
        return res.status(500).json({ message: 'Server Error' });
    }
};

/**
 * Public no-login view for a local sponsor (WhatsApp link).
 * @route GET /api/sponsor-links/:token
 * @access Public (token-scoped)
 */
export const getSponsorLinkByToken = async (req, res) => {
    try {
        let offer = await SponsorOffer.findOne({ token: req.params.token })
            .populate('event', 'title description date location category budget raised claimedFootfall checkedFootfall deliverables poster status')
            .populate('club', 'clubName collegeName logoUrl description');

        if (!offer) {
            return res.status(404).json({ message: 'Sponsor link not found or expired' });
        }

        const sessionId = req.query.session_id;
        if (
            offer.paymentStatus !== 'paid' &&
            sessionId &&
            offer.stripeSessionId === sessionId &&
            process.env.STRIPE_SECRET_KEY
        ) {
            try {
                const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
                const session = await stripe.checkout.sessions.retrieve(sessionId);
                if (session?.payment_status === 'paid') {
                    await fulfillSponsorLinkSession(session);
                    offer = await SponsorOffer.findOne({ token: req.params.token })
                        .populate('event', 'title description date location category budget raised claimedFootfall checkedFootfall deliverables poster status')
                        .populate('club', 'clubName collegeName logoUrl description');
                }
            } catch (stripeErr) {
                console.warn('Sponsor link Stripe fallback check warning:', stripeErr.message);
            }
        }

        return res.json({
            _id: offer._id,
            token: offer.token,
            offerCode: offer.offerCode,
            sponsorName: offer.sponsorName,
            offerTitle: offer.offerTitle,
            amount: offer.amount,
            paymentStatus: offer.paymentStatus,
            scanCount: offer.scanCount,
            redemptionCount: offer.redemptionCount,
            event: offer.event,
            club: offer.club,
            createdAt: offer.createdAt
        });
    } catch (error) {
        console.error('getSponsorLinkByToken error:', error);
        return res.status(500).json({ message: 'Server Error' });
    }
};

/**
 * Start Stripe Checkout directly from a no-login sponsor link.
 * @route POST /api/sponsor-links/:token/checkout
 * @access Public (token-scoped)
 */
export const createSponsorLinkCheckout = async (req, res) => {
    try {
        const offer = await SponsorOffer.findOne({ token: req.params.token }).populate('event', 'title status');
        if (!offer) {
            return res.status(404).json({ message: 'Sponsor link not found' });
        }
        if (offer.paymentStatus === 'paid') {
            return res.status(400).json({ message: 'This sponsorship has already been paid' });
        }

        const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
        const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';

        const session = await stripe.checkout.sessions.create({
            payment_method_types: ['card'],
            mode: 'payment',
            line_items: [
                {
                    price_data: {
                        currency: 'inr',
                        product_data: {
                            name: `EventLift Sponsorship: ${offer.event.title}`,
                            description: `${offer.sponsorName} — ${offer.offerTitle}`,
                        },
                        unit_amount: offer.amount * 100,
                    },
                    quantity: 1,
                },
            ],
            metadata: {
                paymentType: 'sponsor_link',
                sponsorOfferId: offer._id.toString(),
                eventId: offer.event._id.toString(),
                amount: offer.amount.toString()
            },
            success_url: `${clientUrl}/s/${offer.token}?paid=1&session_id={CHECKOUT_SESSION_ID}`,
            cancel_url: `${clientUrl}/s/${offer.token}?cancelled=1`,
        });

        await Transaction.create({
            sponsorOffer: offer._id,
            guestSponsorName: offer.sponsorName,
            event: offer.event._id,
            amount: offer.amount,
            paymentType: 'sponsor_link',
            status: 'initiated',
            stripeSessionId: session.id
        });

        offer.stripeSessionId = session.id;
        await offer.save();

        return res.json({ url: session.url });
    } catch (error) {
        console.error('createSponsorLinkCheckout error:', error);
        return res.status(500).json({ message: error.message || 'Server Error' });
    }
};

/**
 * Record 1 unique offer QR scan per visitorId.
 * @route POST /api/sponsor-links/offer/:offerCode/scan
 * @access Public
 */
export const scanSponsorOffer = async (req, res) => {
    try {
        const offerCode = req.params.offerCode?.toUpperCase();
        const visitorId = String(req.body?.visitorId || req.ip || 'anonymous').slice(0, 128);

        const updated = await SponsorOffer.findOneAndUpdate(
            { offerCode, scannedVisitors: { $ne: visitorId } },
            { $inc: { scanCount: 1 }, $push: { scannedVisitors: visitorId } },
            { new: true }
        ).populate('event', 'title date location');

        if (updated) {
            return res.json({
                offerCode: updated.offerCode,
                offerTitle: updated.offerTitle,
                sponsorName: updated.sponsorName,
                event: updated.event,
                scanCount: updated.scanCount,
                redemptionCount: updated.redemptionCount,
                alreadyScanned: false
            });
        }

        const existing = await SponsorOffer.findOne({ offerCode }).populate('event', 'title date location');
        if (!existing) {
            return res.status(404).json({ message: 'Offer not found' });
        }

        return res.json({
            offerCode: existing.offerCode,
            offerTitle: existing.offerTitle,
            sponsorName: existing.sponsorName,
            event: existing.event,
            scanCount: existing.scanCount,
            redemptionCount: existing.redemptionCount,
            alreadyScanned: true
        });
    } catch (error) {
        console.error('scanSponsorOffer error:', error);
        return res.status(500).json({ message: 'Server Error' });
    }
};

/**
 * Confirm offer redemption at the shop using the 4-digit shop PIN.
 * @route POST /api/sponsor-links/offer/:offerCode/redeem
 * @access Public (PIN-protected)
 */
export const redeemSponsorOffer = async (req, res) => {
    try {
        const offerCode = req.params.offerCode?.toUpperCase();
        const { shopPin } = req.body;

        if (!shopPin) {
            return res.status(400).json({ message: 'Shop PIN is required' });
        }

        const offer = await SponsorOffer.findOne({ offerCode });
        if (!offer) {
            return res.status(404).json({ message: 'Offer not found' });
        }

        if (offer.shopPin !== String(shopPin).trim()) {
            return res.status(401).json({ message: 'Invalid shop PIN' });
        }

        const updated = await SponsorOffer.findOneAndUpdate(
            { _id: offer._id },
            { $inc: { redemptionCount: 1 } },
            { new: true }
        );

        return res.json({
            message: 'Redemption confirmed',
            redemptionCount: updated.redemptionCount
        });
    } catch (error) {
        console.error('redeemSponsorOffer error:', error);
        return res.status(500).json({ message: 'Server Error' });
    }
};
