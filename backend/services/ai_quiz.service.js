const { OpenAI } = require("openai");
const { YoutubeTranscript } = require('youtube-transcript');
const pdf = require('pdf-parse');
const fs = require('fs');
const axios = require('axios');

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

/**
 * Extracts transcript from a YouTube URL.
 */
const getYoutubeText = async (url) => {
  try {
    const transcript = await YoutubeTranscript.fetchTranscript(url);
    return transcript.map(t => t.text).join(' ');
  } catch (error) {
    console.error('YouTube Transcript Error:', error);
    return null;
  }
};

/**
 * Extracts text from a local PDF file or a public PDF URL.
 */
const getPdfText = async (pathOrUrl) => {
  try {
    let dataBuffer;
    if (pathOrUrl.startsWith('http://') || pathOrUrl.startsWith('https://')) {
      console.log('Downloading PDF from URL for text extraction:', pathOrUrl);
      const response = await axios.get(pathOrUrl, { responseType: 'arraybuffer' });
      dataBuffer = Buffer.from(response.data);
    } else {
      dataBuffer = fs.readFileSync(pathOrUrl);
    }
    const data = await pdf(dataBuffer);
    return data.text;
  } catch (error) {
    console.error('PDF Parse Error:', error);
    return null;
  }
};

/**
 * Sends a local video/audio file to OpenAI Whisper API for transcription.
 */
const transcribeVideo = async (filePath) => {
  try {
    console.log('Starting local Whisper transcription for:', filePath);

    // Read the local file into a buffer
    const fileBuffer = fs.readFileSync(filePath);
    const fileName = require('path').basename(filePath);

    // Construct FormData using native Blob
    const formData = new FormData();
    const fileBlob = new Blob([fileBuffer]);
    formData.append('file', fileBlob, fileName);

    const whisperPort = process.env.WHISPER_PORT || 8001;
    const whisperUrl = `http://127.0.0.1:${whisperPort}/transcribe`;
    console.log(`Sending upload payload to local FastAPI whisper service at ${whisperUrl}`);

    // Without a timeout a hung Whisper service would block the upload forever;
    // on timeout we fall through to the OpenAI fallback below.
    const whisperTimeoutMs = parseInt(process.env.WHISPER_TIMEOUT_MS) || 10 * 60 * 1000;
    const response = await fetch(whisperUrl, {
      method: 'POST',
      body: formData,
      signal: AbortSignal.timeout(whisperTimeoutMs)
    });

    if (response.ok) {
      const data = await response.json();
      console.log('Local Whisper transcription successful!');
      return data.text || '';
    }

    const errText = await response.text();
    console.warn(`Local Whisper failed (status ${response.status}): ${errText}. Falling back to OpenAI Whisper API...`);

  } catch (localError) {
    console.warn('Local Whisper service error:', localError.message || localError, '. Falling back to OpenAI Whisper API...');
  }

  // Fallback to OpenAI Whisper API
  try {
    if (!process.env.OPENAI_API_KEY) {
      throw new Error('OPENAI_API_KEY is not defined in environment variables');
    }

    // Check if file size exceeds OpenAI Whisper API 25MB limit
    const stats = fs.statSync(filePath);
    const fileSizeInMB = stats.size / (1024 * 1024);
    if (fileSizeInMB > 25) {
      console.warn(`File size (${fileSizeInMB.toFixed(2)}MB) exceeds OpenAI Whisper 25MB limit. Skipping OpenAI fallback.`);
      return "";
    }

    console.log('Using OpenAI Whisper API fallback for:', filePath);
    const response = await openai.audio.transcriptions.create({
      file: fs.createReadStream(filePath),
      model: 'whisper-1',
    });
    console.log('OpenAI Whisper transcription successful!');
    return response.text;
  } catch (error) {
    console.error('All transcription methods failed:', error.message || error);
    return null;
  }
};


/**
 * Generates 25 MCQ questions from provided text using OpenAI.
 * These are stored once per course in the quizBank.
 * Employees are served a random 10 each time — ZERO API calls per quiz attempt.
 */
const generateMCQs = async (sourceText) => {
  try {
    const response = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content: "You are an expert corporate trainer. Generate 25 high-quality multiple-choice questions (MCQs) based on the provided text. Return strict JSON with a 'questions' array. These will be stored as a quiz bank — employees are served a random 10 each attempt."
        },
        {
          role: "user",
          content: `Generate exactly 25 MCQs for a corporate compliance quiz from the content below.

Requirements:
- 4 options per question (varied difficulty: easy, medium, hard mix)
- Exactly 1 correct answer per question
- Include a brief explanation for the correct answer
- Format: {"questions": [{"question": "...", "options": ["...", "...", "...", "..."], "answer": "correct string", "explanation": "..."}]}

Content:
${sourceText.substring(0, 15000)}`
        }
      ],
      response_format: { type: "json_object" }
    });

    const content = JSON.parse(response.choices[0].message.content);
    const questions = content.questions || content.quiz || (Array.isArray(content) ? content : Object.values(content)[0]);
    // Ensure we have an array; cap at 25
    return Array.isArray(questions) ? questions.slice(0, 25) : null;

  } catch (error) {
    console.error('OpenAI Generation Error:', error);
    return null;
  }
};

module.exports = { getYoutubeText, getPdfText, generateMCQs, transcribeVideo };
