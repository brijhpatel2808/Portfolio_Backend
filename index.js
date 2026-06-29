import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import helmet from 'helmet';
import mongoSanitize from 'express-mongo-sanitize';
import dotenv from 'dotenv';
import cookieParser from 'cookie-parser';
import userRoutes from './routes/UserRoutes.js';
import adminRoutes from './routes/AdminRoutes.js';

dotenv.config();

const app = express();

app.set('trust proxy', true);

app.use((req, res, next) => {
  if (!req.secure) {
    return res.status(403).json({
      success: false,
      message: 'HTTPS Required',
    });
  }
  next();
});

// SECURITY
app.use(helmet());

app.use(cookieParser());

app.use((req, res, next) => {
  mongoSanitize.sanitize(req.body);
  next();
});

// CORS
app.use(
  cors({
    origin: ['https://www.brijpatel.me','https://main.dfuskxwe3zphu.amplifyapp.com'],
    credentials: true,
  })
);

// BODY PARSERS
app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: true }));

// HOME ROUTE
app.get('/', (req, res) => {
  res.send('🌐 Brij Patel — API Server running.');
});

// ROUTES
app.use('/user', userRoutes);
app.use('/admin', adminRoutes);

// START SERVER
const PORT = process.env.PORT || 5000;

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log('✅ MongoDB Connected');
    app.listen(PORT, () => {
      console.log(`🚀 Server running on port ${PORT}`);
    });
  })
  .catch((err) => {
    console.error('❌ MongoDB Connection Error:', err.message);
    process.exit(1);
  });
