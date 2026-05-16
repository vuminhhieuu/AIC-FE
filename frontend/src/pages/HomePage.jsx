import React, { useState, useCallback, useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import Header from '@/components/layout/Header';
import Sidebar from '@/components/layout/Sidebar';
import SearchResults from '@/components/search/SearchResults';
import RerankUI from '@/components/search/RerankUI';

import DresSubmissionPanel from '@/components/layout/DresSubmissionPanel';
import searchApi from '@/services/searchApi';
import translateApi from '@/services/translateApi';
import { Toaster, toast } from 'sonner';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
} from "@/components/ui/dialog"
import FrameViewerDialog from '@/components/search/FrameViewerDialog';
import VideoPlayer from '@/components/search/VideoPlayer';
import ImagePreviewDialog from '@/components/search/ImagePreviewDialog';
import { UI_DEFAULTS, STORAGE_KEYS, MESSAGES, SHORTCUTS, UI_TEXT, generateModelWeights } from '@/config/constants';
import { arrayMove } from '@dnd-kit/sortable';
import { Button } from '@/components/ui/button';
import { List } from 'lucide-react';
import ShortcutHint from '@/components/ui/ShortcutHint';


const useDebounce = (value, delay) => {
    const [debouncedValue, setDebouncedValue] = useState(value);

    useEffect(() => {
        // Skip debouncing if value is empty or undefined
        if (!value || (Array.isArray(value) && value.length === 0)) {
            setDebouncedValue(value);
            return;
        }

        const handler = setTimeout(() => {
            setDebouncedValue(value);
        }, delay);

        return () => {
            clearTimeout(handler);
        };
    }, [value, delay]);

    return debouncedValue;
};


// A custom hook for managing search history in localStorage
const useSearchHistory = (maxSize = STORAGE_KEYS.SEARCH_HISTORY_MAX_SIZE) => {
  const [history, setHistory] = useState(() => {
    try {
      const storedHistory = window.localStorage.getItem(STORAGE_KEYS.SEARCH_HISTORY);
      return storedHistory ? JSON.parse(storedHistory) : [];
    } catch (error) {
      console.error('Error reading from localStorage', error);
      return [];
    }
  });

  const addSearchToHistory = useCallback((search) => {
    setHistory(prevHistory => {
      const newHistory = [search, ...prevHistory.filter(item => item.currentQuery !== search.currentQuery)];
      const truncatedHistory = newHistory.slice(0, maxSize);
      try {
        window.localStorage.setItem(STORAGE_KEYS.SEARCH_HISTORY, JSON.stringify(truncatedHistory));
      } catch (error) {
        console.error('Error writing to localStorage', error);
      }
      return truncatedHistory;
    });
  }, [maxSize]);

  return [history, addSearchToHistory];
};


