const express = require("express");
const authService = require("../services/authService");

const router = express.Router();

// Registration endpoint
router.post("/register", async (req, res) => {
    try {
        const { name, email, password } = req.body || {};

        if (
            typeof name !== "string" ||
            typeof email !== "string" ||
            typeof password !== "string" ||
            !name.trim() ||
            !email.trim() ||
            password.length < 8 ||
            Buffer.byteLength(password, "utf8") > 72
        ) {
            return res.status(400).json({
                message: "Invalid registration details"
            });
        }

        const userId = await authService.register(
            name,
            email,
            password
        );

        res.status(201).json({
            message: "Registration successful",
            userId
        });

    } catch (error) {

        res.status(error.code === 11000 ? 409 : 500).json({
            message: "Registration failed"
        });
    }
});

// Login endpoint
router.post("/login", async (req, res) => {
    try {
        const { email, password } = req.body || {};

        if (
            typeof email !== "string" ||
            typeof password !== "string" ||
            !email.trim() ||
            !password ||
            Buffer.byteLength(password, "utf8") > 72
        ) {
            return res.status(400).json({
                message: "Invalid login details"
            });
        }

        const token = await authService.login(
            email,
            password
        );

        if (!token) {
            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        res.status(200).json({ token });

    } catch (error) {

        res.status(500).json({
            message: "Login failed"
        });
    }
});

module.exports = router;