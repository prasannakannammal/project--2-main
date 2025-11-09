const express = require('express');
const router = express.Router();
const authMiddleware = require('../authMiddleware');
const { requireRole } = require('../middleware/roleMiddleware');
const pool = require('../db');
const { generateRecommendation } = require('../aiService');

// Apply auth and doctor role check to all routes
router.use(authMiddleware);
router.use(requireRole('doctor'));

// Get all patients
router.get('/patients', async (req, res) => {
    try {
        const [patients] = await pool.execute(
            `SELECT p.id, p.name, p.age, p.gender, p.contact, p.created_at, u.email 
             FROM patients p 
             JOIN users u ON p.user_id = u.id 
             ORDER BY p.created_at DESC`
        );

        res.json({
            success: true,
            data: patients
        });
    } catch (error) {
        console.error('Error fetching patients:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch patients',
            error: error.message
        });
    }
});

// Get single patient details
router.get('/patients/:id', async (req, res) => {
    try {
        const patientId = parseInt(req.params.id);

        const [patients] = await pool.execute(
            `SELECT p.id, p.name, p.age, p.gender, p.contact, p.created_at, u.email, u.id as user_id
             FROM patients p 
             JOIN users u ON p.user_id = u.id 
             WHERE p.id = ?`,
            [patientId]
        );

        if (patients.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Patient not found'
            });
        }

        res.json({
            success: true,
            data: patients[0]
        });
    } catch (error) {
        console.error('Error fetching patient:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch patient',
            error: error.message
        });
    }
});

// Create new patient
router.post('/patients', async (req, res) => {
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

        const bcrypt = require('bcrypt');
        const saltRounds = 10;
        const passwordHash = await bcrypt.hash(password, saltRounds);

        // Start transaction
        const connection = await pool.getConnection();
        await connection.beginTransaction();

        try {
            // Insert into users table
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

            res.status(201).json({
                success: true,
                message: 'Patient created successfully',
                data: {
                    id: patientId,
                    name,
                    email,
                    age,
                    gender,
                    contact
                }
            });
        } catch (error) {
            await connection.rollback();
            connection.release();
            throw error;
        }
    } catch (error) {
        console.error('Error creating patient:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to create patient',
            error: error.message
        });
    }
});

// Update patient details
router.put('/patients/:id', async (req, res) => {
    try {
        const patientId = parseInt(req.params.id);
        const { name, age, gender, contact, email } = req.body;

        // Check if patient exists
        const [patients] = await pool.execute(
            'SELECT user_id FROM patients WHERE id = ?',
            [patientId]
        );

        if (patients.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Patient not found'
            });
        }

        const userId = patients[0].user_id;

        // Start transaction
        const connection = await pool.getConnection();
        await connection.beginTransaction();

        try {
            // Update patients table
            if (name || age !== undefined || gender || contact) {
                await connection.execute(
                    'UPDATE patients SET name = COALESCE(?, name), age = COALESCE(?, age), gender = COALESCE(?, gender), contact = COALESCE(?, contact) WHERE id = ?',
                    [name || null, age || null, gender || null, contact || null, patientId]
                );
            }

            // Update users table (email)
            if (email) {
                // Check if email is already taken by another user
                const [existing] = await connection.execute(
                    'SELECT id FROM users WHERE email = ? AND id != ?',
                    [email, userId]
                );

                if (existing.length > 0) {
                    await connection.rollback();
                    connection.release();
                    return res.status(400).json({
                        success: false,
                        message: 'Email already in use by another user'
                    });
                }

                await connection.execute(
                    'UPDATE users SET email = ? WHERE id = ?',
                    [email, userId]
                );
            }

            // Commit transaction
            await connection.commit();
            connection.release();

            res.json({
                success: true,
                message: 'Patient updated successfully'
            });
        } catch (error) {
            await connection.rollback();
            connection.release();
            throw error;
        }
    } catch (error) {
        console.error('Error updating patient:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to update patient',
            error: error.message
        });
    }
});

