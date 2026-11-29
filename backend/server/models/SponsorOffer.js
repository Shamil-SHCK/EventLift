import mongoose from 'mongoose';

const sponsorOfferSchema = new mongoose.Schema({
    token: {
        type: String,
        required: true,
        unique: true,
        index: true
    },
    offerCode: {
        type: String,
        required: true,
        unique: true,
        index: true
    },
    event: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Event',
        required: true
    },
    club: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'ClubProfile',
        required: true
    },
    sponsorName: {
        type: String,
        required: true,
        trim: true
    },
    sponsorPhone: {
        type: String,
        default: ''
    },
    offerTitle: {
        type: String,
        required: true,
        trim: true
    },
    amount: {
        type: Number,
        required: true
    },
    shopPin: {
        type: String,
        required: true
    },
    paymentStatus: {
        type: String,
        enum: ['unpaid', 'paid'],
        default: 'unpaid'
    },
    stripeSessionId: {
        type: String,
        default: null
    },
    scanCount: {
        type: Number,
        default: 0
    },
    redemptionCount: {
        type: Number,
        default: 0
    },
    scannedVisitors: [{
        type: String
    }]
}, {
    timestamps: true
});

const SponsorOffer = mongoose.model('SponsorOffer', sponsorOfferSchema);

export default SponsorOffer;
