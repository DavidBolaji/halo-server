const express = require("express");
const prisma = require("../prisma");

const router = express.Router();

// Helper: parse sort param like "-created_date" → { created_date: "desc" }
function parseSort(sortParam) {
  if (!sortParam) return { created_date: "desc" };
  const desc = sortParam.startsWith("-");
  const field = desc ? sortParam.slice(1) : sortParam;
  return { [field]: desc ? "desc" : "asc" };
}

// List pupils
router.get("/", async (req, res) => {
  const { sort = "-created_date", limit = 200 } = req.query;
  const pupils = await prisma.pupil.findMany({
    orderBy: parseSort(sort),
    take: parseInt(limit, 10),
  });
  res.json(pupils);
});

// Create pupil
router.post("/", async (req, res) => {
  try {
    const pupil = await prisma.pupil.create({ data: req.body });
    res.status(201).json(pupil);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Update pupil
router.put("/:id", async (req, res) => {
  try {
    const pupil = await prisma.pupil.update({
      where: { id: req.params.id },
      data: req.body,
    });
    res.json(pupil);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get single pupil
router.get("/:id", async (req, res) => {
  const pupil = await prisma.pupil.findUnique({ where: { id: req.params.id } });
  if (!pupil) return res.status(404).json({ error: "Not found" });
  res.json(pupil);
});

// Delete pupil
router.delete("/:id", async (req, res) => {
  await prisma.pupil.delete({ where: { id: req.params.id } });
  res.json({ success: true });
});

module.exports = router;
