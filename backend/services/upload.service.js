const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const cloudinary = require('cloudinary').v2;
const { S3Client, PutObjectCommand, PutObjectAclCommand } = require('@aws-sdk/client-s3');
const { Upload } = require('@aws-sdk/lib-storage');

// Configure Cloudinary from CLOUDINARY_URL or individual environment variables
if (process.env.CLOUDINARY_URL) {
  try {
    const urlStr = process.env.CLOUDINARY_URL;
    const cleanUrl = urlStr.replace('cloudinary://', '');
    const [authPart, cloudName] = cleanUrl.split('@');
    const [apiKey, apiSecret] = authPart.split(':');
    cloudinary.config({
      cloud_name: cloudName,
      api_key: apiKey,
      api_secret: apiSecret
    });
  } catch (err) {
    console.error('Error parsing CLOUDINARY_URL in upload.service:', err);
  }
} else if (process.env.CLOUDINARY_CLOUD_NAME) {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET
  });
}

const hasCloudinary = () => Boolean(
  process.env.CLOUDINARY_URL ||
  (process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET)
);

const getSpacesConfig = () => {
  const region = process.env.DO_SPACES_REGION || process.env.AWS_REGION || '';
  const bucket = process.env.DO_SPACES_BUCKET || process.env.AWS_S3_BUCKET_NAME || '';
  const accessKeyId = process.env.DO_SPACES_KEY_ID || process.env.AWS_ACCESS_KEY_ID || '';
  const secretAccessKey = process.env.DO_SPACES_SECRET || process.env.AWS_SECRET_ACCESS_KEY || '';
  const endpoint = process.env.DO_SPACES_ENDPOINT || (process.env.DO_SPACES_REGION ? `https://${process.env.DO_SPACES_REGION}.digitaloceanspaces.com` : '');
  const cdnUrl = process.env.DO_SPACES_CDN_URL || '';

  return { region, bucket, accessKeyId, secretAccessKey, endpoint, cdnUrl };
};

const hasSpaces = () => {
  const { region, bucket, accessKeyId, secretAccessKey, endpoint } = getSpacesConfig();
  return Boolean(bucket && accessKeyId && secretAccessKey && (endpoint || region));
};

let cachedS3Client = null;
let cachedS3Signature = '';

const getS3Client = () => {
  const { region, accessKeyId, secretAccessKey, endpoint } = getSpacesConfig();
  const signature = `${region}|${endpoint}|${accessKeyId}`;
  if (!cachedS3Client || cachedS3Signature !== signature) {
    const clientConfig = {
      region: region || 'us-east-1',
      credentials: {
        accessKeyId,
        secretAccessKey
      }
    };
    if (endpoint) {
      clientConfig.endpoint = endpoint;
      clientConfig.forcePathStyle = false;
    }
    cachedS3Client = new S3Client(clientConfig);
    cachedS3Signature = signature;
  }
  return cachedS3Client;
};

const buildSpacesPublicUrl = (key) => {
  const { bucket, region, endpoint, cdnUrl } = getSpacesConfig();
  const cleanKey = key.replace(/^\/+/, '');
  if (cdnUrl) {
    return `${cdnUrl.replace(/\/+$/, '')}/${cleanKey}`;
  }
  if (endpoint) {
    const parsed = new URL(endpoint);
    return `${parsed.protocol}//${bucket}.${parsed.host}/${cleanKey}`;
  }
  return `https://${bucket}.s3.${region}.amazonaws.com/${cleanKey}`;
};

const sanitizeFileName = (name = 'file') =>
  name
    .trim()
    .replace(/\s+/g, '_')
    .replace(/[^a-zA-Z0-9._-]/g, '');

const LARGE_FILE_THRESHOLD_BYTES = 50 * 1024 * 1024; // 50 MB chunked upload threshold

/**
 * Wraps cloudinary.uploader.upload_large in a Promise because the SDK returns
 * a stream instead of a Promise, which would otherwise resolve before chunks finish.
 */
const uploadLargeAsync = (filePath, uploadOptions) =>
  new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_large(filePath, uploadOptions, (err, result) => {
      if (err) return reject(err);
      resolve(result);
    });
    if (stream && typeof stream.on === 'function') {
      stream.on('error', reject);
    }
  });

/**
 * Uploads a local file to DigitalOcean Spaces (or S3-compatible storage) using multipart streaming.
 * @param {string} tempFilePath - Absolute path to the temporary local file.
 * @param {string} originalName - Original filename.
 * @param {string} mimetype - MIME type of the file.
 * @param {object} [options] - Optional upload settings ({ folder, key }).
 * @returns {Promise<{ url: string, key: string, duration: number }>}
 */
