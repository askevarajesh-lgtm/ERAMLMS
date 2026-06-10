const express = require("express");
const cors = require('cors');
require("dotenv").config();
const { connection } = require("./db");

// New Routes
const authRoutes = require("./routes/auth.routes");
const courseRoutes = require("./routes/course.routes");
const enrollmentRoutes = require("./routes/enrollment.routes");
const reportRoutes = require("./routes/report.routes");
const certificateRoutes = require("./routes/certificate.routes");
const videoRoutes = require("./routes/video.routes");
const managerRoutes = require("./routes/manager.routes");
const categoryRoutes = require("./routes/category.routes");
const livesessionRoutes = require("./routes/livesession.routes");
const emailLogRoutes = require("./routes/email-log.routes");
const projectGroupRoutes = require("./routes/projectgroup.routes");
const departmentRoutes = require('./routes/department.routes');
const nationalityRoutes = require('./routes/nationality.routes');
const lnaRoutes = require('./routes/lna.route');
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
const multer = require('multer');
const cloudinary = require('cloudinary').v2;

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

// Multer Setup (Increased size limit to 1GB for large video assets)
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    // Ensure uploads directory exists
    if (!fs.existsSync('uploads')) {
      fs.mkdirSync('uploads');
    }
    cb(null, 'uploads/');
  },
  filename: (req, file, cb) => cb(null, Date.now() + '-' + file.originalname)
});
const upload = multer({
  storage,
  limits: { fileSize: parseInt(process.env.MAX_FILE_SIZE_BYTES) || 1000 * 1024 * 1024 } // 1GB default
});

// Configure Cloudinary
if (process.env.CLOUDINARY_URL) {
  try {
    const urlStr = process.env.CLOUDINARY_URL;
    const cleanUrl = urlStr.replace('cloudinary://', '');
    const [credentials, cloudName] = cleanUrl.split('@');
    const [apiKey, apiSecret] = credentials.split(':');
    cloudinary.config({
      cloud_name: cloudName,
      api_key: apiKey,
      api_secret: apiSecret
    });
    console.log("Cloudinary successfully configured using CLOUDINARY_URL");
  } catch (err) {
    console.error("Error parsing CLOUDINARY_URL:", err);
  }
} else {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME || "",
    api_key: process.env.CLOUDINARY_API_KEY || "",
    api_secret: process.env.CLOUDINARY_API_SECRET || ""
  });
}

