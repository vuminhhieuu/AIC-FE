import React from 'react';
import {
    Dialog,
    DialogContent,
} from "@/components/ui/dialog";

const ImagePreviewDialog = React.memo(({ isOpen, onClose, src, alt }) => {
    const containerRef = React.useRef(null);
    const imgRef = React.useRef(null);

    const [state, setState] = React.useState({
        scale: 1,
        translateX: 0,
        translateY: 0,
        isPanning: false,
        lastX: 0,
        lastY: 0,
    });

    React.useEffect(() => {
        if (!isOpen) {
            setState({ scale: 1, translateX: 0, translateY: 0, isPanning: false, lastX: 0, lastY: 0 });
        }
    }, [isOpen]);

    const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

    const handleWheel = (e) => {
        if (!imgRef.current) return;
        e.preventDefault();

        const zoomIntensity = e.ctrlKey ? 0.0025 : 0.0015;
        const delta = -e.deltaY;
        const newScale = clamp(state.scale * (1 + delta * zoomIntensity), 0.2, 8);

        const rect = imgRef.current.getBoundingClientRect();
        const offsetX = e.clientX - rect.left - rect.width / 2;
        const offsetY = e.clientY - rect.top - rect.height / 2;
        const scaleRatio = newScale / state.scale;

        setState((prev) => ({
            ...prev,
            scale: newScale,
            translateX: prev.translateX - offsetX * (scaleRatio - 1),
            translateY: prev.translateY - offsetY * (scaleRatio - 1),
        }));
    };

    const handleMouseDown = (e) => {
        e.preventDefault();
        setState((prev) => ({ ...prev, isPanning: true, lastX: e.clientX, lastY: e.clientY }));
        document.body.style.cursor = 'grabbing';
    };

    const handleMouseMove = (e) => {
        if (!state.isPanning) return;
        const dx = e.clientX - state.lastX;
        const dy = e.clientY - state.lastY;
        setState((prev) => ({
            ...prev,
            translateX: prev.translateX + dx,
            translateY: prev.translateY + dy,
            lastX: e.clientX,
            lastY: e.clientY,
        }));
    };

    const handleMouseUp = () => {
        if (state.isPanning) {
            setState((prev) => ({ ...prev, isPanning: false }));
            document.body.style.cursor = '';
        }
    };

    const handleDoubleClick = () => {
        setState({ scale: 1, translateX: 0, translateY: 0, isPanning: false, lastX: 0, lastY: 0 });
    };

    const handleBackgroundClick = (e) => {
        // Only close if clicking on the background, not the image
        if (e.target === e.currentTarget) {
            onClose();
        }
    };

    const handleKeyDown = (e) => {
        if (e.key === 'Escape') {
            onClose();
        }
    };

    // Add keyboard listener
    React.useEffect(() => {
        if (isOpen) {
            document.addEventListener('keydown', handleKeyDown);
            return () => document.removeEventListener('keydown', handleKeyDown);
        }
    }, [isOpen]);

    if (!src) return null;

    return (
        <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
            <DialogContent
                ref={containerRef}
                className="max-w-none sm:max-w-none md:max-w-none lg:max-w-none w-screen h-screen p-0 bg-black/20 backdrop-blur-sm border-0 rounded-none shadow-none"
                onWheel={handleWheel}
                onMouseMove={handleMouseMove}
                onMouseUp={handleMouseUp}
                onMouseLeave={handleMouseUp}
            >
                <div 
                    className="w-full h-full overflow-hidden flex items-center justify-center cursor-pointer"
                    onClick={handleBackgroundClick}
                >
                    <img
                        ref={imgRef}
                        src={src}
                        alt={alt || ''}
                        onMouseDown={handleMouseDown}
                        onDoubleClick={handleDoubleClick}
                        onClick={(e) => e.stopPropagation()} // Prevent closing when clicking on image
                        draggable={false}
                        className="select-none"
                        style={{
                            transform: `translate(${state.translateX}px, ${state.translateY}px) scale(${state.scale})`,
                            transformOrigin: 'center center',
                            width: '90vw',
                            height: 'auto',
                            maxHeight: '90vh',
                            objectFit: 'contain',
                            cursor: state.isPanning ? 'grabbing' : (state.scale > 1 ? 'grab' : 'zoom-in'),
                        }}
                    />
                </div>
                
                {/* Close button */}
                <button
                    onClick={onClose}
                    className="absolute top-4 right-4 z-50 bg-black/50 hover:bg-black/70 text-white rounded-full p-2 transition-colors"
                    aria-label="Close preview"
                >
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                </button>

                {/* Instructions */}
                <div className="absolute bottom-4 left-4 text-white/80 text-sm bg-black/50 px-3 py-2 rounded">
                    <div>🖱️ Scroll to zoom • Double-click to reset</div>
                    <div>⌨️ ESC or click outside to close</div>
                </div>
            </DialogContent>
        </Dialog>
    );
}, (prev, next) => prev.isOpen === next.isOpen && prev.src === next.src);

export default ImagePreviewDialog; 