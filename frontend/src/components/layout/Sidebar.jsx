import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Search, Settings, Mic, Image as ImageIcon, X, Upload } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Checkbox } from '@/components/ui/checkbox';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import SimRecorder from '@/components/tools/SimRecorder';
import { SHORTCUTS, UI_TEXT, API_CONFIG } from '@/config/constants';
import ShortcutHint from '@/components/ui/ShortcutHint';
import searchApi from '@/services/searchApi';


// Check for Speech Recognition support once, outside the component.
const HAS_SPEECH_RECOGNITION_SUPPORT = !!(window.SpeechRecognition || window.webkitSpeechRecognition);


const useSpeechRecognition = ({ lang }) => {
    const [text, setText] = useState('');
    const [isListening, setIsListening] = useState(false);
    const recognitionRef = useRef(null);

    useEffect(() => {
        if (!HAS_SPEECH_RECOGNITION_SUPPORT) return;

        const recognition = new (window.SpeechRecognition || window.webkitSpeechRecognition)();
        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.lang = lang === 'vi' ? 'vi-VN' : 'en-US';

        recognition.onresult = (event) => {
            const transcript = Array.from(event.results)
                .map(result => result[0])
                .map(result => result.transcript)
                .join('');
            setText(transcript);
        };
        
        recognition.onend = () => {
            setIsListening(false);
        };

        recognitionRef.current = recognition;
    }, [lang]);

    const startListening = () => {
        if (recognitionRef.current) {
            setIsListening(true);
            recognitionRef.current.start();
        }
    };
    const stopListening = () => {
        if (recognitionRef.current) {
            setIsListening(false);
            recognitionRef.current.stop();
        }
    };

    return { text, setText, isListening, startListening, stopListening };
};


const useDebounce = (value, delay) => {
    const [debouncedValue, setDebouncedValue] = useState(value);

    useEffect(() => {
        const handler = setTimeout(() => {
            setDebouncedValue(value);
        }, delay);

        return () => {
            clearTimeout(handler);
        };
    }, [value, delay]);

    return debouncedValue;
};


const InputWithTranslate = React.memo(({ id, placeholder, value, onChange, onKeyDown, disabled, hasRecognitionSupport, onMicClick, isListening, translationSuggestion, onTranslateAccept }) => {
    return (
        <div className="relative">
            <Input
                id={id}
                placeholder={placeholder}
                value={value}
                onChange={onChange}
                onKeyDown={onKeyDown}
                className="w-full text-sm pr-12"
                disabled={disabled}
            />
            <div className="absolute right-1 top-1/2 -translate-y-1/2 flex items-center space-x-1">
                 {hasRecognitionSupport && (
                    <Button
                        size="icon"
                        variant="ghost"
                        className="h-7 w-7"
                        onClick={onMicClick}
                        disabled={disabled}
                    >
                        {isListening ? (
                            <div className="w-4 h-4 rounded-full bg-red-500 animate-pulse"></div>
                        ) : (
                            <Mic className="h-4 w-4" />
                        )}
                    </Button>
                )}
            </div>
        </div>
    );
}, (prevProps, nextProps) => {
  // Custom comparison for InputWithTranslate - only re-render if essential props change
  return (
    prevProps.value === nextProps.value &&
    prevProps.disabled === nextProps.disabled &&
    prevProps.isListening === nextProps.isListening &&
    prevProps.translationSuggestion === nextProps.translationSuggestion
  );
});

const TranslationSuggestion = ({ translation, onDismiss }) => {
    if (!translation) return null;
    
    return (
        <div className="mt-2 p-2 bg-slate-800/90 backdrop-blur-sm text-white text-xs rounded shadow-lg border border-slate-700 translation-suggestion">
            <div className="flex items-center justify-between">
                <span className="flex-1 break-words">{translation}</span>
                <button 
                    className="text-slate-400 hover:text-slate-200 text-xs ml-2"
                    onClick={onDismiss}
                >
                    ×
                </button>
            </div>
        </div>
    );
};


