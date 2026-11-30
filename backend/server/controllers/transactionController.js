import Transaction from '../models/Transaction.js';
import Stripe from 'stripe';
import Gig from '../models/Gig.js';
import CompanyProfile from '../models/CompanyProfile.js';
import { fulfillGigSession, fulfillSponsorshipSession } from './webhookController.js';
// @desc    Get logged in user's transaction history
// @route   GET /api/transactions
// @access  Private
export const getTransactionHistory = async (req, res) => {
    try {
        const transactions = await Transaction.find({ user: req.user._id })
            .populate({
                path: 'event',
                select: 'title category'
            })
            .populate({
                path: 'gig',
                select: 'title category'
            })
            .sort({ createdAt: -1 });

        res.json(transactions);
    } catch (error) {
        console.error("Fetch Transactions Error:", error);
        res.status(500).json({ message: 'Server Error fetching transactions' });
    }
};

export const createGigCheckoutSession = async (req, res) => {
    try {
        const gig = await Gig.findById(req.params.id);

        if (!gig) {
            return res.status(404).json({ message: 'Gig not found' });
        }

        if (!['assigned', 'approved'].includes(gig.status)) {
            return res.status(400).json({ message: 'Gig must be assigned before funding held payment' });
        }

        const companyProfile = await CompanyProfile.findOne({ user: req.user._id });
        if (!companyProfile || gig.company.toString() !== companyProfile._id.toString()) {
            return res.status(401).json({ message: 'Not authorized to pay for this gig' });
        }

        const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
        const amount = gig.winningBid;

        if (!amount || amount <= 0) {
            return res.status(400).json({ message: 'Invalid winning bid amount' });
        }

        const session = await stripe.checkout.sessions.create({
            payment_method_types: ['card'],
            mode: 'payment',
            line_items: [
                {
                    price_data: {
                        currency: 'inr',
                        product_data: {
                            name: `Held Payment (Demo) for Gig: ${gig.title}`,
                            description: `Platform held payment (demo) for gig completion.`,
                        },
                        unit_amount: amount * 100, // Amount in paise
                    },
                    quantity: 1,
                },
            ],
            metadata: {
                paymentType: 'gig_held',
                gigId: gig._id.toString(),
                userId: req.user._id.toString()
            },
            success_url: `${process.env.CLIENT_URL || 'http://localhost:5173'}/payment/success?session_id={CHECKOUT_SESSION_ID}&type=gig`,
            cancel_url: `${process.env.CLIENT_URL || 'http://localhost:5173'}/payment/cancel?session_id={CHECKOUT_SESSION_ID}&type=gig`,
        });

        // Record initiated transaction
        await Transaction.create({
            user: req.user._id,
            gig: gig._id,
            amount: amount,
            paymentType: 'gig_held',
            status: 'initiated',
            stripeSessionId: session.id
        });

        res.json({ url: session.url });
    } catch (error) {
        console.error("Stripe Create Gig Session Error:", error);
        res.status(500).json({ message: error.message || 'Server Error' });
    }
};

export const confirmGigPayment = async (req, res) => {
    try {
        const { session_id } = req.body;

        if (!session_id) {
            return res.status(400).json({ message: 'Session ID is required' });
        }

        const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
        const session = await stripe.checkout.sessions.retrieve(session_id);

        if (session.payment_status !== 'paid') {
            return res.status(400).json({ message: 'Payment not completed' });
        }

        const result = await fulfillGigSession(session);
        res.json({
            message: 'Gig payment successfully confirmed',
            alreadyProcessed: !result.processed
        });
    } catch (error) {
        console.error("Stripe Confirm Gig Payment Error:", error);
        res.status(500).json({ message: error.message || 'Server Error' });
    }
};

// @desc    Get payment status by Stripe session ID (with safe Stripe fallback if webhook hasn't arrived)
// @route   GET /api/transactions/status/:sessionId
// @access  Private
export const getTransactionStatusBySession = async (req, res) => {
    try {
        let transaction = await Transaction.findOne({
            stripeSessionId: req.params.sessionId,
            user: req.user._id
        }).select('status paymentType amount event gig processedAt createdAt');

        if (!transaction) {
            return res.status(404).json({ message: 'Transaction not found' });
        }

        if (transaction.status === 'initiated' && process.env.STRIPE_SECRET_KEY) {
            try {
                const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
                const session = await stripe.checkout.sessions.retrieve(req.params.sessionId);

                if (session?.payment_status === 'paid') {
                    const { paymentType, gigId } = session.metadata || {};
                    if (paymentType === 'gig_held' || transaction.paymentType === 'gig_held' || gigId) {
                        await fulfillGigSession(session);
                    } else {
                        await fulfillSponsorshipSession(session);
                    }

                    transaction = await Transaction.findOne({
                        stripeSessionId: req.params.sessionId,
                        user: req.user._id
                    }).select('status paymentType amount event gig processedAt createdAt');
                }
            } catch (stripeErr) {
                console.warn('Stripe fallback status check warning:', stripeErr.message);
            }
        }

        res.json(transaction);
    } catch (error) {
        console.error('Get Transaction Status Error:', error);
        res.status(500).json({ message: 'Server Error fetching transaction status' });
    }
};