// Get all readings for a patient (doctor can access any patient)
router.get('/patients/:id/readings', async (req, res) => {
    try {
        const patientId = parseInt(req.params.id);

        // Verify patient exists
        const [patients] = await pool.execute(
            'SELECT id FROM patients WHERE id = ?',
            [patientId]
        );

        if (patients.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Patient not found'
            });
        }

        // Fetch readings
        const [readings] = await pool.execute(
            'SELECT id, reading_time, blood_sugar, systolic_bp, diastolic_bp FROM readings WHERE patient_id = ? ORDER BY reading_time DESC',
            [patientId]
        );

        res.json({
            success: true,
            data: readings
        });
    } catch (error) {
        console.error('Error fetching readings:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch readings',
            error: error.message
        });
    }
});

// Add reading for a patient (doctor can add readings for any patient)
router.post('/patients/:id/readings', async (req, res) => {
    try {
        const patientId = parseInt(req.params.id);

        // Verify patient exists
        const [patients] = await pool.execute(
            'SELECT id FROM patients WHERE id = ?',
            [patientId]
        );

        if (patients.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Patient not found'
            });
        }

        const { blood_sugar, systolic_bp, diastolic_bp } = req.body;

        // Validation
        if (blood_sugar === undefined && systolic_bp === undefined && diastolic_bp === undefined) {
            return res.status(400).json({
                success: false,
                message: 'At least one reading value (blood_sugar, systolic_bp, or diastolic_bp) is required'
            });
        }

        // Sanitize and validate inputs
        const bloodSugar = blood_sugar !== undefined && blood_sugar !== null && blood_sugar !== '' 
            ? parseFloat(blood_sugar) : null;
        const systolicBp = systolic_bp !== undefined && systolic_bp !== null && systolic_bp !== '' 
            ? parseInt(systolic_bp) : null;
        const diastolicBp = diastolic_bp !== undefined && diastolic_bp !== null && diastolic_bp !== '' 
            ? parseInt(diastolic_bp) : null;

        // Validate ranges
        if (bloodSugar !== null && (bloodSugar < 0 || bloodSugar > 1000)) {
            return res.status(400).json({
                success: false,
                message: 'Blood sugar value must be between 0 and 1000'
            });
        }

        if (systolicBp !== null && (systolicBp < 0 || systolicBp > 300)) {
            return res.status(400).json({
                success: false,
                message: 'Systolic BP value must be between 0 and 300'
            });
        }

        if (diastolicBp !== null && (diastolicBp < 0 || diastolicBp > 200)) {
            return res.status(400).json({
                success: false,
                message: 'Diastolic BP value must be between 0 and 200'
            });
        }

        // Insert reading
        const [result] = await pool.execute(
            'INSERT INTO readings (patient_id, blood_sugar, systolic_bp, diastolic_bp) VALUES (?, ?, ?, ?)',
            [patientId, bloodSugar, systolicBp, diastolicBp]
        );

        // Trigger AI recommendation generation
        try {
            await generateRecommendation(patientId);
        } catch (aiError) {
            console.error('Error generating recommendation:', aiError);
        }

        res.status(201).json({
            success: true,
            message: 'Reading added successfully',
            data: {
                id: result.insertId,
                patient_id: patientId,
                blood_sugar: bloodSugar,
                systolic_bp: systolicBp,
                diastolic_bp: diastolicBp
            }
        });
    } catch (error) {
        console.error('Error adding reading:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to add reading',
            error: error.message
        });
    }
});

// Get recommendations for a patient
router.get('/patients/:id/recommendations', async (req, res) => {
    try {
        const patientId = parseInt(req.params.id);

        // Verify patient exists
        const [patients] = await pool.execute(
            'SELECT id FROM patients WHERE id = ?',
            [patientId]
        );

        if (patients.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Patient not found'
            });
        }

        // Fetch recommendations
        const [recommendations] = await pool.execute(
            'SELECT id, recommendation_text, created_at FROM recommendations WHERE patient_id = ? ORDER BY created_at DESC',
            [patientId]
        );

        res.json({
            success: true,
            data: recommendations
        });
    } catch (error) {
        console.error('Error fetching recommendations:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch recommendations',
            error: error.message
        });
    }
});

module.exports = router;