const ImageUpload = ({ imagePreview, onImageUpload, onImageRemove, disabled, onImageDrop, index }) => {
    const handleDragOver = (e) => {
        e.preventDefault(); // Necessary to allow dropping
    };

    const handleDrop = (e) => {
        e.preventDefault();
        // Check for dragged files
        if (e.dataTransfer.files && e.dataTransfer.files[0]) {
            // If it's a file from the user's desktop, handle it as an upload
            onImageUpload({ target: { files: e.dataTransfer.files } });
        } else {
            // Check for dragged URL from our results
            const imageUrl = e.dataTransfer.getData('text/uri-list');
            if (imageUrl) {
                onImageDrop(imageUrl, index);
            }
        }
    };

    return (
        <div className="relative">
            <input
                type="file"
                id="image-upload-input"
                className="hidden"
                onChange={onImageUpload}
                accept="image/*"
                disabled={disabled}
            />
            <div
                className={`w-full h-20 border-2 border-dashed rounded-lg flex items-center justify-center cursor-pointer transition-colors ${
                    disabled ? 'bg-gray-50 border-gray-200' : 'hover:border-blue-500 hover:bg-blue-50'
                }`}
                onClick={() => !disabled && document.getElementById('image-upload-input').click()}
                onDragOver={handleDragOver}
                onDrop={handleDrop}
            >
                {imagePreview ? (
                    <div className="relative w-full h-full">
                        <img src={imagePreview} alt="Preview" className="w-full h-full object-contain" />
                        {!disabled && (
                            <button
                                onClick={(e) => {
                                    e.stopPropagation();
                                    onImageRemove();
                                }}
                                className="absolute top-1 right-1 p-1 bg-red-500 rounded-full text-white hover:bg-red-600"
                            >
                                <X className="h-3 w-3" />
                            </button>
                        )}
                    </div>
                ) : (
                    <div className="flex flex-col items-center gap-1 text-gray-500">
                        <Upload className="h-5 w-5" />
                        <span className="text-xs">{UI_TEXT.SIDEBAR_IMAGE_UPLOAD_PROMPT}</span>
                    </div>
                )}
            </div>
        </div>
    );
};



