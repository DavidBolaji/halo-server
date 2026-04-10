const express = require("express");
const OpenAI = require("openai").default;
const router = express.Router();

// Lazy-init so server doesn't crash if OPENAI_API_KEY is missing at startup
let _openai = null;
function getOpenAI() {
  if (!_openai) {
    _openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  }
  return _openai;
}

// Map friendly model names to OpenAI model IDs
const MODEL_MAP = {
  "claude_sonnet_4_6": "gpt-4o",
  "gpt-4o": "gpt-4o",
  "gpt-4o-mini": "gpt-4o-mini",
  "gpt-4": "gpt-4o",
  "gpt-3.5-turbo": "gpt-4o-mini",
};

// LLM invocation — routes to OpenAI
router.post("/llm", async (req, res) => {
  try {
    const { prompt, response_json_schema, model } = req.body;
    if (!prompt) return res.status(400).json({ error: "prompt is required" });

    if (!process.env.OPENAI_API_KEY) {
      return res.status(500).json({ error: "OPENAI_API_KEY not configured on server" });
    }

    const modelId = MODEL_MAP[model] || "gpt-4o-mini";

    const messages = [{ role: "user", content: prompt }];

    const requestOptions = {
      model: modelId,
      messages,
      max_tokens: 4096,
    };

    // If a JSON schema is requested, use response_format
    if (response_json_schema) {
      requestOptions.response_format = { type: "json_object" };
      messages[0].content += "\n\nRespond with valid JSON only.";
    }

    const completion = await getOpenAI().chat.completions.create(requestOptions);
    const content = completion.choices[0]?.message?.content || "";

    // If JSON was requested, parse and return the object; otherwise return the text string
    if (response_json_schema) {
      try {
        res.json(JSON.parse(content));
      } catch {
        res.json({ result: content });
      }
    } else {
      // Return plain text string (the frontend expects a string from InvokeLLM)
      res.json(content);
    }
  } catch (error) {
    console.error("LLM error:", error.message);
    res.status(500).json({ error: error.message });
  }
});

// Email sending stub
router.post("/email", async (req, res) => {
  const { to, subject, body } = req.body;
  console.log(`[EMAIL STUB] To: ${to}, Subject: ${subject}`);
  res.json({ success: true, message: "Email stub — not actually sent" });
});

// File upload — stores in local uploads/ directory
const fs = require("fs");
const path = require("path");
const uploadDir = path.join(__dirname, "../../uploads");
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

try {
  const upload = require("multer")({
    dest: uploadDir,
    limits: { fileSize: 10 * 1024 * 1024 },
  });

  router.post("/upload", upload.single("file"), (req, res) => {
    if (!req.file) return res.status(400).json({ error: "No file uploaded" });
    const fileUrl = `/uploads/${req.file.filename}`;
    res.json({ file_url: fileUrl });
  });
} catch {
  router.post("/upload", (req, res) => {
    res.status(501).json({ error: "File upload not configured — install multer" });
  });
}

module.exports = router;
