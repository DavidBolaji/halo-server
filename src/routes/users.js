const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const prisma = require("../prisma");
const auth = require("../middleware/auth");

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || "halo-dev-secret-change-in-production";

function parseSort(sortParam) {
  if (!sortParam) return { created_date: "desc" };
  const desc = sortParam.startsWith("-");
  const field = desc ? sortParam.slice(1) : sortParam;
  return { [field]: desc ? "desc" : "asc" };
}

// Strip password from user object before sending to client
function sanitize(user) {
  if (!user) return user;
  const { password, ...rest } = user;
  return rest;
}

// ─── Auth Routes ───

// POST /signup
router.post("/signup", async (req, res) => {
  try {
    const { email, password, name } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: "Email and password are required" });
    }
    const exists = await prisma.user.findUnique({ where: { email } });
    if (exists) {
      return res.status(409).json({ error: "An account with this email already exists" });
    }
    const hashed = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({
      data: { email, password: hashed, name: name || null, role: "user" },
    });
    const token = jwt.sign({ userId: user.id }, JWT_SECRET, { expiresIn: "7d" });
    res.status(201).json({ token, user: sanitize(user) });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST /login
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: "Email and password are required" });
    }
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      return res.status(401).json({ error: "Invalid email or password" });
    }
    const valid = await bcrypt.compare(password, user.password);
    if (!valid) {
      return res.status(401).json({ error: "Invalid email or password" });
    }
    const token = jwt.sign({ userId: user.id }, JWT_SECRET, { expiresIn: "7d" });
    res.json({ token, user: sanitize(user) });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET /me — returns currently authenticated user
router.get("/me", auth, async (req, res) => {
  try {
    const user = await prisma.user.findUnique({ where: { id: req.userId } });
    if (!user) return res.status(404).json({ error: "User not found" });
    res.json(sanitize(user));
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ─── Team Management Routes (all require auth) ───

// List users
router.get("/", auth, async (req, res) => {
  const { sort = "-created_date", limit = 100 } = req.query;
  const users = await prisma.user.findMany({
    orderBy: parseSort(sort),
    take: parseInt(limit, 10),
  });
  res.json(users.map(sanitize));
});

// Create user (invite)
router.post("/", auth, async (req, res) => {
  try {
    const { email, role, name } = req.body;
    if (!email) return res.status(400).json({ error: "Email is required" });
    const exists = await prisma.user.findUnique({ where: { email } });
    if (exists) return res.status(409).json({ error: "User with this email already exists" });
    // Create with a temporary password — invited user will set their own on first login
    const hashed = await bcrypt.hash(Math.random().toString(36).slice(2), 10);
    const user = await prisma.user.create({
      data: { email, password: hashed, name: name || null, role: role || "user" },
    });
    res.status(201).json(sanitize(user));
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update user
router.put("/:id", auth, async (req, res) => {
  try {
    const { password, ...data } = req.body;
    const user = await prisma.user.update({
      where: { id: req.params.id },
      data,
    });
    res.json(sanitize(user));
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
