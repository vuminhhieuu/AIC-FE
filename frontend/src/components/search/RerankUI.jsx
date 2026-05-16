import React, { useCallback, useEffect, useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { toast } from 'sonner';
import searchApi from '@/services/searchApi';
import { Play, LayoutGrid, Send, RefreshCw, Loader2 } from 'lucide-react';

const getFrameKey = (frame) => `${frame.videoId}#${frame.id}`;

const FrameResultCard = React.memo(({ frame, onPlay, onNearby, onSubmit }) => {
  return (
    <div className="border rounded-lg overflow-hidden">
      <div className="relative aspect-video bg-slate-200">
        <img
          src={frame.thumbnail}
          alt={`Frame ${frame.id}`}
          className="h-full w-full object-cover"
          loading="lazy"
          decoding="async"
        />
        <Badge className="absolute top-2 right-2 bg-black/60 text-white">{frame.score}</Badge>
      </div>
      <div className="p-3 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <p className="text-sm font-semibold text-slate-900 truncate">{frame.videoId}</p>
          <span className="text-xs text-slate-500 whitespace-nowrap">{frame.timestamp}</span>
        </div>
        <div className="text-xs text-slate-500 flex items-center gap-2">
          {frame.fps ? <span>{frame.fps} fps</span> : null}
        </div>
        <div className="flex gap-2">
          <Button size="icon" variant="outline" className="h-8 w-8" onClick={() => onPlay(frame)}>
            <Play className="h-4 w-4" />
          </Button>
          <Button size="icon" variant="outline" className="h-8 w-8" onClick={() => onNearby(frame)}>
            <LayoutGrid className="h-4 w-4" />
          </Button>
          <Button size="icon" variant="outline" className="h-8 w-8" onClick={() => onSubmit(frame)}>
            <Send className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
});
FrameResultCard.displayName = 'FrameResultCard';

const RerankUI = ({ onClose, initialResults = [], onPlayVideo, onNearbyFrames, onSubmitItem, defaultQuery = '', onResultsUpdate }) => {
  const [query, setQuery] = useState(defaultQuery);
  const [topK, setTopK] = useState(50); // Default top K value
  const [rerankedResults, setRerankedResults] = useState([]);
  const [isProcessing, setIsProcessing] = useState(false);

  useEffect(() => {
    setQuery(defaultQuery);
    setRerankedResults([]);
    // Set default top K to be min of 50 or total results
    setTopK(Math.min(50, initialResults.length));
  }, [defaultQuery, initialResults.length]);

  const handleRerank = useCallback(async () => {
    const trimmedQuery = query?.trim() ?? '';
    if (!trimmedQuery) {
      toast.error('Please enter a query for reranking');
      return;
    }
    if (initialResults.length === 0) {
      toast.error('No frames available to rerank');
      return;
    }

    const actualTopK = Math.min(topK, initialResults.length);
    
    setIsProcessing(true);
    try {
      const response = await searchApi.rerank({
        queryText: trimmedQuery,
        frames: initialResults,
        topK: actualTopK,
      });

      const { results } = response.data;
      setRerankedResults(results);
      toast.success(`Reranked ${results.length} frame(s) (top ${actualTopK})`);
      
      // Update main search results if callback is provided
      if (onResultsUpdate) {
        onResultsUpdate(results);
      }
    } catch (error) {
      console.error('Error during rerank:', error);
      const message = error?.response?.data?.message || error?.message || 'Rerank request failed';
      toast.error(message);
    } finally {
      setIsProcessing(false);
    }
  }, [query, initialResults, topK, onResultsUpdate]);

  const handleResultSubmit = useCallback(
    (frame) => {
      onSubmitItem && onSubmitItem(frame);
    },
    [onSubmitItem]
  );

  const handleResultPlay = useCallback(
    (frame) => {
      onPlayVideo && onPlayVideo(frame);
    },
    [onPlayVideo]
  );

  const handleResultNearby = useCallback(
    (frame) => {
      onNearbyFrames && onNearbyFrames(frame);
    },
    [onNearbyFrames]
  );

  const rerankedCountLabel = rerankedResults.length > 0 ? `${rerankedResults.length} frame(s)` : 'No results yet';
  const displayResults = rerankedResults.length > 0 ? rerankedResults : initialResults;
  const displayCount = rerankedResults.length > 0 ? rerankedResults.length : initialResults.length;

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-6xl w-[95vw]">
        <DialogHeader>
          <DialogTitle>Rerank Search Results</DialogTitle>
          <DialogDescription>
            Use the current query to refine the ranking of search results.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="grid gap-4 lg:grid-cols-[1fr_auto_auto]">
            <div className="space-y-2">
              <Label htmlFor="rerank-query">Query</Label>
              <Input
                id="rerank-query"
                placeholder="Enter the query used for rerank..."
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="rerank-topk">Top K</Label>
              <Input
                id="rerank-topk"
                type="number"
                min="1"
                max={initialResults.length}
                value={topK}
                onChange={(event) => setTopK(Math.max(1, Math.min(parseInt(event.target.value) || 1, initialResults.length)))}
                className="w-20"
                placeholder="50"
              />
              <p className="text-xs text-slate-500">Max: {initialResults.length}</p>
            </div>
            <div className="flex items-center">
              <Button className="w-full" onClick={handleRerank} disabled={isProcessing || initialResults.length === 0}>
                {isProcessing ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <RefreshCw className="mr-2 h-4 w-4" />
                )}
                Run Rerank
              </Button>
            </div>
          </div>

          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">
              {rerankedResults.length > 0 ? 'Reranked Results' : 'Search Results'}
            </h2>
            <div className="flex items-center gap-2">
              {rerankedResults.length > 0 && topK < initialResults.length && (
                <Badge variant="secondary" className="text-xs">
                  Top {topK} of {initialResults.length}
                </Badge>
              )}
              <Badge variant="outline">{displayCount} frame(s)</Badge>
            </div>
          </div>
          <Separator />

          {isProcessing ? (
            <div className="flex h-[60vh] items-center justify-center text-slate-500">
              <Loader2 className="mr-2 h-5 w-5 animate-spin" />
              <span>Running rerank...</span>
            </div>
          ) : (
            <ScrollArea className="h-[60vh] pr-2">
              {displayResults.length === 0 ? (
                <div className="text-sm text-slate-500">No results available.</div>
              ) : (
                <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                  {displayResults.map((frame) => (
                    <FrameResultCard
                      key={`${rerankedResults.length > 0 ? 'reranked-' : ''}${getFrameKey(frame)}`}
                      frame={frame}
                      onPlay={handleResultPlay}
                      onNearby={handleResultNearby}
                      onSubmit={handleResultSubmit}
                    />
                  ))}
                </div>
              )}
            </ScrollArea>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default RerankUI;
