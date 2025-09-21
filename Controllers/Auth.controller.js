const UserModel = require('../models/User.models');
const bcrypt = require('bcrypt'); // Using bcryptjs is common for Node.js
const jwt = require('jsonwebtoken');

async function registerController(req, res) {
    try {
        // Updated to use name, email, role as per the userModel
        const { name, email, password, role } = req.body;

        const ifUserExists = await UserModel.findOne({ email });
        if (ifUserExists) {
            // ADD THIS LINE FOR DEBUGGING
            console.log(`Conflict Error: The server found an existing user with the email: ${email}`);
            
            return res.status(409).json({
                msg: "User with this email already exists"
            });
        }

        // Manually hash the password here since it was removed from the model
        const hashedPassword = await bcrypt.hash(password, 10);

        const user = await UserModel.create({
            name,
            email,
            password: hashedPassword,
            role
        });

        const token = jwt.sign({
            id: user._id,
        }, process.env.JWT_SECRET_KEY);

        res.cookie('token', token, {
    httpOnly: true,
    secure: true,           // 👈 MUST be true for HTTPS (Render/Netlify)
    sameSite: 'none',       // 👈 MUST be 'none' for cross-domain cookies
    maxAge: 24 * 60 * 60 * 1000 // 1 day
});

        res.status(201).json({
            msg: "User registered Successfully",
            token: token,
            user: {
                _id: user._id,
                name: user.name,
                email: user.email,
                role: user.role
            }
        });
    } catch (error) {
        console.error("Registration Error:", error);
        res.status(500).json({ msg: "Server error during registration." });
    }
}

async function loginController(req, res) {
    try {
        // Updated to use email for login instead of username
        const { email, password } = req.body;

        const user = await UserModel.findOne({ email });

        if (!user) {
            return res.status(404).json({
                msg: "User with this email not found"
            });
        }

        const isPasswordCorrect = await bcrypt.compare(password, user.password);

        if (!isPasswordCorrect) {
            return res.status(401).json({
                msg: "Invalid credentials"
            });
        }

        const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET_KEY);

        res.cookie('token', token, {
    httpOnly: true,
    secure: true,           // 👈 MUST be true for HTTPS (Render/Netlify)
    sameSite: 'none',       // 👈 MUST be 'none' for cross-domain cookies
    maxAge: 24 * 60 * 60 * 1000 // 1 day
});

        res.status(201).json({
            msg: "User LoggedIn Successfully",
            token: token,
            user: {
                _id: user._id,
                name: user.name,
                email: user.email,
                role: user.role
            }
        });
    } catch (error) {
        console.error("Login Error:", error);
        res.status(500).json({ msg: "Server error during login." });
    }
}

async function logoutController(req, res) {
    res.clearCookie('token');
    res.status(200).json({
        msg: "Logged out successfully"
    });
}

async function getProfile(req, res) {
    // req.user is attached by your authentication middleware
    // Exclude the password from the response for security
    const userProfile = await UserModel.findById(req.user.id).select('-password');

    if (!userProfile) {
        return res.status(404).json({ msg: "User not found" });
    }

    res.status(200).json({ user: userProfile });
};

module.exports = { registerController, loginController, logoutController, getProfile };


