/**
 * API Configuration
 * All API endpoints are centralized here for easy management
 */

// Base URLs for different environments
export const API_BASE_URL = {
    development: 'http://localhost:8000',  // Local development
    production: 'https://api.example.com', // Production URL (replace with actual URL)
    mock: ''                              // Empty for mock data
};

// Search Endpoints
export const SEARCH_ENDPOINTS = {
    // Basic search
    BY_ID: '/search/by-id',
    
    // Text-based search
    TEXT: '/search/text',         // Supports current + next
    ASR: '/search/asr',          // Supports current + next
    OCR: '/search/ocr',          // Supports current + next
    DESCRIPTION: '/search/description', // Text2Text search
    
    // Visual search
    IMAGE: '/search/image',       // Supports current + next
    SKETCH: '/search/sketch',     // Supports current + next
};

// Result Interaction Endpoints
export const RESULT_ENDPOINTS = {
    RERANK: '/search/rerank',
    SUBMIT: '/submit',
    VIDEO_PREVIEW: '/results/video',
};

// API Timeouts (in milliseconds)
export const API_TIMEOUTS = {
    DEFAULT: 30000,    // 30 seconds
    UPLOAD: 60000,     // 60 seconds for image uploads
    SEARCH: 45000,     // 45 seconds for search operations
    DOWNLOAD: 60000,   // 60 seconds for video preview
};

// Response status codes
export const API_STATUS = {
    SUCCESS: 200,
    CREATED: 201,
    BAD_REQUEST: 400,
    UNAUTHORIZED: 401,
    NOT_FOUND: 404,
    SERVER_ERROR: 500,
};

// Default request configs
export const DEFAULT_CONFIG = {
    headers: {
        'Content-Type': 'application/json',
    },
};

// Special request configs
export const UPLOAD_CONFIG = {
    headers: {
        'Content-Type': 'multipart/form-data',
    },
};

// Error messages
export const API_ERRORS = {
    NETWORK: 'Network error occurred. Please check your connection.',
    TIMEOUT: 'Request timed out. Please try again.',
    SERVER: 'Server error occurred. Please try again later.',
    NOT_FOUND: 'Resource not found.',
    UNAUTHORIZED: 'Unauthorized access.',
}; 