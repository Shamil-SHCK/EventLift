import mongoose from 'mongoose';

const transactionSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: false
    },
    sponsorOffer: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'SponsorOffer'
    },
    guestSponsorName: {
        type: String,
        default: null
    },
    event: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Event'
    },
    gig: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Gig'
    },
    amount: {
        type: Number,
        required: true
    },
    status: {
        type: String,
        enum: ['initiated', 'pending', 'completed', 'failed'],
        default: 'initiated'
    },
    stripeSessionId: {
        type: String,
        required: true,
        unique: true
    },
    paymentType: {
        type: String,
        enum: ['sponsorship', 'gig_held', 'sponsor_link'],
        default: 'sponsorship'
    },
    processedAt: {
        type: Date,
        default: null
    },
    transferProofUrl: {
        type: String,
        default: null
    }
}, {
    timestamps: true
});

const Transaction = mongoose.model('Transaction', transactionSchema);

export default Transaction;
