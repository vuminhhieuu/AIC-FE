import apiService, { dresService } from './apiService';
import { MOCK_API_DELAY } from '@/config/constants';
import { SEARCH_ENDPOINTS, RESULT_ENDPOINTS } from '@/config/api.config';
import { MODEL_MAPPING, generateModelWeights } from '@/config/constants';
import { DRES_CREDENTIALS } from '@/config/dres.config';

/**
 * Mocks a network request with a specified delay.
 * @param {*} data The data to be returned in the response.
 * @param {number} delay The delay in milliseconds.
 * @returns {Promise<{data: *}>} A promise that resolves with a mock response object.
 */
const mockRequest = (data, delay = MOCK_API_DELAY) => {
    return new Promise(resolve => {
        setTimeout(() => {
            // ALWAYS wrap the result in a `data` property to mimic Axios response
            resolve({ data });
        }, delay);
    });
};

// Real frame data from L21_V001.csv for mock testing
const L21_V001_FRAMES = [
    { frame_id: 1, timestamp: 0.0, fps: 30.0, frame_idx: 0 },
    { frame_id: 2, timestamp: 3.0, fps: 30.0, frame_idx: 90 },
    { frame_id: 3, timestamp: 8.7, fps: 30.0, frame_idx: 261 },
    { frame_id: 4, timestamp: 11.7333, fps: 30.0, frame_idx: 351 },
    { frame_id: 5, timestamp: 13.7, fps: 30.0, frame_idx: 411 },
    { frame_id: 6, timestamp: 17.7, fps: 30.0, frame_idx: 531 },
    { frame_id: 7, timestamp: 23.7, fps: 30.0, frame_idx: 711 },
    { frame_id: 8, timestamp: 28.6, fps: 30.0, frame_idx: 858 },
    { frame_id: 9, timestamp: 30.7, fps: 30.0, frame_idx: 921 },
    { frame_id: 10, timestamp: 37.7, fps: 30.0, frame_idx: 1131 },
    { frame_id: 11, timestamp: 42.7, fps: 30.0, frame_idx: 1281 },
    { frame_id: 12, timestamp: 45.7, fps: 30.0, frame_idx: 1371 },
    { frame_id: 13, timestamp: 51.7, fps: 30.0, frame_idx: 1551 },
    { frame_id: 14, timestamp: 58.7, fps: 30.0, frame_idx: 1761 },
    { frame_id: 15, timestamp: 62.9, fps: 30.0, frame_idx: 1887 },
    { frame_id: 16, timestamp: 67.8667, fps: 30.0, frame_idx: 2036 },
    { frame_id: 17, timestamp: 71.0333, fps: 30.0, frame_idx: 2130 },
    { frame_id: 18, timestamp: 73.9, fps: 30.0, frame_idx: 2217 },
    { frame_id: 19, timestamp: 76.2667, fps: 30.0, frame_idx: 2288 },
    { frame_id: 20, timestamp: 79.1667, fps: 30.0, frame_idx: 2375 },
    { frame_id: 21, timestamp: 80.4, fps: 30.0, frame_idx: 2412 },
    { frame_id: 22, timestamp: 85.8333, fps: 30.0, frame_idx: 2574 },
    { frame_id: 23, timestamp: 90.6667, fps: 30.0, frame_idx: 2720 },
    { frame_id: 24, timestamp: 92.2333, fps: 30.0, frame_idx: 2766 },
    { frame_id: 25, timestamp: 95.2333, fps: 30.0, frame_idx: 2856 },
    { frame_id: 26, timestamp: 98.6333, fps: 30.0, frame_idx: 2958 },
    { frame_id: 27, timestamp: 105.033, fps: 30.0, frame_idx: 3150 },
    { frame_id: 28, timestamp: 108.1, fps: 30.0, frame_idx: 3243 },
    { frame_id: 29, timestamp: 111.6, fps: 30.0, frame_idx: 3348 },
    { frame_id: 30, timestamp: 116.9, fps: 30.0, frame_idx: 3507 },
    { frame_id: 31, timestamp: 119.467, fps: 30.0, frame_idx: 3584 },
    { frame_id: 32, timestamp: 119.967, fps: 30.0, frame_idx: 3599 },
    { frame_id: 33, timestamp: 124.6, fps: 30.0, frame_idx: 3738 },
    { frame_id: 34, timestamp: 126.067, fps: 30.0, frame_idx: 3782 },
    { frame_id: 35, timestamp: 131.067, fps: 30.0, frame_idx: 3932 },
    { frame_id: 36, timestamp: 134.567, fps: 30.0, frame_idx: 4037 },
    { frame_id: 37, timestamp: 138.567, fps: 30.0, frame_idx: 4157 },
    { frame_id: 38, timestamp: 139.467, fps: 30.0, frame_idx: 4184 },
    { frame_id: 39, timestamp: 143.6, fps: 30.0, frame_idx: 4308 },
    { frame_id: 40, timestamp: 147.633, fps: 30.0, frame_idx: 4428 },
    { frame_id: 41, timestamp: 151.7, fps: 30.0, frame_idx: 4551 },
    { frame_id: 42, timestamp: 156.233, fps: 30.0, frame_idx: 4686 },
    { frame_id: 43, timestamp: 161.167, fps: 30.0, frame_idx: 4835 },
    { frame_id: 44, timestamp: 164.4, fps: 30.0, frame_idx: 4932 },
    { frame_id: 45, timestamp: 166.6, fps: 30.0, frame_idx: 4998 },
    { frame_id: 46, timestamp: 169.433, fps: 30.0, frame_idx: 5082 },
    { frame_id: 47, timestamp: 172.033, fps: 30.0, frame_idx: 5160 },
    { frame_id: 48, timestamp: 179.033, fps: 30.0, frame_idx: 5370 },
    { frame_id: 49, timestamp: 185.033, fps: 30.0, frame_idx: 5550 },
    { frame_id: 50, timestamp: 192.033, fps: 30.0, frame_idx: 5760 },
    { frame_id: 51, timestamp: 196.3, fps: 30.0, frame_idx: 5889 },
    { frame_id: 52, timestamp: 203.3, fps: 30.0, frame_idx: 6099 },
    { frame_id: 53, timestamp: 209.3, fps: 30.0, frame_idx: 6279 },
    { frame_id: 54, timestamp: 212.867, fps: 30.0, frame_idx: 6386 },
    { frame_id: 55, timestamp: 217.8, fps: 30.0, frame_idx: 6534 },
    { frame_id: 56, timestamp: 222.467, fps: 30.0, frame_idx: 6674 },
    { frame_id: 57, timestamp: 227.4, fps: 30.0, frame_idx: 6822 },
    { frame_id: 58, timestamp: 231.1, fps: 30.0, frame_idx: 6933 },
    { frame_id: 59, timestamp: 235.833, fps: 30.0, frame_idx: 7074 },
    { frame_id: 60, timestamp: 240.067, fps: 30.0, frame_idx: 7202 },
    { frame_id: 61, timestamp: 247.067, fps: 30.0, frame_idx: 7412 },
    { frame_id: 62, timestamp: 254.067, fps: 30.0, frame_idx: 7622 },
    { frame_id: 63, timestamp: 260.4, fps: 30.0, frame_idx: 7811 },
    { frame_id: 64, timestamp: 264.1, fps: 30.0, frame_idx: 7923 },
    { frame_id: 65, timestamp: 269.1, fps: 30.0, frame_idx: 8073 },
    { frame_id: 66, timestamp: 275.6, fps: 30.0, frame_idx: 8268 },
    { frame_id: 67, timestamp: 278.633, fps: 30.0, frame_idx: 8358 },
    { frame_id: 68, timestamp: 281.867, fps: 30.0, frame_idx: 8456 },
    { frame_id: 69, timestamp: 287.4, fps: 30.0, frame_idx: 8622 },
    { frame_id: 70, timestamp: 291.0, fps: 30.0, frame_idx: 8730 },
    { frame_id: 71, timestamp: 294.0, fps: 30.0, frame_idx: 8820 },
    { frame_id: 72, timestamp: 299.1, fps: 30.0, frame_idx: 8973 },
    { frame_id: 73, timestamp: 305.167, fps: 30.0, frame_idx: 9155 },
    { frame_id: 74, timestamp: 311.7, fps: 30.0, frame_idx: 9351 },
    { frame_id: 75, timestamp: 316.6, fps: 30.0, frame_idx: 9498 },
    { frame_id: 76, timestamp: 323.6, fps: 30.0, frame_idx: 9708 },
    { frame_id: 77, timestamp: 328.467, fps: 30.0, frame_idx: 9854 },
    { frame_id: 78, timestamp: 332.9, fps: 30.0, frame_idx: 9987 },
    { frame_id: 79, timestamp: 337.9, fps: 30.0, frame_idx: 10137 },
    { frame_id: 80, timestamp: 340.833, fps: 30.0, frame_idx: 10224 },
    { frame_id: 81, timestamp: 343.833, fps: 30.0, frame_idx: 10314 },
    { frame_id: 82, timestamp: 345.167, fps: 30.0, frame_idx: 10355 },
    { frame_id: 83, timestamp: 347.9, fps: 30.0, frame_idx: 10437 },
    { frame_id: 84, timestamp: 350.067, fps: 30.0, frame_idx: 10502 },
    { frame_id: 85, timestamp: 355.1, fps: 30.0, frame_idx: 10653 },
    { frame_id: 86, timestamp: 356.633, fps: 30.0, frame_idx: 10698 },
    { frame_id: 87, timestamp: 362.267, fps: 30.0, frame_idx: 10868 },
    { frame_id: 88, timestamp: 363.633, fps: 30.0, frame_idx: 10908 },
    { frame_id: 89, timestamp: 366.667, fps: 30.0, frame_idx: 11000 },
    { frame_id: 90, timestamp: 373.167, fps: 30.0, frame_idx: 11195 },
    { frame_id: 91, timestamp: 380.0, fps: 30.0, frame_idx: 11400 },
    { frame_id: 92, timestamp: 383.367, fps: 30.0, frame_idx: 11501 },
    { frame_id: 93, timestamp: 389.7, fps: 30.0, frame_idx: 11691 },
    { frame_id: 94, timestamp: 392.7, fps: 30.0, frame_idx: 11781 },
    { frame_id: 95, timestamp: 398.833, fps: 30.0, frame_idx: 11964 },
    { frame_id: 96, timestamp: 405.7, fps: 30.0, frame_idx: 12171 },
    { frame_id: 97, timestamp: 409.267, fps: 30.0, frame_idx: 12278 },
    { frame_id: 98, timestamp: 411.167, fps: 30.0, frame_idx: 12335 },
    { frame_id: 99, timestamp: 413.0, fps: 30.0, frame_idx: 12390 }

];

