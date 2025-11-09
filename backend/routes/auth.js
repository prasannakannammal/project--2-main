const express = require('express');
const router = express.Router();
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const pool = require('../db');
require('dotenv').config();

// Register endpoint (for patients only)
router.post('/register', async (req, res) => {
    try {
        const { name, email, password, age, gender, contact } = req.body;

        // Validation
        if (!name || !email || !password) {
            return res.status(400).json({
                success: false,
                message: 'Name, email, and password are required'
            });
        }

        // Check if user already exists
        const [existingUsers] = await pool.execute(
            'SELECT id FROM users WHERE email = ?',
            [email]
        );

        if (existingUsers.length > 0) {
            return res.status(400).json({
                success: false,
                message: 'User with this email already exists'
            });
        }

        // Hash password
        const saltRounds = 10;
        const passwordHash = await bcrypt.hash(password, saltRounds);

        // Start transaction
        const connection = await pool.getConnection();
        await connection.beginTransaction();

        try {
            // Insert into users table (patients only)
            const [userResult] = await connection.execute(
                'INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)',
                [name, email, passwordHash, 'patient']
            );

            const userId = userResult.insertId;

            // Insert into patients table
            const [patientResult] = await connection.execute(
                'INSERT INTO patients (user_id, name, age, gender, contact) VALUES (?, ?, ?, ?, ?)',
                [userId, name, age || null, gender || null, contact || null]
            );

            const patientId = patientResult.insertId;

            // Commit transaction
            await connection.commit();
            connection.release();

            // Generate JWT
            const token = jwt.sign(
                { userId, patientId, role: 'patient', email },
                process.env.JWT_SECRET,
                { expiresIn: '7d' }
            );

            res.status(201).json({
                success: true,
                message: 'User registered successfully',
                token,
                user: {
                    id: userId,
                    email,
                    name,
                    patientId,
                    role: 'patient'
                }
            });
        } catch (error) {
            await connection.rollback();
            connection.release();
            throw error;
        }
    } catch (error) {
        console.error('Registration error:', error);
        res.status(500).json({
            success: false,
            message: 'Registration failed',
            error: error.message
        });
    }
});

// Register doctor endpoint (admin/doctor registration)
router.post('/register-doctor', async (req, res) => {
    try {
        const { name, email, password } = req.body;

        // Validation
        if (!name || !email || !password) {
            return res.status(400).json({
                success: false,
                message: 'Name, email, and password are required'
            });
        }

        // Check if user already exists
        const [existingUsers] = await pool.execute(
            'SELECT id FROM users WHERE email = ?',
            [email]
        );

        if (existingUsers.length > 0) {
            return res.status(400).json({
                success: false,
                message: 'User with this email already exists'
            });
        }

        // Hash password
        const saltRounds = 10;
        const passwordHash = await bcrypt.hash(password, saltRounds);

        // Insert into users table with doctor role
        const [userResult] = await pool.execute(
            'INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)',
            [name, email, passwordHash, 'doctor']
        );

        const userId = userResult.insertId;

        // Generate JWT (doctors don't have patientId)
        const token = jwt.sign(
            { userId, role: 'doctor', email },
            process.env.JWT_SECRET,
            { expiresIn: '7d' }
        );

        res.status(201).json({
            success: true,
            message: 'Doctor registered successfully',
            token,
            user: {
                id: userId,
                email,
                name,
                role: 'doctor'
            }
        });
    } catch (error) {
        console.error('Doctor registration error:', error);
        res.status(500).json({
            success: false,
            message: 'Registration failed',
            error: error.message
        });
    }
});

// Login endpoint
router.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body;

        // Validation
        if (!email || !password) {
            return res.status(400).json({
                success: false,
                message: 'Email and password are required'
            });
        }

        // Find user
        const [users] = await pool.execute(
            'SELECT id, email, password_hash, role FROM users WHERE email = ?',
            [email]
        );

        if (users.length === 0) {
            return res.status(401).json({
                success: false,
                message: 'Invalid email or password'
            });
        }

        const user = users[0];

        // Verify password
        const passwordMatch = await bcrypt.compare(password, user.password_hash);

        if (!passwordMatch) {
            return res.status(401).json({
                success: false,
                message: 'Invalid email or password'
            });
        }

        let patientId = null;
        
        // Get patient ID only if user is a patient
        if (user.role === 'patient') {
            const [patients] = await pool.execute(
                'SELECT id FROM patients WHERE user_id = ?',
                [user.id]
            );

            if (patients.length === 0) {
                return res.status(500).json({
                    success: false,
                    message: 'Patient record not found'
                });
            }

            patientId = patients[0].id;
        }

        // Generate JWT
        const token = jwt.sign(
            { userId: user.id, role: user.role, patientId, email: user.email },
            process.env.JWT_SECRET,
            { expiresIn: '7d' }
        );

        res.json({
            success: true,
            message: 'Login successful',
            token,
            user: {
                id: user.id,
                email: user.email,
                role: user.role,
                patientId
            }
        });
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({
            success: false,
            message: 'Login failed',
            error: error.message
        });
    }
});

module.exports = router;

