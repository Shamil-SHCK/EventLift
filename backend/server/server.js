import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import connectDB from './config/database.js';
import corsOptions from './config/corsOptions.js';
import authRoutes from './routes/authRoutes.js';
import eventRoutes from './routes/eventRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import userRoutes from './routes/userRoutes.js';
import transactionRoutes from './routes/transactionRoutes.js';
import { getProfileByUsername } from './controllers/userController.js';
import { handleStripeWebhook } from './controllers/webhookController.js';

// Connect to database (skip auto-connect in unit/API tests that manage their own connection or mocks)
if (process.env.NODE_ENV !== 'test') {
  connectDB().then(() => {
    // Database connected successfully
  }).catch(err => {
    console.error("Failed to connect to database:", err);
    process.exit(1);
  });
}

// Initialize express app
const app = express();

// Stripe Webhook MUST receive the raw body before express.json() parses it
app.post('/api/webhooks/stripe', express.raw({ type: 'application/json' }), handleStripeWebhook);

// Middleware
app.use(cors(corsOptions));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));



import fileRoutes from './routes/fileRoutes.js';
import gigRoutes from './routes/gigRoutes.js';
import sponsorLinkRoutes from './routes/sponsorLinkRoutes.js';
import mongoose from 'mongoose';

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/events', eventRoutes);
app.use('/api/gigs', gigRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/files', fileRoutes);
app.use('/api/transactions', transactionRoutes);
app.use('/api/sponsor-links', sponsorLinkRoutes);
// Public profile by username
app.get('/api/profile/:username', getProfileByUsername);

// Health check route
app.get('/', (req, res) => {
  res.json({ message: 'Sponsorship Platform API is running' });
});

// Error handling middleware
app.use((err, req, res, next) => {
  const statusCode = res.statusCode === 200 ? 500 : res.statusCode;
  res.status(statusCode);
  res.json({
    message: err.message,
    stack: process.env.NODE_ENV === 'production' ? null : err.stack,
  });
});

const PORT = process.env.PORT || 5000;

// Connect to database then start server (skip listen when imported in test mode)
if (process.env.NODE_ENV !== 'test') {
  mongoose.connection.once('open', () => {
    app.listen(PORT, () => {
      console.log(`Server running in ${process.env.NODE_ENV} mode on port ${PORT}`);
    });
  });
}

mongoose.connection.on('error', err => {
  console.error(`MongoDB connection error: ${err}`);
});

export default app;
