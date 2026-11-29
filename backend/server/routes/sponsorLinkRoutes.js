import express from 'express';
import {
    createSponsorLink,
    getEventSponsorLinks,
    getSponsorLinkByToken,
    createSponsorLinkCheckout,
    scanSponsorOffer,
    redeemSponsorOffer
} from '../controllers/sponsorLinkController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/', protect, authorize('club-admin'), createSponsorLink);
router.get('/event/:eventId', protect, authorize('club-admin'), getEventSponsorLinks);
router.post('/offer/:offerCode/scan', scanSponsorOffer);
router.post('/offer/:offerCode/redeem', redeemSponsorOffer);
router.get('/:token', getSponsorLinkByToken);
router.post('/:token/checkout', createSponsorLinkCheckout);

export default router;
