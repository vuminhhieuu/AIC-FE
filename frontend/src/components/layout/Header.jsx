import React from 'react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Menu, Search } from 'lucide-react';
import { SHORTCUTS, UI_TEXT } from '@/config/constants';
import ShortcutHint from '@/components/ui/ShortcutHint';

const Header = React.memo(({
  onSidebarToggle,
  frameId,
  onFrameIdChange,
  videoId,
  onVideoIdChange,
  onIdSearch,
  isSearching,
}) => {
    
    // This component receives onFrameIdChange and onVideoIdChange.
    // To handle a combined input, we need to parse the value and call the appropriate handler.
    // This logic should ideally be in the parent, but for a quick fix, we can handle it here.
    const handleCombinedIdChange = (e) => {
        const [frame, video] = e.target.value.split(',');
        onFrameIdChange({ target: { value: frame || '' } });
        if (video !== undefined) {
            onVideoIdChange({ target: { value: video } });
        }
    };

    const handleKeyDown = (e) => {
        // Only trigger search if Enter is pressed WITHOUT any modifier keys
        if (e.key === 'Enter' && !e.ctrlKey && !e.shiftKey && !e.altKey) {
            e.preventDefault();
            onIdSearch();
        }
    };

    return (
        <header className="flex items-center justify-between h-16 px-4 bg-white border-b border-slate-200 sticky top-0 z-10">
            <div className="flex items-center gap-4">
                <div className="relative">
                    <Button variant="ghost" size="icon" onClick={onSidebarToggle}>
                        <Menu className="h-6 w-6" />
                    </Button>
                    <ShortcutHint hint={SHORTCUTS.TOGGLE_SIDEBAR} />
                </div>
                <h1 className="text-xl font-semibold">{UI_TEXT.HEADER_TITLE}</h1>
            </div>
            <div className="flex-1 flex justify-center px-4">
                <div className="relative w-full max-w-xl flex items-center space-x-2">
                    <div className="relative">
                        <Input
                            id="frame-id-input"
                            placeholder="Frame ID"
                            value={frameId}
                            onChange={onFrameIdChange}
                            onKeyDown={handleKeyDown}
                            className="w-48 h-9"
                            disabled={isSearching}
                        />
                         <ShortcutHint hint={SHORTCUTS.FOCUS_FRAME_ID} />
                    </div>
                    <div className="relative">
                        <Input
                            id="video-id-input"
                            placeholder="Video ID"
                            value={videoId}
                            onChange={onVideoIdChange}
                            onKeyDown={handleKeyDown}
                            className="w-48 h-9"
                            disabled={isSearching}
                        />
                         <ShortcutHint hint={SHORTCUTS.FOCUS_VIDEO_ID} />
                    </div>
                    <div className="relative">
                        <Button onClick={onIdSearch} disabled={isSearching}>
                            <Search className="h-4 w-4 mr-2" />
                            {UI_TEXT.FIND}
                        </Button>
                        <ShortcutHint hint={SHORTCUTS.FIND_BY_ID} />
                    </div>
                </div>
            </div>
             <div className="w-64 flex justify-end items-center">
                <span className="text-sm text-slate-500">AI Challenge 2025</span>
            </div>
        </header>
    );
}, (prevProps, nextProps) => {
  // Custom comparison for Header - only re-render if essential props change
  return (
    prevProps.frameId === nextProps.frameId &&
    prevProps.videoId === nextProps.videoId &&
    prevProps.isSearching === nextProps.isSearching
  );
});

export default Header; 