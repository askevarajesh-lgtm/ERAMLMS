const { pipeline, env } = require('@xenova/transformers');
const CourseChunk = require('../models/CourseChunk');

// Skip local model caching issues and use standard settings
env.allowLocalModels = false;

let extractor = null;
const getExtractor = async () => {
  if (!extractor) {
    console.log('Loading local embedding model...');
    // all-MiniLM-L6-v2 is standard, fast, and generates 384-dimensional embeddings
    extractor = await pipeline('feature-extraction', 'Xenova/all-MiniLM-L6-v2');
    console.log('Local embedding model loaded.');
  }
  return extractor;
};

/**
 * Split text into chunks of approx 3-4 sentences.
 */
const chunkText = (text, maxWords = 50) => {
  const words = text.split(/\s+/);
  const chunks = [];
  for (let i = 0; i < words.length; i += maxWords) {
    chunks.push(words.slice(i, i + maxWords).join(' '));
  }
  return chunks;
};

/**
 * Generate embedding for a single text chunk
 */
const getEmbedding = async (text) => {
  const extract = await getExtractor();
  const output = await extract(text, { pooling: 'mean', normalize: true });
  return Array.from(output.data);
};

/**
 * Process a transcript: chunk it, embed it, and store in MongoDB.
 */
const processAndStoreTranscript = async (courseId, sectionId, transcriptText) => {
  if (!transcriptText || transcriptText.trim().length === 0) return;

  const chunks = chunkText(transcriptText);
  console.log(`Processing ${chunks.length} chunks for course ${courseId}...`);

  for (const chunkText of chunks) {
    const embedding = await getEmbedding(chunkText);
    await CourseChunk.create({
      courseId,
      sectionId,
      text: chunkText,
      embedding
    });
  }
  console.log('Transcript chunks securely stored in local Vector database.');
};

/**
 * Search the Vector DB for the top K most similar chunks to a query
 */
const searchVectorDB = async (courseId, queryText, k = 3) => {
  const queryEmbedding = await getEmbedding(queryText);
  
  // Using MongoDB Atlas Vector Search if an index is built, 
  // OR fallback to fetching all and computing cosine similarity locally.
  // For maximum compatibility without forcing the user to create an Atlas Search Index immediately,
  // we will compute cosine similarity locally in memory.
  
  const chunks = await CourseChunk.find({ courseId });
  if (!chunks || chunks.length === 0) return [];

  const cosineSimilarity = (vecA, vecB) => {
    let dotProduct = 0, normA = 0, normB = 0;
    for (let i = 0; i < vecA.length; i++) {
      dotProduct += vecA[i] * vecB[i];
      normA += vecA[i] ** 2;
      normB += vecB[i] ** 2;
    }
    return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
  };

  const scoredChunks = chunks.map(chunk => {
    return {
      text: chunk.text,
      score: cosineSimilarity(queryEmbedding, chunk.embedding)
    };
  });

  scoredChunks.sort((a, b) => b.score - a.score);
  return scoredChunks.slice(0, k).map(c => c.text);
};

const File = require('../models/File');
const pdfParse = require('pdf-parse');
const mammoth = require('mammoth');

/**
 * Process a file (PDF or DOCX): extract text, chunk it, embed it, and store in MongoDB.
 */
const processAndStoreFile = async (courseId, sectionId, contentUrl) => {
  if (!contentUrl || !contentUrl.includes('/api/uploads/')) return;
  
  try {
    const fileId = contentUrl.split('/api/uploads/')[1].split('?')[0];
    const file = await File.findById(fileId);
    if (!file || !file.data) return;

    let extractedText = "";

    if (file.filename.toLowerCase().endsWith('.pdf') || file.contentType === 'application/pdf') {
      const pdfData = await pdfParse(file.data);
      extractedText = pdfData.text;
    } else if (file.filename.toLowerCase().endsWith('.docx') || file.contentType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
      const result = await mammoth.extractRawText({ buffer: file.data });
      extractedText = result.value;
    } else {
      console.log(`Unsupported file type for vectorization: ${file.filename}`);
      return;
    }

    if (extractedText && extractedText.trim().length > 0) {
      console.log(`Extracted text from ${file.filename}, proceeding to vectorize...`);
      await processAndStoreTranscript(courseId, sectionId, extractedText);
    }
  } catch (err) {
    console.error("Error processing file for vector DB:", err);
  }
};

module.exports = {
  processAndStoreTranscript,
  processAndStoreFile,
  searchVectorDB,
  getEmbedding
};