const formatTimestampLabel = (seconds) => {
    if (!Number.isFinite(seconds)) {
        return '0.0s';
    }

    const wholeSeconds = Math.floor(seconds);
    const decimal = Math.floor((seconds - wholeSeconds) * 10);
    return `${wholeSeconds}.${decimal}s`;
};

const coerceNumber = (value) => {
    if (value === null || value === undefined) {
        return null;
    }
    if (typeof value === 'number' && Number.isFinite(value)) {
        return value;
    }
    const parsed = parseFloat(value);
    return Number.isFinite(parsed) ? parsed : null;
};

const normalizeBackendResult = (result = {}) => {
    const id = result.frame_id ?? result.id ?? result.keyframe_id ?? '';
    const videoId = result.video_id ?? result.videoId ?? '';
    const prefix = videoId ? videoId.split('_')[0] : '';

    const timestampSeconds = coerceNumber(result.timestamp ?? result.pts_time ?? result.metadata?.pts_time ?? result.metadata?.timestamp);
    const fps = coerceNumber(result.fps ?? result.metadata?.fps);
    const scoreValue = coerceNumber(result.score);
    const thumbnail = result.thumbnail || result.frame_path || result.imageUrl || (prefix && id ? `/images/${videoId}/${id}.jpg` : null);

    const metadata = {
        ...(result.metadata || {}),
        timestamp: timestampSeconds ?? undefined,
        fps: fps ?? undefined,
        frame_path: result.frame_path ?? result.metadata?.frame_path
    };

    return {
        id,
        videoId,
        timestamp: formatTimestampLabel(timestampSeconds ?? 0),
        timestampSeconds: timestampSeconds ?? null,
        fps: fps ?? null,
        score: Number.isFinite(scoreValue) ? scoreValue.toFixed(2) : '0.00',
        thumbnail,
        imageUrl: thumbnail,
        asr_text: result.asr_text ?? null,
        ocr_text: result.ocr_text ?? null,
        metadata
    };
};

