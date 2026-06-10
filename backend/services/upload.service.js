const fs = require('fs');
const path = require('path');
const cloudinary = require('cloudinary').v2;

// Reusing existing Cloudinary config from index.js or environment
if (process.env.CLOUDINARY_URL) {
  const urlStr = process.env.CLOUDINARY_URL;
  const cleanUrl = urlStr.replace('cloudinary://', '');
  const [authPart, cloudName] = cleanUrl.split('@');
  const [apiKey, apiSecret] = authPart.split(':');
  cloudinary.config({
    cloud_name: cloudName,
    api_key: apiKey,
    api_secret: apiSecret
  });
} else if (process.env.CLOUDINARY_CLOUD_NAME) {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET
  });
}

const hasCloudinary = process.env.CLOUDINARY_URL || (process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET);

/**
 * Uploads a local file to the configured storage provider (Local or Cloudinary).
 * @param {string} tempFilePath - The absolute path to the local file.
 * @param {string} originalName - The original filename.
 * @param {string} mimetype - The mime type of the file.
 * @returns {Promise<{ url: string, duration?: number }>} The public URL of the uploaded file and optional duration.
 */
exports.uploadFile = async (tempFilePath, originalName, mimetype) => {
  const isVideo = mimetype.startsWith('video/');
  const isPDF = mimetype === 'application/pdf';
  
  // You can set STORAGE_PROVIDER=local or STORAGE_PROVIDER=cloudinary in .env
  const provider = process.env.STORAGE_PROVIDER || (hasCloudinary ? 'cloudinary' : 'local');

  if (provider === 'cloudinary' && hasCloudinary) {
    try {
      console.log('Uploading to Cloudinary from Zip...', { isVideo, isPDF });
      const uploadResult = await cloudinary.uploader.upload(tempFilePath, {
        resource_type: isVideo ? 'video' : (isPDF ? 'image' : 'auto'),
        folder: 'skillup_learning_bulk',
        flags: isPDF ? 'attachment:false' : undefined
      });
      
      let fileUrl = uploadResult.secure_url;
      if (isPDF && !fileUrl.toLowerCase().endsWith('.pdf')) {
        fileUrl = `${fileUrl}.pdf`;
      }
      return { url: fileUrl, duration: uploadResult.duration };
    } catch (err) {
      console.error('Cloudinary bulk upload failed:', err);
      throw new Error('Failed to upload file to Cloudinary: ' + err.message);
    }
  } else {
    // Fallback to Local Storage
    try {
      console.log('Saving file locally...');
      const uploadDir = path.join(__dirname, '..', 'uploads');
      if (!fs.existsSync(uploadDir)) {
        fs.mkdirSync(uploadDir, { recursive: true });
      }
      
      const uniqueFileName = `${Date.now()}-${originalName.replace(/\s+/g, '_')}`;
      const destPath = path.join(uploadDir, uniqueFileName);
      
      // Copy the file to the uploads directory
      fs.copyFileSync(tempFilePath, destPath);
      
      const baseUrl = process.env.BASE_URL || 'http://localhost:5000';
      const fileUrl = `${baseUrl}/api/uploads/${uniqueFileName}`;
      
      return { url: fileUrl };
    } catch (err) {
      console.error('Local bulk upload failed:', err);
      throw new Error('Failed to save file locally: ' + err.message);
    }
  }
};
