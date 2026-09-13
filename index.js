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
    origin: ['https://brijpatel.vercel.app'],
    credentials: true,
  })
);

// BODY PARSERS
app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: true }));

// HOME ROUTE
app.get('/', (req, res) => {
  res.status(200).json({
    status: "ok",
    message: "🌐 API Server running...."
  });
});

//HEALTH ROUTE
app.get("/health", (req, res) => {
  res.status(200).json({
    status: "ok",
    message: "Backend is running"
  });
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
