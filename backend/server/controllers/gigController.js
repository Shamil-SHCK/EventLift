import Gig from '../models/Gig.js';
import CompanyProfile from '../models/CompanyProfile.js';
import ClubProfile from '../models/ClubProfile.js';
import { calculateClubScore } from '../utils/rankHelper.js';
import { notifyEmail } from '../utils/sendEmail.js';

// 1. Backlog: Publish gig work & Gig work posting form
// 1. Backlog: Publish gig work & Gig work posting form
export const createGig = async (req, res) => {
    try {
        const { title, description, budget, maxBudget, category } = req.body;

        // Find the company profile for this user
        const companyProfile = await CompanyProfile.findOne({ user: req.user.id });
        if (!companyProfile) {
            return res.status(404).json({ message: 'Company profile not found. Please complete your profile first.' });
        }

        let posterUrl = '';
        if (req.file) {
            posterUrl = req.file.path; // Cloudinary URL
        }

        const newGig = new Gig({
            title, description, budget, maxBudget, category,
            company: companyProfile._id,
            poster: posterUrl
        });
        await newGig.save();
        res.status(201).json(newGig);
    } catch (err) { 
        console.log(err);
        res.status(500).json({ error: err.message }); 
    }
};

// 2. Backlog: View available gig works & Filter by category/budget
export const getAllGigs = async (req, res) => {
    try {
        const { category, minBudget } = req.query;
        let query = { status: 'open' }; // Only show open gigs to clubs

        if (category) query.category = category;
        if (minBudget) query.budget = { $gte: minBudget };

        // Populate company (CompanyProfile)
        const gigs = await Gig.find(query).populate({
            path: 'company',
            select: 'name email organizationName logoUrl phone description'
        });

        res.json(gigs);
    } catch (err) { res.status(500).json({ error: err.message }); }
};

// 4. Feature: Get Company's posted gigs
export const getMyGigs = async (req, res) => {
    try {
        const companyProfile = await CompanyProfile.findOne({ user: req.user.id });
        if (!companyProfile) {
            return res.status(404).json({ message: 'Company profile not found' });
        }

        const gigs = await Gig.find({ company: companyProfile._id })
            .populate('assignedClub', 'name clubName logoUrl email phone')
            .populate('applicants.club') // Populate applicant details to calculate score
            .sort({ createdAt: -1 });

        // Calculate score for each applicant and sort them
        const processedGigs = await Promise.all(gigs.map(async (gig) => {
            const gigObj = gig.toObject();
            if (gigObj.applicants && gigObj.applicants.length > 0) {
                const scoredApplicants = await Promise.all(gigObj.applicants.map(async (app) => {
                    // app.club might be null if the club was deleted, handle gracefully
                    const scoreObj = await calculateClubScore(app.club);
                    app.clubScore = scoreObj.score;
                    return app;
                }));
                
                // Primary sort: score desc, Secondary sort: bidAmount asc
                scoredApplicants.sort((a, b) => {
                    if (b.clubScore !== a.clubScore) {
                        return b.clubScore - a.clubScore;
                    }
                    return a.bidAmount - b.bidAmount;
                });
                gigObj.applicants = scoredApplicants;
            }
            return gigObj;
        }));

        res.json(processedGigs);
    } catch (err) { res.status(500).json({ error: err.message }); }
};

// 3. Apply for gig work (by Club)
export const applyForGig = async (req, res) => {
    try {
        const { linkedInProfile, bidAmount } = req.body;
        if (bidAmount === undefined || bidAmount === null || Number(bidAmount) <= 0) {
            return res.status(400).json({ message: 'Valid positive bid amount is required' });
        }

        const existingGig = await Gig.findById(req.params.id);
        if (!existingGig) return res.status(404).json({ message: 'Gig not found' });
        if (existingGig.status !== 'open') return res.status(400).json({ message: 'Gig is no longer open for applications' });

        if (existingGig.maxBudget && Number(bidAmount) > existingGig.maxBudget) {
            return res.status(400).json({ message: `Bid amount cannot exceed maximum budget of ${existingGig.maxBudget}` });
        }

        const updatedGig = await Gig.findOneAndUpdate(
            {
                _id: req.params.id,
                status: 'open',
                'applicants.club': { $ne: req.user.profile }
            },
            {
                $push: {
                    applicants: {
                        club: req.user.profile,
                        linkedInProfile,
                        bidAmount: Number(bidAmount)
                    }
                }
            },
            { new: true }
        );

        if (!updatedGig) {
            return res.status(400).json({ message: 'You have already applied or gig is no longer open' });
        }

        const company = await CompanyProfile.findById(existingGig.company);
        if (company?.email) {
            await notifyEmail({
                email: company.email,
                subject: `EventLift: New Bid on "${existingGig.title}"`,
                message: `A club submitted a bid of ₹${bidAmount} for your gig "${existingGig.title}". Review applicants on your Company Dashboard.`
            });
        }

        res.json({ message: 'Application submitted successfully', gig: updatedGig });
    } catch (error) { res.status(500).json({ message: error.message || 'Server Error' }); }
};

