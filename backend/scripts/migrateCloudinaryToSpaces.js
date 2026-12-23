/**
 * Migration Script: Cloudinary -> DigitalOcean Spaces (S3-compatible)
 *
 * Scans MongoDB `Course` documents for `res.cloudinary.com/` URLs in:
 *   - course.thumbnail
 *   - course.sections[].content
 *
 * Usage:
 *   node scripts/migrateCloudinaryToSpaces.js --dry-run
 *   node scripts/migrateCloudinaryToSpaces.js --limit=2
 *   node scripts/migrateCloudinaryToSpaces.js
 *
 * Notes:
 *   - Does NOT delete files from Cloudinary (keeps them as backup).
 *   - Streams downloads through a temp file so large videos do not exhaust RAM.
 *   - Verifies each uploaded object via HeadObjectCommand before updating MongoDB.
 *   - Writes an audit log JSON file in backend/scripts/ with oldUrl -> newUrl mappings.
 */

const path = require('path');
const fs = require('fs');
const os = require('os');
const crypto = require('crypto');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const axios = require('axios');
const mongoose = require('mongoose');
const { HeadObjectCommand } = require('@aws-sdk/client-s3');
const Course = require('../models/Course');
const uploadService = require('../services/upload.service');

const args = process.argv.slice(2);
const isDryRun = args.includes('--dry-run');
const limitArg = args.find((a) => a.startsWith('--limit='));
const courseLimit = limitArg ? parseInt(limitArg.split('=')[1], 10) : 0;

const isCloudinaryUrl = (value) =>
  typeof value === 'string' && value.includes('res.cloudinary.com/');

/**
 * Extracts a clean DigitalOcean Spaces object key from a Cloudinary URL.
 * Example:
 *   https://res.cloudinary.com/demo/video/upload/v1700000000/skillup_learning/intro.mp4
 *   -> skillup_learning/intro.mp4
 */
