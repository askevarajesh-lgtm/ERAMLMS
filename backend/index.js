const express = require("express");
const cors = require('cors');
require("dotenv").config();
const { connection } = require("./db");

const certificateRoutes = require("./routes/certificate.routes");
const authRoutes = require("./routes/auth.routes");
const courseRoutes = require("./routes/course.routes");
const enrollmentRoutes = require("./routes/enrollment.routes");
const reportRoutes = require("./routes/report.routes");
const videoRoutes = require("./routes/video.routes");
const managerRoutes = require("./routes/manager.routes");
const categoryRoutes = require("./routes/category.routes");
const livesessionRoutes = require("./routes/livesession.routes");
const emailLogRoutes = require("./routes/email-log.routes");
const projectGroupRoutes = require("./routes/projectgroup.routes");
const departmentRoutes = require('./routes/department.routes');
const nationalityRoutes = require('./routes/nationality.routes');
const lnaRoutes = require('./routes/lna.route');
const standaloneQuizRoutes = require('./routes/standaloneQuiz.routes');
const insightsRoutes = require('./routes/insights.routes');
const categoryController = require("./controllers/category.controller");
const syncService = require("./services/sync.service");
const systemSettingRoutes = require("./routes/systemsetting.routes");
const settingsService = require('./services/settings.service');
// Monthly cron: freezes users inactive for 12+ months
const inactiveCron = require('./services/inactiveCron');
// Monthly cron: generates and emails progress reports to admins
const { startMonthlyReports } = require('./services/report.service');

const path = require('path');
const fs = require('fs');
const os = require('os');
const multer = require('multer');
const uploadService = require('./services/upload.service');

const helmet = require('helmet');
const mongoSanitize = require('express-mongo-sanitize');
const hpp = require('hpp');
const rateLimit = require('express-rate-limit');

const app = express();
app.set('trust proxy', 1); // Trust first proxy (e.g., Nginx, Cloudflare)

// Global Security Middleware
app.use(helmet({
  crossOriginResourcePolicy: { policy: "cross-origin" }
}));
app.use(mongoSanitize()); // Prevent NoSQL injection
app.use(hpp()); // Prevent HTTP Parameter Pollution

// Global API Rate Limiter
const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 1000, // Limit each IP to 1000 requests per windowMs
  message: 'Too many requests from this IP, please try again later.',
  validate: false
});
app.use('/api', globalLimiter);

// Multer Setup (Increased size limit to 1GB for large video assets; stage in OS temp dir)
const tempUploadDir = path.join(os.tmpdir(), 'eram_lms_uploads');
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    if (!fs.existsSync(tempUploadDir)) {
      fs.mkdirSync(tempUploadDir, { recursive: true });
    }
    cb(null, tempUploadDir);
  },
  filename: (req, file, cb) => cb(null, `${Date.now()}-${file.originalname.replace(/\s+/g, '_')}`)
});
const upload = multer({
  storage,
  limits: { fileSize: parseInt(process.env.MAX_FILE_SIZE_BYTES) || 100 * 1024 * 1024 } // 100MB default
});

const allowedOrigins = [
  ...(process.env.FRONTEND_URL || '')
    .split(',')
    .map(s => s.trim())
    .filter(Boolean),
  "https://lms.eramworkforce.com",
  "https://lms.eramworkforce.com/"
];

