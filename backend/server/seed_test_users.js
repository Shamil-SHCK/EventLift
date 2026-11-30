import dotenv from 'dotenv';
dotenv.config({ path: new URL('./.env', import.meta.url) });
import mongoose from 'mongoose';
import connectDB from './config/database.js';
import User from './models/User.js';
import ClubProfile from './models/ClubProfile.js';
import CompanyProfile from './models/CompanyProfile.js';
import AlumniProfile from './models/AlumniProfile.js';
import Event from './models/Event.js';

const TEST_PASSWORD = 'Password@123';

const seed = async () => {
    await connectDB();

    const ensureUser = async ({ name, email, username, role, profileModel, profileData }) => {
        let user = await User.findOne({ email });
        if (user) {
            console.log(`Already exists: ${email} (${role})`);
            return user;
        }

        user = await User.create({
            name,
            email,
            username,
            password: TEST_PASSWORD,
            role,
            isEmailVerified: true,
            verificationStatus: 'verified',
        });

        if (profileModel && profileData) {
            const profile = await profileModel.create({
                user: user._id,
                name,
                email,
                ...profileData,
            });
            user.profile = profile._id;
            user.profileType = profileModel.modelName;
            await user.save();
        }

        console.log(`Created: ${email} (${role})`);
        return user;
    };

    await ensureUser({
        name: 'Platform Admin',
        email: 'admin@eventlift.com',
        username: 'admin_eventlift',
        role: 'administrator',
    });

    const clubUser = await ensureUser({
        name: 'Robotics Club Lead',
        email: 'club@eventlift.com',
        username: 'robotics_geci',
        role: 'club-admin',
        profileModel: ClubProfile,
        profileData: {
            clubName: 'Robotics & AI Club',
            collegeName: 'Government Engineering College, Idukki',
            phone: '9876543210',
            description: 'Student robotics, hardware, and AI innovation club.',
            bankDetails: {
                accountHolderName: 'Robotics Club GECI',
                accountNumber: '123456789012',
                ifscCode: 'SBIN0001234',
                bankName: 'State Bank of India',
            },
        },
    });

    await ensureUser({
        name: 'Acme Tech Sponsor',
        email: 'company@eventlift.com',
        username: 'acme_tech',
        role: 'company',
        profileModel: CompanyProfile,
        profileData: {
            organizationName: 'Acme Tech Solutions',
            phone: '9876500001',
            description: 'Software & developer tools company supporting campus tech events.',
        },
    });

    await ensureUser({
        name: 'GECI Alumni Sponsor',
        email: 'alumni@eventlift.com',
        username: 'geci_alumni',
        role: 'alumni-individual',
        profileModel: AlumniProfile,
        profileData: {
            formerInstitution: 'Government Engineering College, Idukki',
            occupation: 'Senior Software Engineer',
            organizationName: 'TechCorp India',
            phone: '9876500002',
            description: 'Supporting student clubs at my alma mater.',
        },
    });

    // Seed one sample upcoming event for the club if none exists
    const existingEvent = await Event.findOne({ organizer: clubUser.profile });
    if (!existingEvent && clubUser.profile) {
        const nextMonth = new Date();
        nextMonth.setDate(nextMonth.getDate() + 20);
        await Event.create({
            title: 'TechNova Hackathon 2026',
            description: '24-hour student hackathon and hardware showcase at GEC Idukki.',
            date: nextMonth,
            location: 'Main Auditorium, GEC Idukki',
            category: 'Technical',
            budget: 50000,
            raised: 0,
            claimedFootfall: 400,
            deliverables: [
                { title: 'Main stage banner', completed: false },
                { title: '2 Instagram shout-outs', completed: false },
                { title: '1 sponsor stall', completed: false },
            ],
            organizer: clubUser.profile,
        });
        console.log('Created sample event: TechNova Hackathon 2026');
    }

    await mongoose.disconnect();
    console.log('Done!');
};

seed().catch((err) => {
    console.error('Seed failed:', err.message);
    process.exit(1);
});
