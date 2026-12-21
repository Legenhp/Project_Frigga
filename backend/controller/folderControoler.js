const express = require("express");
const mongoose = require("mongoose");
const folderService = require("../services/folderService");
const authenticate = require("../middleware/authMiddleware");

const router = express.Router();

// Apply authentication to all folder routes
router.use(authenticate);

// Validate folder ID
router.param("id", (req, res, next, id) => {

    if (!mongoose.isObjectIdOrHexString(id)) {
        return res.status(400).json({
            message: "Invalid folder ID"
        });
    }

    next();
});

// Create a folder
router.post("/", async (req, res) => {
    try {
        const { name, parentFolderId = null } = req.body || {};

        if (typeof name !== "string" || !name.trim()) {
            return res.status(400).json({
                message: "Folder name is required"
            });
        }

        if (
            parentFolderId !== null &&
            !mongoose.isObjectIdOrHexString(parentFolderId)
        ) {
            return res.status(400).json({
                message: "Invalid parent folder ID"
            });
        }

        const folder = await folderService.createFolder(
            req.userId,
            name,
            parentFolderId
        );

        res.status(201).json(folder);

    } catch (error) {

        if (error.message === "PARENT_NOT_FOUND") {
            return res.status(404).json({
                message: "Parent folder not found"
            });
        }

        if (error.code === 11000) {
            return res.status(409).json({
                message: "Folder already exists"
            });
        }

        res.status(500).json({
            message: "Failed to create folder"
        });
    }
});

// Get all folders
router.get("/", async (req, res) => {
    try {
        const folders = await folderService.getFolders(
            req.userId
        );

        res.status(200).json(folders);

    } catch (error) {
        res.status(500).json({
            message: "Failed to retrieve folders"
        });
    }
});

// Get a specific folder
router.get("/:id", async (req, res) => {
    try {
        const folder = await folderService.getFolder(
            req.userId,
            req.params.id
        );

        if (!folder) {
            return res.status(404).json({
                message: "Folder not found"
            });
        }

        res.status(200).json(folder);

    } catch (error) {
        res.status(500).json({
            message: "Failed to retrieve folder"
        });
    }
});

// Rename a folder
router.patch("/:id", async (req, res) => {
    try {
        const { name } = req.body || {};

        if (typeof name !== "string" || !name.trim()) {
            return res.status(400).json({
                message: "Invalid folder name"
            });
        }

        const folder = await folderService.renameFolder(
            req.userId,
            req.params.id,
            name
        );

        if (!folder) {
            return res.status(404).json({
                message: "Folder not found"
            });
        }

        res.status(200).json(folder);

    } catch (error) {

        if (error.code === 11000) {
            return res.status(409).json({
                message: "Folder already exists"
            });
        }

        res.status(500).json({
            message: "Failed to rename folder"
        });
    }
});

// Delete a folder
router.delete("/:id", async (req, res) => {
    try {
        const folder = await folderService.deleteFolder(
            req.userId,
            req.params.id
        );

        if (!folder) {
            return res.status(404).json({
                message: "Folder not found"
            });
        }

        res.status(200).json({
            message: "Folder deleted successfully"
        });

    } catch (error) {

        if (error.message === "FOLDER_NOT_EMPTY") {
            return res.status(409).json({
                message: "Folder is not empty"
            });
        }

        res.status(500).json({
            message: "Failed to delete folder"
        });
    }
});

module.exports = router;