app.use(cors({
  origin: (origin, callback) => {
    // Allow requests with no origin (e.g. mobile apps, curl, Postman)
    if (!origin) return callback(null, true);
    
    // Always allow explicitly defined frontend URLs
    if (allowedOrigins.includes(origin)) return callback(null, true);
    
    // Developer fallback: Always allow local UI development (localhost / 127.0.0.1)
    if (origin.startsWith('http://localhost:') || origin.startsWith('http://127.0.0.1:')) {
      return callback(null, true);
    }

    callback(new Error(`CORS: origin ${origin} not allowed`));
  },
  credentials: true
}));
// Course saves send every section (incl. transcripts & quiz arrays) in one PATCH,
// which easily exceeds Express's 100kb default and gets rejected with 413.
// Log course write requests (status + body size) so failed saves are visible in the server log
app.use('/api/courses', (req, res, next) => {
  if (req.method !== 'GET') {
    const started = Date.now();
    res.on('finish', () => {
      console.log(`[course-write] ${req.method} ${req.originalUrl} -> ${res.statusCode} (${req.headers['content-length'] || 0} bytes, ${Date.now() - started}ms)`);
    });
  }
  next();
});
// Course saves send every section (incl. transcripts & quiz arrays) in one PATCH,
// which easily exceeds Express's 100kb default and gets rejected with 413.
app.use(express.json({ limit: process.env.JSON_BODY_LIMIT || '50mb' }));
app.use(express.urlencoded({ extended: true, limit: process.env.JSON_BODY_LIMIT || '50mb' }));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Serve MongoDB-stored files
app.get('/api/uploads/:id', async (req, res) => {
  try {
    const FileModel = require('./models/File');
    const file = await FileModel.findById(req.params.id);
    if (!file) return res.status(404).json({ message: 'File not found' });

    res.set({
      'Content-Type': file.contentType,
      'Content-Disposition': `inline; filename="${file.filename}"`
    });
    res.send(file.data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Generic Upload Route
app.post('/api/upload', upload.single('file'), async (req, res) => {
  if (!req.file) return res.status(400).json({ message: 'No file uploaded' });

  const tempFilePath = req.file.path;
  const isVideo = req.file.mimetype.startsWith('video/') || req.file.mimetype.startsWith('audio/');

  try {
    // 1. Transcribe video using Whisper while we have the local file!
    let transcriptText = "";
    if (isVideo) {
      const { transcribeVideo } = require('./services/ai_quiz.service');
      transcriptText = await transcribeVideo(tempFilePath);
    }

    // 2. Upload to configured storage provider (DigitalOcean Spaces / S3 / Cloudinary / MongoDB / Local)
    const uploadResult = await uploadService.uploadFile(
      tempFilePath,
      req.file.originalname,
      req.file.mimetype,
      { folder: 'skillup_learning' }
    );
    const fileUrl = uploadResult.url;
    const duration = uploadResult.duration || 0;
    console.log('Upload successful. URL:', fileUrl);

    // 3. Always delete temporary staged file
    if (fs.existsSync(tempFilePath)) {
      fs.unlinkSync(tempFilePath);
      console.log('Temporary local file deleted:', tempFilePath);
    }

    // Attempt to extract duration (it will be present for Cloudinary video uploads)

    res.status(200).json({
      url: fileUrl,
      transcript: transcriptText || "",
      duration: duration
    });

  } catch (error) {
    console.error('File Upload/Processing Error:', error);
    // Cleanup on error
    if (fs.existsSync(tempFilePath)) {
      try {
        fs.unlinkSync(tempFilePath);
      } catch (err) {
        console.error('Failed to delete temp file on error cleanup:', err);
      }
    }
    res.status(500).json({ error: error.message });
  }
});

// API Endpoints
app.use("/api/auth", authRoutes);
app.use("/api/courses", courseRoutes);
app.use("/api/enrollments", enrollmentRoutes);
app.use("/api/reports", reportRoutes);
app.use("/api/certificates", certificateRoutes);
app.use("/api/videos", videoRoutes);
app.use("/api/manager", managerRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/livesessions", livesessionRoutes);
app.use("/api/email-logs", emailLogRoutes);
app.use("/api/project-groups", projectGroupRoutes);
app.use('/api/departments', departmentRoutes);
app.use('/api/nationalities', nationalityRoutes);
app.use('/api/settings', systemSettingRoutes);
app.use('/api/lna', lnaRoutes);
app.use('/api/standalone-quiz', standaloneQuizRoutes);
app.use('/api/insights', insightsRoutes);

app.post("/api/admin/sync-hcm", async (req, res) => {
  const result = await syncService.syncWithHCM();
  res.status(result.success ? 200 : 500).json(result);
});

// New API endpoints
app.use('/api/departments', departmentRoutes);
app.use('/api/nationalities', nationalityRoutes);
app.use('/api/settings', systemSettingRoutes);

app.get('/', (req, res) => {
  res.status(200).json({ message: "Elearning Platform API V2" });
});

// Global Error Handler Middleware (Production Hardening)
app.use((err, req, res, next) => {
  console.error("Unhandled Error Stack:", err.stack || err);

  if (err.code === "LIMIT_FILE_SIZE") {
    return res.status(413).json({
      message: "File size exceeds the 100 MB upload limit."
    });
  }
  
  const statusCode = err.status || err.statusCode || 500;
  res.status(statusCode).json({
    message: err.message || "An unexpected error occurred on the server",
    error: process.env.NODE_ENV === "development" ? err.stack : undefined
  });
});

const PORT = process.env.PORT || 5000;

const startServer = (port) => {
  const server = app.listen(port, async () => {
    try {
      await connection;
      console.log(`Connected to Database`);
      await categoryController.seedDefaultCategories();
      await settingsService.seedDefaults();
      
      // Start Cron Jobs
      startMonthlyReports();
      
      console.log(`Server running on port ${port}`);
    } catch (error) {
      console.error(`Database connection error: ${error}`);
    }
  });

  server.on('error', (error) => {
    if (error.code === 'EADDRINUSE') {
      console.warn(`Port ${port} is in use, dynamically trying port ${port + 1}...`);
      startServer(port + 1);
    } else {
      console.error('Server error:', error);
    }
  });
};

startServer(parseInt(PORT));
