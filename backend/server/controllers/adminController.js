import User from '../models/User.js';
import Transaction from '../models/Transaction.js';
import ClubProfile from '../models/ClubProfile.js';
import Gig from '../models/Gig.js';
import { notifyEmail } from '../utils/sendEmail.js';

// @desc    Get all users with pending verification status
// @route   GET /api/admin/users/pending
// @access  Private/Admin
export const getPendingUsers = async (req, res) => {
    try {
        const users = await User.find({ verificationStatus: 'pending' })
            .select('-password -verificationDocument.data')
            .populate('profile') // Populate profile
            .lean();

        const usersWithDocUrl = users.map(user => {
            const u = user;
            if (user.verificationDocument && user.verificationDocument.contentType) {
                u.verificationDocument = `api/files/user/${user._id}/document`;
            } else {
                u.verificationDocument = null;
            }

            if (user.profile) {
                // Merge profile into user object
                const uProfile = user.profile;
                u.clubName = uProfile.clubName;
                u.collegeName = uProfile.collegeName;
                u.organizationName = uProfile.organizationName;
                u.formerInstitution = uProfile.formerInstitution;

                // Ensure name is consistent if needed, though User.name is primary
            }
            return u;
        });
        res.json(usersWithDocUrl);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Update user verification status
// @route   PUT /api/admin/verify/:userId
// @access  Private/Admin
export const verifyUser = async (req, res) => {
    try {
        const { status } = req.body; // 'verified' or 'rejected'

        if (!['verified', 'rejected'].includes(status)) {
            return res.status(400).json({ message: 'Invalid status provided' });
        }

        // Use findByIdAndUpdate to bypass validation of other fields
        const { reason } = req.body;
        const user = await User.findByIdAndUpdate(
            req.params.userId,
            {
                verificationStatus: status,
                rejectionReason: status === 'rejected' ? (reason || 'Verification document did not meet requirements.') : ''
            },
            { new: true, runValidators: false }
        ).select('-password -verificationDocument.data');

        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        await notifyEmail({
            email: user.email,
            subject: status === 'verified' ? 'EventLift: Account Approved' : 'EventLift: Verification Update',
            message: status === 'verified'
                ? `Hi ${user.name}, your EventLift account has been approved! You can now publish events and accept sponsorships.`
                : `Hi ${user.name}, your verification document was declined. Reason: ${user.rejectionReason}. You can re-upload a valid PDF from your dashboard.`
        });

        const u = user.toObject();
        if (user.verificationDocument && user.verificationDocument.contentType) {
            u.verificationDocument = `api/files/user/${user._id}/document`;
        } else {
            u.verificationDocument = null;
        }

        res.json({
            message: `User marked as ${status}`,
            user: u
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Get all users
// @route   GET /api/admin/users
// @access  Private/Admin
export const getAllUsers = async (req, res) => {
    try {
        const users = await User.find()
            .select('-password -verificationDocument.data')
            .populate('profile')
            .lean();

        const usersWithDocUrl = users.map(user => {
            const u = user;

            if (user.profile) {
                const uProfile = user.profile;
                u.clubName = uProfile.clubName;
                u.collegeName = uProfile.collegeName;
                u.organizationName = uProfile.organizationName;
                u.formerInstitution = uProfile.formerInstitution;
            }

            if (user.verificationDocument && user.verificationDocument.contentType) {
                u.verificationDocument = `api/files/user/${user._id}/document`;
            } else {
                u.verificationDocument = null;
            }

            return u;
        });
        res.json(usersWithDocUrl);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Reset user password
// @route   PUT /api/admin/users/:userId/reset-password
// @access  Private/Admin
export const resetUserPassword = async (req, res) => {
    try {
        const user = await User.findById(req.params.userId);

        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        await notifyEmail({
            email: user.email,
            subject: status === 'verified' ? 'EventLift: Account Approved' : 'EventLift: Verification Update',
            message: status === 'verified'
                ? `Hi ${user.name}, your EventLift account has been approved! You can now publish events and accept sponsorships.`
                : `Hi ${user.name}, your verification document was declined. Reason: ${user.rejectionReason}. You can re-upload a valid PDF from your dashboard.`
        });

        user.password = 'ChangeMe@123';
        await user.save();

        res.json({ message: 'Password reset successfully to ChangeMe@123' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Get all transactions grouped by club
// @route   GET /api/admin/club-transactions
// @access  Private/Admin
export const getClubTransactions = async (req, res) => {
    try {
        // Find all non-failed transactions
        const transactions = await Transaction.find({ status: { $in: ['pending', 'completed'] } })
            .populate({
                path: 'event',
                select: 'title organizer',
            })
            .populate({
                path: 'user',
                select: 'name email profile',
            })
            .sort({ createdAt: -1 })
            .lean();

        // Group by Club Admin (organizer ID)
        const grouped = {};
        for (const tx of transactions) {
            if (!tx.event || !tx.event.organizer) continue;
            
            const clubId = tx.event.organizer.toString();
            if (!grouped[clubId]) {
                // Fetch club profile for name using ID (since event.organizer is a ref to ClubProfile)
                const clubProfile = await ClubProfile.findById(clubId);
                grouped[clubId] = {
                    clubId,
                    clubName: clubProfile?.clubName || 'Unknown Club',
                    collegeName: clubProfile?.collegeName || '',
                    phone: clubProfile?.phone || '',
                    bankDetails: clubProfile?.bankDetails || {},
                    totalPending: 0,
                    totalCompleted: 0,
                    transactions: []
                };
            }

            grouped[clubId].transactions.push(tx);
            if (tx.status === 'pending') {
                grouped[clubId].totalPending += tx.amount;
            } else if (tx.status === 'completed') {
                grouped[clubId].totalCompleted += tx.amount;
            }
        }

        res.json(Object.values(grouped));
    } catch (error) {
        console.error("Admin Fetch Transactions Error:", error);
        res.status(500).json({ message: 'Server Error fetching club transactions' });
    }
};

// @desc    Mark a pending transaction as completed (atomic)
// @route   PUT /api/admin/transactions/:id/complete
// @access  Private/Admin
export const markTransactionCompleted = async (req, res) => {
    try {
        const transaction = await Transaction.findOneAndUpdate(
            { _id: req.params.id, status: 'pending' },
            { $set: { status: 'completed' } },
            { new: true }
        );
        if (!transaction) {
            return res.status(400).json({ message: 'Transaction not found or not in pending state' });
        }

        res.json({ message: 'Transaction marked as completed', transaction });
    } catch (error) {
        console.error("Admin Complete Transaction Error:", error);
        res.status(500).json({ message: 'Server Error updating transaction' });
    }
};

// @desc    Upload transfer proof for a transaction (Cloudinary URL) and mark completed (atomic)
// @route   PUT /api/admin/transactions/:id/proof
// @access  Private/Admin
export const uploadTransferProof = async (req, res) => {
    try {
        const transferProofUrl = req.file?.path || req.body?.transferProofUrl;
        if (!transferProofUrl) {
            return res.status(400).json({ message: 'No proof file uploaded' });
        }

        const transaction = await Transaction.findOneAndUpdate(
            { _id: req.params.id, status: 'pending' },
            { $set: { transferProofUrl, status: 'completed' } },
            { new: true }
        );
        if (!transaction) {
            return res.status(400).json({ message: 'Transaction not found or already completed' });
        }

        res.json({ message: 'Transfer proof uploaded and transaction marked completed', transaction });
    } catch (error) {
        console.error('Upload Transfer Proof Error:', error);
        res.status(500).json({ message: 'Server Error uploading proof' });
    }
};

// @desc    Upload transfer proof for a Gig Held Payment and mark paid (atomic)
// @route   PUT /api/admin/escrow/gigs/:id/payout
// @access  Private/Admin
export const payoutGigEscrow = async (req, res) => {
    try {
        const transferProofUrl = req.file?.path || req.body?.transferProofUrl;
        if (!transferProofUrl) {
            return res.status(400).json({ message: 'No proof file uploaded' });
        }

        const gig = await Gig.findOneAndUpdate(
            { _id: req.params.id, status: { $in: ['approved', 'paid_to_platform'] } },
            { $set: { adminReceipt: transferProofUrl, status: 'paid' } },
            { new: true }
        );
        if (!gig) {
            return res.status(400).json({ message: 'Gig not found or not ready for payout' });
        }

        await Transaction.findOneAndUpdate(
            { gig: gig._id, status: { $ne: 'completed' } },
            { $set: { transferProofUrl, status: 'completed' } }
        );

        const club = gig.assignedClub ? await ClubProfile.findById(gig.assignedClub) : null;
        if (club?.email) {
            await notifyEmail({
                email: club.email,
                subject: `EventLift: Payout Released for "${gig.title}"`,
                message: `Your gig payout of ₹${gig.winningBid || gig.budget} for "${gig.title}" has been transferred. Receipt: ${transferProofUrl}`
            });
        }

        res.json({ message: 'Gig payout proof uploaded and marked paid', gig });
    } catch (error) {
        console.error('Upload Gig Payout Proof Error:', error);
        res.status(500).json({ message: 'Server Error uploading proof' });
    }
};

// @desc    Get all gigs with held payments / ready for payout / paid
// @route   GET /api/admin/escrow/gigs
// @access  Private/Admin
export const getEscrowGigs = async (req, res) => {
    try {
        const gigs = await Gig.find({ status: { $in: ['funded', 'submitted', 'approved', 'paid', 'paid_to_platform', 'completed'] } })
            .populate('company', 'name email organizationName phone')
            .populate('assignedClub', 'name clubName email bankDetails')
            .sort({ createdAt: -1 });
        res.json(gigs);
    } catch (error) {
        console.error("Admin Fetch Escrow Gigs Error:", error);
        res.status(500).json({ message: 'Server Error fetching escrow gigs' });
    }
};
