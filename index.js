const express = require('express');
const cors = require('cors');
const { GoogleGenerativeAI } = require('@google/generative-ai');
const { fetchNews } = require('./services/newsService');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

app.post('/api/analyze', async (req, res) => {
  const { topic, apiKey } = req.body;

  if (!topic) {
    return res.status(400).json({ error: 'Topic is required.' });
  }

  // Use the provided API key or the one from .env
  const geminiKey = apiKey || process.env.GEMINI_API_KEY;

  if (!geminiKey) {
    return res.status(401).json({ error: 'Gemini API key is missing.' });
  }

  try {
    // 1. Fetch real-time news articles
    const articles = await fetchNews(topic);
    
    // 2. Prepare Gemini analysis
    const genAI = new GoogleGenerativeAI(geminiKey);
    const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash" });

    const articlesText = articles.length > 0 
      ? `Articles fetched from NewsAPI:\n${articles.map(a => `- ${a.outlet}: ${a.headline} (${a.summary})`).join('\n')}`
      : "No NewsAPI articles available. Use your internal knowledge to analyze the topic.";

    const prompt = `You are Clarión, a global news intelligence AI. Analyze how the topic "${topic}" is being covered across global media right now.

${articlesText}

Return a VALID JSON object (no markdown, no backticks, just raw JSON) with this structure:

{
  "topic": "${topic}",
  "synthesis": "3-4 sentence paragraph on global coverage.",
  "sources": [
    {
      "outlet": "Outlet name",
      "region": "Country/Region",
      "lat": 0.0, "lon": 0.0,
      "headline": "Headline",
      "tone": "critical|skeptical|neutral|supportive",
      "lean": "left|center|right|state",
      "date": "Date",
      "summary": "Angle description"
    }
  ],
  "claims": [
    { "status": "consensus|contested|disputed", "text": "Specific factual claim" }
  ],
  "coverage_stats": {
    "total_outlets": 0, "regions_covered": 0, "dominant_tone": "tone", "consensus_level": 0
  },
  "key_signals": [ { "label": "Signal", "value": "Value" } ],
  "bias_analysis": {
    "overall_score": 0,
    "verdict": "Verdict",
    "narrative_axes": [
      { "axis": "Axis name", "left_label": "Left pole", "right_label": "Right pole", "positions": [{"outlet":"Name","position":0}] }
    ],
    "sources": [
      {
        "outlet": "Outlet name",
        "objectivity": 0,
        "framing_slant": 0,
        "propaganda_signals": 0,
        "source_diversity": 0,
        "signal_tags": ["tag1"]
      }
    ]
  }
}

RULES:
- Synthesize all available information.
- Return ONLY raw JSON.`;

    const result = await model.generateContent(prompt);
    const responseText = result.response.text();

    // Clean up response string
    let jsonString = responseText.trim();
    if (jsonString.startsWith('```json')) jsonString = jsonString.slice(7, -3).trim();
    else if (jsonString.startsWith('```')) jsonString = jsonString.slice(3, -3).trim();

    const data = JSON.parse(jsonString);
    res.json(data);

  } catch (error) {
    console.error('Gemini API Error:', error);
    res.status(500).json({ error: error.message || 'An error occurred during analysis.' });
  }
});

app.listen(PORT, () => {
  console.log(`Clarión Backend running on port ${PORT}`);
});
