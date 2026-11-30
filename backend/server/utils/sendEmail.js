import nodemailer from 'nodemailer';

const sendEmail = async ({ email, subject, message }) => {
    const transporter = nodemailer.createTransport({
        host: 'smtp.gmail.com',
        port: 587,
        secure: false, // true for 465, false for other ports
        auth: {
            user: process.env.EMAIL_USER,
            pass: process.env.EMAIL_PASS,
        },
    });

    const mailOptions = {
        from: process.env.EMAIL_USER,
        to: email,
        subject: subject,
        text: message,
    };

    await transporter.sendMail(mailOptions);
};

/**
 * Non-blocking notification helper. Never throws on missing config or test mode.
 */
export const notifyEmail = async ({ email, subject, message }) => {
    try {
        if (!email || process.env.NODE_ENV === 'test' || !process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
            return;
        }
        await sendEmail({ email, subject, message });
    } catch (err) {
        console.error('Notification email failed:', err.message);
    }
};

export default sendEmail;