const deriveSpacesKey = (cloudinaryUrl, contentType = '') => {
  try {
    const parsed = new URL(cloudinaryUrl);
    const uploadMarker = '/upload/';
    const idx = parsed.pathname.indexOf(uploadMarker);
    let relativePath = idx !== -1
      ? parsed.pathname.slice(idx + uploadMarker.length)
      : parsed.pathname.replace(/^\/+/, '');

    // Strip optional Cloudinary version segment (e.g. v1700000000/)
    relativePath = relativePath.replace(/^v\d+\//, '');

    // Ensure safe characters only
    relativePath = relativePath
      .split('/')
      .filter(Boolean)
      .map((seg) => seg.replace(/\s+/g, '_').replace(/[^a-zA-Z0-9._-]/g, ''))
      .join('/');

    if (!relativePath) {
      const hash = crypto.createHash('md5').update(cloudinaryUrl).digest('hex').slice(0, 10);
      relativePath = `migrated/asset-${hash}`;
    }

    // Append extension if missing (e.g. some Cloudinary image/PDF URLs)
    if (!path.extname(relativePath) && contentType) {
      const extMap = {
        'application/pdf': '.pdf',
        'video/mp4': '.mp4',
        'video/webm': '.webm',
        'image/jpeg': '.jpg',
        'image/png': '.png',
        'image/webp': '.webp'
      };
      const ext = extMap[contentType.split(';')[0].trim().toLowerCase()];
      if (ext) relativePath += ext;
    }

    return relativePath;
  } catch {
    const hash = crypto.createHash('md5').update(cloudinaryUrl).digest('hex').slice(0, 12);
    return `migrated/asset-${hash}`;
  }
};

/**
 * Downloads a Cloudinary asset to a temporary local file, uploads it to Spaces,
 * verifies the object exists in Spaces, and returns the public Spaces URL.
 */
const migrateAsset = async (cloudinaryUrl, urlCache) => {
  if (urlCache.has(cloudinaryUrl)) {
    return urlCache.get(cloudinaryUrl);
  }

  const tempDir = path.join(os.tmpdir(), 'eram_lms_migration');
  if (!fs.existsSync(tempDir)) {
    fs.mkdirSync(tempDir, { recursive: true });
  }

  const tempFileName = `${Date.now()}-${crypto.randomUUID()}`;
  const tempFilePath = path.join(tempDir, tempFileName);

  try {
    const response = await axios({
      method: 'GET',
      url: cloudinaryUrl,
      responseType: 'stream',
      timeout: 120000
    });

    const contentType = response.headers['content-type'] || 'application/octet-stream';
    const spacesKey = deriveSpacesKey(cloudinaryUrl, contentType);

    await new Promise((resolve, reject) => {
      const writer = fs.createWriteStream(tempFilePath);
      response.data.pipe(writer);
      writer.on('finish', resolve);
      writer.on('error', reject);
    });

    const originalName = path.basename(spacesKey);
    const uploaded = await uploadService.uploadToSpaces(
      tempFilePath,
      originalName,
      contentType,
      { key: spacesKey }
    );

    // Verify object exists in DigitalOcean Spaces before returning
    const headRes = await uploadService.getS3Client().send(new HeadObjectCommand({
      Bucket: uploadService.getSpacesConfig().bucket,
      Key: uploaded.key
    }));

    if (!headRes || !headRes.ContentLength) {
      throw new Error(`Uploaded object verification failed (empty or missing): ${uploaded.key}`);
    }

    const result = {
      newUrl: uploaded.url,
      key: uploaded.key,
      bytes: headRes.ContentLength,
      contentType
    };
    urlCache.set(cloudinaryUrl, result);
    return result;
  } finally {
    if (fs.existsSync(tempFilePath)) {
      try {
        fs.unlinkSync(tempFilePath);
      } catch (err) {
        console.warn('Failed to remove temp file:', tempFilePath, err.message);
      }
    }
  }
};

const run = async () => {
  if (!uploadService.hasSpaces()) {
    throw new Error('DigitalOcean Spaces credentials are not configured in backend/.env');
  }

  const mongoURI = process.env.MONGODB_URI;
  if (!mongoURI) {
    throw new Error('MONGODB_URI is not set in backend/.env');
  }

  console.log(`Starting Cloudinary -> DigitalOcean Spaces migration (${isDryRun ? 'DRY RUN' : 'LIVE'})...`);
  await mongoose.connect(mongoURI, {
    useNewUrlParser: true,
    useUnifiedTopology: true
  });
  console.log('Connected to MongoDB.');

  const query = {
    $or: [
      { thumbnail: { $regex: 'res\\.cloudinary\\.com/', $options: 'i' } },
      { 'sections.content': { $regex: 'res\\.cloudinary\\.com/', $options: 'i' } }
    ]
  };

  let cursor = Course.find(query);
  if (courseLimit > 0) {
    cursor = cursor.limit(courseLimit);
  }
  const courses = await cursor;
  console.log(`Found ${courses.length} course(s) containing Cloudinary URLs.`);

  const urlCache = new Map();
  const auditLog = [];
  let totalAssetsFound = 0;
  let totalMigrated = 0;
  let totalFailed = 0;

  for (const course of courses) {
    let courseModified = false;

    // 1. Course thumbnail
    if (isCloudinaryUrl(course.thumbnail)) {
      totalAssetsFound++;
      const oldUrl = course.thumbnail;
      const previewKey = deriveSpacesKey(oldUrl);

      if (isDryRun) {
        console.log(`[DRY RUN] Course "${course.title}" thumbnail: ${oldUrl} -> ${uploadService.buildSpacesPublicUrl(previewKey)}`);
        auditLog.push({ courseId: course._id, courseTitle: course.title, field: 'thumbnail', oldUrl, previewKey, status: 'dry-run' });
      } else {
        try {
          const migrated = await migrateAsset(oldUrl, urlCache);
          course.thumbnail = migrated.newUrl;
          courseModified = true;
          totalMigrated++;
          console.log(`[MIGRATED] Course "${course.title}" thumbnail -> ${migrated.newUrl}`);
          auditLog.push({ courseId: course._id, courseTitle: course.title, field: 'thumbnail', oldUrl, newUrl: migrated.newUrl, key: migrated.key, bytes: migrated.bytes, status: 'migrated' });
        } catch (err) {
          totalFailed++;
          console.error(`[FAILED] Course "${course.title}" thumbnail (${oldUrl}):`, err.message);
          auditLog.push({ courseId: course._id, courseTitle: course.title, field: 'thumbnail', oldUrl, error: err.message, status: 'failed' });
        }
      }
    }

    // 2. Course sections
    if (Array.isArray(course.sections)) {
      for (let i = 0; i < course.sections.length; i++) {
        const section = course.sections[i];
        if (isCloudinaryUrl(section.content)) {
          totalAssetsFound++;
          const oldUrl = section.content;
          const previewKey = deriveSpacesKey(oldUrl);

          if (isDryRun) {
            console.log(`[DRY RUN] Course "${course.title}" | Section "${section.title}": ${oldUrl} -> ${uploadService.buildSpacesPublicUrl(previewKey)}`);
            auditLog.push({ courseId: course._id, courseTitle: course.title, sectionId: section._id, sectionTitle: section.title, field: `sections[${i}].content`, oldUrl, previewKey, status: 'dry-run' });
          } else {
            try {
              const migrated = await migrateAsset(oldUrl, urlCache);
              section.content = migrated.newUrl;
              courseModified = true;
              totalMigrated++;
              console.log(`[MIGRATED] Course "${course.title}" | Section "${section.title}" -> ${migrated.newUrl}`);
              auditLog.push({ courseId: course._id, courseTitle: course.title, sectionId: section._id, sectionTitle: section.title, field: `sections[${i}].content`, oldUrl, newUrl: migrated.newUrl, key: migrated.key, bytes: migrated.bytes, status: 'migrated' });
            } catch (err) {
              totalFailed++;
              console.error(`[FAILED] Course "${course.title}" | Section "${section.title}" (${oldUrl}):`, err.message);
              auditLog.push({ courseId: course._id, courseTitle: course.title, sectionId: section._id, sectionTitle: section.title, field: `sections[${i}].content`, oldUrl, error: err.message, status: 'failed' });
            }
          }
        }
      }
    }

    if (!isDryRun && courseModified) {
      await course.save();
      console.log(`Saved updated MongoDB document for course "${course.title}" (${course._id}).`);
    }
  }

  const logFileName = `migration-log-${isDryRun ? 'dry-run-' : ''}${Date.now()}.json`;
  const logFilePath = path.join(__dirname, logFileName);
  fs.writeFileSync(logFilePath, JSON.stringify({
    mode: isDryRun ? 'dry-run' : 'live',
    timestamp: new Date().toISOString(),
    summary: { coursesMatched: courses.length, totalAssetsFound, totalMigrated, totalFailed },
    entries: auditLog
  }, null, 2));

  console.log('\n--- Migration Summary ---');
  console.log(`Mode:            ${isDryRun ? 'DRY RUN (no changes made)' : 'LIVE'}`);
  console.log(`Courses matched: ${courses.length}`);
  console.log(`Assets found:    ${totalAssetsFound}`);
  if (!isDryRun) {
    console.log(`Migrated:        ${totalMigrated}`);
    console.log(`Failed:          ${totalFailed}`);
  }
  console.log(`Audit log saved: ${logFilePath}`);

  await mongoose.disconnect();
};

run().catch(async (err) => {
  console.error('Migration error:', err);
  try {
    await mongoose.disconnect();
  } catch {}
  process.exit(1);
});
