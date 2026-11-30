import Stripe from 'stripe';
import Transaction from '../models/Transaction.js';
import Event from '../models/Event.js';
import User from '../models/User.js';
import Gig from '../models/Gig.js';
import SponsorOffer from '../models/SponsorOffer.js';
import ClubProfile from '../models/ClubProfile.js';
import { getUserProfile } from '../utils/UserProfilesHandler.js';
import { notifyEmail } from '../utils/sendEmail.js';

/**
 * Atomically fulfills a sponsorship Stripe Checkout session.
 * Idempotent: claims the Transaction from `initiated` -> `pending` once.
 */
export const fulfillSponsorshipSession = async (session) => {
    if (!session || session.payment_status !== 'paid') {
        return { processed: false, reason: 'not_paid' };
    }

    const claimedTx = await Transaction.findOneAndUpdate(
        { stripeSessionId: session.id, status: 'initiated' },
        { $set: { status: 'pending', processedAt: new Date() } },
        { new: true }
    );

    if (!claimedTx) {
        return { processed: false, reason: 'already_processed_or_missing' };
    }

    const { eventId, userId, amount } = session.metadata || {};
    const sponsorshipAmount = Number(amount || claimedTx.amount);

    const user = await User.findById(userId);
    const profile = user ? await getUserProfile(user) : null;

    if (!profile) {
        return { processed: true, warning: 'profile_not_found' };
    }

    const sponsorName = profile.organizationName
        ? profile.organizationName
        : (profile.name || user.name || 'Anonymous');

    // Atomically increment Event.raised and update or push sponsor entry
    const updatedExisting = await Event.findOneAndUpdate(
        { _id: eventId, 'sponsors.sponsor': profile._id },
        {
            $inc: { raised: sponsorshipAmount, 'sponsors.$.amount': sponsorshipAmount }
        },
        { new: true }
    );

    if (!updatedExisting) {
        await Event.findByIdAndUpdate(
            eventId,
            {
                $inc: { raised: sponsorshipAmount },
                $push: {
                    sponsors: {
                        sponsor: profile._id,
                        name: sponsorName,
                        amount: sponsorshipAmount,
                        date: new Date()
                    }
                }
            }
        );
    }

    // Update sponsor profile's sponseredEvents list
    if (!profile.sponseredEvents) profile.sponseredEvents = [];
    const existingIdx = profile.sponseredEvents.findIndex(
        (s) => s.event && s.event.toString() === String(eventId)
    );
    if (existingIdx > -1) {
        const currentAmount = Number(profile.sponseredEvents[existingIdx].amount) || 0;
        profile.sponseredEvents[existingIdx].amount = currentAmount + sponsorshipAmount;
    } else {
        profile.sponseredEvents.push({ event: eventId, amount: sponsorshipAmount });
    }
    await profile.save();

    return { processed: true, transactionId: claimedTx._id };
};

/**
 * Atomically fulfills a gig held-payment Stripe Checkout session.
 * Transitions Gig from `assigned` -> `funded` (and supports legacy `approved` -> `funded`).
 * Idempotent: claims the Transaction from `initiated` -> `completed` once.
 */
export const fulfillGigSession = async (session) => {
    if (!session || session.payment_status !== 'paid') {
        return { processed: false, reason: 'not_paid' };
    }

    const claimedTx = await Transaction.findOneAndUpdate(
        { stripeSessionId: session.id, status: 'initiated' },
        { $set: { status: 'completed', processedAt: new Date() } },
        { new: true }
    );

    if (!claimedTx) {
        return { processed: false, reason: 'already_processed_or_missing' };
    }

    const { gigId } = session.metadata || {};
    const updatedGig = await Gig.findOneAndUpdate(
        { _id: gigId, status: { $in: ['assigned', 'approved'] } },
        { $set: { status: 'funded' } },
        { new: true }
    );

    if (updatedGig?.assignedClub) {
        const club = await ClubProfile.findById(updatedGig.assignedClub);
        if (club?.email) {
            await notifyEmail({
                email: club.email,
                subject: `EventLift: Held Payment Funded for "${updatedGig.title}"`,
                message: `The company has funded ₹${updatedGig.winningBid || updatedGig.budget} for "${updatedGig.title}". You can now begin work and submit proof on your dashboard.`
            });
        }
    }

    return { processed: true, transactionId: claimedTx._id };
};

/**
 * Atomically fulfills a no-login Sponsor Link Stripe Checkout session.
 */
export const fulfillSponsorLinkSession = async (session) => {
    if (!session || session.payment_status !== 'paid') {
        return { processed: false, reason: 'not_paid' };
    }

    const claimedTx = await Transaction.findOneAndUpdate(
        { stripeSessionId: session.id, status: 'initiated' },
        { $set: { status: 'pending', processedAt: new Date() } },
        { new: true }
    );

    if (!claimedTx) {
        return { processed: false, reason: 'already_processed_or_missing' };
    }

    const { sponsorOfferId, eventId, amount } = session.metadata || {};
    const sponsorshipAmount = Number(amount || claimedTx.amount);

    const offer = await SponsorOffer.findOneAndUpdate(
        { _id: sponsorOfferId },
        { $set: { paymentStatus: 'paid', stripeSessionId: session.id } },
        { new: true }
    );

    await Event.findByIdAndUpdate(eventId, {
        $inc: { raised: sponsorshipAmount },
        $push: {
            sponsors: {
                name: offer?.sponsorName || claimedTx.guestSponsorName || 'Local Sponsor',
                amount: sponsorshipAmount,
                date: new Date()
            }
        }
    });

    return { processed: true, transactionId: claimedTx._id };
};

/**
 * Stripe Webhook handler. Must receive raw Buffer body (express.raw).
 * @route POST /api/webhooks/stripe
 */
export const handleStripeWebhook = async (req, res) => {
    const sig = req.headers['stripe-signature'];
    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

    if (!webhookSecret) {
        return res.status(500).json({ message: 'Stripe webhook secret is not configured' });
    }

    let event;
    try {
        const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
        event = stripe.webhooks.constructEvent(req.body, sig, webhookSecret);
    } catch (err) {
        console.error('Stripe webhook signature verification failed:', err.message);
        return res.status(400).json({ message: `Webhook Error: ${err.message}` });
    }

    try {
        if (event.type === 'checkout.session.completed') {
            const session = event.data.object;
            if (session.payment_status === 'paid') {
                const { paymentType, gigId } = session.metadata || {};
                if (paymentType === 'sponsor_link') {
                    await fulfillSponsorLinkSession(session);
                } else if (paymentType === 'gig_held' || gigId) {
                    await fulfillGigSession(session);
                } else {
                    await fulfillSponsorshipSession(session);
                }
            }
        }

        return res.json({ received: true });
    } catch (err) {
        console.error('Stripe webhook processing error:', err);
        return res.status(500).json({ message: 'Webhook processing failed' });
    }
};
