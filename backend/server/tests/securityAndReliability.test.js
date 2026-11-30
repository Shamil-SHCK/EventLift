import test, { describe, it, before, after, mock } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import mongoose from 'mongoose';
import Stripe from 'stripe';
import jwt from 'jsonwebtoken';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-jwt-secret-key';
process.env.STRIPE_SECRET_KEY = 'sk_test_mock_key';
process.env.STRIPE_WEBHOOK_SECRET = 'whsec_test_secret_12345';

const { default: app } = await import('../server.js');
const { default: Transaction } = await import('../models/Transaction.js');
const { default: Event } = await import('../models/Event.js');
const { default: User } = await import('../models/User.js');
const { default: ClubProfile } = await import('../models/ClubProfile.js');
const { default: CompanyProfile } = await import('../models/CompanyProfile.js');
const { default: Gig } = await import('../models/Gig.js');
const { default: PendingUser } = await import('../models/PendingUser.js');
const { default: SponsorOffer } = await import('../models/SponsorOffer.js');

let server;
let baseUrl;

const makeToken = (id) => jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '1h' });

describe('EventLift Reliability & Security API Tests', () => {
    before(async () => {
        await new Promise((resolve) => {
            server = app.listen(0, () => {
                const { port } = server.address();
                baseUrl = `http://127.0.0.1:${port}`;
                resolve();
            });
        });
    });

    after(async () => {
        mock.restoreAll();
        if (server) {
            await new Promise((resolve) => server.close(resolve));
        }
    });

    it('rejects Stripe webhook with invalid signature (400)', async () => {
        const res = await fetch(`${baseUrl}/api/webhooks/stripe`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'stripe-signature': 't=123,v1=invalidsignature',
            },
            body: JSON.stringify({ id: 'evt_bad', type: 'checkout.session.completed' }),
        });

        assert.equal(res.status, 400);
    });

    it('processes Stripe checkout.session.completed webhook once and ignores duplicate delivery', async () => {
        const userId = new mongoose.Types.ObjectId();
        const eventId = new mongoose.Types.ObjectId();
        const profileId = new mongoose.Types.ObjectId();
        const sessionId = 'cs_test_duplicate_guard_1';

        let claimed = false;
        let eventRaised = 0;

        mock.method(Transaction, 'findOneAndUpdate', async (filter) => {
            if (filter.stripeSessionId === sessionId && filter.status === 'initiated' && !claimed) {
                claimed = true;
                return { _id: new mongoose.Types.ObjectId(), amount: 5000, status: 'pending' };
            }
            return null;
        });

        mock.method(User, 'findById', async () => ({
            _id: userId,
            name: 'Test Sponsor',
            role: 'company',
        }));

        const mockProfile = {
            _id: profileId,
            organizationName: 'Acme Corp',
            sponseredEvents: [],
            save: async () => mockProfile,
        };
        mock.method(CompanyProfile, 'findOne', async () => mockProfile);

        mock.method(Event, 'findOneAndUpdate', async (filter, update) => {
            if (filter['sponsors.sponsor']) {
                return null;
            }
            return null;
        });

        mock.method(Event, 'findByIdAndUpdate', async (_id, update) => {
            eventRaised += update.$inc.raised;
            return { _id: eventId, raised: eventRaised };
        });

        const payload = JSON.stringify({
            id: 'evt_test_1',
            type: 'checkout.session.completed',
            data: {
                object: {
                    id: sessionId,
                    payment_status: 'paid',
                    metadata: {
                        paymentType: 'sponsorship',
                        eventId: eventId.toString(),
                        userId: userId.toString(),
                        amount: '5000',
                    },
                },
            },
        });

        const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
        const signature = stripe.webhooks.generateTestHeaderString({
            payload,
            secret: process.env.STRIPE_WEBHOOK_SECRET,
        });

        const res1 = await fetch(`${baseUrl}/api/webhooks/stripe`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'stripe-signature': signature },
            body: payload,
        });
        const res2 = await fetch(`${baseUrl}/api/webhooks/stripe`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'stripe-signature': signature },
            body: payload,
        });

        assert.equal(res1.status, 200);
        assert.equal(res2.status, 200);
        assert.equal(eventRaised, 5000, 'Event.raised must be incremented exactly once across duplicate webhooks');
        mock.restoreAll();
    });

    it('prevents two simultaneous gig assignments via atomic findOneAndUpdate', async () => {
        const companyUserId = new mongoose.Types.ObjectId();
        const companyProfileId = new mongoose.Types.ObjectId();
        const clubProfileId = new mongoose.Types.ObjectId();
        const gigId = new mongoose.Types.ObjectId();

        mock.method(User, 'findById', () => ({
            select: async () => ({
                _id: companyUserId,
                role: 'company',
                verificationStatus: 'verified',
            }),
        }));

        mock.method(CompanyProfile, 'findOne', async () => ({
            _id: companyProfileId,
            user: companyUserId,
        }));

        mock.method(ClubProfile, 'findById', async () => ({
            _id: clubProfileId,
            email: 'club@college.edu',
        }));

        mock.method(Gig, 'findById', async () => ({
            _id: gigId,
            company: companyProfileId,
            status: 'open',
            applicants: [{ club: clubProfileId, bidAmount: 3000 }],
        }));

        let assigned = false;
        mock.method(Gig, 'findOneAndUpdate', async (filter) => {
            if (filter.status === 'open' && !assigned) {
                assigned = true;
                return { _id: gigId, status: 'assigned', assignedClub: clubProfileId, winningBid: 3000 };
            }
            return null;
        });

        const token = makeToken(companyUserId.toString());
        const makeAssignReq = () =>
            fetch(`${baseUrl}/api/gigs/${gigId}/assign`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({ applicantId: clubProfileId.toString() }),
            });

        const [r1, r2] = await Promise.all([makeAssignReq(), makeAssignReq()]);
        const statuses = [r1.status, r2.status].sort();

        assert.deepEqual(statuses, [200, 400], 'Exactly one simultaneous assignment must succeed (200) and the other fail (400)');
        mock.restoreAll();
    });

    it('blocks gig work submission until the gig is funded', async () => {
        const clubUserId = new mongoose.Types.ObjectId();
        const clubProfileId = new mongoose.Types.ObjectId();
        const gigId = new mongoose.Types.ObjectId();

        mock.method(User, 'findById', () => ({
            select: async () => ({
                _id: clubUserId,
                role: 'club-admin',
                profile: clubProfileId,
                verificationStatus: 'verified',
            }),
        }));

        mock.method(Gig, 'findById', async () => ({
            _id: gigId,
            assignedClub: clubProfileId,
            status: 'assigned',
        }));

        const token = makeToken(clubUserId.toString());
        const res = await fetch(`${baseUrl}/api/gigs/${gigId}/submit-work`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ submissionNote: 'Trying before funding' }),
        });

        assert.equal(res.status, 400);
        const body = await res.json();
        assert.match(body.message, /funded/i);
        mock.restoreAll();
    });

    it('blocks unauthorized access to user verification documents (401 unauthenticated, 403 non-owner)', async () => {
        const targetUserId = new mongoose.Types.ObjectId();
        const otherUserId = new mongoose.Types.ObjectId();

        const unauthRes = await fetch(`${baseUrl}/api/files/user/${targetUserId}/document`);
        assert.equal(unauthRes.status, 401);

        mock.method(User, 'findById', () => ({
            select: async () => ({
                _id: otherUserId,
                role: 'company',
                verificationStatus: 'verified',
            }),
        }));

        const otherToken = makeToken(otherUserId.toString());
        const forbiddenRes = await fetch(`${baseUrl}/api/files/user/${targetUserId}/document`, {
            headers: { Authorization: `Bearer ${otherToken}` },
        });
        assert.equal(forbiddenRes.status, 403);
        mock.restoreAll();
    });

    it('rejects invalid OTP instead of bypassing verification', async () => {
        const validOtpHash = crypto.createHash('sha256').update('123456').digest('hex');
        const pendingId = new mongoose.Types.ObjectId();

        mock.method(PendingUser, 'findOne', async () => ({
            _id: pendingId,
            email: 'student@college.edu',
            otp: validOtpHash,
            otpExpire: Date.now() + 60_000,
            otpAttempts: 0,
        }));

        let incremented = false;
        mock.method(PendingUser, 'findByIdAndUpdate', async (_id, update) => {
            if (update.$inc?.otpAttempts === 1) incremented = true;
            return null;
        });

        const res = await fetch(`${baseUrl}/api/auth/verify-otp`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: 'student@college.edu', otp: '999999' }),
        });

        assert.equal(res.status, 400);
        assert.equal(incremented, true);
        mock.restoreAll();
    });

    it('fulfills no-login sponsor_link Stripe webhook and marks offer paid', async () => {
        const offerId = new mongoose.Types.ObjectId();
        const eventId = new mongoose.Types.ObjectId();
        const sessionId = 'cs_test_sponsor_link_1';

        let claimed = false;
        let offerMarkedPaid = false;
        let raisedAdded = 0;

        mock.method(Transaction, 'findOneAndUpdate', async (filter) => {
            if (filter.stripeSessionId === sessionId && filter.status === 'initiated' && !claimed) {
                claimed = true;
                return { _id: new mongoose.Types.ObjectId(), amount: 2500, guestSponsorName: 'Brew House Café' };
            }
            return null;
        });

        mock.method(SponsorOffer, 'findOneAndUpdate', async () => {
            offerMarkedPaid = true;
            return { _id: offerId, sponsorName: 'Brew House Café', paymentStatus: 'paid' };
        });

        mock.method(Event, 'findByIdAndUpdate', async (_id, update) => {
            raisedAdded += update.$inc.raised;
            return { _id: eventId, raised: raisedAdded };
        });

        const payload = JSON.stringify({
            id: 'evt_sponsor_link_1',
            type: 'checkout.session.completed',
            data: {
                object: {
                    id: sessionId,
                    payment_status: 'paid',
                    metadata: {
                        paymentType: 'sponsor_link',
                        sponsorOfferId: offerId.toString(),
                        eventId: eventId.toString(),
                        amount: '2500',
                    },
                },
            },
        });

        const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
        const signature = stripe.webhooks.generateTestHeaderString({
            payload,
            secret: process.env.STRIPE_WEBHOOK_SECRET,
        });

        const res = await fetch(`${baseUrl}/api/webhooks/stripe`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'stripe-signature': signature },
            body: payload,
        });

        assert.equal(res.status, 200);
        assert.equal(offerMarkedPaid, true);
        assert.equal(raisedAdded, 2500);
        mock.restoreAll();
    });

    it('deduplicates offer QR scans to 1 scan per visitorId', async () => {
        const scanned = new Set();
        let scanCount = 0;

        mock.method(SponsorOffer, 'findOneAndUpdate', (filter) => ({
            populate: async () => {
                const visitor = filter.scannedVisitors?.$ne;
                if (!scanned.has(visitor)) {
                    scanned.add(visitor);
                    scanCount += 1;
                    return {
                        offerCode: 'CAFE10',
                        offerTitle: '10% off at Brew House',
                        sponsorName: 'Brew House Café',
                        event: { title: 'TechFest' },
                        scanCount,
                        redemptionCount: 0,
                    };
                }
                return null;
            },
        }));

        mock.method(SponsorOffer, 'findOne', () => ({
            populate: async () => ({
                offerCode: 'CAFE10',
                offerTitle: '10% off at Brew House',
                sponsorName: 'Brew House Café',
                event: { title: 'TechFest' },
                scanCount,
                redemptionCount: 0,
            }),
        }));

        const r1 = await fetch(`${baseUrl}/api/sponsor-links/offer/CAFE10/scan`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ visitorId: 'device-1' }),
        });
        const r2 = await fetch(`${baseUrl}/api/sponsor-links/offer/CAFE10/scan`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ visitorId: 'device-1' }),
        });

        const d1 = await r1.json();
        const d2 = await r2.json();
        assert.equal(d1.alreadyScanned, false);
        assert.equal(d2.alreadyScanned, true);
        assert.equal(scanCount, 1);
        mock.restoreAll();
    });

    it('requires valid 4-digit shopPin to confirm offer redemption', async () => {
        let redemptions = 0;
        mock.method(SponsorOffer, 'findOne', async () => ({
            _id: new mongoose.Types.ObjectId(),
            offerCode: 'CAFE10',
            shopPin: '4821',
        }));

        mock.method(SponsorOffer, 'findOneAndUpdate', async () => {
            redemptions += 1;
            return { redemptionCount: redemptions };
        });

        const badRes = await fetch(`${baseUrl}/api/sponsor-links/offer/CAFE10/redeem`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ shopPin: '0000' }),
        });
        assert.equal(badRes.status, 401);

        const goodRes = await fetch(`${baseUrl}/api/sponsor-links/offer/CAFE10/redeem`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ shopPin: '4821' }),
        });
        assert.equal(goodRes.status, 200);
        const body = await goodRes.json();
        assert.equal(body.redemptionCount, 1);
        mock.restoreAll();
    });
});
