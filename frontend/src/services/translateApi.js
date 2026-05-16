// Google Translate API service
const GOOGLE_TRANSLATE_API_KEY = import.meta.env.VITE_GOOGLE_TRANSLATE_API_KEY;
const GOOGLE_TRANSLATE_BASE_URL = 'https://translation.googleapis.com/language/translate/v2';

const translateApi = {
  // Cache for translations to avoid repeated API calls
  translationCache: new Map(),
  
  /**
   * Translate text using Google Translate API
   * @param {string} text - Text to translate
   * @param {string} targetLang - Target language code (e.g., 'en', 'vi')
   * @param {string} sourceLang - Source language code (optional, auto-detect if not provided)
   * @returns {Promise<Object>} - Translation result
   */
  translate: async (text, targetLang, sourceLang = null) => {
    if (!text || text.trim() === '') {
      throw new Error('Text to translate cannot be empty');
    }

    if (!GOOGLE_TRANSLATE_API_KEY) {
      throw new Error('Google Translate API key is not configured. Please set VITE_GOOGLE_TRANSLATE_API_KEY in your .env file.');
    }

    // Create cache key
    const cacheKey = `${text}_${targetLang}_${sourceLang || 'auto'}`;
    
    // Check cache first
    if (translateApi.translationCache.has(cacheKey)) {
      return translateApi.translationCache.get(cacheKey);
    }

    try {
      console.log(`Translating with Google Translate: ${text} (${sourceLang || 'auto'} → ${targetLang})`);
      
      const requestBody = {
        q: text,
        target: targetLang,
        format: 'text'
      };

      // Add source language if provided
      if (sourceLang) {
        requestBody.source = sourceLang;
      }

      const response = await fetch(`${GOOGLE_TRANSLATE_BASE_URL}?key=${GOOGLE_TRANSLATE_API_KEY}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody)
      });

      if (!response.ok) {
        throw new Error(`Google Translate API error: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();
      
      if (data.data && data.data.translations && data.data.translations.length > 0) {
        const translation = data.data.translations[0];
        const result = {
          data: {
            translation: translation.translatedText,
            detectedSourceLanguage: translation.detectedSourceLanguage || sourceLang,
            originalText: text
          }
        };
        
        // Cache the result
        translateApi.translationCache.set(cacheKey, result);
        
        // Limit cache size to prevent memory issues
        if (translateApi.translationCache.size > 1000) {
          const firstKey = translateApi.translationCache.keys().next().value;
          translateApi.translationCache.delete(firstKey);
        }
        
        console.log(`Translation successful:`, translation.translatedText);
        return result;
      } else {
        throw new Error('Invalid response from Google Translate API');
      }
    } catch (error) {
      console.error('Google Translate API error:', error);
      throw new Error(`Translation failed: ${error.message}`);
    }
  },

  /**
   * Get supported languages from Google Translate
   * @returns {Promise<Array>} - List of supported languages
   */
  getSupportedLanguages: async () => {
    if (!GOOGLE_TRANSLATE_API_KEY) {
      throw new Error('Google Translate API key is not configured. Please set VITE_GOOGLE_TRANSLATE_API_KEY in your .env file.');
    }

    try {
      const response = await fetch(`${GOOGLE_TRANSLATE_BASE_URL}/languages?key=${GOOGLE_TRANSLATE_API_KEY}&target=en`);
      
      if (!response.ok) {
        throw new Error(`Failed to fetch supported languages: ${response.statusText}`);
      }

      const data = await response.json();
      
      if (data.data && data.data.languages) {
        return data.data.languages.map(lang => ({
          code: lang.language,
          name: lang.name
        }));
      } else {
        throw new Error('Invalid response from Google Translate API');
      }
    } catch (error) {
      console.error('Error fetching supported languages:', error);
      // Return common languages as fallback
      return [
        { code: 'en', name: 'English' },
        { code: 'vi', name: 'Vietnamese' },
        { code: 'zh', name: 'Chinese' },
        { code: 'ja', name: 'Japanese' },
        { code: 'ko', name: 'Korean' },
        { code: 'fr', name: 'French' },
        { code: 'de', name: 'German' },
        { code: 'es', name: 'Spanish' },
        { code: 'it', name: 'Italian' },
        { code: 'pt', name: 'Portuguese' },
        { code: 'ru', name: 'Russian' },
        { code: 'ar', name: 'Arabic' },
        { code: 'hi', name: 'Hindi' },
        { code: 'th', name: 'Thai' }
      ];
    }
  },

  /**
   * Clear translation cache
   */
  clearCache: () => {
    translateApi.translationCache.clear();
  },

  /**
   * Get cache statistics
   */
  getCacheStats: () => {
    return {
      size: translateApi.translationCache.size,
      keys: Array.from(translateApi.translationCache.keys())
    };
  }
};

export default translateApi; 