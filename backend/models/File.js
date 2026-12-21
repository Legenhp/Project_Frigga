const mongoose = require("mongoose");

const fileSchema = new mongoose.Schema({

    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
        index: true
    },

    folderId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Folder",
        default: null,
        index: true
    },

    originalName: {
        type: String,
        required: true
    },

    name: {
        type: String,
        required: true,
        trim: true
    },

    objectKey: {
        type: String,
        required: true,
        unique: true
    },

    mimeType: {
        type: String,
        required: true
    },

    size: {
        type: Number,
        required: true,
        min: 0
    },

    tags: {
        type: [String],
        default: []
    },

    isPinned: {
        type: Boolean,
        default: false
    }

}, { timestamps: true });

module.exports = mongoose.model("File", fileSchema);