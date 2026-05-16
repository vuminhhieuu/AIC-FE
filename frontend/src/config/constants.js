/**
 * Application Constants
 */

// Mock API
export const MOCK_API_DELAY = 500; // ms

// UI Defaults
export const UI_DEFAULTS = {
    TOP_K: '300',
    ITEMS_PER_ROW: 5,
    DEBOUNCE_DELAY: 500,
};

// Keyboard Shortcuts
export const SHORTCUTS = {
    TOGGLE_SIDEBAR: 'Ctrl+M',
    SEARCH: 'Ctrl+Enter',
    EXECUTE_STAGE: 'Ctrl+Shift+Enter',
    RERANK: 'Ctrl+R',
    FIND_BY_ID: 'Ctrl+I',
  
    SEND_MESSAGE: 'Enter',
    BACK_TO_RESULTS: 'Backspace',
    TOGGLE_ADVANCE: 'A',
    FOCUS_CURRENT: 'Alt+C',
    FOCUS_NEXT: 'Alt+N',
    FOCUS_FRAME_ID: 'Alt+F',
    FOCUS_VIDEO_ID: 'Alt+V',
    
    // Shortcuts for switching search tabs
    SWITCH_TAB_TEXT: 'Alt+T',
    SWITCH_TAB_ASR: 'Alt+S',
    SWITCH_TAB_OCR: 'Alt+O',
    SWITCH_TAB_IMAGE: 'Alt+I',
    SWITCH_TAB_DESCRIPTION: 'Alt+D',
    
    // Card Actions
    CARD_RERANK: 'R',
    CARD_PLAY: 'P',
    CARD_NEARBY: 'N',
    CARD_SUBMIT: 'S',
    SUBMIT_ALL: 'Ctrl+Shift+S',
    TOGGLE_SUBMISSION_SIDEBAR: 'Ctrl+J',
};

// Local Storage Keys
export const STORAGE_KEYS = {
    SEARCH_HISTORY: 'search_history',
    SEARCH_HISTORY_MAX_SIZE: 10,
};

export const MODEL_MAPPING = {
    'clip': {
        name: 'CLIP',
        description: 'CLIP Model (Text-Image)',
        weight: 1.0
    },
    'beit3': {
        name: 'BEiT3',
        description: 'BEiT3 Model (Vision)',
        weight: 1.0
    },
    'siglip': {
        name: 'SigLIP',
        description: 'SigLIP Model (Vision)',
        weight: 1.0
    },
    'pecore': {
        name: 'PE-Core',
        description: 'PE-Core Model (Vision)',
        weight: 1.0
    }
};

// Helper function to generate model weights from selected models
export const generateModelWeights = (selectedModels) => {
    const weights = {
        "clip": 0.0,
        "beit3": 0.0,
        "siglip": 0.0,
        "pecore": 0.0
    };
    
    if (selectedModels.length === 0) {
        // Default to all models with equal weights
        weights.clip = 0.25;
        weights.beit3 = 0.25;
        weights.siglip = 0.25;
        weights.pecore = 0.25;
    } else {
        // Set weight for selected models
        const weightPerModel = 1.0 / selectedModels.length;
        selectedModels.forEach(model => {
            if (weights.hasOwnProperty(model)) {
                weights[model] = weightPerModel;
            }
        });
    }
    
    return weights;
};

// Sketch Tool Configuration
export const SKETCH_CONFIG = {
    OBJECT_CATEGORIES: {
        "People": [
            { id: 'person', display: '👤', label: 'Person' },
            { id: 'business_person', display: '👨‍💼', label: 'Business Person' },
            { id: 'woman', display: '👩', label: 'Woman' },
            { id: 'face_smiling', display: '😊', label: 'Smiling Face' },
            { id: 'runner', display: '🏃‍♂️', label: 'Runner' },
            { id: 'police_officer', display: '👮‍♂️', label: 'Police Officer' },
        ],
        "Transport": [
            { id: 'car', display: '🚗', label: 'Car' },
            { id: 'bus', display: '🚌', label: 'Bus' },
            { id: 'bicycle', display: '🚲', label: 'Bicycle' },
            { id: 'airplane', display: '✈️', label: 'Airplane' },
            { id: 'train', display: '🚂', label: 'Train' },
            { id: 'boat', display: '⛵', label: 'Boat' },
        ],
        "Animals": [
            { id: 'dog', display: '🐶', label: 'Dog' },
            { id: 'cat', display: '🐱', label: 'Cat' },
            { id: 'horse', display: '🐎', label: 'Horse' },
            { id: 'lion', display: '🦁', label: 'Lion' },
            { id: 'elephant', display: '🐘', label: 'Elephant' },
            { id: 'giraffe', display: '🦒', label: 'Giraffe' },
        ],
        "Nature": [
            { id: 'tree', display: '🌳', label: 'Tree' },
            { id: 'flower', display: '🌺', label: 'Flower' },
            { id: 'sun', display: '🌞', label: 'Sun' },
            { id: 'star', display: '⭐', label: 'Star' },
            { id: 'moon', display: '🌙', label: 'Moon' },
            { id: 'cloud', display: '☁️', label: 'Cloud' },
        ],
        "Buildings": [
            { id: 'house', display: '🏠', label: 'House' },
            { id: 'office_building', display: '🏢', label: 'Office Building' },
            { id: 'school', display: '🏫', label: 'School' },
            { id: 'church', display: '⛪', label: 'Church' },
            { id: 'factory', display: '🏭', label: 'Factory' },
            { id: 'stadium', display: '🏟️', label: 'Stadium' },
        ],
        "Objects": [
            { id: 'mobile_phone', display: '📱', label: 'Mobile Phone' },
            { id: 'laptop', display: '💻', label: 'Laptop' },
            { id: 'tv', display: '📺', label: 'Television' },
            { id: 'game_controller', display: '🎮', label: 'Game Controller' },
            { id: 'books', display: '📚', label: 'Books' },
            { id: 'soccer_ball', display: '⚽', label: 'Soccer Ball' },
        ]
    },
    COLOR_PALETTE: [
        { id: 'BLACK', name: 'Black', hex: '#000000' },
        { id: 'BLUE', name: 'Blue', hex: '#0000FF' },
        { id: 'BROWN', name: 'Brown', hex: '#8B4513' },
        { id: 'GREEN', name: 'Green', hex: '#008000' },
        { id: 'GREY', name: 'Grey', hex: '#808080' },
        { id: 'ORANGE', name: 'Orange', hex: '#FFA500' },
        { id: 'PINK', name: 'Pink', hex: '#FFC0CB' },
        { id: 'PURPLE', name: 'Purple', hex: '#800080' },
        { id: 'RED', name: 'Red', hex: '#FF0000' },
        { id: 'WHITE', name: 'White', hex: '#FFFFFF' },
        { id: 'YELLOW', name: 'Yellow', hex: '#FFFF00' }
    ],
    DEFAULT_OBJECT_SIZE: {
        width: 40,
        height: 40,
    },
    CANVAS_HEIGHT_CLASS: 'h-32', // TailwindCSS class for canvas height
};