const Sidebar = React.memo(({
  queries,
  onQueryChange,
  onQuerySearch,
  onRerankSearch,
  rerankCount,
  onSketchChange,
  advancedSketchOpen,
  onAdvancedSketchToggle,
  topK,
  onTopKChange,
  selectedModels,
  onModelChange,
  searchLanguage,
  onSearchLanguageChange,
  activeSearchTab,
  onTabChange,
  onImageDrop,
  onImageUpload,
  imagePreviews,
  onImagePreviewsChange,
}) => {
  const [activeMicIndex, setActiveMicIndex] = useState(null);
  const [dismissedTranslations, setDismissedTranslations] = useState({});
  const { text: voiceText, setText: setVoiceText, isListening, startListening, stopListening } = useSpeechRecognition({ lang: searchLanguage });


  useEffect(() => {
      if(voiceText && activeMicIndex !== null) {
          onQueryChange(activeMicIndex, voiceText, undefined);
          // Clear text after applying to avoid re-applying on next render
          setVoiceText(''); 
      }
  }, [voiceText, activeMicIndex, onQueryChange, setVoiceText]);

  // Simple approach: just track dismissed state without complex logic
  const handleDismissTranslation = useCallback((index) => {
      setDismissedTranslations(prev => ({...prev, [index]: true}));
  }, []);

  // Simple approach: just track dismissed state

  const handleImageUpload = (e, index) => {
    const file = e.target.files[0];
    if (file) {
        // Call the parent's image upload handler
        if (onImageUpload) {
            onImageUpload(file, index);
        } else {
            // Fallback to old logic if onImageUpload is not provided
            const reader = new FileReader();
            reader.onloadend = () => {
                onImagePreviewsChange(prev => ({...prev, [index]: reader.result}));
            };
            reader.readAsDataURL(file);
        }
        console.log(`Image for frame ${index} selected:`, file.name);
    }
  };

  const handleMicClick = (index) => {
    if(isListening && activeMicIndex === index) {
        stopListening();
        setActiveMicIndex(null);
    } else {
        setVoiceText('');
        onQueryChange(index, '');
        setActiveMicIndex(index);
        startListening();
    }
  };
  


  const modelOptions = [
      { id: 'clip', label: UI_TEXT.SIDEBAR_MODEL_A },
      { id: 'beit3', label: UI_TEXT.SIDEBAR_MODEL_B },
      { id: 'siglip', label: UI_TEXT.SIDEBAR_MODEL_C },
      { id: 'pecore', label: UI_TEXT.SIDEBAR_MODEL_D },
  ];

  return (
    <aside className="w-80 bg-white border-r border-slate-200 h-[calc(100vh-69px)] flex flex-col sticky-sidebar">
        <div className="flex-1 overflow-y-auto">
            {/* === Khu vực 1: Cài đặt tìm kiếm === */}
            <div className="p-4 space-y-4 border-b">
                <h3 className="font-semibold flex items-center">
                  <Settings className="h-4 w-4 mr-2" />
                  <span>Search Settings</span>
                </h3>

                {/* Search Model */}
                <div className="space-y-2">
                    <Label className="text-xs font-medium">{UI_TEXT.SIDEBAR_SEARCH_MODEL}</Label>
                    <div className="grid grid-cols-2 gap-x-4 gap-y-2">
                        {modelOptions.map(option => (
                            <div key={option.id} className="flex items-center space-x-2">
                                <Checkbox
                                    id={`model-${option.id}`}
                                    checked={selectedModels.includes(option.id)}
                                    onCheckedChange={() => onModelChange(option.id)}
                                />
                                <Label htmlFor={`model-${option.id}`} className="text-sm font-normal cursor-pointer">
                                    {option.label}
                                </Label>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Top K & Language */}
                <div className="grid grid-cols-2 gap-x-4 items-end">
                    <div className="space-y-2">
                         <Label htmlFor="top-k" className="text-xs font-medium">{UI_TEXT.SIDEBAR_TOP_K_LABEL}</Label>
                         <div className="relative">
                            <Input
                              id="top-k"
                              type="number"
                              placeholder={UI_TEXT.SIDEBAR_TOP_K_PLACEHOLDER}
                              value={topK}
                              onChange={onTopKChange}
                              className="w-full text-sm"
                            />
                        </div>
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="search-lang-select" className="text-xs font-medium">Search Language</Label>
                        <Select value={searchLanguage} onValueChange={onSearchLanguageChange}>
                            <SelectTrigger id="search-lang-select">
                                <SelectValue placeholder="Select language" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="vi">Vietnamese</SelectItem>
                                <SelectItem value="en">English</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                </div>
            </div>

            {/* === Khu vực 2: Phương thức tìm kiếm === */}
            <div className="p-4 space-y-4">
                 <h3 className="font-semibold flex items-center">
                  <Search className="h-4 w-4 mr-2" />
                  <span>Search Input</span>
                </h3>
                
                {/* Advanced Sketch Toggle */}
                <div className="flex items-center justify-between">
                    <Label htmlFor="advanced-sketch-toggle" className="flex items-center cursor-pointer text-sm font-medium">
                        <ImageIcon className="h-4 w-4 mr-2" />
                        <span>{UI_TEXT.SIDEBAR_ADVANCED_SKETCH}</span>
                    </Label>
                     <div className="relative">
                        <Switch
                            id="advanced-sketch-toggle"
                            checked={advancedSketchOpen}
                            onCheckedChange={onAdvancedSketchToggle}
                        />
                        <ShortcutHint hint={SHORTCUTS.TOGGLE_ADVANCE} />
                    </div>
                </div>
                
                {/* Search Inputs: Always visible now */}
                <div className="space-y-4">
                    <Tabs defaultValue="text" className="w-full" value={activeSearchTab} onValueChange={onTabChange}>
                        <TabsList className="grid w-full grid-cols-5 h-auto">
                            <TabsTrigger value="text" className="relative flex items-center justify-center text-xs px-1 py-1 h-full">
                                <span>{UI_TEXT.SIDEBAR_TEXT_TAB}</span>
                                <ShortcutHint hint={SHORTCUTS.SWITCH_TAB_TEXT} className="ml-1.5" />
                            </TabsTrigger>
                            <TabsTrigger value="asr" className="relative flex items-center justify-center text-xs px-1 py-1 h-full">
                                <span>{UI_TEXT.SIDEBAR_ASR_TAB}</span>
                                <ShortcutHint hint={SHORTCUTS.SWITCH_TAB_ASR} className="ml-1.5" />
                            </TabsTrigger>
                            <TabsTrigger value="ocr" className="relative flex items-center justify-center text-xs px-1 py-1 h-full">
                                <span>{UI_TEXT.SIDEBAR_OCR_TAB}</span>
                                <ShortcutHint hint={SHORTCUTS.SWITCH_TAB_OCR} className="ml-1.5" />
                            </TabsTrigger>
                            <TabsTrigger value="description" className="relative flex items-center justify-center text-xs px-1 py-1 h-full">
                                <span>{UI_TEXT.SIDEBAR_DESCRIPTION_TAB}</span>
                                <ShortcutHint hint={SHORTCUTS.SWITCH_TAB_DESCRIPTION} className="ml-1.5" />
                            </TabsTrigger>
                            <TabsTrigger value="image" className="relative flex items-center justify-center text-xs px-1 py-1 h-full">
                                <span>{UI_TEXT.SIDEBAR_IMAGE_TAB}</span>
                                <ShortcutHint hint={SHORTCUTS.SWITCH_TAB_IMAGE} className="ml-1.5" />
                            </TabsTrigger>
                        </TabsList>
                    </Tabs>
                    
                   {queries.map((query, index) => (
                       <div key={query.id} className="space-y-2 mb-4">
                           <Label htmlFor={`query-${index}`} className="text-xs font-medium">
                               {index === 0 ? UI_TEXT.SIDEBAR_CURRENT_FRAME_SEARCH : `${UI_TEXT.SIDEBAR_NEXT_FRAME_SEARCH} ${index}`}
                           </Label>
                           {activeSearchTab === 'image' ? (
                               <ImageUpload
                                   imagePreview={imagePreviews[index] || null}
                                   onImageUpload={(e) => handleImageUpload(e, index)}
                                   onImageRemove={() => onImagePreviewsChange(prev => ({...prev, [index]: null}))}
                                   disabled={false}
                                   onImageDrop={onImageDrop}
                                   index={index}
                               />
                           ) : (
                               <div className="space-y-1">
                                   <InputWithTranslate
                                        id={`query-${index}`}
                                        placeholder={UI_TEXT.SIDEBAR_DESCRIBE_SCENE}
                                        value={query.original}
                                        onChange={(e) => onQueryChange(index, e.target.value)}
                                        hasRecognitionSupport={HAS_SPEECH_RECOGNITION_SUPPORT}
                                        isListening={isListening && activeMicIndex === index}
                                        onMicClick={() => handleMicClick(index)}
                                        translationSuggestion={query.translated}
                                        onTranslateAccept={() => handleTranslateAccept(index, query.translated)}
                                   />
                                   {query.translated && !dismissedTranslations[index] && (
                                       <TranslationSuggestion
                                           translation={query.translated}
                                           onDismiss={() => handleDismissTranslation(index)}
                                       />
                                   )}
                                   <ShortcutHint hint={`Alt+${index + 1}`} />
                               </div>
                           )}
                       </div>
                   ))}
                </div>

                {/* Conditional Sketch Recorder */}
                {advancedSketchOpen && (
                    <div className="border-t pt-4">
                        <SimRecorder onSketchChange={onSketchChange} />
                    </div>
                )}
            </div>
        </div>

        {/* === Khu vực 3: Hành động === */}
        <div className="p-4 border-t sticky bottom-0 bg-white z-10">
            <div className="flex space-x-2">
                 <div className="relative flex-1">
                    <Button onClick={onQuerySearch} className="w-full">
                        <Search className="h-4 w-4 mr-2" />
                        {UI_TEXT.SEARCH}
                    </Button>
                    <ShortcutHint hint={SHORTCUTS.SEARCH} />
                </div>
                
                <div className="relative">
                    <Button variant="outline" onClick={onRerankSearch}>
                        {UI_TEXT.RERANK}
                    </Button>
                    <ShortcutHint hint={SHORTCUTS.RERANK} />
                </div>
            </div>
        </div>
    </aside>
  );
}, (prevProps, nextProps) => {
  // Custom comparison for Sidebar - only re-render if essential props change
  return (
    prevProps.queries === nextProps.queries &&
    prevProps.activeSearchTab === nextProps.activeSearchTab &&
    prevProps.topK === nextProps.topK &&
    prevProps.selectedModels === nextProps.selectedModels &&
    prevProps.searchLanguage === nextProps.searchLanguage &&
    prevProps.advancedSketchOpen === nextProps.advancedSketchOpen &&
    prevProps.imagePreviews === nextProps.imagePreviews &&
    prevProps.rerankCount === nextProps.rerankCount
  );
});

export default Sidebar;