const HomePage = () => {
  // Performance monitoring
  console.log('🏠 HomePage component rendered at:', new Date().toISOString());
  
  // Clear console periodically to prevent bloat (only in development)
  React.useEffect(() => {
    const interval = setInterval(() => {
      if (process.env.NODE_ENV === 'development') {
        console.clear();
        console.log('🧹 Console cleared for performance');
      }
    }, 300000); // Clear every 5 minutes
    
    return () => clearInterval(interval);
  }, []);
  
  const [searchParams, setSearchParams] = useSearchParams();

  // Initialize state from URL search params or defaults
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [advancedSketchOpen, setAdvancedSketchOpen] = useState(false);
  
  const [topK, setTopK] = useState(UI_DEFAULTS.TOP_K);
  const [selectedModels, setSelectedModels] = useState(['clip', 'beit3', 'siglip','pecore']);
  
  const [searchLanguage, setSearchLanguage] = useState('vi');
  const [activeSearchTab, setActiveSearchTab] = useState('text'); // 'text', 'asr', 'ocr', 'image'
  
  // Separate queries for each tab
  const [queriesByTab, setQueriesByTab] = useState({
    text: [{ id: Date.now(), original: '', translated: '' }],
    asr: [{ id: Date.now(), original: '', translated: '' }],
    ocr: [{ id: Date.now(), original: '', translated: '' }],
    description: [{ id: Date.now(), original: '', translated: '' }],
    image: [{ id: Date.now(), original: '', translated: '' }]
  });
  
  const [frameId, setFrameId] = useState('');
  const [videoId, setVideoId] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [resultCount, setResultCount] = useState(0);

  const [isSearching, setIsSearching] = useState(false);
  const [searchHistory, addSearchToHistory] = useSearchHistory();
  const [itemsPerRow, setItemsPerRow] = useState(UI_DEFAULTS.ITEMS_PER_ROW);
  const [videoToPlay, setVideoToPlay] = useState(null);
  // Deprecated: rerank selection no longer used
  // const [rerankSelection, setRerankSelection] = useState([]);
  const [sketchState, setSketchState] = useState(null);
  const debouncedSketchState = useDebounce(sketchState, UI_DEFAULTS.DEBOUNCE_DELAY);
  // Memoized current tab queries for performance
  const currentTabQueries = React.useMemo(() => 
    queriesByTab[activeSearchTab] || queriesByTab.text || [], 
    [queriesByTab, activeSearchTab]
  );
  const debouncedQueries = useDebounce(currentTabQueries, UI_DEFAULTS.DEBOUNCE_DELAY);

  // Memoized filtered queries for performance
  const activeQueries = React.useMemo(() => 
    currentTabQueries.filter(q => q.original && q.original.trim() !== ''), 
    [currentTabQueries]
  );

  const activeQueryText = React.useMemo(() => {
    const tabQueries = queriesByTab[activeSearchTab] || [];
    const texts = tabQueries
      .map((q) => {
        const translated = q.translated?.trim();
        const original = q.original?.trim();
        return translated || original || '';
      })
      .filter(Boolean);
    return texts.join(' | ');
  }, [queriesByTab, activeSearchTab]);
  const [activeCardIndex, setActiveCardIndex] = useState(null);
  const [isFrameViewerOpen, setIsFrameViewerOpen] = useState(false);
  const [displayMode, setDisplayMode] = useState('grid'); // 'grid' or 'cluster'
  const [imagePreviews, setImagePreviews] = useState({});
  const [imageFiles, setImageFiles] = useState([]);
  const [submittedItems, setSubmittedItems] = useState([]);
  const [isSubmissionSidebarOpen, setIsSubmissionSidebarOpen] = useState(false);
  const [viewerResults, setViewerResults] = useState([]);
  const [isNearbyMode, setIsNearbyMode] = useState(false);
  const [idSearchTrigger, setIdSearchTrigger] = useState(null);
  
  const [originalFrame, setOriginalFrame] = useState(null);

  // Image preview dialog state
  const [isImagePreviewOpen, setIsImagePreviewOpen] = useState(false);
  const [previewImageSrc, setPreviewImageSrc] = useState(null);
  const [previewImageAlt, setPreviewImageAlt] = useState('');
  
  // Rerank UI state
  const [isRerankUIOpen, setIsRerankUIOpen] = useState(false);
  
  // Track if page has been initialized to prevent restoring queries on tab changes
  const [isPageInitialized, setIsPageInitialized] = useState(false);
  
  // Query type for submission
  const [queryType, setQueryType] = useState('Textual-KIS');
  
  // Cache for nearby frames to avoid regeneration
  const nearbyCache = useRef(new Map());
  
  // =================================================================================
  // HANDLER FUNCTIONS (using useCallback)
  // =================================================================================

  const executeSearch = useCallback(async (searchFunction, ...args) => {
    console.log('🔍 executeSearch called with params:', args);
    const startTime = performance.now();
    
    setIsSearching(true);
    try {
        const response = await searchFunction(...args);
        setSearchResults(response.data.results || []);
        setResultCount(response.data.count || 0);
        
        const endTime = performance.now();
        console.log(`🚀 Search completed in ${(endTime - startTime).toFixed(2)}ms with ${response.data.results?.length || 0} results`);
        
        // Handle history query for different search types
        let historyQuery = '';
        if (args[0]?.queries) {
            // Text-based search
            historyQuery = args[0].queries
                .map(q => q.original)
                .filter(q => q && q.trim() !== '')
                .join(' & ');
        } else if (args[0]?.imageFile) {
            // Image search
            historyQuery = `Image: ${args[0].imageFile.name || 'uploaded image'}`;
        } else if (args[0] && args[1]) {
            // ID search
            historyQuery = `ID: ${args[0] || ''}${args[1] ? `:${args[1]}` : ''}`;
        }
            
        if (historyQuery) {
            addSearchToHistory(historyQuery);
        }
    } catch (error) {
        toast.error(MESSAGES.SEARCH_FAILED);
        console.error("Search failed:", error);
        setSearchResults([]);
        setResultCount(0);
    } finally {
        setIsSearching(false);
    }
  }, [addSearchToHistory]);

  const handleIdSearch = useCallback(() => {
    if (!frameId && !videoId) {
        toast.warning(MESSAGES.EMPTY_ID_SEARCH);
        return;
    }

    // Logic for different search scenarios
    let searchParams = {};
    
    if (videoId && frameId) {
        // Case 1: Both videoId and frameId provided - search specific frame
        searchParams = { frame_id: frameId, video_id: videoId };
        toast.info(`Searching for frame ${frameId} in video ${videoId}...`);
    } else if (videoId && !frameId) {
        // Case 2: Only videoId provided - search all frames of that video
        searchParams = { video_id: videoId };
        toast.info(`Searching for all frames in video ${videoId}...`);
    } else if (frameId && !videoId) {
        // Case 3: Only frameId provided - search video containing that frame
        searchParams = { frame_id: frameId };
        toast.info(`Searching for video containing frame ${frameId}...`);
    }

    executeSearch(searchApi.searchById, frameId, videoId);
  }, [frameId, videoId, executeSearch]);

    const handleQuerySearch = useCallback(() => {
    // Get queries for the current active tab
    const currentTabQueries = queriesByTab[activeSearchTab] || [];
    const activeQueries = currentTabQueries.filter(q => q.original.trim() !== '');
    
    // Handle image search differently
    if (activeSearchTab === 'image') {
        // Check if we have an image file to search with
        const hasImageFile = imageFiles && imageFiles.length > 0 && imageFiles[0];
        if (!hasImageFile) {
            toast.warning('Please upload an image first');
            return;
        }
        
        // Trigger image search directly
        executeSearch(searchApi.searchByImage, { imageFile: hasImageFile, topK: topK, selectedModels: selectedModels });
        return;
    }
    
    // Handle all text-based searches (text, asr, ocr, description)
    if (activeQueries.length === 0) {
        toast.warning(MESSAGES.EMPTY_QUERY);
        return;
    }

    // Call appropriate API based on active tab directly
    switch (activeSearchTab) {
        case 'text':
            executeSearch(searchApi.searchByText, { queries: activeQueries, topK: topK, selectedModels: selectedModels });
            break;
        case 'asr':
            executeSearch(searchApi.searchByAsr, { queries: activeQueries, topK: topK, selectedModels: selectedModels });
            break;
        case 'ocr':
            executeSearch(searchApi.searchByOcr, { queries: activeQueries, topK: topK, selectedModels: selectedModels });
            break;
        case 'description':
            executeSearch(searchApi.searchByDescription, { queries: activeQueries, topK: topK, selectedModels: selectedModels });
            break;
        default:
            executeSearch(searchApi.searchByText, { queries: activeQueries, topK: topK, selectedModels: selectedModels });
    }

    // Update URL parameters for caching and sharing (but don't trigger search from URL)
    const newSearchParams = new URLSearchParams();
    newSearchParams.set('q', activeQueries.map(q => q.original).join('|'));
    newSearchParams.set('models', selectedModels.join(','));
    newSearchParams.set('topK', topK);
    newSearchParams.set('tab', activeSearchTab);
    setSearchParams(newSearchParams);

  }, [queriesByTab, activeSearchTab, selectedModels, topK, imageFiles, executeSearch, setSearchParams]);

  const handleImageDropSearch = useCallback((imageUrl, queryIndex) => {
    if (!imageUrl) return;
    
    // Update the preview in the sidebar
    setImagePreviews(prev => ({...prev, [queryIndex]: imageUrl}));

    toast.info(`Searching with dropped image...`);
    
    // For dropped images, we need to fetch the image as a file
    // This is a simplified approach - in a real app you might want to handle this differently
    fetch(imageUrl)
      .then(response => response.blob())
      .then(blob => {
        const file = new File([blob], 'dropped-image.jpg', { type: 'image/jpeg' });
        
        // Store the file
        setImageFiles(prev => {
          const newFiles = [...prev];
          newFiles[queryIndex] = file;
          return newFiles;
        });
        
        // Trigger image search
        executeSearch(searchApi.searchByImage, { imageFile: file, topK: topK, selectedModels: selectedModels });
      })
      .catch(error => {
        console.error('Error fetching dropped image:', error);
        toast.error('Failed to process dropped image');
      });
  }, [executeSearch, topK, selectedModels]);

  const handleImageUpload = useCallback((file, queryIndex) => {
    if (!file) return;
    
    // Store the file for later use
    setImageFiles(prev => {
      const newFiles = [...prev];
      newFiles[queryIndex] = file;
      return newFiles;
    });
    
    // Create preview URL
    const imageUrl = URL.createObjectURL(file);
    setImagePreviews(prev => ({...prev, [queryIndex]: imageUrl}));
    
    // Trigger image search immediately
    toast.info(`Searching with uploaded image...`);
    executeSearch(searchApi.searchByImage, { imageFile: file, topK: topK, selectedModels: selectedModels });
  }, [executeSearch, topK, selectedModels]);

  const handleTabChange = useCallback((newTab) => {
    setActiveSearchTab(newTab);
    
    // Clear URL parameters when changing tabs to prevent restoring old queries
    const newSearchParams = new URLSearchParams();
    newSearchParams.set('tab', newTab);
    setSearchParams(newSearchParams);
  }, [setSearchParams]);


  const handleModelChange = useCallback((modelId) => {
    console.log('handleModelChange called with:', modelId);
    setSelectedModels(prev => {
        const isSelected = prev.includes(modelId);
        if (isSelected) {
            // Remove model if it's already selected
            const newModels = prev.filter(m => m !== modelId);
            console.log('Model removed, new models:', newModels);
            return newModels;
        } else {
            // Add model if it's not selected
            const newModels = [...prev, modelId];
            console.log('Model added, new models:', newModels);
            return newModels;
        }
    });
  }, []);

  const handleTopKChange = useCallback((e) => {
    console.log('handleTopKChange called with:', e.target.value);
    setTopK(e.target.value);
  }, []);

  const handleSearchLanguageChange = useCallback((value) => {
    setSearchLanguage(value);
  }, []);

  const handleAdvancedSketchToggle = useCallback(() => {
    setAdvancedSketchOpen(prev => !prev);
  }, []);

  const handleSidebarToggle = useCallback(() => {
    setSidebarOpen(prev => !prev);
  }, []);

  const handleSubmissionSidebarClose = useCallback(() => {
    setIsSubmissionSidebarOpen(false);
  }, []);

  // Dedicated handler for shortcut tab switching
  const handleTabSwitchShortcut = useCallback((tabName) => {
    console.log('🔄 Tab switch shortcut triggered for:', tabName);
    setActiveSearchTab(tabName);
    
    // Update URL parameter without triggering search
    const queryParams = new URLSearchParams(searchParams);
    queryParams.set('tab', tabName);
    setSearchParams(queryParams, { replace: true });
  }, [searchParams, setSearchParams]);

  const handleQueryChange = useCallback((index, value, translatedValue) => {
    setQueriesByTab(prevQueriesByTab => {
        const currentTabQueries = [...(prevQueriesByTab[activeSearchTab] || [])];
        const newQueries = currentTabQueries.map((q, i) => {
            if (i === index) {
                const updatedQuery = { ...q };
                if (typeof value !== 'undefined') {
                    updatedQuery.original = value;
                }
                if (typeof translatedValue !== 'undefined') {
                    updatedQuery.translated = translatedValue;
                }
                return updatedQuery;
            }
            return q;
        });
        
        return {
            ...prevQueriesByTab,
            [activeSearchTab]: newQueries
        };
    });
  }, [activeSearchTab]);

    // Deprecated: rerank selection toggle no longer used
  // const handleRerankToggle = useCallback((result) => {
  //   setRerankSelection(prev => {
  //       const isSelected = prev.find(item => item.id === result.id && item.videoId === result.videoId);
  //       if(isSelected) {
  //           return prev.filter(item => !(item.id === result.id && item.videoId === result.videoId));
  //       } else {
  //           return [...prev, result];
  //       }
  //   });
  // }, []);

  const handleRerankSearch = useCallback(() => {
      // Open RerankUI with current search results (no selection required)
      setIsRerankUIOpen(true);
  }, []);

  const handleRerankUIClose = useCallback(() => {
      setIsRerankUIOpen(false);
  }, []);

  const handleSketchSearch = useCallback((sketchState) => {
    const { currentScene, nextScene } = sketchState;
    
    const transformScene = (scene) => {
        if (!scene.enabled || scene.objects.length === 0) {
            return { objects: [] };
        }
        return {
            objects: scene.objects.map(obj => ({
                id: obj.type === 'object' ? obj.objectId : obj.colorId,
                x: Math.round(obj.x),
                y: Math.round(obj.y),
                width: Math.round(obj.width),
                height: Math.round(obj.height),
            }))
        };
    };

    const payload = {
        topK: topK,
        models: selectedModels,
        scenes: [transformScene(currentScene), transformScene(nextScene)],
    };

    const isSketchSearchable = payload.scenes.some(scene => scene.objects.length > 0);

    if (isSketchSearchable) {
        console.log("Sketch search triggered with payload:", payload);
        const currentTabQueries = queriesByTab[activeSearchTab] || [];
        const activeQueries = currentTabQueries.filter(q => q.original.trim() !== '');
        
        // Call appropriate API based on active tab directly
        switch (activeSearchTab) {
            case 'text':
                executeSearch(searchApi.searchByText, { queries: activeQueries, topK: topK, selectedModels: selectedModels });
                break;
            case 'asr':
                executeSearch(searchApi.searchByAsr, { queries: activeQueries, topK: topK, selectedModels: selectedModels });
                break;
            case 'ocr':
                executeSearch(searchApi.searchByOcr, { queries: activeQueries, topK: topK, selectedModels: selectedModels });
                break;
            case 'description':
                executeSearch(searchApi.searchByDescription, { queries: activeQueries, topK: topK, selectedModels: selectedModels });
                break;
            default:
                executeSearch(searchApi.searchByText, { queries: activeQueries, topK: topK, selectedModels: selectedModels });
        }
    }
  }, [executeSearch, topK, selectedModels, queriesByTab, activeSearchTab]);

  const handleCloseFrameViewer = useCallback(() => {
    // Close dialog without clearing URL params to avoid reload
    setIsFrameViewerOpen(false);
    setIsNearbyMode(false);
  }, []);

  const handleNextFrame = useCallback(() => {
    if (viewerResults.length === 0) return;
    setActiveCardIndex((prev) => (prev + 1) % viewerResults.length);
  }, [viewerResults.length]);

  const handlePrevFrame = useCallback(() => {
    if (viewerResults.length === 0) return;
    setActiveCardIndex((prev) => (prev - 1 + viewerResults.length) % viewerResults.length);
  }, [viewerResults.length]);
  
  const handleSelectFrameInViewer = useCallback((index) => {
    setActiveCardIndex(index);
  }, []);

  const handlePlayVideo = useCallback((result) => {
    setVideoToPlay(result);
  }, []);

  const handleNearby = useCallback((result) => {
    if (!result) {
      console.error('No result provided to handleNearby');
      return;
    }

    // Save original frame for reference to allow returning to it
    setOriginalFrame(result);
    
    try {
      // Check cache first
      const cacheKey = `${result.videoId}-${result.id}`;
      if (nearbyCache.current.has(cacheKey)) {
        console.log(`📋 Using cached nearby frames for ${cacheKey}`);
        const cachedFrames = nearbyCache.current.get(cacheKey);
        setViewerResults(cachedFrames);
        setIsNearbyMode(true);
        setIsFrameViewerOpen(true);
        
        // Set the active card to the middle (original frame)
        const centerIndex = cachedFrames.findIndex(
          frame => frame.id === result.id && frame.videoId === result.videoId
        );
        setActiveCardIndex(centerIndex !== -1 ? centerIndex : Math.floor(cachedFrames.length / 2));
        return;
      }

      console.log(`🔄 Generating nearby frames for ${cacheKey}`);
      const startTime = performance.now();

      // Parse frameId to get numeric index (assuming frameId is like "001", "002", etc.)
      const frameIndex = parseInt(result.id, 10);
      if (isNaN(frameIndex)) {
        throw new Error('Invalid frame ID');
      }

      // Extract prefix from videoId (e.g., "L21_V001" -> "L21")
      const prefix = result.videoId.split("_")[0];
      
      const nearbyFrames = [];
      const range = 100; // Get frames from idx-100 to idx+100
      
      for (let i = Math.max(0, frameIndex - range); i <= frameIndex + range; i++) {
        // Format frame number with leading zeros (e.g., 1 -> "001")
        const formattedFrameId = i.toString().padStart(3, '0');
        const thumbnailPath = `/images/Keyframes_${prefix}/keyframes/${result.videoId}/${formattedFrameId}.jpg`;
        
        nearbyFrames.push({
          id: formattedFrameId,
          videoId: result.videoId,
          timestamp: `${Math.floor(i / 30)}.${Math.floor((i % 30) / 3)}s`, // Calculate timestamp
          score: (1.0 - Math.abs(i - frameIndex) / range).toFixed(2), // Score based on distance from center
          thumbnail: thumbnailPath,
          // Copy metadata from original frame to maintain context
          asr_text: result.asr_text || '',
          ocr_text: result.ocr_text || '',
          metadata: result.metadata || {}
        });
      }

      // Cache the result
      nearbyCache.current.set(cacheKey, nearbyFrames);
      
      const endTime = performance.now();
      console.log(`🚀 Generated and cached ${nearbyFrames.length} nearby frames in ${(endTime - startTime).toFixed(2)}ms`);

      // Update the viewer results with nearby frames
      setViewerResults(nearbyFrames);
      setIsNearbyMode(true);
      setIsFrameViewerOpen(true);
      
      // Set the active card to the middle (original frame)
      const centerIndex = nearbyFrames.findIndex(
        frame => frame.id === result.id && frame.videoId === result.videoId
      );
      setActiveCardIndex(centerIndex !== -1 ? centerIndex : Math.floor(nearbyFrames.length / 2));
      
    } catch (error) {
      console.error('Error generating nearby frames:', error);
      toast.error('Failed to generate nearby frames');
    }
  }, []);

  const handleBackToPrevious = useCallback(() => {
    setSearchResults([]);
    setResultCount(0);
  }, []);

  const handleSelectAndSearchNearby = useCallback((itemToSearch) => {
    // This function is triggered from the nearby dialog
    // It will close the dialog and perform a new ID search
    setFrameId(itemToSearch.id);
    setVideoId(itemToSearch.videoId);
    setIdSearchTrigger(Date.now()); // Triggers the useEffect for ID search
    setIsFrameViewerOpen(false);
    setIsNearbyMode(false);
  }, []);

  const handleSubmit = useCallback(async (result) => {
    setSubmittedItems(prev => {
        // Normalize the IDs for comparison
        const normalizeId = (item) => String(item.frame_id || item.id);
        const normalizeVideoId = (item) => String(item.video_id || item.videoId);

        // Create a new item with normalized properties
        const newItem = {
            ...result,
            id: normalizeId(result),
            videoId: normalizeVideoId(result),
            thumbnail: result.frame_path || result.thumbnail
        };

        // Check if item already exists
        const existingIndex = prev.findIndex(item => 
            normalizeId(item) === newItem.id && 
            normalizeVideoId(item) === newItem.videoId
        );

        if (existingIndex !== -1) {
            // If item exists, do nothing (or show a message)
            toast.info(`Frame ${newItem.id} đã có trong danh sách`);
            return prev;
        }

        // Add new item to the bottom and enforce 100 frame limit
        const newList = [...prev, newItem];
        
        // If exceeding 100 frames, remove the first frame
        if (newList.length > 100) {
            const removedFrame = newList.shift();
            toast.success(`Đã thêm ${newItem.id} vào cuối danh sách. Đã xóa ${removedFrame.id} để giữ giới hạn 100 frame.`);
        } else {
            toast.success(`Đã thêm ${newItem.id} vào cuối danh sách`);
        }
        
        setIsSubmissionSidebarOpen(true);
        return newList;
    });
  }, []);

  const handleRemoveSubmittedItem = useCallback((itemId) => {
    setSubmittedItems(prev => prev.filter(item => item.id !== itemId));
  }, []);

  const handleReorderSubmittedItems = useCallback((oldIndex, newIndex, newItems = null) => {
    if (newItems) {
      setSubmittedItems(newItems);
    } else if (oldIndex === newIndex && typeof oldIndex === 'number') {
      // This is an update to a single item
      setSubmittedItems(prevItems => {
        const newItems = [...prevItems];
        const updatedItem = { ...newItems[oldIndex] };
        newItems[oldIndex] = updatedItem;
        return newItems;
      });
    } else {
      setSubmittedItems(items => arrayMove(items, oldIndex, newIndex));
    }
  }, []);

  const handleSelectSubmittedItem = useCallback((itemToSelect) => {
    const indexInResults = searchResults.findIndex(
        (result) => result.id === itemToSelect.id && result.videoId === itemToSelect.videoId
    );

    if (indexInResults !== -1) {
        setActiveCardIndex(indexInResults);
        // Optional: scroll to the item in the main grid
        const cardElement = document.getElementById(`result-card-${itemToSelect.id}`);
        if (cardElement) {
            cardElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
        toast.info(`Highlighting item ${itemToSelect.id} in results.`);
    } else {
        toast.warning(`Item ${itemToSelect.id} not found in current search results.`);
    }
  }, [searchResults]);

  // Open preview when clicking directly on a frame image in results
  const handleImageClick = useCallback((result) => {
    if (!result) return;
    setPreviewImageSrc(result.thumbnail);
    setPreviewImageAlt(`Frame ${result.id} - ${result.videoId}`);
    setIsImagePreviewOpen(true);
  }, []);

  const handleKeyPress = useCallback((e) => {
    // A more robust shortcut checker
    const getShortcutString = (event) => {
        let parts = [];
        if (event.ctrlKey) parts.push('ctrl');
        if (event.shiftKey) parts.push('shift');
        if (event.altKey) parts.push('alt');
        parts.push(event.key.toLowerCase());
        return parts.join('+');
    };

    const isTyping = e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA';

    // Shortcuts that should work ONLY when not typing
    if (!isTyping) {
        // Handle single-key shortcuts only when no modifiers are pressed
        if (!e.ctrlKey && !e.altKey && !e.shiftKey) {
            switch (e.key.toLowerCase()) {
                case 'escape':
                    // Handle ESC key for nearby mode
                    if (isNearbyMode && isFrameViewerOpen && originalFrame) {
                        e.preventDefault();
                        handleSelectAndSearchNearby(originalFrame);
                        return;
                    }
                    break;
                case SHORTCUTS.TOGGLE_ADVANCE.toLowerCase():
                    e.preventDefault();
                    setAdvancedSketchOpen(prev => !prev);
                    break;
                case SHORTCUTS.BACK_TO_RESULTS.toLowerCase():
                    // This shortcut triggers search directly
                    const currentTabQueries = queriesByTab[activeSearchTab] || [];
                    const activeQueries = currentTabQueries.filter(q => q.original.trim() !== '');
                    
                    if (activeQueries.length > 0) {
                        // Call appropriate API based on active tab directly
                        switch (activeSearchTab) {
                            case 'text':
                                executeSearch(searchApi.searchByText, { queries: activeQueries, topK: topK, selectedModels: selectedModels });
                                break;
                            case 'asr':
                                executeSearch(searchApi.searchByAsr, { queries: activeQueries, topK: topK, selectedModels: selectedModels });
                                break;
                            case 'ocr':
                                executeSearch(searchApi.searchByOcr, { queries: activeQueries, topK: topK, selectedModels: selectedModels });
                                break;
                            case 'description':
                                executeSearch(searchApi.searchByDescription, { queries: activeQueries, topK: topK, selectedModels: selectedModels });
                                break;
                            default:
                                executeSearch(searchApi.searchByText, { queries: activeQueries, topK: topK, selectedModels: selectedModels });
                        }
                    }
                    break;
                // No default case needed, fall through to card shortcuts
            }

            if (activeCardIndex !== null && searchResults[activeCardIndex]) {
                const activeResult = searchResults[activeCardIndex];
                switch (e.key.toLowerCase()) {
                    case SHORTCUTS.CARD_RERANK.toLowerCase(): handleRerankToggle(activeResult); break;
                    case SHORTCUTS.CARD_PLAY.toLowerCase(): handlePlayVideo(activeResult); break;
                    case SHORTCUTS.CARD_NEARBY.toLowerCase(): handleNearby(activeResult); break;
                    case SHORTCUTS.CARD_SUBMIT.toLowerCase(): handleSubmit(activeResult); break;
                    default: break;
                }
            }
        }
    }
    
    // Check for complex shortcuts (Ctrl, Alt, Shift combinations)
    const shortcut = getShortcutString(e);
    console.log('🔍 Shortcut detected:', shortcut, 'Event:', { key: e.key, altKey: e.altKey, ctrlKey: e.ctrlKey, shiftKey: e.shiftKey });
    
    const definedShortcuts = [
        SHORTCUTS.SEARCH.toLowerCase(),
        SHORTCUTS.RERANK.toLowerCase(),
        SHORTCUTS.TOGGLE_SIDEBAR.toLowerCase(),
        SHORTCUTS.FIND_BY_ID.toLowerCase(),

        SHORTCUTS.SUBMIT_ALL.toLowerCase(),
        SHORTCUTS.TOGGLE_SUBMISSION_SIDEBAR.toLowerCase(),
        // Focus shortcuts
        SHORTCUTS.FOCUS_CURRENT.toLowerCase(),
        SHORTCUTS.FOCUS_NEXT.toLowerCase(),
        SHORTCUTS.FOCUS_FRAME_ID.toLowerCase(),
        SHORTCUTS.FOCUS_VIDEO_ID.toLowerCase(),
        // Tab switching shortcuts
        SHORTCUTS.SWITCH_TAB_TEXT.toLowerCase(),
        SHORTCUTS.SWITCH_TAB_ASR.toLowerCase(),
        SHORTCUTS.SWITCH_TAB_OCR.toLowerCase(),
        SHORTCUTS.SWITCH_TAB_DESCRIPTION.toLowerCase(),
        SHORTCUTS.SWITCH_TAB_IMAGE.toLowerCase(),
    ];
    
    // Dynamic focus shortcuts for query inputs (Alt + 1, 2, ...)
    if(e.altKey && !isNaN(parseInt(e.key, 10)) && parseInt(e.key, 10) > 0) {
        e.preventDefault();
        const index = parseInt(e.key, 10) - 1;
        const currentTabQueries = queriesByTab[activeSearchTab] || [];
        if(index < currentTabQueries.length) {
            document.getElementById(`query-${index}`)?.focus();
        }
    }

    console.log('🔍 Checking if shortcut is defined:', shortcut);
    console.log('🔍 Tab shortcuts comparison:');
    console.log('  - SWITCH_TAB_TEXT:', SHORTCUTS.SWITCH_TAB_TEXT.toLowerCase(), '===', shortcut, '?', SHORTCUTS.SWITCH_TAB_TEXT.toLowerCase() === shortcut);
    console.log('  - SWITCH_TAB_ASR:', SHORTCUTS.SWITCH_TAB_ASR.toLowerCase(), '===', shortcut, '?', SHORTCUTS.SWITCH_TAB_ASR.toLowerCase() === shortcut);
    console.log('  - SWITCH_TAB_OCR:', SHORTCUTS.SWITCH_TAB_OCR.toLowerCase(), '===', shortcut, '?', SHORTCUTS.SWITCH_TAB_OCR.toLowerCase() === shortcut);
    console.log('🔍 Defined shortcuts:', definedShortcuts);
    
    if (definedShortcuts.includes(shortcut)) {
        console.log('✅ Shortcut matched! Executing:', shortcut);
        e.preventDefault();
        switch (shortcut) {
            // Main Actions
            case SHORTCUTS.SEARCH.toLowerCase(): handleQuerySearch(); break;
            case SHORTCUTS.RERANK.toLowerCase(): handleRerankSearch(); break;
            case SHORTCUTS.SUBMIT_ALL.toLowerCase(): setIsSubmissionSidebarOpen(true); break;
            
            // Toggles
            case SHORTCUTS.TOGGLE_SIDEBAR.toLowerCase(): setSidebarOpen(prev => !prev); break;

            case SHORTCUTS.TOGGLE_SUBMISSION_SIDEBAR.toLowerCase(): setIsSubmissionSidebarOpen(prev => !prev); break;

            // Search
            case SHORTCUTS.FIND_BY_ID.toLowerCase(): handleIdSearch(); break;

            // Focus
            case SHORTCUTS.FOCUS_CURRENT.toLowerCase(): document.getElementById('current-query')?.focus(); break;
            case SHORTCUTS.FOCUS_NEXT.toLowerCase(): document.getElementById('next-query')?.focus(); break;
            case SHORTCUTS.FOCUS_FRAME_ID.toLowerCase(): document.getElementById('frame-id-input')?.focus(); break;
            case SHORTCUTS.FOCUS_VIDEO_ID.toLowerCase(): document.getElementById('video-id-input')?.focus(); break;

            // Tab Switching
            case SHORTCUTS.SWITCH_TAB_TEXT.toLowerCase(): 
                handleTabSwitchShortcut('text'); 
                break;
            case SHORTCUTS.SWITCH_TAB_ASR.toLowerCase(): 
                handleTabSwitchShortcut('asr'); 
                break;
            case SHORTCUTS.SWITCH_TAB_OCR.toLowerCase(): 
                handleTabSwitchShortcut('ocr'); 
                break;
            case SHORTCUTS.SWITCH_TAB_DESCRIPTION.toLowerCase(): 
                handleTabSwitchShortcut('description'); 
                break;
            case SHORTCUTS.SWITCH_TAB_IMAGE.toLowerCase(): 
                handleTabSwitchShortcut('image'); 
                break;

            default: 
                console.log('❌ No matching shortcut case for:', shortcut);
                break; 
        }
    }
  }, [
      // Only include essential dependencies to prevent unnecessary re-creation
      queriesByTab, activeSearchTab, searchResults, activeCardIndex, viewerResults,
      handleQuerySearch, handleIdSearch, handleSubmit, handleRerankSearch,
      handlePlayVideo, handleNearby,
      isNearbyMode, handleSelectAndSearchNearby,
      isFrameViewerOpen, originalFrame, executeSearch, handleTabSwitchShortcut
    ]);

  // =================================================================================
  // LIFECYCLE HOOKS (useEffect)
  // =================================================================================

  // Effect to run search when URL params change
  // This is now used for restoring state from URL, not triggering search
  useEffect(() => {
    console.log('URL params useEffect triggered');
    const q = searchParams.get('q');
    const models = searchParams.get('models');
    const k = searchParams.get('topK');
    const tab = searchParams.get('tab') || 'text';

    // Sync activeSearchTab with URL params
    if (tab !== activeSearchTab) {
        setActiveSearchTab(tab);
    }

    // Only restore queries from URL on first page load (when not initialized yet)
    // This prevents restoring queries when changing tabs
    if (q && !isPageInitialized) {
        const parsedQueries = q.split('|').map(text => ({ original: text, translated: '' }));
        setQueriesByTab(prev => ({
            ...prev,
            [tab]: parsedQueries
        }));
    }

    // Restore other parameters from URL only on first load
    if (!isPageInitialized) {
        console.log('Restoring parameters from URL:', { k, models, topK, selectedModels: selectedModels.join(',') });
        if (k && k !== topK) {
            console.log('Restoring topK from URL:', k);
            setTopK(k);
        }
        
        if (models && models !== selectedModels.join(',')) {
            console.log('Restoring models from URL:', models);
            setSelectedModels(models.split(','));
        }
    }

    // Mark page as initialized after first load
    if (!isPageInitialized) {
        setIsPageInitialized(true);
    }

  }, [searchParams, activeSearchTab, isPageInitialized]);

  useEffect(() => {
    if (idSearchTrigger) {
        handleIdSearch();
    }
  }, [idSearchTrigger, handleIdSearch]);

  // Sync viewer results with main search results
  useEffect(() => {
    setViewerResults(searchResults);
  }, [searchResults]);

  // Ref to track previous values and prevent infinite loops
  const prevQueriesByTabRef = useRef(queriesByTab);
  const prevImagePreviewsRef = useRef(imagePreviews);
  const prevActiveSearchTabRef = useRef(activeSearchTab);

  // Effect to automatically add or remove query input fields for current tab
  useEffect(() => {
    // Only run if there are actual changes to prevent infinite loops
    const hasQueriesChanged = JSON.stringify(prevQueriesByTabRef.current) !== JSON.stringify(queriesByTab);
    const hasImagePreviewsChanged = JSON.stringify(prevImagePreviewsRef.current) !== JSON.stringify(imagePreviews);
    const hasTabChanged = prevActiveSearchTabRef.current !== activeSearchTab;

    if (!hasQueriesChanged && !hasImagePreviewsChanged && !hasTabChanged) {
      return; // No changes, skip execution
    }

    // Performance monitoring
    console.log('🔄 manageQueryInputs useEffect triggered:', {
      hasQueriesChanged,
      hasImagePreviewsChanged,
      hasTabChanged,
      activeTab: activeSearchTab
    });

    const manageQueryInputs = () => {
        setQueriesByTab(prevQueriesByTab => {
            const currentTabQueries = [...(prevQueriesByTab[activeSearchTab] || [])];
            const lastQueryIndex = currentTabQueries.length - 1;
            const lastQuery = currentTabQueries[lastQueryIndex];
            const isLastQueryFilled = (lastQuery.original && lastQuery.original.trim() !== '') || (imagePreviews[lastQueryIndex]);
            
            if (isLastQueryFilled) {
                const newQueries = [...currentTabQueries, { id: Date.now(), original: '', translated: '' }];
                return {
                    ...prevQueriesByTab,
                    [activeSearchTab]: newQueries
                };
            }
            
            if (currentTabQueries.length > 1) {
                const secondToLastQueryIndex = currentTabQueries.length - 2;
                const isLastQueryEmpty = (!lastQuery.original || lastQuery.original.trim() === '') && !imagePreviews[lastQueryIndex];
                const isSecondToLastEmpty = (!currentTabQueries[secondToLastQueryIndex].original || currentTabQueries[secondToLastQueryIndex].original.trim() === '') && !imagePreviews[secondToLastQueryIndex];
                
                if (isLastQueryEmpty && isSecondToLastEmpty) {
                    const finalQueries = [...currentTabQueries];
                    finalQueries.pop();
                    return {
                        ...prevQueriesByTab,
                        [activeSearchTab]: finalQueries
                    };
                }
            }
            
            return prevQueriesByTab;
        });
    };

    // Update refs after execution
    prevQueriesByTabRef.current = queriesByTab;
    prevImagePreviewsRef.current = imagePreviews;
    prevActiveSearchTabRef.current = activeSearchTab;

    manageQueryInputs();
  }, [queriesByTab, imagePreviews, activeSearchTab]);

  // Ref to track previous translation state and prevent unnecessary API calls
  const prevTranslationStateRef = useRef({
    queries: debouncedQueries,
    language: searchLanguage,
    tab: activeSearchTab
  });

  // Effect for auto-translation using Google Translate API
  useEffect(() => {
    // Only apply translation on the 'text' tab
    if (activeSearchTab !== 'text') {
      prevTranslationStateRef.current = { queries: debouncedQueries, language: searchLanguage, tab: activeSearchTab };
      return;
    }

    // Only run translation if there are actual changes
    const prevState = prevTranslationStateRef.current;
    const hasQueriesChanged = JSON.stringify(prevState.queries) !== JSON.stringify(debouncedQueries);
    const hasLanguageChanged = prevState.language !== searchLanguage;
    const hasTabChanged = prevState.tab !== activeSearchTab;

    if (!hasQueriesChanged && !hasLanguageChanged && !hasTabChanged) {
      return; // No changes, skip translation
    }

    // Skip translation if no queries or if queries are too short
    if (!debouncedQueries || debouncedQueries.length === 0) {
      prevTranslationStateRef.current = { queries: debouncedQueries, language: searchLanguage, tab: activeSearchTab };
      return;
    }

    // Performance monitoring
    console.log('🌐 Translation useEffect triggered:', {
      hasQueriesChanged,
      hasLanguageChanged,
      hasTabChanged,
      queriesCount: debouncedQueries.length,
      activeTab: activeSearchTab
    });

    const translateQueries = async () => {
        let hasChanged = false;
        const translationPromises = debouncedQueries.map(async (query) => {
            // Only translate if query is long enough and doesn't already have a translation
            if (query.original && query.original.length > 2 && !query.translated) {
                // Determine target language based on search language
                const targetLang = searchLanguage === 'vi' ? 'en' : 'vi';
                const sourceLang = searchLanguage === 'vi' ? 'vi' : 'en';
                
                try {
                    const response = await translateApi.translate(query.original, targetLang, sourceLang);
                    const translatedText = response.data.translation;
                    if (translatedText && translatedText !== query.translated) {
                        hasChanged = true;
                        return { ...query, translated: translatedText };
                    }
                } catch (error) {
                    // Silently handle translation errors to avoid console spam
                    console.debug("Translation temporarily unavailable for:", query.original);
                }
            } else if (query.translated && (!query.original || query.original.trim() === '')) {
                // Clear translation if original text is removed
                hasChanged = true;
                return { ...query, translated: '' };
            }
            return query;
        });

        const newQueries = await Promise.all(translationPromises);

        if (hasChanged) {
            setQueriesByTab(currentQueriesByTab => {
                const currentTabQueries = [...(currentQueriesByTab[activeSearchTab] || [])];
                const updatedQueries = currentTabQueries.map(cq => {
                    const nq = newQueries.find(q => q.id === cq.id);
                    return nq ? { ...cq, translated: nq.translated } : cq;
                });
                
                return {
                    ...currentQueriesByTab,
                    [activeSearchTab]: updatedQueries
                };
            });
        }

        // Update ref after translation
        prevTranslationStateRef.current = { queries: debouncedQueries, language: searchLanguage, tab: activeSearchTab };
    };

    translateQueries();
  }, [debouncedQueries, searchLanguage, activeSearchTab]);


  useEffect(() => {
    if(debouncedSketchState) {
        handleSketchSearch(debouncedSketchState);
    }
  }, [debouncedSketchState, handleSketchSearch]);

  useEffect(() => {
      window.addEventListener('keydown', handleKeyPress);
      return () => {
          window.removeEventListener('keydown', handleKeyPress);
      };
  }, [handleKeyPress]);
  
  const handleHistorySelect = (searchItem) => {
      // This function is no longer needed as previousSearchResults is removed.
      // If we want to revert to previous results, we'd need to manage a history state.
      // For now, we'll just clear the current results.
      setSearchResults([]);
      setResultCount(0);
  };

  // Sync viewer results with main search results when not in nearby mode
  useEffect(() => {
    if (!isNearbyMode) {
      setViewerResults(searchResults);
    }
  }, [searchResults, isNearbyMode]);

  // Effect to handle scrolling and highlighting when 'focus' param is in URL
  useEffect(() => {
    const focusId = searchParams.get('focus');
    const focusVideoId = searchParams.get('focusVideo');

    if (focusId && focusVideoId) {
        const indexInResults = searchResults.findIndex(
            (result) => result.id === focusId && result.videoId === focusVideoId
        );

        if (indexInResults !== -1) {
            setActiveCardIndex(indexInResults);
            const cardElement = document.getElementById(`result-card-${focusId}`);
            if (cardElement) {
                cardElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
            toast.info(`Highlighting item ${focusId} in results.`);
        } else {
            toast.warning(`Item ${focusId} not found in current search results.`);
        }
    }
  }, [searchParams, searchResults]);

  return (
    <div className="min-h-screen bg-slate-50 main-container">
      <Toaster position="top-right" richColors />
      <Header
        sidebarOpen={sidebarOpen}
        onSidebarToggle={handleSidebarToggle}
        frameId={frameId}
        onFrameIdChange={(e) => setFrameId(e.target.value)}
        videoId={videoId}
        onVideoIdChange={(e) => setVideoId(e.target.value)}
        onIdSearch={handleIdSearch}
        isSearching={isSearching}
      />
      <div className="flex flex-container">
        {sidebarOpen && (
          <Sidebar
            queries={queriesByTab[activeSearchTab] || queriesByTab.text}
            onQueryChange={handleQueryChange}
            onQuerySearch={handleQuerySearch}
            onRerankSearch={handleRerankSearch}
            onSketchChange={setSketchState}
            advancedSketchOpen={advancedSketchOpen}
            onAdvancedSketchToggle={handleAdvancedSketchToggle}
            topK={topK}
            onTopKChange={handleTopKChange}
            selectedModels={selectedModels}
            onModelChange={handleModelChange}
            searchLanguage={searchLanguage}
            onSearchLanguageChange={handleSearchLanguageChange}
            activeSearchTab={activeSearchTab}
            onTabChange={handleTabChange}
            onImageDrop={handleImageDropSearch}
            onImageUpload={handleImageUpload}
            imagePreviews={imagePreviews}
            onImagePreviewsChange={setImagePreviews}
          />
        )}
        <main className={`p-6 transition-all duration-300 ${
          sidebarOpen && isSubmissionSidebarOpen 
            ? 'w-[calc(100%-40rem)]' 
            : sidebarOpen 
            ? 'w-[calc(100%-20rem)]' 
            : isSubmissionSidebarOpen 
            ? 'w-[calc(100%-20rem)]' 
            : 'w-full'
        }`} onMouseLeave={() => !isFrameViewerOpen && setActiveCardIndex(null)}>
          <SearchResults 
            results={searchResults} 
            isSearching={isSearching} 
            resultCount={resultCount}
            itemsPerRow={itemsPerRow}
            onItemsPerRowChange={setItemsPerRow}
            onRerank={undefined}
            rerankSelection={[]}
            onPlay={handlePlayVideo}
            onNearby={handleNearby}
            onSubmit={handleSubmit}
            onBack={handleBackToPrevious}
            onCardMouseEnter={setActiveCardIndex}
            displayMode={displayMode}
            onDisplayModeChange={setDisplayMode}
            activeCardIndex={activeCardIndex}
            onImageClick={handleImageClick}
          />
        </main>
        <DresSubmissionPanel
            isOpen={isSubmissionSidebarOpen}
            onClose={handleSubmissionSidebarClose}
            submittedItems={submittedItems}
            onRemoveItem={handleRemoveSubmittedItem}
            onReorder={handleReorderSubmittedItems}
            onSelectItem={handleSelectSubmittedItem}
            queryType={queryType}
            onQueryTypeChange={setQueryType}
        />
      </div>

       {/* Floating Action Button to toggle Submission Sidebar */}
       {!isSubmissionSidebarOpen && (
            <div className="fixed bottom-6 right-6 z-50">
                <div className="relative">
                    <Button
                        size="icon"
                        className="rounded-full h-14 w-14 shadow-lg"
                        onClick={() => setIsSubmissionSidebarOpen(true)}
                    >
                        <List className="h-6 w-6" />
                        <span className="sr-only">Open Submission List</span>
                        {submittedItems.length > 0 && (
                            <span className="absolute -top-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full bg-blue-600 text-xs font-bold text-white">
                                {submittedItems.length}
                            </span>
                        )}
                    </Button>
                    <ShortcutHint hint={SHORTCUTS.TOGGLE_SUBMISSION_SIDEBAR} position="top-right" />
                </div>
            </div>
        )}

      
      <FrameViewerDialog
            isOpen={isFrameViewerOpen}
            onClose={handleCloseFrameViewer}
            results={isNearbyMode ? viewerResults : searchResults}
            activeIndex={activeCardIndex}
            onNext={handleNextFrame}
            onPrev={handlePrevFrame}
            onSelect={handleSelectFrameInViewer}
            isNearbyMode={isNearbyMode}
            onFocusResult={handleSelectAndSearchNearby}
            originalFrame={originalFrame}
            onSubmit={handleSubmit}
       />

        <VideoPlayer
            isOpen={!!videoToPlay}
            onClose={() => setVideoToPlay(null)}
            frame={videoToPlay}
        />

        <ImagePreviewDialog
            isOpen={isImagePreviewOpen}
            onClose={() => setIsImagePreviewOpen(false)}
            src={previewImageSrc}
            alt={previewImageAlt}
        />

        {/* RerankUI Modal */}
        {isRerankUIOpen && (
            <RerankUI
                onClose={handleRerankUIClose}
                initialResults={searchResults}
                defaultQuery={activeQueryText}
                onPlayVideo={handlePlayVideo}
                onNearbyFrames={(r) => handleSelectAndSearchNearby(r)}
                onSubmitItem={(r) => handleSubmit(r)}
                onResultsUpdate={(rerankedResults) => {
                    setSearchResults(rerankedResults);
                    setResultCount(rerankedResults.length);
                }}
            />
        )}
    </div>
  );
};

export default HomePage; 