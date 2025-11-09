// API Configuration
const API_BASE_URL = 'http://localhost:3000/api';

// Utility function to get JWT token from localStorage
function getToken() {
    return localStorage.getItem('token');
}

// Utility function to decode JWT token
function decodeToken(token) {
    try {
        const base64Url = token.split('.')[1];
        const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
        const jsonPayload = decodeURIComponent(atob(base64).split('').map(function(c) {
            return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
        }).join(''));
        return JSON.parse(jsonPayload);
    } catch (error) {
        console.error('Error decoding token:', error);
        return null;
    }
}

// Get patient ID from token
function getPatientId() {
    const token = getToken();
    if (!token) return null;
    const decoded = decodeToken(token);
    return decoded ? decoded.patientId : null;
}

// Get user role from token
function getUserRole() {
    const token = getToken();
    if (!token) return null;
    const decoded = decodeToken(token);
    return decoded ? decoded.role : null;
}

// API request helper
async function apiRequest(endpoint, options = {}) {
    const token = getToken();
    const headers = {
        'Content-Type': 'application/json',
        ...options.headers
    };

    if (token) {
        headers['Authorization'] = `Bearer ${token}`;
    }

    try {
        const response = await fetch(`${API_BASE_URL}${endpoint}`, {
            ...options,
            headers
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || 'Request failed');
        }

        return data;
    } catch (error) {
        console.error('API Error:', error);
        throw error;
    }
}

// Auth API
const authAPI = {
    register: async (userData) => {
        return apiRequest('/auth/register', {
            method: 'POST',
            body: JSON.stringify(userData)
        });
    },

    registerDoctor: async (userData) => {
        return apiRequest('/auth/register-doctor', {
            method: 'POST',
            body: JSON.stringify(userData)
        });
    },

    login: async (email, password) => {
        return apiRequest('/auth/login', {
            method: 'POST',
            body: JSON.stringify({ email, password })
        });
    }
};

// Data API
const dataAPI = {
    getReadings: async (patientId) => {
        return apiRequest(`/data/patients/${patientId}/readings`);
    },

    getRecommendations: async (patientId) => {
        return apiRequest(`/data/patients/${patientId}/recommendations`);
    }
};

// Doctor API
const doctorAPI = {
    getPatients: async () => {
        return apiRequest('/doctor/patients');
    },

    getPatient: async (patientId) => {
        return apiRequest(`/doctor/patients/${patientId}`);
    },

    createPatient: async (patientData) => {
        return apiRequest('/doctor/patients', {
            method: 'POST',
            body: JSON.stringify(patientData)
        });
    },

    updatePatient: async (patientId, patientData) => {
        return apiRequest(`/doctor/patients/${patientId}`, {
            method: 'PUT',
            body: JSON.stringify(patientData)
        });
    },

    getPatientReadings: async (patientId) => {
        return apiRequest(`/doctor/patients/${patientId}/readings`);
    },

    addPatientReading: async (patientId, readingData) => {
        return apiRequest(`/doctor/patients/${patientId}/readings`, {
            method: 'POST',
            body: JSON.stringify(readingData)
        });
    },

    getPatientRecommendations: async (patientId) => {
        return apiRequest(`/doctor/patients/${patientId}/recommendations`);
    }
};

