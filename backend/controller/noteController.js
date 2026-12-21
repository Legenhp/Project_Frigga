const express = require("express");
const mongoose = require("mongoose");
const noteService = require("../services/noteService");
const authenticate = require("../middleware/authMiddleware");

const router = express.Router();

// Apply authentication to all note routes
router.use(authenticate);

// Validate note ID
router.param("id", (req, res, next, id) => {

    if (!mongoose.isObjectIdOrHexString(id)) {
        return res.status(400).json({
            message: "Invalid note ID"
        });
    }

    next();
});

// Create a note
router.post("/", async (req, res) => {
    try {
        const data = req.body || {};

        if (typeof data.title !== "string" ||
            !data.title.trim()) {
            return res.status(400).json({
                message: "Title is required"
            });
        }

        const note = await noteService.createNote(
            req.userId,
            data
        );

        res.status(201).json(note);

    } catch (error) {
        res.status(error.name === "ValidationError" ? 400 : 500)
            .json({ message: "Failed to create note" });
    }
});

// Get all notes
router.get("/", async (req, res) => {
    try {
        const notes = await noteService.getNotes(req.userId);

        res.status(200).json(notes);

    } catch (error) {
        res.status(500).json({
            message: "Failed to retrieve notes"
        });
    }
});

// Get a specific note
router.get("/:id", async (req, res) => {
    try {
        const note = await noteService.getNote(
            req.userId,
            req.params.id
        );

        if (!note) {
            return res.status(404).json({
                message: "Note not found"
            });
        }

        res.status(200).json(note);

    } catch (error) {
        res.status(500).json({
            message: "Failed to retrieve note"
        });
    }
});

// Update a note
router.patch("/:id", async (req, res) => {
    try {
        const data = req.body || {};

        if (data.title !== undefined &&
            (typeof data.title !== "string" ||
            !data.title.trim())) {
            return res.status(400).json({
                message: "Invalid title"
            });
        }

        const note = await noteService.updateNote(
            req.userId,
            req.params.id,
            data
        );

        if (!note) {
            return res.status(404).json({
                message: "Note not found"
            });
        }

        res.status(200).json(note);

    } catch (error) {
        res.status(error.name === "ValidationError" ? 400 : 500)
            .json({ message: "Failed to update note" });
    }
});

// Delete a note
router.delete("/:id", async (req, res) => {
    try {
        const note = await noteService.deleteNote(
            req.userId,
            req.params.id
        );

        if (!note) {
            return res.status(404).json({
                message: "Note not found"
            });
        }

        res.status(200).json({
            message: "Note deleted successfully"
        });

    } catch (error) {
        res.status(500).json({
            message: "Failed to delete note"
        });
    }
});

module.exports = router;