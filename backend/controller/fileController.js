const express = require("express");
const mongoose = require("mongoose");
const { pipeline } = require("node:stream/promises");

const fileService = require("../services/fileService");
const authenticate = require("../middleware/authMiddleware");
const uploadFile = require("../middleware/uploadFiles");

const router = express.Router();

// Authenticate all file routes
router.use(authenticate);

// Validate file ID
router.param("id", (req, res, next, id) => {

    if (!mongoose.isObjectIdOrHexString(id)) {
        return res.status(400).json({
            message: "Invalid file ID"
        });
    }

    next();
});

// Upload a file
router.post("/upload", uploadFile, async (req, res) => {

    try {

        const folderId = req.body.folderId || null;

        if (
            folderId !== null &&
            !mongoose.isObjectIdOrHexString(folderId)
        ) {
            return res.status(400).json({
                message: "Invalid folder ID"
            });
        }

        const file = await fileService.uploadFile(
            req.userId,
            req.file,
            folderId
        );

        res.status(201).json(file);

    } catch (error) {

        if (error.message === "FOLDER_NOT_FOUND") {
            return res.status(404).json({
                message: "Folder not found"
            });
        }

        res.status(500).json({
            message: "File upload failed"
        });
    }
});

// Get all files
router.get("/", async (req, res) => {

    try {

        let folderId = req.query.folderId;

        if (folderId === "root") {
            folderId = null;
        }

        if (
            folderId !== undefined &&
            folderId !== null &&
            !mongoose.isObjectIdOrHexString(folderId)
        ) {
            return res.status(400).json({
                message: "Invalid folder ID"
            });
        }

        const files = await fileService.getFiles(
            req.userId,
            folderId
        );

        res.status(200).json(files);

    } catch (error) {

        if (error.message === "FOLDER_NOT_FOUND") {
            return res.status(404).json({
                message: "Folder not found"
            });
        }

        res.status(500).json({
            message: "Failed to retrieve files"
        });
    }
});

// Get specific file metadata
router.get("/:id", async (req, res) => {

    try {

        const file = await fileService.getFile(
            req.userId,
            req.params.id
        );

        if (!file) {
            return res.status(404).json({
                message: "File not found"
            });
        }

        res.status(200).json(file);

    } catch (error) {

        res.status(500).json({
            message: "Failed to retrieve file"
        });
    }
});

// Download a file
router.get("/:id/download", async (req, res) => {

    try {

        const result = await fileService.downloadFile(
            req.userId,
            req.params.id
        );

        if (!result) {
            return res.status(404).json({
                message: "File not found"
            });
        }

        const { file, stream } = result;

        res.attachment(file.name);

        res.setHeader(
            "Content-Type",
            "application/octet-stream"
        );

        res.setHeader("X-Content-Type-Options", "nosniff");
        res.setHeader("Cache-Control", "private, no-store");

        await pipeline(stream, res);

    } catch (error) {

        if (!res.headersSent && !res.destroyed) {
            return res.status(500).json({
                message: "File download failed"
            });
        }

        res.destroy();
    }
});

// Preview a file
router.get("/:id/preview", async (req, res) => {

    try {

        const file = await fileService.getFile(
            req.userId,
            req.params.id
        );

        if (!file) {
            return res.status(404).json({
                message: "File not found"
            });
        }

        const previewTypes = [
            "application/pdf",
            "image/jpeg",
            "image/png",
            "image/webp",
            "text/plain"
        ];

        if (!previewTypes.includes(file.mimeType)) {
            return res.status(415).json({
                message: "Preview is not supported"
            });
        }

        const result = await fileService.downloadFile(
            req.userId,
            req.params.id
        );

        if (!result) {
            return res.status(404).json({
                message: "File not found"
            });
        }

        res.setHeader(
            "Content-Type",
            result.file.mimeType
        );

        res.setHeader("Content-Disposition", "inline");
        res.setHeader("X-Content-Type-Options", "nosniff");
        res.setHeader("Content-Security-Policy", "sandbox");
        res.setHeader("Cache-Control", "private, no-store");

        await pipeline(result.stream, res);

    } catch (error) {

        if (!res.headersSent && !res.destroyed) {
            return res.status(500).json({
                message: "File preview failed"
            });
        }

        res.destroy();
    }
});

// Update file metadata
router.patch("/:id", async (req, res) => {

    try {

        const data = req.body || {};

        if (
            data.name !== undefined &&
            (
                typeof data.name !== "string" ||
                !data.name.trim() ||
                /[\x00-\x1F\x7F]/.test(data.name)
            )
        ) {
            return res.status(400).json({
                message: "Invalid file name"
            });
        }

        if (
            data.folderId !== undefined &&
            data.folderId !== null &&
            !mongoose.isObjectIdOrHexString(data.folderId)
        ) {
            return res.status(400).json({
                message: "Invalid folder ID"
            });
        }

        if (
            data.tags !== undefined &&
            (
                !Array.isArray(data.tags) ||
                !data.tags.every(tag => typeof tag === "string")
            )
        ) {
            return res.status(400).json({
                message: "Invalid tags"
            });
        }

        if (
            data.isPinned !== undefined &&
            typeof data.isPinned !== "boolean"
        ) {
            return res.status(400).json({
                message: "Invalid pinned status"
            });
        }

        const file = await fileService.updateFile(
            req.userId,
            req.params.id,
            data
        );

        if (!file) {
            return res.status(404).json({
                message: "File not found"
            });
        }

        res.status(200).json(file);

    } catch (error) {

        if (error.message === "FOLDER_NOT_FOUND") {
            return res.status(404).json({
                message: "Folder not found"
            });
        }

        if (error.name === "ValidationError") {
            return res.status(400).json({
                message: "Invalid file details"
            });
        }

        res.status(500).json({
            message: "File update failed"
        });
    }
});

// Delete a file
router.delete("/:id", async (req, res) => {

    try {

        const file = await fileService.deleteFile(
            req.userId,
            req.params.id
        );

        if (!file) {
            return res.status(404).json({
                message: "File not found"
            });
        }

        res.status(200).json({
            message: "File deleted successfully"
        });

    } catch (error) {

        res.status(500).json({
            message: "File deletion failed"
        });
    }
});

module.exports = router;