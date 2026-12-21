const Folder = require("../models/Folder");
const Note = require("../models/Notes");
const File = require("../models/File");

// Create a folder
const createFolder = async (
    userId,
    name,
    parentFolderId = null
) => {

    if (parentFolderId) {

        const parent = await Folder.findOne({
            _id: parentFolderId,
            userId
        });

        if (!parent) {
            throw new Error("PARENT_NOT_FOUND");
        }
    }

    return await Folder.create({
        userId,
        name,
        parentFolderId
    });
};

// Get all folders
const getFolders = async (userId) => {

    return await Folder.find({
        userId
    }).sort({ name: 1 });
};

// Get a specific folder
const getFolder = async (userId, folderId) => {

    return await Folder.findOne({
        _id: folderId,
        userId
    });
};

// Rename a folder
const renameFolder = async (userId, folderId, name) => {

    return await Folder.findOneAndUpdate(
        {
            _id: folderId,
            userId
        },
        {
            $set: { name }
        },
        {
            new: true,
            runValidators: true
        }
    );
};

// Delete a folder
const deleteFolder = async (userId, folderId) => {

    const folder = await getFolder(userId, folderId);

    if (!folder) {
        return null;
    }

    // Check for subfolders
    const hasSubfolders = await Folder.exists({
        userId,
        parentFolderId: folderId
    });

    // Check for written notes
    const hasNotes = await Note.exists({
        userId,
        folderId
    });

    // Check for uploaded files
    const hasFiles = await File.exists({
        userId,
        folderId
    });

    // Prevent deletion if folder is not empty
    if (hasSubfolders || hasNotes || hasFiles) {
        throw new Error("FOLDER_NOT_EMPTY");
    }

    return await Folder.findOneAndDelete({
        _id: folderId,
        userId
    });
};

module.exports = {
    createFolder,
    getFolders,
    getFolder,
    renameFolder,
    deleteFolder
};