// 3.5 Assign gig to a club (by Company) - atomic transition open -> assigned
export const assignGig = async (req, res) => {
    try {
        const { applicantId } = req.body;
        const companyProfile = await CompanyProfile.findOne({ user: req.user.id });
        if (!companyProfile) {
            return res.status(401).json({ message: 'Not authorized to manage this gig' });
        }

        const gig = await Gig.findById(req.params.id);
        if (!gig) return res.status(404).json({ message: 'Gig not found' });
        if (gig.company.toString() !== companyProfile._id.toString()) {
            return res.status(401).json({ message: 'Not authorized to manage this gig' });
        }

        const applicant = gig.applicants.find(app => app.club.toString() === applicantId.toString());
        if (!applicant) return res.status(404).json({ message: 'Applicant not found' });

        const updatedGig = await Gig.findOneAndUpdate(
            {
                _id: req.params.id,
                company: companyProfile._id,
                status: 'open'
            },
            {
                $set: {
                    assignedClub: applicantId,
                    winningBid: applicant.bidAmount,
                    status: 'assigned'
                }
            },
            { new: true }
        );

        if (!updatedGig) {
            return res.status(400).json({ message: 'Gig is no longer open for assignment' });
        }

        const club = await ClubProfile.findById(applicantId);
        if (club?.email) {
            await notifyEmail({
                email: club.email,
                subject: `EventLift: You were assigned "${updatedGig.title}"`,
                message: `Congratulations! Your club was assigned "${updatedGig.title}" at ₹${applicant.bidAmount}. Work can begin once the company funds the held payment.`
            });
        }

        res.json({ message: 'Gig assigned successfully', gig: updatedGig });
    } catch (error) { res.status(500).json({ message: error.message || 'Server Error' }); }
};

// 5. Feature: Get Club's accepted gigs
export const getAcceptedGigs = async (req, res) => {
    try {
        const gigs = await Gig.find({ assignedClub: req.user.profile })
            .populate('company', 'name email organizationName logoUrl phone description') // Populate company profile details
            .sort({ createdAt: -1 });
        res.json(gigs);
    } catch (err) { res.status(500).json({ error: err.message }); }
};

// 6. Feature: Mark gig as done (only after payout)
export const markGigComplete = async (req, res) => {
    try {
        const updatedGig = await Gig.findOneAndUpdate(
            { _id: req.params.id, assignedClub: req.user.profile, status: 'paid' },
            { $set: { status: 'completed' } },
            { new: true }
        );
        if (!updatedGig) {
            return res.status(400).json({ message: 'Gig must be paid before marking completed, or not authorized' });
        }

        res.json(updatedGig);
    } catch (error) { res.status(500).json({ message: error.message || 'Server Error' }); }
};

// 7. Feature: Submit Work (by Club) - blocked until funded
export const submitWork = async (req, res) => {
    try {
        const { submissionNote } = req.body;
        const gig = await Gig.findById(req.params.id);
        if (!gig) return res.status(404).json({ message: 'Gig not found' });

        if (!gig.assignedClub || gig.assignedClub.toString() !== req.user.profile.toString()) {
            return res.status(401).json({ message: 'Not authorized' });
        }

        if (!['funded', 'revision_requested'].includes(gig.status)) {
            return res.status(400).json({ message: 'Gig must be funded before submitting work' });
        }

        const submissionUrl = req.file ? req.file.path : gig.submissionUrl;

        const updatedGig = await Gig.findOneAndUpdate(
            {
                _id: req.params.id,
                assignedClub: req.user.profile,
                status: { $in: ['funded', 'revision_requested'] }
            },
            {
                $set: {
                    submissionUrl,
                    submissionNote: submissionNote || gig.submissionNote,
                    status: 'submitted'
                }
            },
            { new: true }
        );

        if (!updatedGig) {
            return res.status(400).json({ message: 'Gig is no longer in a submittable state' });
        }

        res.json({ message: 'Work submitted successfully', gig: updatedGig });
    } catch (error) { res.status(500).json({ message: error.message || 'Server Error' }); }
};

// 8. Feature: Review Work (by Company) - atomic transition submitted -> approved | revision_requested
export const reviewWork = async (req, res) => {
    try {
        const { decision, comment } = req.body; // 'approve' or 'request_changes'
        if (!['approve', 'request_changes'].includes(decision)) {
            return res.status(400).json({ message: 'Invalid decision' });
        }

        const companyProfile = await CompanyProfile.findOne({ user: req.user.id });
        if (!companyProfile) {
            return res.status(401).json({ message: 'Not authorized to review this gig' });
        }

        const nextStatus = decision === 'approve' ? 'approved' : 'revision_requested';
        const updatedGig = await Gig.findOneAndUpdate(
            {
                _id: req.params.id,
                company: companyProfile._id,
                status: 'submitted'
            },
            {
                $push: {
                    feedbackHistory: {
                        comment,
                        decision,
                        timestamp: new Date()
                    }
                },
                $set: { status: nextStatus }
            },
            { new: true }
        );

        if (!updatedGig) {
            return res.status(400).json({ message: 'Gig is not submitted for review or not authorized' });
        }

        const club = updatedGig.assignedClub ? await ClubProfile.findById(updatedGig.assignedClub) : null;
        if (club?.email) {
            await notifyEmail({
                email: club.email,
                subject: `EventLift: Work ${decision === 'approve' ? 'Approved' : 'Revision Requested'} for "${updatedGig.title}"`,
                message: decision === 'approve'
                    ? `Your work for "${updatedGig.title}" was approved! Admin payout is now pending.`
                    : `Changes were requested on "${updatedGig.title}": ${comment || 'Please check your dashboard for remarks.'}`
            });
        }

        res.json({ message: 'Review submitted successfully', gig: updatedGig });
    } catch (error) { res.status(500).json({ message: error.message || 'Server Error' }); }
};