const uploadToSpaces = async (tempFilePath, originalName = 'file', mimetype = 'application/octet-stream', options = {}) => {
  const { bucket } = getSpacesConfig();
  const s3Client = getS3Client();
  const folder = (options.folder || 'skillup_learning').replace(/^\/+|\/+$/g, '');
  const key = options.key || `${folder}/${Date.now()}-${sanitizeFileName(originalName)}`;

  const fileStream = fs.createReadStream(tempFilePath);
  const upload = new Upload({
    client: s3Client,
    params: {
      Bucket: bucket,
      Key: key,
      Body: fileStream,
      ContentType: mimetype || 'application/octet-stream',
      ACL: 'public-read'
    }
  });

  await upload.done();

  // DigitalOcean Spaces ignores ACL on multipart CreateMultipartUpload for files > 5MB,
  // so explicitly enforce public-read after upload completes.
  await s3Client.send(new PutObjectAclCommand({
    Bucket: bucket,
    Key: key,
    ACL: 'public-read'
  }));

  return {
    url: buildSpacesPublicUrl(key),
    key,
    duration: 0
  };
};

/**
 * Uploads an in-memory Buffer to DigitalOcean Spaces (or S3-compatible storage).
 * @param {Buffer} buffer - File contents.
 * @param {string} key - Destination object key.
 * @param {string} mimetype - MIME type.
 * @returns {Promise<{ url: string, key: string }>}
 */
const uploadBufferToSpaces = async (buffer, key, mimetype = 'application/octet-stream') => {
  const { bucket } = getSpacesConfig();
  const s3Client = getS3Client();
  const cleanKey = key.replace(/^\/+/, '');

  await s3Client.send(new PutObjectCommand({
    Bucket: bucket,
    Key: cleanKey,
    Body: buffer,
    ContentType: mimetype,
    ACL: 'public-read'
  }));

  return {
    url: buildSpacesPublicUrl(cleanKey),
    key: cleanKey
  };
};

/**
 * Uploads a local file to Cloudinary using standard upload or chunked upload_large for large assets.
 * @param {string} tempFilePath - Absolute path to the temporary local file.
 * @param {string} originalName - Original filename (used for type/extension detection).
 * @param {string} mimetype - MIME type of the file.
 * @param {object} [options] - Optional upload settings (e.g. { folder }).
 * @returns {Promise<{ url: string, duration: number }>}
 */
const uploadToCloudinary = async (tempFilePath, originalName = '', mimetype = '', options = {}) => {
  const lowerName = originalName.toLowerCase();
  const isVideo = mimetype.startsWith('video/') || mimetype.startsWith('audio/');
  const isPDF = mimetype === 'application/pdf' || lowerName.endsWith('.pdf');
  const isPPT = lowerName.endsWith('.pptx') || lowerName.endsWith('.ppt') || mimetype.includes('presentation') || mimetype.includes('powerpoint');
  const isImage = !isPDF && mimetype.startsWith('image/');
  const folder = options.folder || 'skillup_learning';

  const resourceType = isVideo ? 'video' : (isPPT ? 'raw' : (isPDF || isImage ? 'image' : 'auto'));
  const uploadOptions = {
    resource_type: resourceType,
    folder,
    use_filename: true,
    unique_filename: true
  };

  const fileStats = fs.statSync(tempFilePath);
  const useLargeUpload = fileStats.size > LARGE_FILE_THRESHOLD_BYTES;

  let uploadResult;
  try {
    if (useLargeUpload) {
      uploadResult = await uploadLargeAsync(tempFilePath, {
        ...uploadOptions,
        chunk_size: 20 * 1024 * 1024
      });
    } else {
      uploadResult = await cloudinary.uploader.upload(tempFilePath, uploadOptions);
    }
  } catch (err) {
    // Fallback to raw resource_type if PDF exceeds Cloudinary image size limit
    if (isPDF && resourceType === 'image') {
      console.warn('Cloudinary PDF image upload failed, retrying as raw:', err.message);
      const rawOptions = {
        resource_type: 'raw',
        folder,
        use_filename: true,
        unique_filename: true
      };
      uploadResult = useLargeUpload
        ? await uploadLargeAsync(tempFilePath, { ...rawOptions, chunk_size: 20 * 1024 * 1024 })
        : await cloudinary.uploader.upload(tempFilePath, rawOptions);
    } else {
      throw err;
    }
  }

  let fileUrl = uploadResult.secure_url;
  if (isPDF && !fileUrl.toLowerCase().endsWith('.pdf')) {
    fileUrl = `${fileUrl}.pdf`;
  }

  return {
    url: fileUrl,
    duration: uploadResult.duration || 0
  };
};

const saveToLocal = (tempFilePath, originalName = 'file') => {
  const uploadDir = path.join(__dirname, '..', 'uploads');
  if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
  }

  const uniqueFileName = `${Date.now()}-${sanitizeFileName(originalName)}`;
  const destPath = path.join(uploadDir, uniqueFileName);
  fs.copyFileSync(tempFilePath, destPath);

  const baseUrl = process.env.BASE_URL || '';
  return { url: `${baseUrl}/uploads/${uniqueFileName}`, duration: 0 };
};

