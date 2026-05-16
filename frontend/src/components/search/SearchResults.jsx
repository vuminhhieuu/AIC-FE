import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { SHORTCUTS, UI_TEXT } from '@/config/constants';
import { Loader2, RotateCcw, Rows3 } from 'lucide-react';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import ShortcutHint from '@/components/ui/ShortcutHint';
import { Badge } from '@/components/ui/badge';
import { Play, LayoutGrid, Send } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';


const gridColsMap = {
    5: 'lg:grid-cols-5',
    6: 'lg:grid-cols-6',
    8: 'lg:grid-cols-8',
    10: 'lg:grid-cols-10',
};


const ResultCard = React.memo(({ result, isSelected, isActive, onToggle, onFocus, onPlay, onNearby, onSubmit, onCardMouseEnter, onImageClick }) => {
    const cardRef = React.useRef(null);

    const handleDragStart = (e) => {
        // Set data to be transferred
        e.dataTransfer.setData('text/uri-list', result.thumbnail);
        e.dataTransfer.setData('application/json', JSON.stringify(result));
    };

    return (
        <div 
            id={`result-card-${result.id}`}
            className={`border rounded-lg overflow-hidden group transition-all duration-200 relative ${isSelected ? 'border-4 border-blue-500 shadow-lg' : ''} ${isActive ? 'ring-2 ring-offset-2 ring-green-500' : ''}`}
            onMouseEnter={onCardMouseEnter}
            draggable={true}
            onDragStart={handleDragStart}
        >
            <div className="relative cursor-pointer" onClick={() => onImageClick ? onImageClick(result) : onFocus()}>
                <div className="w-full aspect-video bg-slate-200 flex items-center justify-center overflow-hidden">
                    <img 
                        src={result.thumbnail} 
                        alt={`Frame ${result.id}`} 
                        className="w-full h-full object-cover" 
                        loading="lazy"
                        decoding="async"
                    />
                </div>
                <Badge className="absolute top-2 right-2 bg-black/50 text-white">
                    {result.score}
                </Badge>
            </div>
            <div className="p-3">
                <p className="text-sm font-semibold text-slate-800 truncate">{result.videoId}</p>
                <div className="grid grid-cols-3 gap-1 mt-2">
                    <Button size="icon" variant="outline" className="h-8 w-8" onClick={() => onPlay(result)}><Play className="h-4 w-4" /></Button>
                    <Button size="icon" variant="outline" className="h-8 w-8" onClick={() => onNearby(result)}><LayoutGrid className="h-4 w-4" /></Button>
                    <Button size="icon" variant="outline" className="h-8 w-8" onClick={() => onSubmit(result)}><Send className="h-4 w-4" /></Button>
                </div>
            </div>
        </div>
    );
}, (prevProps, nextProps) => {
  // Custom comparison for ResultCard - only re-render if essential props change
  return (
    prevProps.result.id === nextProps.result.id &&
    prevProps.result.videoId === nextProps.result.videoId &&
    prevProps.isSelected === nextProps.isSelected &&
    prevProps.isActive === nextProps.isActive
  );
});

const ResultsSkeleton = ({ items }) => (
    <div className={`grid grid-cols-1 md:grid-cols-2 ${gridColsMap[items] || 'lg:grid-cols-5'} gap-4`}>
        {Array.from({ length: items }).map((_, index) => (
            <div key={index} className="border rounded-lg overflow-hidden">
                <Skeleton className="w-full aspect-video" />
                <div className="p-3 space-y-2">
                    <Skeleton className="h-4 w-3/4" />
                    <Skeleton className="h-3 w-1/2" />
                    <div className="flex space-x-1">
                        <Skeleton className="h-8 w-8 rounded-md" />
                        <Skeleton className="h-8 w-8 rounded-md" />
                        <Skeleton className="h-8 w-8 rounded-md" />
                        <Skeleton className="h-8 w-8 rounded-md" />
                    </div>
                </div>
            </div>
        ))}
    </div>
);


