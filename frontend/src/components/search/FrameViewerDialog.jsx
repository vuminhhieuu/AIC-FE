import React from 'react';
import BottomFrameCarousel from '@/components/layout/BottomFrameCarousel';

const FrameViewerDialog = React.memo(({ 
    isOpen, 
    onClose, 
    results, 
    activeIndex, 
    onSelect,
    isNearbyMode,
    onFocusResult,
    originalFrame,
    onSubmit
}) => {
    return (
        <BottomFrameCarousel 
            isOpen={isOpen}
            onOpenChange={(open) => !open && onClose()}
            results={results}
            activeIndex={activeIndex}
            onSelect={onSelect}
            isNearbyMode={isNearbyMode}
            onFocusResult={onFocusResult}
            originalFrame={originalFrame}
            onSubmit={onSubmit}
        />
    );
}, (prevProps, nextProps) => {
  // Custom comparison for FrameViewerDialog - only re-render if essential props change
  return (
    prevProps.isOpen === nextProps.isOpen &&
    prevProps.results === nextProps.results &&
    prevProps.activeIndex === nextProps.activeIndex &&
    prevProps.isNearbyMode === nextProps.isNearbyMode &&
    prevProps.originalFrame === nextProps.originalFrame
  );
});

export default FrameViewerDialog; 