const getActiveProvider = () => {
  const configured = (process.env.UPLOAD_STORAGE || process.env.STORAGE_PROVIDER || '').trim().toLowerCase();
  if (configured) return configured;
  if (hasSpaces()) return 'digitalocean';
  if (hasCloudinary()) return 'cloudinary';
  return 'local';
};

/**
 * Uploads a local file to the configured storage provider (DigitalOcean Spaces / S3 / Cloudinary / MongoDB / Local).
 * @param {string} tempFilePath - The absolute path to the local file.
 * @param {string} originalName - The original filename.
 * @param {string} mimetype - The mime type of the file.
 * @param {object} [options] - Optional upload settings (e.g. { folder, key }).
 * @returns {Promise<{ url: string, duration?: number, key?: string }>}
 */
exports.uploadFile = async (tempFilePath, originalName, mimetype, options = {}) => {
  const provider = getActiveProvider();
  const spacesReady = hasSpaces();
  const cloudinaryReady = hasCloudinary();

  if (provider === 'digitalocean' || provider === 'spaces' || provider === 's3') {
    if (!spacesReady) {
      throw new Error('DigitalOcean Spaces / S3 is selected as storage provider, but credentials are missing.');
    }
    return await uploadToSpaces(tempFilePath, originalName, mimetype, {
      folder: options.folder || 'skillup_learning',
      key: options.key
    });
  }

  if (provider === 'cloudinary') {
    if (!cloudinaryReady) {
      throw new Error('Cloudinary is selected as storage provider, but Cloudinary credentials are missing.');
    }
    return await uploadToCloudinary(tempFilePath, originalName, mimetype, {
      folder: options.folder || 'skillup_learning_bulk'
    });
  }

  if (provider === 'mongodb') {
    const FileModel = require('../models/File');
    const newFile = new FileModel({
      filename: originalName,
      contentType: mimetype,
      data: fs.readFileSync(tempFilePath)
    });
    await newFile.save();
    return { url: `${process.env.BASE_URL}/api/uploads/${newFile._id}`, duration: 0 };
  }

  if (provider === 'local') {
    return saveToLocal(tempFilePath, originalName);
  }

  // Waterfall fallback: Spaces -> Cloudinary -> Local
  if (spacesReady) {
    return await uploadToSpaces(tempFilePath, originalName, mimetype, {
      folder: options.folder || 'skillup_learning',
      key: options.key
    });
  }
  if (cloudinaryReady) {
    return await uploadToCloudinary(tempFilePath, originalName, mimetype, {
      folder: options.folder || 'skillup_learning_bulk'
    });
  }
  return saveToLocal(tempFilePath, originalName);
};

/**
 * Uploads a base64-encoded image data URI (e.g. course thumbnail) to the active storage provider.
 * @param {string} base64DataUrl - Data URI string (data:image/...;base64,...).
 * @param {string} [folder] - Destination folder/prefix.
 * @returns {Promise<string>} Public URL of the uploaded image.
 */
exports.uploadBase64Image = async (base64DataUrl, folder = 'skillup_course_thumbnails') => {
  const match = base64DataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
  if (!match) {
    throw new Error('Invalid base64 image data URI');
  }

  const mimetype = match[1];
  const ext = (mimetype.split('/')[1] || 'png').replace('jpeg', 'jpg').replace('svg+xml', 'svg');
  const buffer = Buffer.from(match[2], 'base64');
  const provider = getActiveProvider();

  if ((provider === 'digitalocean' || provider === 'spaces' || provider === 's3') && hasSpaces()) {
    const key = `${folder}/${Date.now()}-${crypto.randomUUID()}.${ext}`;
    const result = await uploadBufferToSpaces(buffer, key, mimetype);
    return result.url;
  }

  if (provider === 'cloudinary' && hasCloudinary()) {
    const uploadRes = await cloudinary.uploader.upload(base64DataUrl, { folder });
    return uploadRes.secure_url;
  }

  if (hasSpaces()) {
    const key = `${folder}/${Date.now()}-${crypto.randomUUID()}.${ext}`;
    const result = await uploadBufferToSpaces(buffer, key, mimetype);
    return result.url;
  }

  if (hasCloudinary()) {
    const uploadRes = await cloudinary.uploader.upload(base64DataUrl, { folder });
    return uploadRes.secure_url;
  }

  const uploadDir = path.join(__dirname, '..', 'uploads');
  if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
  }
  const fileName = `${Date.now()}-${crypto.randomUUID()}.${ext}`;
  fs.writeFileSync(path.join(uploadDir, fileName), buffer);
  return `${process.env.BASE_URL || ''}/uploads/${fileName}`;
};

exports.uploadToSpaces = uploadToSpaces;
exports.uploadBufferToSpaces = uploadBufferToSpaces;
exports.buildSpacesPublicUrl = buildSpacesPublicUrl;
exports.getSpacesConfig = getSpacesConfig;
exports.getS3Client = getS3Client;
exports.hasSpaces = hasSpaces;
exports.uploadToCloudinary = uploadToCloudinary;
exports.hasCloudinary = hasCloudinary;
exports.cloudinary = cloudinary;
