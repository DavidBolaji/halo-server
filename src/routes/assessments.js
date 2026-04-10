const express = require("express");
const prisma = require("../prisma");

const router = express.Router();

function parseSort(sortParam) {
  if (!sortParam) return { created_date: "desc" };
  const desc = sortParam.startsWith("-");
  const field = desc ? sortParam.slice(1) : sortParam;
  return { [field]: desc ? "desc" : "asc" };
}

// List assessments
router.get("/", async (req, res) => {
  const { sort = "-created_date", limit = 100 } = req.query;
  const assessments = await prisma.assessment.findMany({
    orderBy: parseSort(sort),
    take: parseInt(limit, 10),
  });
  res.json(assessments);
});

// Filter assessments (POST because filter body can be complex)
router.post("/filter", async (req, res) => {
  const where = req.body;
  const assessments = await prisma.assessment.findMany({ where });
  res.json(assessments);
});

// Create assessment
router.post("/", async (req, res) => {
  const assessment = await prisma.assessment.create({ data: req.body });
  res.status(201).json(assessment);
});

// Update assessment
router.put("/:id", async (req, res) => {
  const assessment = await prisma.assessment.update({
    where: { id: req.params.id },
    data: req.body,
  });
  res.json(assessment);
});

// Get single assessment
router.get("/:id", async (req, res) => {
  const assessment = await prisma.assessment.findUnique({ where: { id: req.params.id } });
  if (!assessment) return res.status(404).json({ error: "Not found" });
  res.json(assessment);
});

// Delete assessment
router.delete("/:id", async (req, res) => {
  await prisma.assessment.delete({ where: { id: req.params.id } });
  res.json({ success: true });
});

module.exports = router;
