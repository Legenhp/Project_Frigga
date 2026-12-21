const Note = require("../models/Notes.js");
const Folder = require("../models/Folder");

// Validate folder ownership
const validateFolder = async (userId, folderId) => {

    if (folderId === null) {
        return;
    }

    const folder = await Folder.findOne({
        _id: folderId,
        userId
    });

    if (!folder) {
        throw new Error("FOLDER_NOT_FOUND");
    }
};

// Create a note
const createNote = async (userId, data) => {

    const folderId = data.folderId ?? null;

    await validateFolder(userId, folderId);

    return await Note.create({
        userId,
        folderId,
        title: data.title,
        content: data.content,
        tags: data.tags,
        isPinned: data.isPinned
    });
};

// Get notes
const getNotes = async (userId, folderId) => {

    const filter = { userId };

    if (folderId !== undefined) {

        await validateFolder(userId, folderId);

        filter.folderId = folderId;
    }

    return await Note.find(filter)
        .sort({ isPinned: -1, updatedAt: -1 });
};

// Get a specific note
const getNote = async (userId, noteId) => {

    return await Note.findOne({
        _id: noteId,
        userId
    });
};

// Update a note
const updateNote = async (userId, noteId, data) => {

    const updates = {};

    for (const field of [
        "title",
        "content",
        "tags",
        "isPinned",
        "folderId"
    ]) {
        if (data[field] !== undefined) {
            updates[field] = data[field];
        }
    }

    if (updates.folderId !== undefined) {
        await validateFolder(userId, updates.folderId);
    }

    return await Note.findOneAndUpdate(
        { _id: noteId, userId },
        { $set: updates },
        { new: true, runValidators: true }
    );
};

// Delete a note
const deleteNote = async (userId, noteId) => {

    return await Note.findOneAndDelete({
        _id: noteId,
        userId
    });
};

module.exports = {
    createNote,
    getNotes,
    getNote,
    updateNote,
    deleteNote
};