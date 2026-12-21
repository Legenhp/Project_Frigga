const express = require("express");
const cors = require("cors");
require("dotenv").config();

// Import configurations
const connectDB = require("./database_config/db");
const { initializeStorage } = require("./database_config/Minio");

// Import routes
const authRoutes = require("./controller/authController");
const noteRoutes = require("./controller/noteController");
const folderRoutes = require("./controller/folderControoler");
const searchRoutes = require("./controller/searchController");
const fileRoutes = require("./controller/fileController")

const app = express();

// Allow frontend to communicate with backend
app.use(cors({
    origin: "http://localhost:5173"
}));

// Parse incoming JSON data
app.use(express.json());

// Register API routes
app.use("/api/auth", authRoutes);
app.use("/api/notes", noteRoutes);
app.use("/api/folders", folderRoutes);
app.use("/api/files", fileRoutes);
app.use("/api/search", searchRoutes);

// Backend port
const PORT = process.env.PORT || 5000;

// Basic API route
app.get("/", (req, res) => {
    res.json({
        message: "Frigga Backend is running"
    });
});

// Start backend server
const startServer = async () => {

    try {

        await connectDB();

        await initializeStorage();

        app.listen(PORT, "0.0.0.0", () => {
            console.log(`Server running on port ${PORT}`);
        });

    } catch (error) {

        console.error("Server startup failed:", error.message);

        process.exit(1);
    }
};

startServer();