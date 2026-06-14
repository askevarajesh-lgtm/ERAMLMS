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
 * Sends a local video/audio file to local 100% JS Whisper via @xenova/transformers
 */
const { pipeline, env } = require('@xenova/transformers');
const { WaveFile } = require('wavefile');

let ffmpeg = null;
try {
  ffmpeg = require('fluent-ffmpeg');
  const ffmpegStatic = require('ffmpeg-static');
  ffmpeg.setFfmpegPath(ffmpegStatic);
} catch (e) {
  console.warn("ffmpeg-static is still installing in the background. Video transcription will be temporarily unavailable.");
}

// Skip local caching bugs
env.allowLocalModels = false;

let whisperPipeline = null;
const getWhisperPipeline = async () => {
  if (!whisperPipeline) {
    console.log('Loading 100% JS Whisper Model (Xenova/whisper-tiny.en)...');
    whisperPipeline = await pipeline('automatic-speech-recognition', 'Xenova/whisper-tiny.en');
  }
  return whisperPipeline;
};

const extractAudio = (videoPath, audioPath) => {
  return new Promise((resolve, reject) => {
    ffmpeg(videoPath)
      .toFormat('wav')
      .on('error', (err) => reject(err))
      .on('end', () => resolve(audioPath))
      .save(audioPath);
  });
};

const transcribeVideo = async (filePath) => {
  try {
    console.log('Starting @xenova/transformers Whisper transcription for:', filePath);
    
    const audioPath = filePath + '.wav';
    console.log('Extracting audio using fluent-ffmpeg...');
    await extractAudio(filePath, audioPath);

    console.log('Audio extracted. Reading wav file...');
    const buffer = fs.readFileSync(audioPath);
    const wav = new WaveFile(buffer);
    
    wav.toBitDepth('32f'); 
    wav.toSampleRate(16000);
    
    let audioData = wav.getSamples();
    if (Array.isArray(audioData)) {
      if (audioData.length > 1) {
        const SCALING_FACTOR = Math.sqrt(2);
        for (let i = 0; i < audioData[0].length; ++i) {
          audioData[0][i] = SCALING_FACTOR * (audioData[0][i] + audioData[1][i]) / 2;
        }
      }
      audioData = audioData[0];
    }
    
    const transcriber = await getWhisperPipeline();
    console.log('Running transcription (this may take a moment on CPU)...');
    const result = await transcriber(audioData, { chunk_length_s: 30, stride_length_s: 5 });
    
    console.log('Local JS Whisper transcription successful!');
    
    if (fs.existsSync(audioPath)) {
      fs.unlinkSync(audioPath);
    }

    return result.text;
  } catch (error) {
    const audioPath = filePath + '.wav';
    if (fs.existsSync(audioPath)) {
      try {
        fs.unlinkSync(audioPath);
      } catch (cleanupErr) {
        console.error('Failed to cleanup temp audio wav file:', cleanupErr.message);
      }
    }

    console.warn('Local JS Whisper Transcription Error, trying OpenAI Whisper fallback:', error.message || error);
    
    try {
      if (!process.env.OPENAI_API_KEY) {
        throw new Error('OPENAI_API_KEY is not defined in environment variables');
      }
      
      // Prevent crash if fallback file exceeds the OpenAI Whisper API 25MB limit
      const stats = fs.statSync(filePath);
      const fileSizeInMB = stats.size / (1024 * 1024);
      if (fileSizeInMB > 25) {
        console.warn(`File size (${fileSizeInMB.toFixed(2)}MB) exceeds OpenAI Whisper 25MB limit. Skipping transcription fallback.`);
        return "";
      }

      console.log('Using OpenAI Whisper API fallback for:', filePath);
      const response = await openai.audio.transcriptions.create({
        file: fs.createReadStream(filePath),
        model: 'whisper-1',
      });
      console.log('OpenAI Whisper fallback transcription successful!');
      return response.text;
    } catch (openaiErr) {
      console.error('OpenAI Whisper fallback also failed or is unavailable:', openaiErr.message || openaiErr);
      return null;
    }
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
