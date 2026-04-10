const express = require("express");
const prisma = require("../prisma");

const router = express.Router();

function parseSort(sortParam) {
  if (!sortParam) return { created_date: "desc" };
  const desc = sortParam.startsWith("-");
  const field = desc ? sortParam.slice(1) : sortParam;
  return { [field]: desc ? "desc" : "asc" };
}

// List observations
router.get("/", async (req, res) => {
  try {
    const { sort = "-created_date", limit = 500 } = req.query;
    const observations = await prisma.observation.findMany({
      orderBy: parseSort(sort),
      take: parseInt(limit, 10),
    });
    res.json(observations);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Create observation
router.post("/", async (req, res) => {
  try {
    const observation = await prisma.observation.create({ data: req.body });
    res.status(201).json(observation);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Update observation
router.put("/:id", async (req, res) => {
  try {
    const observation = await prisma.observation.update({
      where: { id: req.params.id },
      data: req.body,
    });
    res.json(observation);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get single
router.get("/:id", async (req, res) => {
  const observation = await prisma.observation.findUnique({ where: { id: req.params.id } });
  if (!observation) return res.status(404).json({ error: "Not found" });
  res.json(observation);
});

// Delete
router.delete("/:id", async (req, res) => {
  await prisma.observation.delete({ where: { id: req.params.id } });
  res.json({ success: true });
});

module.exports = router;