const convertBackendResponse = (backendResponse) => {
    if (!backendResponse) {
        return { results: [], count: 0 };
    }

    const rawResults = Array.isArray(backendResponse)
        ? backendResponse
        : backendResponse.results ?? [];

    const results = rawResults.map(normalizeBackendResult);

    const count = backendResponse.total_found
        ?? backendResponse.count
        ?? backendResponse.total
        ?? results.length;

    return {
        results,
        count
    };
};

const prepareFramesForPayload = (frames = []) => {
    return frames.map(frame => {
        const timestampSeconds = coerceNumber(
            frame.timestampSeconds
            ?? frame.timestamp
            ?? frame.metadata?.timestamp
            ?? frame.metadata?.pts_time
        ) ?? 0;

        const scoreValue = coerceNumber(frame.score) ?? coerceNumber(frame.metadata?.score);

        return {
            frame_id: frame.frame_id ?? frame.id,
            video_id: frame.video_id ?? frame.videoId,
            timestamp: timestampSeconds,
            // fps: coerceNumber(frame.fps ?? frame.metadata?.fps),
            score: scoreValue ?? 0,
            frame_path: frame.frame_path ?? frame.thumbnail ?? frame.imageUrl ?? frame.metadata?.frame_path ?? null,
            asr_text: frame.asr_text ?? null,
            ocr_text: frame.ocr_text ?? null,
            description_text: frame.description_text ?? null,
            metadata: frame.metadata ?? {}
        };
    });
};

