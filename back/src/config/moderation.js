// src/config/moderation.js
const Groq = require('groq-sdk');

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

const checkCommentToxicity = async (text) => {
  try {
    const response = await groq.chat.completions.create({
      model: "openai/gpt-oss-safeguard-20b",
      messages: [
        {
          role: "system",
          content: `You are an automated comment moderation engine.
Analyze the user's input for toxicity, harassment, severe insults, hate speech or explicit profanity, vulgarity or swear words.
You MUST respond strictly with valid JSON matching this schema:
{"is_flagged": boolean, "reason": "short explanation or null"}`
        },
        {
          role: "user",
          content: text
        }
      ],
      response_format: { type: "json_object" },
      temperature: 0.0 // Ensures deterministic, consistent output
    });

    const result = JSON.parse(response.choices[0].message.content);
    return result; // Returns { is_flagged: true/false, reason: "..." }
  } catch (error) {
    console.error("Groq moderation failed, approving by default:", error.message);
    return { is_flagged: false, reason: null }; // Fail open so API errors don't block users
  }
};

module.exports = { checkCommentToxicity };