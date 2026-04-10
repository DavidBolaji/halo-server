const express = require("express");
const prisma = require("../prisma");

const router = express.Router();

function parseSort(sortParam) {
  if (!sortParam) return { created_date: "desc" };
  const desc = sortParam.startsWith("-");
  const field = desc ? sortParam.slice(1) : sortParam;
  return { [field]: desc ? "desc" : "asc" };
}

// List plans
router.get("/", async (req, res) => {
  const { sort = "-created_date", limit = 50 } = req.query;
  const plans = await prisma.instructionalPlan.findMany({
    orderBy: parseSort(sort),
    take: parseInt(limit, 10),
  });
  res.json(plans);
});

// Create plan
router.post("/", async (req, res) => {
  try {
    const plan = await prisma.instructionalPlan.create({ data: req.body });
    res.status(201).json(plan);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Update plan
router.put("/:id", async (req, res) => {
  try {
    const plan = await prisma.instructionalPlan.update({
      where: { id: req.params.id },
      data: req.body,
    });
    res.json(plan);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get single
router.get("/:id", async (req, res) => {
  const plan = await prisma.instructionalPlan.findUnique({ where: { id: req.params.id } });
  if (!plan) return res.status(404).json({ error: "Not found" });
  res.json(plan);
});

// Delete
router.delete("/:id", async (req, res) => {
  await prisma.instructionalPlan.delete({ where: { id: req.params.id } });
  res.json({ success: true });
});

module.exports = router;
