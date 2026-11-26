import express from "express";
import authMiddleware from "../middleware/authMiddleware";

import { getAnalyticsOverview, getCategoryAnalytics } from "../controllers/analytics.controller";

const router = express.Router();

// Protect all analytics routes
router.use(authMiddleware);

// GET /api/analytics/overview
router.get("/overview", getAnalyticsOverview);

// GET /api/analytics/categories
router.get("/categories", getCategoryAnalytics);

export default router;