const generateMockResults = (query, count) => {
    if (!query || query.trim() === '') return [];
    // Use real frame data from L21_V001 for mock testing
    const availableFrames = L21_V001_FRAMES.slice(0, Math.min(count, L21_V001_FRAMES.length));
    
    return availableFrames.map((frame, index) => {
        // Generate a realistic score based on relevance to query
        const baseScore = 0.95;
        const relevanceBonus = query.toLowerCase().includes('car') ? 0.1 : 0;
        const score = Math.max(0.1, baseScore - (index * 0.02) + relevanceBonus);
        
        // Format frame ID with leading zeros (001, 002, etc.)
        const formattedFrameId = frame.frame_id.toString().padStart(3, '0');

        return {
            id: formattedFrameId, // Use formatted frame ID (001, 002, etc.)
            score: score.toFixed(2),
            videoId: 'L21_V001', // Use real video ID
            timestamp: formatTimestampLabel(frame.timestamp),
            timestampSeconds: frame.timestamp,
            fps: frame.fps,
            thumbnail: `/images/Keyframes_L21/keyframes/L21_V001/${formattedFrameId}.jpg`,
            imageUrl: `/images/Keyframes_L21/keyframes/L21_V001/${formattedFrameId}.jpg`,
            asr_text: `Frame ${formattedFrameId} at ${formatTimestampLabel(frame.timestamp)}`, // Mock ASR text
            ocr_text: `Frame ${formattedFrameId}`, // Mock OCR text
            metadata: {
                fps: frame.fps,
                frame_idx: frame.frame_idx,
                pts_time: frame.timestamp,
                timestamp: frame.timestamp
            }
        };
    });
};

