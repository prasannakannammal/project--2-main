const express = require('express');
const router = express.Router();
const authMiddleware = require('../authMiddleware');
const pool = require('../db');
const { generateRecommendation } = require('../aiService');

// Get all readings for a patient (patients can only see their own)
router.get('/patients/:id/readings', authMiddleware, async (req, res) => {
    try {
        const patientId = parseInt(req.params.id);
        const authenticatedPatientId = req.patientId;
        const role = req.role;

        // Patients can only access their own data
        if (role === 'patient' && patientId !== authenticatedPatientId) {
            return res.status(403).json({
                success: false,
                message: 'Access denied. You can only access your own data.'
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

// Add new reading (REMOVED for patients - only doctors can add readings)
// This endpoint is now only accessible through doctor routes
router.post('/patients/:id/readings', authMiddleware, async (req, res) => {
    // Patients cannot add readings - only doctors can
    return res.status(403).json({
        success: false,
        message: 'Access denied. Patients cannot add readings. Please contact your doctor.'
    });
});

// Get all recommendations for a patient (patients can only see their own)
router.get('/patients/:id/recommendations', authMiddleware, async (req, res) => {
    try {
        const patientId = parseInt(req.params.id);
        const authenticatedPatientId = req.patientId;
        const role = req.role;

        // Patients can only access their own recommendations
        if (role === 'patient' && patientId !== authenticatedPatientId) {
            return res.status(403).json({
                success: false,
                message: 'Access denied. You can only access your own recommendations.'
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

