require("dotenv").config();
const express = require("express");
const cors = require("cors");
const path = require("path");
const auth = require("./middleware/auth");

const pupilsRouter = require("./routes/pupils");
const assessmentsRouter = require("./routes/assessments");
const observationsRouter = require("./routes/observations");
const plansRouter = require("./routes/plans");
const usersRouter = require("./routes/users");
const integrationsRouter = require("./routes/integrations");

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors({
  origin: process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(",") : "*",
  credentials: true,
}));
app.use(express.json({ limit: "10mb" }));

// Serve uploaded files
app.use("/uploads", express.static(path.join(__dirname, "../uploads")));

// Routes — users handles its own auth (login/signup are public)
app.use("/api/users", usersRouter);

// Public route for shared assessment results (no auth needed)
app.get("/api/assessments/shared/:token", async (req, res) => {
  try {
    const prisma = require("./prisma");
    const assessments = await prisma.assessment.findMany({
      where: { share_token: req.params.token },
    });
    res.json(assessments);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Protected routes — require JWT
app.use("/api/pupils", auth, pupilsRouter);
app.use("/api/assessments", auth, assessmentsRouter);
app.use("/api/observations", auth, observationsRouter);
app.use("/api/plans", auth, plansRouter);
app.use("/api/integrations", auth, integrationsRouter);

// Health check
app.get("/api/health", (req, res) => {
  res.json({ status: "ok" });
});

// Global error handler
app.use((err, req, res, _next) => {
  console.error(err.stack);
  res.status(500).json({ error: err.message || "Internal server error" });
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
