const multer = require("multer");

// Temporarily store uploaded files in memory
const storage = multer.memoryStorage();

// Allowed file types
const allowedTypes = [
    "application/pdf",
    "image/jpeg",
    "image/png",
    "image/webp",
    "text/plain",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
];

// Validate declared file type
const fileFilter = (req, file, cb) => {

    if (allowedTypes.includes(file.mimetype)) {
        cb(null, true);
    } else {
        cb(new Error("INVALID_FILE_TYPE"));
    }
};

// Configure Multer
const upload = multer({

    storage: storage,

    fileFilter: fileFilter,

    limits: {
        fileSize: 20 * 1024 * 1024,
        files: 1,
        fields: 5,
        fieldSize: 16 * 1024,
        parts: 6
    }

});

// Handle single file upload
const uploadFile = (req, res, next) => {

    upload.single("file")(req, res, (error) => {

        if (error instanceof multer.MulterError) {

            if (error.code === "LIMIT_FILE_SIZE") {
                return res.status(413).json({
                    message: "File size exceeds 20 MiB"
                });
            }

            return res.status(400).json({
                message: "Invalid file upload"
            });
        }

        if (error) {

            if (error.message === "INVALID_FILE_TYPE") {
                return res.status(415).json({
                    message: "Unsupported file type"
                });
            }

            return res.status(500).json({
                message: "File upload failed"
            });
        }

        if (!req.file) {
            return res.status(400).json({
                message: "File is required"
            });
        }

        next();
    });
};

module.exports = uploadFile;