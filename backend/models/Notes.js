const mongoose = require("mongoose");

const noteSchema = new mongoose.Schema({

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

    title: {
        type: String,
        required: true,
        trim: true
    },

    content: {
        type: String,
        default: ""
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

module.exports = mongoose.model("Note", noteSchema);