const pool = require('./db');

/**
 * AI Recommendation Service
 * Generates recommendations based on patient's historical readings
 */
async function generateRecommendation(patientId) {
    try {
        // Get all historical readings for the patient
        const [readings] = await pool.execute(
            'SELECT blood_sugar, systolic_bp FROM readings WHERE patient_id = ? ORDER BY reading_time DESC',
            [patientId]
        );

        if (readings.length === 0) {
            return null; // No readings available
        }

        // Calculate averages
        const totalReadings = readings.length;
        const avgSugar = readings.reduce((sum, r) => sum + (parseFloat(r.blood_sugar) || 0), 0) / totalReadings;
        const avgSystolic = readings.reduce((sum, r) => sum + (parseInt(r.systolic_bp) || 0), 0) / totalReadings;

        // Generate recommendation based on rules
        let recommendationText = '';

        if (avgSugar > 140) {
            recommendationText = "Recommend 'Low-sugar diet and 30 mins exercise daily.'";
        } else if (avgSystolic > 130) {
            recommendationText = "Recommend 'Reduce salt intake and monitor BP twice daily.'";
        } else {
            recommendationText = "Recommend 'Maintain balanced diet and routine checkups.'";
        }

        // Check if this recommendation is different from the most recent one
        const [latestRec] = await pool.execute(
            'SELECT recommendation_text FROM recommendations WHERE patient_id = ? ORDER BY created_at DESC LIMIT 1',
            [patientId]
        );

        // Only save if different from the latest recommendation
        if (latestRec.length === 0 || latestRec[0].recommendation_text !== recommendationText) {
            await pool.execute(
                'INSERT INTO recommendations (patient_id, recommendation_text) VALUES (?, ?)',
                [patientId, recommendationText]
            );
            return recommendationText;
        }

        return recommendationText; // Return even if not saved (already exists)
    } catch (error) {
        console.error('Error generating recommendation:', error);
        throw error;
    }
}

module.exports = {
    generateRecommendation
};