const SearchResults = ({ results, isSearching, resultCount, itemsPerRow, onItemsPerRowChange, onRerank, rerankSelection, onFocus, onPlay, onNearby, onSubmit, previousResultsAvailable, onBack, onCardMouseEnter, displayMode, onDisplayModeChange, activeCardIndex, onImageClick }) => {

  const clusteredResults = React.useMemo(() => {
    if (displayMode !== 'cluster') return null;
    return results.reduce((acc, result) => {
        acc[result.videoId] = acc[result.videoId] || [];
        acc[result.videoId].push(result);
        return acc;
    }, {});
  }, [results, displayMode]);

  if (isSearching) {
      return (
          <Card>
              <CardHeader>
                  <CardTitle className="flex items-center">
                    <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                    {UI_TEXT.SEARCHING}
                  </CardTitle>
              </CardHeader>
              <CardContent>
                  <ResultsSkeleton items={itemsPerRow} />
              </CardContent>
          </Card>
      );
  }

  if (results.length === 0) {
    return (
        <div className="text-center py-20">
            <p className="text-slate-500">{UI_TEXT.NO_RESULTS}</p>
        </div>
    );
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <div className="flex items-center space-x-4">
            <CardTitle>{UI_TEXT.RESULTS_FOUND(resultCount)}</CardTitle>
            {previousResultsAvailable && (
                <div className="relative">
                    <Button variant="outline" onClick={onBack}>
                        <RotateCcw className="h-4 w-4 mr-2" />
                        {UI_TEXT.BACK_TO_PREVIOUS}
                    </Button>
                    <ShortcutHint hint={SHORTCUTS.BACK_TO_RESULTS} position="top-left" />
                </div>
            )}
        </div>
        <div className="flex items-center space-x-4">
             <ToggleGroup type="single" value={displayMode} onValueChange={(val) => val && onDisplayModeChange(val)} aria-label="Display Mode">
                <ToggleGroupItem value="grid" aria-label="Grid view">
                    <LayoutGrid className="h-4 w-4" />
                </ToggleGroupItem>
                <ToggleGroupItem value="cluster" aria-label="Cluster view">
                    <Rows3 className="h-4 w-4" />
                </ToggleGroupItem>
            </ToggleGroup>
             <div className="flex items-center space-x-2">
                <Label htmlFor="items-per-row" className="text-sm font-medium">{UI_TEXT.ITEMS_PER_ROW}</Label>
                <Select value={String(itemsPerRow)} onValueChange={(value) => onItemsPerRowChange(Number(value))} disabled={displayMode === 'cluster'}>
                    <SelectTrigger className="w-24">
                        <SelectValue placeholder="Select" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="5">5</SelectItem>
                        <SelectItem value="6">6</SelectItem>
                        <SelectItem value="8">8</SelectItem>
                        <SelectItem value="10">10</SelectItem>
                    </SelectContent>
                </Select>
            </div>
        </div>
      </CardHeader>
      <CardContent>
        {displayMode === 'grid' ? (
            <div className={`grid ${gridColsMap[itemsPerRow]} gap-4`}>
                {results.map((result, index) => (
                    <ResultCard 
                        key={`${result.videoId}-${result.id}-${index}`}
                        result={result} 
                        isSelected={rerankSelection.some(item => item.id === result.id && item.videoId === result.videoId)}
                        isActive={index === activeCardIndex}
                        onToggle={onRerank}
                        onFocus={() => onFocus(index)}
                        onPlay={() => onPlay(result)}
                        onNearby={() => onNearby(result)}
                        onSubmit={() => onSubmit(result)}
                        onCardMouseEnter={() => onCardMouseEnter(index)}
                        onImageClick={onImageClick}
                    />
                ))}
            </div>
        ) : (
            <div className="space-y-6">
                {clusteredResults && Object.entries(clusteredResults).map(([videoId, videoResults]) => (
                    <div key={videoId}>
                        <h3 className="text-lg font-bold mb-2 pl-2 border-l-4 border-slate-800">{videoId}</h3>
                        <div className="flex overflow-x-auto space-x-4 p-2 -ml-2">
                            {videoResults.map((result, index) => (
                                <div className="min-w-[220px]" key={`${result.videoId}-${result.id}-${index}`}>
                                    <ResultCard 
                                        result={result} 
                                        isSelected={rerankSelection.some(item => item.id === result.id && item.videoId === result.videoId)}
                                        isActive={results.findIndex(r => r.id === result.id && r.videoId === result.videoId) === activeCardIndex}
                                        onToggle={onRerank}
                                        onFocus={() => onFocus(results.findIndex(r => r.id === result.id && r.videoId === result.videoId))}
                                        onPlay={() => onPlay(result)}
                                        onNearby={() => onNearby(result)}
                                        onSubmit={() => onSubmit(result)}
                                        onCardMouseEnter={() => onCardMouseEnter(results.findIndex(r => r.id === result.id && r.videoId === result.videoId))}
                                        onImageClick={onImageClick}
                                    />
                                </div>
                            ))}
                        </div>
                    </div>
                ))}
            </div>
        )}
      </CardContent>
    </Card>
  );
};

// Memoize SearchResults component to prevent unnecessary re-renders
const MemoizedSearchResults = React.memo(SearchResults, (prevProps, nextProps) => {
  // Custom comparison function to determine if re-render is needed
  return (
    prevProps.results === nextProps.results &&
    prevProps.isSearching === nextProps.isSearching &&
    prevProps.resultCount === nextProps.resultCount &&
    prevProps.itemsPerRow === nextProps.itemsPerRow &&
    prevProps.rerankSelection === nextProps.rerankSelection &&
    prevProps.displayMode === nextProps.displayMode &&
    prevProps.activeCardIndex === nextProps.activeCardIndex
  );
});

export default MemoizedSearchResults; 