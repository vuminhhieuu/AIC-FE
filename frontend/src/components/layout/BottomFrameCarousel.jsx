import React, { useEffect } from 'react';
import { Sheet, SheetContent, SheetTrigger, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { ChevronUp, ChevronLeft, ChevronRight, Send } from "lucide-react";
import { Slider } from "@/components/ui/slider";
import {
    Carousel,
    CarouselContent,
    CarouselItem,
    CarouselNext,
    CarouselPrevious,
} from "@/components/ui/carousel";

const BottomFrameCarousel = React.memo(({ 
    isOpen, 
    onOpenChange,
    results, 
    activeIndex, 
    onSelect,
    isNearbyMode,
    onFocusResult,
    originalFrame,
    onSubmit
}) => {
    const [api, setApi] = React.useState(null);

    // Handle carousel scroll when active index changes
    React.useEffect(() => {
        if (api) {
            api.scrollTo(activeIndex);
        }
    }, [api, activeIndex]);

    // Handle keyboard shortcuts
    useEffect(() => {
        const handleKeyDown = (e) => {
            if (!isOpen) return;
            
            const isTyping = e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA';
            if (isTyping) return;

            switch(e.key) {
                case 'ArrowLeft':
                    onSelect((activeIndex - 1 + results.length) % results.length);
                    break;
                case 'ArrowRight':
                    onSelect((activeIndex + 1) % results.length);
                    break;
                case 'Home':
                    onSelect(0);
                    break;
                case 'End':
                    onSelect(results.length - 1);
                    break;
                
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isOpen, activeIndex, results, onSelect]);

    if (!results || results.length === 0) {
        return null;
    }

    return (
        <Sheet open={isOpen} onOpenChange={onOpenChange}>
            <SheetContent 
                side="bottom" 
                className="w-full h-50 bg-black/60 backdrop-blur-md p-0"
            >
                <SheetHeader className="p-0">
                    <SheetTitle className="sr-only">Nearby Frames</SheetTitle> 
                </SheetHeader>
                <div className="flex flex-col h-full">
                    {/* Header section */}
                    <div className="px-4 py-2 h-5 flex items-center">
                        <div className="flex justify-between items-center w-full">
                            <div className="flex items-center gap-2">
                                <Button 
                                    variant="ghost" 
                                    size="icon"
                                    onClick={() => onOpenChange(false)}
                                    className="text-white hover:bg-white/20 h-5 w-5 p-0"
                                >
                                    <ChevronUp className="h-4 w-4" />
                                </Button>
                                {isNearbyMode && originalFrame && (
                                    <div className="inline-flex items-center space-x-2 bg-white/10 backdrop-blur-sm px-2 py-0.5 rounded-lg">
                                        <span className="text-white text-xs">Frame:</span>
                                        <span className="text-white font-semibold text-xs">ID: {originalFrame.id}</span>
                                        <span className="text-white/80 text-xs">Video: {originalFrame.videoId}</span>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>                
                    {/* Main carousel section */}
                    <div className="flex-1">
                        <Carousel 
                            setApi={setApi}
                            className="w-full h-30"
                            opts={{
                                align: "center",
                                containScroll: "trimSnaps",
                                loop: true
                            }}
                        >
                            <CarouselContent className="gap-2">
                                {results.map((result, index) => (
                                    <CarouselItem key={`${result.videoId}-${result.id}-${index}`} className="basis-auto">
                                        <div
                                            className={`relative group w-48 flex-shrink-0 cursor-pointer rounded-lg overflow-hidden transition-all duration-300 aspect-video ${
                                                index === activeIndex ? 'border-2 border-white shadow-xl scale-105' : 'border border-transparent opacity-70 hover:opacity-100'
                                            }`}
                                            onClick={() => onSelect(index)}
                                        >
                                            <img 
                                                src={`${result.thumbnail}?t=${Date.now()}`} 
                                                alt={`thumbnail ${result.id}`} 
                                                className="w-full h-full object-cover"
                                                loading={Math.abs(index - activeIndex) <= 5 ? "eager" : "lazy"}
                                            />
                                            
                                            {/* Frame ID overlay */}
                                            <div className="absolute bottom-1 left-1 bg-black/70 text-white text-[10px] px-1.5 py-0.5 rounded">
                                                ID: {result.id}
                                            </div>
                                            
                                            {/* Distance indicator for nearby mode */}
                                            {isNearbyMode && originalFrame && (
                                                <div className="absolute top-1 right-1 bg-black/70 text-white text-[10px] px-1.5 py-0.5 rounded">
                                                    {Math.abs(parseInt(result.id) - parseInt(originalFrame.id))}
                                                </div>
                                            )}
                                            
                                            {isNearbyMode && (
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    className="absolute top-1 right-6 h-6 w-6 bg-black/40 text-white/80 hover:bg-black/70 hover:text-white opacity-0 group-hover:opacity-100 transition-opacity"
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        onSubmit(result);
                                                    }}
                                                >
                                                    <Send className="h-4 w-4" />
                                                </Button>
                                            )}
                                        </div>
                                    </CarouselItem>
                                ))}
                            </CarouselContent>
                            <CarouselPrevious 
                                onClick={() => onSelect((activeIndex - 1 + results.length) % results.length)}
                                className="text-white h-6 w-6 -left-2"
                            />
                            <CarouselNext 
                                onClick={() => onSelect((activeIndex + 1) % results.length)}
                                className="text-white h-6 w-6 -right-2"
                            />
                        </Carousel>
                    </div>

                    {/* Bottom slider section */}
                    <div className="px-4 h-8 flex items-center border-t border-white/10">
                        <Slider
                            value={[activeIndex]}
                            min={0}
                            max={results.length - 1}
                            step={1}
                            className="w-full"
                            onValueChange={([value]) => onSelect(value)}
                            variant="timeline"
                        />
                    </div>
                </div>
            </SheetContent>
        </Sheet>
    );
}, (prevProps, nextProps) => {
  // Custom comparison for BottomFrameCarousel - only re-render if essential props change
  return (
    prevProps.isOpen === nextProps.isOpen &&
    prevProps.results === nextProps.results &&
    prevProps.activeIndex === nextProps.activeIndex &&
    prevProps.isNearbyMode === nextProps.isNearbyMode &&
    prevProps.originalFrame === nextProps.originalFrame
  );
});

export default BottomFrameCarousel;
