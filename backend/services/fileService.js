const File = require("../models/File");
const Folder = require("../models/Folder");
const { randomUUID } = require("crypto");

const {
    minioClient,
    bucketName
} = require("../database_config/Minio");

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

// Upload a file
const uploadFile = async (
    userId, file, folderId = null
) => {

    await validateFolder(userId, folderId);

    const objectKey = `users/${userId}/${randomUUID()}`;

    await minioClient.putObject(
        bucketName,
        objectKey,
        file.buffer,
        file.size,
        {
            "Content-Type": file.mimetype
        }
    );

    try {

        return await File.create({
            userId,
            folderId,
            originalName: file.originalname,
            name: file.originalname,
            objectKey,
            mimeType: file.mimetype,
            size: file.size
        });

    } catch (error) {

        try {
            await minioClient.removeObject(
                bucketName,
                objectKey
            );
        } catch (cleanupError) {
            console.error(
                "File cleanup failed:",
                objectKey,
                cleanupError.message
            );
        }

        throw error;
    }
};

// Get files
const getFiles = async (userId, folderId) => {

    const filter = { userId };

    if (folderId !== undefined) {

        await validateFolder(userId, folderId);

        filter.folderId = folderId;
    }

    return await File.find(filter)
        .sort({ isPinned: -1, updatedAt: -1 });
};

// Get a specific file
const getFile = async (userId, fileId) => {

    return await File.findOne({
        _id: fileId,
        userId
    });
};

// Download a file
const downloadFile = async (userId, fileId) => {

    const file = await getFile(userId, fileId);

    if (!file) {
        return null;
    }

    const stream = await minioClient.getObject(
        bucketName,
        file.objectKey
    );

    return { file, stream };
};

// Update a file
const updateFile = async (userId, fileId, data) => {

    const updates = {};

    for (const field of [
        "name",
        "folderId",
        "tags",
        "isPinned"
    ]) {
        if (data[field] !== undefined) {
            updates[field] = data[field];
        }
    }

    if (updates.folderId !== undefined) {
        await validateFolder(userId, updates.folderId);
    }

    return await File.findOneAndUpdate(
        { _id: fileId, userId },
        { $set: updates },
        { new: true, runValidators: true }
    );
};

// Delete a file
const deleteFile = async (userId, fileId) => {

    const file = await getFile(userId, fileId);

    if (!file) {
        return null;
    }

    await minioClient.removeObject(
        bucketName,
        file.objectKey
    );

    return await File.findOneAndDelete({
        _id: fileId,
        userId
    });
};

module.exports = {
    uploadFile,
    getFiles,
    getFile,
    downloadFile,
    updateFile,
    deleteFile
};