const searchApi = {
    // searchByText: async ({ queries = [], topK = 10, selectedModels = ['model_a'] }) => {
    //     // --- START: MOCK LOGIC ---
    //     console.log(`[MOCK] Calling ${SEARCH_ENDPOINTS.TEXT} with:`, { queries, topK, selectedModels });
    //     const primaryQuery = queries.find(q => q && q.original && q.original.trim() !== '')?.original || '';
    //     const results = generateMockResults(primaryQuery, Number(topK));
    //     console.log(`[MOCK] Generated ${results.length} results for query: "${primaryQuery}"`);
    //     console.log(`[MOCK] First result:`, results[0]);
    //     return mockRequest({ results, count: results.length });
    //     // --- END: MOCK LOGIC ---
    // },
    /**
     * Searches based on one or more text queries.
     */
    searchByText: async ({ queries = [], topK = 10, selectedModels = ['clip', 'beit3', 'siglip', 'pecore'] }) => {
        try {
            // Convert frontend format to backend format - support multiple queries
            const activeQueries = queries.filter(q => q && (q.translated || q.original) && (q.translated?.trim() !== '' || q.original?.trim() !== ''));
            
            // Generate model weights from selected models
            const modelWeights = generateModelWeights(selectedModels);
            
            // Send multiple queries as array
            const queryTexts = activeQueries.map(q => (q.translated && q.translated.trim() !== '' ? q.translated : q.original));
            
            const requestData = {
                query_text: queryTexts,
                top_k: parseInt(topK),
                model_weights: modelWeights
            };
            
            const response = await apiService.post(SEARCH_ENDPOINTS.TEXT, requestData);
            // Backend returns data directly, not wrapped in data field
            return { data: convertBackendResponse(response.data) };
        } catch (error) {
            console.error(`Error in searchByText:`, error);
            throw error;
        }
    },

    /**
     * Searches based on ASR queries.
     */
    searchByAsr: async ({ queries = [], topK = 10, selectedModels = ['clip', 'beit3', 'siglip', 'pecore'] }) => {
        try {
            const activeQueries = queries.filter(q => q && q.original && q.original.trim() !== '')
            const queryTexts = activeQueries.map(q => q.original);
            const params = new URLSearchParams({
                query_text: JSON.stringify(queryTexts), // Stringify the array for the URL
                top_k: parseInt(topK)
            });
            const response = await apiService.get(`${SEARCH_ENDPOINTS.ASR}?${params.toString()}`, {}); 
            return { data: convertBackendResponse(response.data) };
        } catch (error) {
            console.error(`Error in searchByAsr:`, error);
            throw error;
        }
    },

    /**
     * Searches based on OCR queries.
     */
    searchByOcr: async ({ queries = [], topK = 10, selectedModels = ['clip', 'beit3', 'siglip', 'pecore'] }) => {
        try {
            const activeQueries = queries.filter(q => q && q.original && q.original.trim() !== '');
            
            // Send multiple queries as array
            const queryTexts = activeQueries.map(q => q.original);
            
            const params = new URLSearchParams({
                query_text: JSON.stringify(queryTexts), // Stringify the array for the URL
                top_k: parseInt(topK)
            });
            
            const response = await apiService.get(`${SEARCH_ENDPOINTS.OCR}?${params.toString()}`, {});
            return { data: convertBackendResponse(response.data) };
        } catch (error) {
            console.error(`Error in searchByOcr:`, error);
            throw error;
        }
    },

    /**
     * Searches based on description queries (text2text).
     */
    searchByDescription: async ({ queries = [], topK = 10, selectedModels = ['clip', 'beit3', 'siglip', 'pecore'] }) => {
        try {
            const activeQueries = queries.filter(q => q && q.original && q.original.trim() !== '');
            
            // For description search, we only use the first query as it's a single text input
            const queryTexts = activeQueries.map(q => q.original);
            
            // Use URLSearchParams for GET request with query parameters
            const params = new URLSearchParams({
                query_text: JSON.stringify(queryTexts), // Stringify the array for the URL
                top_k: parseInt(topK)
            });
            
            const response = await apiService.get(`${SEARCH_ENDPOINTS.DESCRIPTION}?${params.toString()}`);
            return { data: convertBackendResponse(response.data) };
        } catch (error) {
            console.error(`Error in searchByDescription:`, error);
            throw error;
        }
    },

    /**
     * Searches based on image upload.
     */
    searchByImage: async ({ imageFile, topK = 10, selectedModels = ['clip', 'beit3', 'siglip', 'pecore'] }) => {
        try {
            // Generate model weights from selected models
            const modelWeights = generateModelWeights(selectedModels);
            
            // Create FormData for multipart upload
            const formData = new FormData();
            formData.append('query_image', imageFile);
            formData.append('top_k', topK.toString());
            formData.append('model_weights', JSON.stringify(modelWeights));
            
            const response = await apiService.post(SEARCH_ENDPOINTS.IMAGE, formData, {
                headers: {
                    'Content-Type': 'multipart/form-data',
                },
            });
            
            return { data: convertBackendResponse(response.data) };
        } catch (error) {
            console.error(`Error in searchByImage:`, error);
            throw error;
        }
    },

    /**
     * Searches based on sketch data.
     */
    searchBySketch: async (sketchData) => {
        try {
            const response = await apiService.post(SEARCH_ENDPOINTS.SKETCH, sketchData);
            return { data: convertBackendResponse(response.data) };
        } catch (error) {
            console.error(`Error in searchBySketch:`, error);
            throw error;
        }
    },
    
    /**
     * Searches for a specific frame by its ID and/or video ID.
     */
    searchById: async (frameId, videoId) => {
        try {
            const params = new URLSearchParams();
            
            if (frameId) params.append('frame_id', frameId);
            if (videoId) params.append('video_id', videoId);
            
            const response = await apiService.get(`${SEARCH_ENDPOINTS.BY_ID}?${params.toString()}`);
            return { data: convertBackendResponse(response.data) };
        } catch (error) {
            console.error(`Error in searchById:`, error);
            throw error;
        }
    },
    
    // Nearby frames functionality is now handled entirely in the frontend

    /**
     * Reranks a selection of frames using the provided query text.
     */
    rerank: async ({ queryText, frames = [], modelWeights, topK }) => {
        try {
            // Only take top K frames for reranking to reduce payload size
            const framesToRerank = topK ? frames.slice(0, topK) : frames;
            
            const payload = {
                query_text: queryText,
                search_results: prepareFramesForPayload(framesToRerank), // ✅ Only send top K frames
            };

            // Note: modelWeights is not used in JinaRerankRequest schema
            // if (modelWeights) {
            //     payload.model_weights = modelWeights;
            // }

            console.log(`🔧 [DEBUG] Rerank payload: ${framesToRerank.length}/${frames.length} frames`, payload);

            const response = await apiService.post(RESULT_ENDPOINTS.RERANK, payload);
            return { data: convertBackendResponse(response.data) };
        } catch (error) {
            console.error(`❌ [ERROR] Error in rerank:`, error);
            throw error;
        }
    },

    /**
     * Submits a result to the competition API.
     */
    submitResult: async (frameId, videoId) => {
        try {
            const response = await apiService.post(RESULT_ENDPOINTS.SUBMIT, { 
                frame_id: frameId, 
                video_id: videoId 
            });
            return { data: response.data };
        } catch (error) {
            console.error(`Error in submitResult:`, error);
            throw error;
        }
    },

    /**
     * Submits all results to the competition API with different query types.
     */
    submitAllResults: async ({ submittedItems, queryType, filename = null }) => {
        try {
            let submissionData = [];
            
            // Format data based on query type
            switch (queryType) {
                case 'Textual-KIS':
                    // Format: [{videoId, frameId}]
                    submissionData = submittedItems.map(item => ({
                        videoId: item.videoId,
                        frameId: item.id
                    }));
                    break;
                    
                case 'VQA':
                    // Format: [{videoId, frameId, answer}]
                    submissionData = submittedItems.map(item => ({
                        videoId: item.videoId,
                        frameId: item.id,
                        answer: item.answer || ''
                    }));
                    break;
                    
                case 'Temporal-alignment':
                    // Group by videoId and format: [{videoId, frameId1, frameId2, ...}]
                    const groupedByVideo = submittedItems.reduce((acc, item) => {
                        if (!acc[item.videoId]) {
                            acc[item.videoId] = [];
                        }
                        acc[item.videoId].push(item.id);
                        return acc;
                    }, {});
                    
                    submissionData = Object.entries(groupedByVideo).map(([videoId, frameIds]) => {
                        const data = { videoId };
                        frameIds.forEach((frameId, index) => {
                            data[`frameId${index + 1}`] = frameId;
                        });
                        return data;
                    });
                    break;
                    
                default:
                    throw new Error(`Unsupported query type: ${queryType}`);
            }
            
            // Map frontend query types to backend query types
            const queryTypeMapping = {
                'Textual-KIS': 'textual_kis',
                'VQA': 'qa',
                'Temporal-alignment': 'trake'
            };
            
            const backendQueryType = queryTypeMapping[queryType];
            if (!backendQueryType) {
                throw new Error(`Invalid query type: ${queryType}`);
            }
            
            const requestData = {
                submission_data: submissionData,
                query_type: backendQueryType,
                filename: filename
            };
            
            console.log('Submitting data:', requestData);
            
            const response = await apiService.post(RESULT_ENDPOINTS.SUBMIT, requestData);
            return { data: response.data };
        } catch (error) {
            console.error(`Error in submitAllResults:`, error);
            throw error;
        }
    },

    /**
     * AUTH: Obtain session ID from DRES using configured credentials.
     */
    dresLogin: async () => {
        try {
            const response = await dresService.post('/api/v2/login', {
                username: DRES_CREDENTIALS.username,
                password: DRES_CREDENTIALS.password,
            });
            return response.data;
        } catch (error) {
            console.error('Error during DRES login:', error);
            throw error;
        }
    },

    /**
     * Fetch evaluation list from DRES.
     */
    dresGetEvaluations: async (sessionId) => {
        try {
            const params = new URLSearchParams({ session: sessionId });
            const response = await dresService.get(`/api/v2/client/evaluation/list?${params.toString()}`);
            return response.data;
        } catch (error) {
            console.error('Error fetching DRES evaluations:', error);
            throw error;
        }
    },

    /**
     * Submit payload to DRES.
     */
    dresSubmit: async ({ sessionId, evaluationId, payload }) => {
        try {
            const url = `/api/v2/submit/${evaluationId}?session=${sessionId}`;
            const response = await dresService.post(url, payload);
            return response.data;
        } catch (error) {
            console.error('Error submitting to DRES:', error);
            throw error;
        }
    },

    /**
     * Translates text to a target language.
     */
    translate: async ({ text, targetLang }) => {
        // --- START: MOCK LOGIC (keep mock for translation) ---
        console.log(`[MOCK] Translating "${text}" to ${targetLang}`);
        // Simple mock: just append the language code.
        // A real implementation would call a translation API endpoint.
        const mockTranslatedText = `${text} (${targetLang})`;
        return mockRequest({ translation: mockTranslatedText });
        // --- END: MOCK LOGIC ---

        /*
        // --- START: REAL API LOGIC (uncomment when translation endpoint is available) ---
        try {
            const response = await apiService.post(UTILITY_ENDPOINTS.TRANSLATE, { text, targetLang });
            return response;
        } catch (error) {
            console.error(`Error in translate:`, error);
            throw error;
        }
        */
    },
};

export default searchApi;