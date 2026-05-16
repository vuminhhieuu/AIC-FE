import React, { useState, useEffect, useMemo } from 'react';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Loader2, X } from 'lucide-react';

const sanitizeNumericValue = (value) => {
  if (value === null || value === undefined) {
    return null;
  }
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value;
  }
  if (typeof value === 'string') {
    const parsed = parseFloat(value.replace(/[^\d.]/g, ''));
    if (Number.isFinite(parsed)) {
      return parsed;
    }
  }
  return null;
};

const VideoPlayer = React.memo(({ isOpen, onClose, frame }) => {
  const videoId = frame?.videoId;
  const frameId = frame?.id;
  const [videoInfo, setVideoInfo] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [playerReady, setPlayerReady] = useState(false);

  const frameTimestamp = useMemo(() => {
    const candidates = [
      frame?.timestampSeconds,
      frame?.metadata?.timestamp,
      frame?.metadata?.pts_time,
      frame?.metadata?.ptsTime,
      frame?.timestamp,
    ];

    for (const candidate of candidates) {
      const value = sanitizeNumericValue(candidate);
      if (value !== null) {
        return Math.max(0, value);
      }
    }

    return 0;
  }, [frame]);

  const frameFps = useMemo(() => {
    const candidates = [frame?.fps, frame?.metadata?.fps];
    for (const candidate of candidates) {
      const value = sanitizeNumericValue(candidate);
      if (value !== null) {
        return value;
      }
    }
    return null;
  }, [frame]);

  // Load video information from JSON file
  useEffect(() => {
    if (!isOpen || !videoId) return;

    const loadVideoInfo = async () => {
      setLoading(true);
      setError(null);

      try {
        // Import the JSON file dynamically from two possible locations
        const primaryGlobs = import.meta.glob('@/assets/media-info/*.json');
        const secondaryGlobs = import.meta.glob('@/assets/media-info-b2/*.json');

        const findAndLoadJson = async (globs, id) => {
          const match = Object.keys(globs).find((key) => key.endsWith(`/${id}.json`));
          if (match) {
            const mod = await globs[match]();
            console.log(`📥 Loaded media info for ${id} from ${match}`);
            return mod.default;
          }
          return null;
        };

        let info = await findAndLoadJson(primaryGlobs, videoId);
        if (!info) {
          info = await findAndLoadJson(secondaryGlobs, videoId);
        }
        if (!info) {
          throw new Error(`Media info not found for ${videoId} in either assets folder`);
        }

        setVideoInfo(info);
        setPlayerReady(true);
      } catch (err) {
        console.error('Error loading video info:', err);

        // Try to provide a fallback with basic info
        const fallbackInfo = {
          title: `Video ${videoId}`,
          description: 'Video information not available',
        };

        setVideoInfo(fallbackInfo);
        setError(`Video information not found for ${videoId}. Using fallback data.`);
        setPlayerReady(true);
      } finally {
        setLoading(false);
      }
    };

    loadVideoInfo();
  }, [isOpen, videoId]);

  // Get timestamp for frame sync (from backend metadata)
  const getFrameTimestampForPlayer = () => {
    if (!frameId || frameTimestamp === null) return 0;
    return Math.floor(frameTimestamp);
  };

  // YouTube player configuration
  const getYouTubeEmbedUrl = () => {
    if (!videoInfo?.watch_url) return null;

    // Extract video ID from YouTube URL
    const url = videoInfo.watch_url;
    const videoIdMatch = url.match(/[?&]v=([^&]+)/);
    const videoIdFromUrl = videoIdMatch ? videoIdMatch[1] : null;

    if (!videoIdFromUrl) return null;

    const timestamp = getFrameTimestampForPlayer();
    return `https://www.youtube.com/embed/${videoIdFromUrl}?start=${timestamp}&autoplay=1&rel=0`;
  };

  const handleClose = () => {
    setVideoInfo(null);
    setPlayerReady(false);
    setError(null);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="w-[95vw] h-[60vh] max-w-none max-h-none p-0 bg-black border-0">
        <DialogTitle className="sr-only">
          {videoInfo?.title || `Video ${videoId}`}
        </DialogTitle>
        <div className="relative w-full h-full">
          {/* Close button */}
          <button
            onClick={handleClose}
            className="absolute top-4 right-4 z-50 text-white hover:text-gray-300 transition-colors"
          >
            <X className="h-6 w-6" />
          </button>

          {loading && (
            <div className="flex items-center justify-center h-full text-white">
              <Loader2 className="h-8 w-8 animate-spin" />
              <span className="ml-2">Loading video information...</span>
            </div>
          )}

          {videoInfo && playerReady && (
            <div className="w-full h-full">
              {/* Debug info - show timestamp being used */}
              {frameTimestamp !== null && (
                <div className="absolute top-16 left-4 z-40 bg-black/70 text-white px-3 py-1 rounded text-sm space-y-1">
                  <div className="space-x-2">
                    <span>Frame {frameId}</span>
                    <span>→ {frameTimestamp.toFixed(2)}s</span>
                    <span>VideoID {videoId}</span>
                    {frameFps ? <span>({frameFps.toFixed(0)} fps)</span> : null}
                  </div>

                  {/* ➕ Hiển thị YouTube URL */}
                  {videoInfo?.watch_url && (
                    <a
                      href={videoInfo.watch_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block text-blue-400 hover:text-blue-300 underline mt-1"
                    >
                      {videoInfo.watch_url}
                    </a>
                  )}
                </div>
              )}


              {/* YouTube Player */}
              <div className="relative w-full h-full bg-black">
                {getYouTubeEmbedUrl() ? (
                  <iframe
                    src={getYouTubeEmbedUrl()}
                    title={videoInfo.title || `Video ${videoId}`}
                    className="w-full h-full"
                    frameBorder="0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                ) : (
                  <div className="flex items-center justify-center h-full text-white">
                    <div className="text-center">
                      <p>Video not available</p>
                      {error ? (
                        <p className="text-sm text-red-300 mt-2">{error}</p>
                      ) : null}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}, (prevProps, nextProps) => (
  prevProps.isOpen === nextProps.isOpen &&
  prevProps.frame === nextProps.frame
));

export default VideoPlayer;