app.use(cors({
  origin: ["http://localhost:5173", "http://localhost:3000"],
  credentials: true
}));
app.use(express.json());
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
    let fileUrl = "";

    // 1. Transcribe video using Whisper while we have the local file!
    let transcriptText = "";
    if (isVideo) {
      const { transcribeVideo } = require('./services/ai_quiz.service');
      transcriptText = await transcribeVideo(tempFilePath);
    }

    // 2. Upload Storage Routing: Local File System -> AWS S3 -> Cloudinary -> MongoDB
    const uploadStorage = process.env.UPLOAD_STORAGE || 'local'; // Default to local server storage
    const hasAWS = process.env.AWS_REGION && process.env.AWS_S3_BUCKET_NAME && process.env.AWS_ACCESS_KEY_ID && process.env.AWS_SECRET_ACCESS_KEY;
    const hasCloudinary = process.env.CLOUDINARY_URL || (process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET);
    const isPDF = req.file.mimetype === 'application/pdf' || req.file.originalname.toLowerCase().endsWith('.pdf');
    let duration = 0;
    let keepLocalFile = false;

    // Explicit configurations take priority
    if (uploadStorage === 'local') {
      console.log('Using Local Filesystem Storage...', { isVideo, isPDF });
      const baseUrl = process.env.BASE_URL || 'http://localhost:5000';
      fileUrl = `${baseUrl}/uploads/${req.file.filename}`;
      keepLocalFile = true;
      console.log('Local Filesystem Storage successful. URL:', fileUrl);
    } else if (uploadStorage === 's3' && hasAWS) {
      console.log('Uploading to AWS S3...', { isVideo, isPDF });
      const { S3Client, PutObjectCommand } = require("@aws-sdk/client-s3");
      const s3Client = new S3Client({
        region: process.env.AWS_REGION,
        credentials: {
          accessKeyId: process.env.AWS_ACCESS_KEY_ID,
          secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY
        }
      });
      
      const fileStream = fs.createReadStream(tempFilePath);
      const uniqueFileName = `${Date.now()}-${req.file.originalname.replace(/\s+/g, '_')}`;
      
      await s3Client.send(new PutObjectCommand({
        Bucket: process.env.AWS_S3_BUCKET_NAME,
        Key: uniqueFileName,
        Body: fileStream,
        ContentType: req.file.mimetype,
      }));
      
      fileUrl = `https://${process.env.AWS_S3_BUCKET_NAME}.s3.${process.env.AWS_REGION}.amazonaws.com/${uniqueFileName}`;
      console.log('AWS S3 Upload successful. URL:', fileUrl);
    } else if (uploadStorage === 'cloudinary' && hasCloudinary) {
      console.log('Uploading to Cloudinary...', { isVideo, isPDF });
      const uploadResult = await cloudinary.uploader.upload(tempFilePath, {
        resource_type: isVideo ? 'video' : (isPDF ? 'image' : 'auto'),
        folder: 'skillup_learning',
        flags: isPDF ? 'attachment:false' : undefined
      });
      fileUrl = uploadResult.secure_url;
      if (uploadResult.duration) duration = uploadResult.duration;
      if (isPDF && !fileUrl.toLowerCase().endsWith('.pdf')) {
        fileUrl = `${fileUrl}.pdf`;
      }
      console.log('Cloudinary Upload successful. URL:', fileUrl);
    } else if (uploadStorage === 'mongodb') {
      console.log('Saving to MongoDB storage...');
      const FileModel = require('./models/File');
      const newFile = new FileModel({
        filename: req.file.originalname,
        contentType: req.file.mimetype,
        data: fs.readFileSync(tempFilePath)
      });
      await newFile.save();
      const baseUrl = process.env.BASE_URL || 'http://localhost:5000';
      fileUrl = `${baseUrl}/api/uploads/${newFile._id}`;
      console.log('MongoDB File Upload successful. URL:', fileUrl);
    } else {
      // Waterfall fallback: S3 -> Cloudinary -> Local (Instead of MongoDB fallback, which crashes for >16MB files)
      if (hasAWS) {
        console.log('AWS credentials found. Uploading to AWS S3...', { isVideo, isPDF });
        const { S3Client, PutObjectCommand } = require("@aws-sdk/client-s3");
        const s3Client = new S3Client({
          region: process.env.AWS_REGION,
          credentials: {
            accessKeyId: process.env.AWS_ACCESS_KEY_ID,
            secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY
          }
        });
        
        const fileStream = fs.createReadStream(tempFilePath);
        const uniqueFileName = `${Date.now()}-${req.file.originalname.replace(/\s+/g, '_')}`;
        
        await s3Client.send(new PutObjectCommand({
          Bucket: process.env.AWS_S3_BUCKET_NAME,
          Key: uniqueFileName,
          Body: fileStream,
          ContentType: req.file.mimetype,
        }));
        
        fileUrl = `https://${process.env.AWS_S3_BUCKET_NAME}.s3.${process.env.AWS_REGION}.amazonaws.com/${uniqueFileName}`;
        console.log('AWS S3 Upload successful via waterfall. URL:', fileUrl);
      } else if (hasCloudinary) {
        console.log('Cloudinary credentials found. Uploading to Cloudinary...', { isVideo, isPDF });
        const uploadResult = await cloudinary.uploader.upload(tempFilePath, {
          resource_type: isVideo ? 'video' : (isPDF ? 'image' : 'auto'),
          folder: 'skillup_learning',
          flags: isPDF ? 'attachment:false' : undefined
        });
        fileUrl = uploadResult.secure_url;
        if (uploadResult.duration) duration = uploadResult.duration;
        if (isPDF && !fileUrl.toLowerCase().endsWith('.pdf')) {
          fileUrl = `${fileUrl}.pdf`;
        }
        console.log('Cloudinary Upload successful via waterfall. URL:', fileUrl);
      } else {
        console.log('No AWS or Cloudinary keys found. Falling back to Local Filesystem Storage...');
        const baseUrl = process.env.BASE_URL || 'http://localhost:5000';
        fileUrl = `${baseUrl}/uploads/${req.file.filename}`;
        keepLocalFile = true;
        console.log('Local Filesystem Storage successful. URL:', fileUrl);
      }
    }

    // 3. Delete local temp file if not using local storage
    if (!keepLocalFile && fs.existsSync(tempFilePath)) {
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

const PORT = process.env.PORT || 5000;

app.listen(PORT, async () => {
  try {
    await connection;
    console.log(`Connected to Database`);
    await categoryController.seedDefaultCategories();
    await settingsService.seedDefaults();
    
    // Start Cron Jobs
    startMonthlyReports();
    
    console.log(`Server running on port ${PORT}`);
  } catch (error) {
    console.error(`Database connection error: ${error}`);
  }
});