// Error and Warning Messages
export const MESSAGES = {
    // Warnings
    EMPTY_QUERY: "Please enter a query to search.",
    EMPTY_ID_SEARCH: "Please enter a Frame ID or Video ID.",
    NO_RERANK_SELECTION: "Please select frames to rerank.",

    // API Errors
    SEARCH_FAILED: "Search failed. Please try again.",
    SUBMIT_FAILED: "Submission failed. Please try again.",

    // Success
    SUBMIT_SUCCESS: (id, videoId) => `Successfully submitted ${videoId}:${id}`,

    // Info
    SUBMITTING: (id, videoId) => `Submitting result for ${videoId}:${id}...`,
    SUBMITTING_ALL: (count) => `Submitting ${count} items...`,
    SUBMIT_ALL_SUCCESS: (count) => `Successfully submitted ${count} items.`,
    SUBMIT_ALL_FAILED: "Failed to submit the list. Please try again.",
};

// UI Text
export const UI_TEXT = {
    // General
    SEARCH: "Search",
    FIND: "Find",
    RERANK: "Rerank",
    SUBMIT: "Submit",
    BACK_TO_PREVIOUS: "Back to previous results",
    UNKNOWN_ERROR: "Unknown error",
    SUBMIT_ALL: "Submit All",

    // Header
    HEADER_TITLE: "chmod+x",
    ID_SEARCH_PLACEHOLDER: "Search by Frame ID or Video ID",

    // Sidebar
    SIDEBAR_HISTORY: "Search History",
    SIDEBAR_QUERY_INPUTS: "Query Inputs",
    SIDEBAR_QUERY_PLACEHOLDER: "Enter your query...",
    SIDEBAR_ADVANCED_SKETCH: "Advanced Sketch Search",
    SIDEBAR_SETTINGS: "Settings",
    SIDEBAR_TOP_K_LABEL: "Top K results",
    SIDEBAR_TOP_K_PLACEHOLDER: "e.g., 50",
    SIDEBAR_VIDEO_SEARCH: "Video Search",
    SIDEBAR_SEARCH_MODEL: "Search Model",
    SIDEBAR_SELECT_MODEL_PLACEHOLDER: "Select a model",
    SIDEBAR_MODEL_A: "CLIP",
    SIDEBAR_MODEL_B: "BEiT3",
    SIDEBAR_MODEL_C: "SigLIP",
    SIDEBAR_MODEL_D: "PE-Core",
    SIDEBAR_SKETCH_SEARCH: "Sketch Search",
    SIDEBAR_TEXT_TAB: "Text",
    SIDEBAR_ASR_TAB: "ASR",
    SIDEBAR_OCR_TAB: "OCR",
    SIDEBAR_DESCRIPTION_TAB: "Description",
    SIDEBAR_IMAGE_TAB: "Image",
    SIDEBAR_CURRENT_FRAME_SEARCH: "Current Frame Search",
    SIDEBAR_NEXT_FRAME_SEARCH: "Next Frame Search",
    SIDEBAR_DESCRIBE_SCENE: "Describe the scene...",
    SIDEBAR_IMAGE_UPLOAD_PROMPT: "Click or drop image here",

    // Search Results
    RESULTS_FOUND: (count) => `Found ${count} results`,
    SEARCHING: "Searching for results...",
    NO_RESULTS: "No results found. Try a different query.",
    ITEMS_PER_ROW: "Items per row:",

    // Dialogs
    FRAME_DETAIL_TITLE: "Frame Detail: ",
    FRAME_DETAIL_ID: "Frame ID: ",
    FRAME_DETAIL_TIMESTAMP: " | Timestamp: ",
    FRAME_DETAIL_SCORE: " | Score: ",
    VIDEO_PLAYING_TITLE: "Playing Video: ",
    VIDEO_PLAYING_AT: " at ",
    VIDEO_PLAYER_PLACEHOLDER: "Video Player Placeholder",

    
};

// API Configurations
export const API_CONFIG = {
    SPEECH_RECOGNITION_LANG: 'en-US',
}; 