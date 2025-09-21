const authRoutes = require('../Routes/Auth.Routes')
const CourseRoutes = require('../Routes/Course.Routes')
const EnrolmentRoutes = require('../Routes/Enrollment.Routes')
const Course = require('../models/Course.models')
const adminRoutes = require('../Routes/Admin.Routes');
const express = require('express');
const cors = require('cors')
const cookieParser = require('cookie-parser')
const app = express();


const corsOptions = {
  origin: process.env.VITE_FRONTEND_URL, // Your frontend's origin
  credentials: true, // Allow cookies and credentials
};

app.use(cors(corsOptions));
app.use(express.json());
app.use(cookieParser());


app.use('/api/auth', authRoutes);
app.use('/api/courses', CourseRoutes);
app.use('/api/enrollments', EnrolmentRoutes);
app.use('/api/admin', adminRoutes);

// In your backend's main server file (e.g., server.js) or a dedicated routes file

// Make sure you have the Google Generative AI SDK installed on your backend:
// npm install @google/generative-ai
const { GoogleGenerativeAI } = require("@google/generative-ai");

// Initialize with your API key (stored securely in a .env file on your backend)
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// --- Endpoint for the AI Tutor (Existing) ---
app.post("/api/gemini/ask-tutor", async (req, res) => {
  try {
    const { courseId, question } = req.body;

    if (!question) {
      return res.status(400).json({ error: "Question is required." });
    }

    const course = await Course.findById(courseId);
    if (!course) {
        return res.status(404).json({ error: "Course not found." });
    }
    const courseContext = `Course Title: "${course.title}". Course Description: "${course.description}"`;

    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
    
    // 2. ✅ UPDATED PROMPT: This new prompt is much stricter and includes the course context.
    const prompt = `You are a specialized AI Tutor for an online learning platform called EduLearn.
    Your ONLY purpose is to answer questions strictly related to the course the student is currently studying.

    HERE IS THE COURSE CONTEXT:
    ${courseContext}

    HERE IS THE STUDENT'S QUESTION:
    "${question}"

    YOUR TASK:
    1. First, determine if the student's question is related to the provided course context.
    2. If the question IS related, provide a clear, helpful answer formatted in Markdown with headings, bold text, and emojis.
    3. If the question IS NOT related to the course (e.g., they ask about health, history, or other random topics), you MUST politely decline. Respond with something like: "I can only answer questions about the '${course.title}' course. How can I help you with that topic?"
    `;
    const result = await model.generateContent(prompt);
    const response = await result.response;
    const aiAnswer = response.text();

    res.json({ answer: aiAnswer });

  } catch (error) {
    console.error("Backend Gemini Error (Tutor):", error);
    res.status(500).json({ error: "Failed to get response from AI." });
  }
});


// --- ✅ NEW: Add the endpoint for the Code Debugger ---
app.post("/api/gemini/debug-code", async (req, res) => {
  try {
    const { code, language } = req.body; // language can be 'javascript', 'python', 'java', 'c++', etc.

    if (!code) {
      return res.status(400).json({ error: "Code snippet is required." });
    }

    const model = genAI.getGenerativeModel({
      model: "gemini-1.5-flash",
      // Force the model to output a JSON object
      generationConfig: { responseMimeType: "application/json" },
    });

    const prompt = `You are an expert code debugger. A user has submitted a code snippet in ${language} that might have an error.
    
    Code Snippet:
    \`\`\`${language}
    ${code}
    \`\`\`

    Please analyze the code and provide a response in a JSON object format with two keys:
    1. "explanation": A clear, step-by-step explanation of what the error is (or if there's no error, what the code does) and why it's happening.
    2. "correctedCode": The complete, corrected version of the code snippet. If the original code was correct, return it as is.`;

    const result = await model.generateContent(prompt);
    const response = await result.response;
    const aiResponseText = response.text();
    
    // The response is a JSON string, so we parse it before sending
    const aiResponseJson = JSON.parse(aiResponseText);

    res.json(aiResponseJson);

  } catch (error) {
    console.error("Backend Gemini Error (Debugger):", error);
    res.status(500).json({ error: "Failed to get response from AI debugger." });
  }
});

module.exports = app;