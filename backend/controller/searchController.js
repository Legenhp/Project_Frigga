const express = require("express");
const searchService = require("../services/searchService");
const authenticate = require("../middleware/authMiddleware");

const router = express.Router();

// Every search request requires authentication.
router.use(authenticate);

// GET /api/search?q=meeting&type=all
router.get("/", async (req, res) => {
    try {
        const query = req.query.q;
        const type = req.query.type || "all";

        // Validate the search query.
        if (typeof query !== "string") {
            return res.status(400).json({
                message: "Search query is required"
            });
        }

        const trimmedQuery = query.trim();

        if (trimmedQuery.length < 2 || trimmedQuery.length > 100) {
            return res.status(400).json({
                message: "Search query must be between 2 and 100 characters"
            });
        }

        // Validate the search category.
        const allowedTypes = ["all", "notes", "files", "folders"];

        if (!allowedTypes.includes(type)) {
            return res.status(400).json({
                message: "Invalid search type"
            });
        }

        const results = await searchService.search(
            req.userId,
            trimmedQuery,
            type
        );

        return res.status(200).json({
            message: "Search completed successfully",
            query: trimmedQuery,
            results
        });

    } catch (error) {
        console.error("Search error:", error.message);

        return res.status(500).json({
            message: "Unable to complete search"
        });
    }
});

module.exports = router;