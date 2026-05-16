/**
 * Utility functions for loading and parsing CSV files from map-keyframes folder
 * 
 * Note: These functions work on-demand - they fetch CSV files when needed
 * No need to maintain a list of all available video IDs
 */

// Cache for loaded CSV data to avoid re-fetching
const csvCache = new Map();

/**
 * Load CSV file for a specific video ID
 * @param {string} videoId - The video ID (e.g., 'L21_V001')
 * @returns {Promise<Array>} - Array of frame data objects
 */
export const loadVideoKeyframes = async (videoId) => {
  // Check cache first
  if (csvCache.has(videoId)) {
    console.log(`📋 Using cached data for video ${videoId}`);
    return csvCache.get(videoId);
  }

  // Helper to parse CSV content robustly
  const parseCsvToFrames = (csvContent) => {
    if (!csvContent) return [];

    // Remove BOM and normalize line endings
    const content = csvContent.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').trim();
    if (!content) return [];

    const lines = content.split('\n');
    if (lines.length <= 1) return [];

    const header = lines[0];
    // Detect delimiter by simple heuristic
    const delimiter = header.includes(',') ? ',' : (header.includes(';') ? ';' : ',');

    const dataLines = lines.slice(1).filter(l => l.trim().length > 0);
    const frameData = dataLines.map(line => {
      const parts = line.split(delimiter).map(s => s.trim());
      const [n, pts_time, fps, frame_idx] = parts;
      const frameId = parseInt(n);
      const timestamp = parseFloat(pts_time);
      const frameFps = parseFloat(fps);
      const frameIndex = parseInt(frame_idx);
      return {
        frame_id: Number.isFinite(frameId) ? frameId : NaN,
        timestamp: Number.isFinite(timestamp) ? timestamp : NaN,
        fps: Number.isFinite(frameFps) ? frameFps : NaN,
        frame_idx: Number.isFinite(frameIndex) ? frameIndex : NaN
      };
    }).filter(frame => !isNaN(frame.frame_id));

    return frameData;
  };

  try {
    // Choose priority based on videoId prefix: K* prefer b2 first
    const preferredFirst = videoId.startsWith('K') ? '/map-keyframes-b2' : '/map-keyframes';
    const preferredSecond = preferredFirst === '/map-keyframes' ? '/map-keyframes-b2' : '/map-keyframes';
    const basePaths = [preferredFirst, preferredSecond];

    let parsedFrames = [];
    let loadedFrom = null;
    let lastError = null;

    for (const basePath of basePaths) {
      const url = `${basePath}/${videoId}.csv`;
      try {
        const res = await fetch(url);
        if (res.ok) {
          console.log(`📥 Loaded CSV for ${videoId} from ${url}`);
          const csvText = await res.text();
          const frames = parseCsvToFrames(csvText);
          if (frames.length > 0) {
            parsedFrames = frames;
            loadedFrom = url;
            break;
          } else {
            console.warn(`⚠️ Parsed 0 frames from ${url}. Will try fallback if available.`);
          }
        } else {
          lastError = new Error(`HTTP error! status: ${res.status} (${url})`);
          console.warn(`⚠️ Failed to load from ${url}: ${res.status}`);
        }
      } catch (err) {
        lastError = err;
        console.warn(`⚠️ Error fetching ${url}:`, err);
      }
    }

    if (!loadedFrom) {
      throw lastError || new Error('CSV not found or empty in any configured folder');
    }

    // Cache the result
    csvCache.set(videoId, parsedFrames);

    console.log(`📋 Loaded and cached ${parsedFrames.length} frames for video ${videoId}`);
    return parsedFrames;
  } catch (error) {
    console.error(`Error loading keyframes for video ${videoId}:`, error);
    return [];
  }
};

/**
 * Get timestamp for a specific frame in a video
 * @param {string} videoId - The video ID (e.g., 'L21_V001', 'L30_V096')
 * @param {string|number} frameId - The frame ID (format: "001", "002", etc.)
 * @returns {Promise<number|null>} - Timestamp in seconds, or null if not found
 * 
 * This function automatically fetches the CSV file for the given videoId
 * No need to maintain a list of available videos - just pass the videoId you have
 */
export const getFrameTimestamp = async (videoId, frameId) => {
  try {
    const frameData = await loadVideoKeyframes(videoId);
    
    // Convert frameId to number (e.g., "001" -> 1, "002" -> 2)
    const numericFrameId = parseInt(frameId);
    
    // Find frame by frame_id (column 'n' in CSV)
    const frame = frameData.find(f => f.frame_id === numericFrameId);
    
    if (frame) {
      console.log(`Found frame ${frameId} (numeric: ${numericFrameId}) at timestamp ${frame.timestamp}s`);
      return frame.timestamp;
    }
    
    console.warn(`Frame ${frameId} (numeric: ${numericFrameId}) not found in video ${videoId}`);
    return null;
  } catch (error) {
    console.error(`Error getting timestamp for frame ${frameId} in video ${videoId}:`, error);
    return null;
  }
};