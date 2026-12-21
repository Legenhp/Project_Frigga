const Note = require("../models/Notes");
const File = require("../models/File");
const Folder = require("../models/Folder");

// Escape special regex characters so user input is treated as plain text.
const escapeRegex = (value) =>
    value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Search across the user's notes, files and folders.
const search = async (userId, query, type = "all") => {
    const searchPattern = new RegExp(escapeRegex(query), "i");

    const results = {
        notes: [],
        files: [],
        folders: []
    };

    // Search notes.
    if (type === "all" || type === "notes") {
        results.notes = await Note.find({
            userId,
            $or: [
                { title: searchPattern },
                { content: searchPattern },
                { tags: searchPattern }
            ]
        })
            .select("_id title folderId updatedAt")
            .sort({ updatedAt: -1 })
            .limit(20)
            .lean();
    }

    // Search uploaded file metadata.
    if (type === "all" || type === "files") {
        results.files = await File.find({
            userId,
            $or: [
                { name: searchPattern },
                { originalName: searchPattern },
                { tags: searchPattern }
            ]
        })
            .select("_id name originalName folderId mimeType size updatedAt")
            .sort({ updatedAt: -1 })
            .limit(20)
            .lean();
    }

    // Search folders.
    if (type === "all" || type === "folders") {
        results.folders = await Folder.find({
            userId,
            name: searchPattern
        })
            .select("_id name parentFolderId updatedAt")
            .sort({ updatedAt: -1 })
            .limit(20)
            .lean();
    }

    return results;
};

module.exports = { search };