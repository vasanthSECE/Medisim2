const express = require('express');
const cors = require('cors');
const axios = require('axios');
require('dotenv').config();
const { GoogleGenAI } = require('@google/genai');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// Flask base URL
const FLASK_API = "http://127.0.0.1:5001"; // ⚠️ run Flask on 5001

// Mock Stats (you can later store in DB)
let casesSolved = 0;
let accuracy = 0;

// -------------------------------
// Dashboard API
// -------------------------------
app.get('/api/stats', (req, res) => {
    res.json({
        casesSolved,
        accuracy
    });
});

// -------------------------------
// Case Display API (calls Flask)
// -------------------------------
app.get('/api/generate_case', async (req, res) => {
    try {
        const response = await axios.get(`${FLASK_API}/generate_case`);

        res.json({
            id: "case-" + Date.now(),
            ...response.data
        });

    } catch (error) {
        console.error(error.message);
        res.status(500).json({ error: "Failed to fetch case from Flask" });
    }
});

// -------------------------------
// Check Answer API (calls Flask)
// -------------------------------
app.post('/api/check_answer', async (req, res) => {
    try {
        const { caseId, diagnosis, symptoms } = req.body;

        const response = await axios.post(`${FLASK_API}/check_answer`, {
            disease: diagnosis,
            symptoms: symptoms
        });

        const data = response.data;

        // Update stats
        if (data.result === "correct") {
            casesSolved++;
        }

        accuracy = casesSolved === 0 ? 0 : Math.round((casesSolved / (casesSolved + 1)) * 100);

        // Generate Explanation using Gemini if API key is present
        let explanation = `Model suggests ${data.model_prediction} based on symptoms.`;
        if (process.env.GEMINI_API_KEY) {
            try {
                // Initialize the SDK with the environment API key
                const ai = new GoogleGenAI({});
                const prompt = `You are a medical AI assistant. The AI model predicted "${data.model_prediction}". The correct diagnosis is "${data.correct_answer}". The user guessed "${diagnosis}". The symptoms were: ${symptoms.join(', ')}. Provide a concise medical explanation (2-3 sentences max) evaluating the prediction and why those symptoms lead to it. Do not include introductory text, just provide the explanation directly.`;
                const aiResponse = await ai.models.generateContent({
                    model: 'gemini-2.5-flash',
                    contents: prompt,
                });
                explanation = aiResponse.text || explanation;
            } catch (err) {
                console.error("Gemini API Error:", err.message);
                explanation += " (AI explanation currently unavailable)";
            }
        }

        res.json({
            isCorrect: data.result === "correct",
            correctAnswer: data.correct_answer,
            modelPrediction: data.model_prediction,
            topPredictions: data.top_predictions,
            explanation: explanation
        });

    } catch (error) {
        console.error(error.message);
        res.status(500).json({ error: "Failed to validate answer via Flask" });
    }
});

// -------------------------------
app.listen(PORT, () => {
    console.log(`Node server running on port ${PORT}`);
});