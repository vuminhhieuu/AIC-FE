import React, { useState, useEffect, useRef } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { SKETCH_CONFIG, UI_DEFAULTS } from '@/config/constants';

const { OBJECT_CATEGORIES, COLOR_PALETTE, DEFAULT_OBJECT_SIZE, CANVAS_HEIGHT_CLASS } = SKETCH_CONFIG;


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


const ResizeHandle = ({ position, onMouseDown }) => {
    const getHandleStyle = () => {
        const baseStyle = "w-3 h-3 bg-blue-500 absolute border border-white rounded-full cursor-pointer z-10";
        switch (position) {
            case 'top-left': return `${baseStyle} -top-1.5 -left-1.5 cursor-nw-resize`;
            case 'top-right': return `${baseStyle} -top-1.5 -right-1.5 cursor-ne-resize`;
            case 'bottom-left': return `${baseStyle} -bottom-1.5 -left-1.5 cursor-sw-resize`;
            case 'bottom-right': return `${baseStyle} -bottom-1.5 -right-1.5 cursor-se-resize`;
            case 'top': return `${baseStyle} -top-1.5 left-1/2 -translate-x-1/2 cursor-n-resize`;
            case 'right': return `${baseStyle} top-1/2 -right-1.5 -translate-y-1/2 cursor-e-resize`;
            case 'bottom': return `${baseStyle} -bottom-1.5 left-1/2 -translate-x-1/2 cursor-s-resize`;
            case 'left': return `${baseStyle} top-1/2 -left-1.5 -translate-y-1/2 cursor-w-resize`;
            default: return baseStyle;
        }
    };

    return (
        <div
            className={getHandleStyle()}
            onMouseDown={(e) => {
                e.stopPropagation();
                onMouseDown(e, position);
            }}
        />
    );
};

const CanvasElement = ({ element, onUpdate, onDelete, canvasRef }) => {
    const [isDragging, setIsDragging] = useState(false);
    const [isResizing, setIsResizing] = useState(false);
    const [resizeHandle, setResizeHandle] = useState(null);
    const elementRef = React.useRef(null);
    const startPosRef = React.useRef({ x: 0, y: 0 });
    const startSizeRef = React.useRef({ width: 0, height: 0 });

    const handleMouseDown = (e) => {
        if (e.target.closest('.resize-handle') || e.target.closest('.delete-button')) return;
        setIsDragging(true);
        const rect = elementRef.current.getBoundingClientRect();
        startPosRef.current = {
            x: e.clientX - rect.left,
            y: e.clientY - rect.top
        };
        e.stopPropagation();
    };

    const handleResizeStart = (e, handle) => {
        setIsResizing(true);
        setResizeHandle(handle);
        startSizeRef.current = {
            width: element.width,
            height: element.height,
            x: element.x,
            y: element.y
        };
        e.stopPropagation();
    };

    const handleMouseMove = (e) => {
        if (!isDragging && !isResizing) return;

        const canvas = canvasRef.current;
        const canvasRect = canvas.getBoundingClientRect();

        if (isDragging) {
            const newX = e.clientX - canvasRect.left - startPosRef.current.x;
            const newY = e.clientY - canvasRect.top - startPosRef.current.y;
            
            onUpdate({
                ...element,
                x: Math.max(0, Math.min(newX, canvasRect.width - element.width)),
                y: Math.max(0, Math.min(newY, canvasRect.height - element.height))
            });
        }

        if (isResizing) {
            const deltaX = e.clientX - (canvasRect.left + startSizeRef.current.x);
            const deltaY = e.clientY - (canvasRect.top + startSizeRef.current.y);
            let newWidth = startSizeRef.current.width;
            let newHeight = startSizeRef.current.height;
            let newX = startSizeRef.current.x;
            let newY = startSizeRef.current.y;

            switch (resizeHandle) {
                case 'right':
                    newWidth = startSizeRef.current.width + deltaX;
                    break;
                case 'bottom':
                    newHeight = startSizeRef.current.height + deltaY;
                    break;
                case 'left':
                    newWidth = startSizeRef.current.width - deltaX;
                    newX = startSizeRef.current.x + deltaX;
                    break;
                case 'top':
                    newHeight = startSizeRef.current.height - deltaY;
                    newY = startSizeRef.current.y + deltaY;
                    break;
                case 'top-right':
                    newWidth = startSizeRef.current.width + deltaX;
                    newHeight = startSizeRef.current.height - deltaY;
                    newY = startSizeRef.current.y + deltaY;
                    break;
                case 'bottom-right':
                    newWidth = startSizeRef.current.width + deltaX;
                    newHeight = startSizeRef.current.height + deltaY;
                    break;
                case 'bottom-left':
                    newWidth = startSizeRef.current.width - deltaX;
                    newHeight = startSizeRef.current.height + deltaY;
                    newX = startSizeRef.current.x + deltaX;
                    break;
                case 'top-left':
                    newWidth = startSizeRef.current.width - deltaX;
                    newHeight = startSizeRef.current.height - deltaY;
                    newX = startSizeRef.current.x + deltaX;
                    newY = startSizeRef.current.y + deltaY;
                    break;
            }

            // Ensure minimum size and canvas bounds
            newWidth = Math.max(20, Math.min(newWidth, canvasRect.width - newX));
            newHeight = Math.max(20, Math.min(newHeight, canvasRect.height - newY));
            newX = Math.max(0, Math.min(newX, canvasRect.width - newWidth));
            newY = Math.max(0, Math.min(newY, canvasRect.height - newHeight));

            onUpdate({
                ...element,
                x: newX,
                y: newY,
                width: newWidth,
                height: newHeight
            });
        }
    };

    const handleMouseUp = () => {
        setIsDragging(false);
        setIsResizing(false);
        setResizeHandle(null);
    };

    useEffect(() => {
        if (isDragging || isResizing) {
            window.addEventListener('mousemove', handleMouseMove);
            window.addEventListener('mouseup', handleMouseUp);
            return () => {
                window.removeEventListener('mousemove', handleMouseMove);
                window.removeEventListener('mouseup', handleMouseUp);
            };
        }
    }, [isDragging, isResizing]);

    return (
        <div
            ref={elementRef}
            style={{
                position: 'absolute',
                left: `${element.x}px`,
                top: `${element.y}px`,
                width: `${element.width}px`,
                height: `${element.height}px`,
                cursor: isDragging ? 'grabbing' : 'grab',
                userSelect: 'none',
                touchAction: 'none'
            }}
            onMouseDown={handleMouseDown}
            className="relative group"
        >
            {element.type === 'object' ? (
                <div className="w-full h-full flex items-center justify-center">
                    <span style={{ fontSize: `${Math.min(element.width, element.height) * 0.8}px` }}>
                        {element.display}
                    </span>
                </div>
            ) : (
                <div
                    style={{
                        backgroundColor: element.hex,
                        width: '100%',
                        height: '100%',
                        border: '1px solid #ddd'
                    }}
                />
            )}
            
            <button
                onClick={(e) => {
                    e.stopPropagation();
                    onDelete(element.id);
                }}
                className="delete-button absolute -top-2 -right-2 bg-red-500 text-white rounded-full w-5 h-5 flex items-center justify-center text-xs opacity-0 group-hover:opacity-100 z-20 hover:bg-red-600"
            >
                ×
            </button>

            {['top-left', 'top-right', 'bottom-left', 'bottom-right', 'top', 'right', 'bottom', 'left'].map(handle => (
                <ResizeHandle
                    key={handle}
                    position={handle}
                    onMouseDown={(e) => handleResizeStart(e, handle)}
                />
            ))}
        </div>
    );
};

const SketchScene = ({ title, titleColor, isEnabled, onToggle, canvasObjects, onCanvasObjectsChange }) => {
    const canvasRef = React.useRef(null);

    const handleCanvasDrop = (e) => {
        e.preventDefault();
        if (!isEnabled) return;

        const canvas = canvasRef.current;
        const canvasRect = canvas.getBoundingClientRect();
        const x = e.clientX - canvasRect.left;
        const y = e.clientY - canvasRect.top;

        try {
            const objectData = e.dataTransfer.getData("application/sketch-object");
            const colorData = e.dataTransfer.getData("application/sketch-color");

            if (objectData) {
                const object = JSON.parse(objectData);
                onCanvasObjectsChange([...canvasObjects, {
                    id: Date.now(),
                    type: 'object',
                    objectId: object.id, // Store the stable ID
                    display: object.display, // Store display value for rendering
                    x: x,
                    y: y,
                    ...DEFAULT_OBJECT_SIZE
                }]);
            } else if (colorData) {
                const color = JSON.parse(colorData);
                onCanvasObjectsChange([...canvasObjects, {
                    id: Date.now(),
                    type: 'color',
                    colorId: color.id, // Store the stable ID
                    hex: color.hex, // Store hex for rendering
                    x: x,
                    y: y,
                    ...DEFAULT_OBJECT_SIZE
                }]);
            }
        } catch(err) {
            console.error("Drop failed:", err);
        }
    };

    const handleElementUpdate = (updatedElement) => {
        onCanvasObjectsChange(
            canvasObjects.map(obj => 
                obj.id === updatedElement.id ? updatedElement : obj
            )
        );
    };

    const handleElementDelete = (elementId) => {
        onCanvasObjectsChange(
            canvasObjects.filter(obj => obj.id !== elementId)
        );
    };

    return (
        <div className={`border-2 rounded-lg p-3 ${isEnabled ? titleColor.replace('text', 'border') : 'border-gray-300'}`}>
            <div className="flex items-center gap-2 mb-2">
                <span className={`text-sm font-medium ${titleColor}`}>⏳ {title}</span>
            </div>
            <div className="flex items-center gap-4 mb-2">
                <label className="flex items-center gap-1 cursor-pointer">
                    <input
                        type="radio"
                        name={title}
                        checked={isEnabled}
                        onChange={() => onToggle(true)}
                    />
                    <span className="text-sm text-green-600">Enabled</span>
                </label>
                <label className="flex items-center gap-1 cursor-pointer">
                    <input
                        type="radio"
                        name={title}
                        checked={!isEnabled}
                        onChange={() => onToggle(false)}
                    />
                    <span className="text-sm text-gray-500">Disabled</span>
                </label>
            </div>

            <div
                ref={canvasRef}
                className={`w-full ${CANVAS_HEIGHT_CLASS} border rounded relative ${!isEnabled ? 'bg-gray-100' : 'bg-white'}`}
                style={{
                    backgroundImage: isEnabled ? 'linear-gradient(to right, #f0f0f0 1px, transparent 1px), linear-gradient(to bottom, #f0f0f0 1px, transparent 1px)' : 'none',
                    backgroundSize: '10px 10px'
                }}
                onDrop={handleCanvasDrop}
                onDragOver={(e) => e.preventDefault()}
            >
                {isEnabled ? (
                    canvasObjects.map((obj) => (
                        <CanvasElement
                            key={obj.id}
                            element={obj}
                            onUpdate={handleElementUpdate}
                            onDelete={handleElementDelete}
                            canvasRef={canvasRef}
                        />
                    ))
                ) : (
                    <div className="absolute inset-0 flex items-center justify-center text-gray-400 text-xs">
                        Disabled
                    </div>
                )}
                {isEnabled && canvasObjects.length === 0 && (
                    <div className="absolute inset-0 flex items-center justify-center text-gray-400 text-xs">
                        Drag objects or colors here
                    </div>
                )}
            </div>
        </div>
    );
};

const SimRecorder = ({ onSketchChange }) => {
    const [currentSceneEnabled, setCurrentSceneEnabled] = useState(true);
    const [currentCanvasObjects, setCurrentCanvasObjects] = useState([]);
    const [nextSceneEnabled, setNextSceneEnabled] = useState(false);
    const [nextCanvasObjects, setNextCanvasObjects] = useState([]);
    const isFirstRender = useRef(true);

    const debouncedSketchState = useDebounce({
        currentScene: {
            enabled: currentSceneEnabled,
            objects: currentCanvasObjects,
        },
        nextScene: {
            enabled: nextSceneEnabled,
            objects: nextCanvasObjects,
        }
    }, UI_DEFAULTS.DEBOUNCE_DELAY); // Use debounce delay from constants

    useEffect(() => {
        if (isFirstRender.current) {
            isFirstRender.current = false;
            return;
        }
        
        onSketchChange(debouncedSketchState);
    }, [debouncedSketchState, onSketchChange]);

    const handleObjectDragStart = (e, object) => {
        // Pass the whole object
        const dragData = JSON.stringify(object);
        e.dataTransfer.setData("application/sketch-object", dragData);
        e.dataTransfer.effectAllowed = 'copy';
    };

    const handleColorDragStart = (e, color) => {
        // Pass the whole color object
        const dragData = JSON.stringify(color);
        e.dataTransfer.setData("application/sketch-color", dragData);
        e.dataTransfer.effectAllowed = 'copy';
    };

    return (
        <div className="space-y-3">
            <Tabs defaultValue="People" className="w-full">
                <TabsList className="grid w-full grid-cols-6 h-8">
                    {Object.keys(OBJECT_CATEGORIES).map(category => (
                        <TabsTrigger key={category} value={category} className="text-xs px-1">
                            {category}
                        </TabsTrigger>
                    ))}
                </TabsList>
                {Object.entries(OBJECT_CATEGORIES).map(([category, objects]) => (
                    <TabsContent key={category} value={category}>
                        <div className="grid grid-cols-6 gap-2 mt-2">
                            {objects.map((obj) => (
                                <div
                                    key={obj.id}
                                    draggable
                                    onDragStart={(e) => handleObjectDragStart(e, obj)}
                                    className="w-10 h-10 border border-gray-300 rounded flex items-center justify-center cursor-move hover:bg-gray-100 text-xl"
                                    title={obj.label}
                                >
                                    {obj.display}
                                </div>
                            ))}
                        </div>
                    </TabsContent>
                ))}
            </Tabs>

            <div>
                <h4 className="text-xs font-medium mb-2">Color Palette</h4>
                <div className="grid grid-cols-11 gap-1">
                    {COLOR_PALETTE.map((color) => (
                        <div
                            key={color.id}
                            draggable
                            onDragStart={(e) => handleColorDragStart(e, color)}
                            className="w-6 h-6 rounded cursor-move border border-gray-300"
                            style={{ backgroundColor: color.hex }}
                            title={color.name}
                        />
                    ))}
                </div>
            </div>

            <SketchScene
                title="Objects & Colors of the Scene"
                titleColor="text-red-600"
                isEnabled={currentSceneEnabled}
                onToggle={setCurrentSceneEnabled}
                canvasObjects={currentCanvasObjects}
                onCanvasObjectsChange={setCurrentCanvasObjects}
            />

            <SketchScene
                title="Objects & Colors of the Next Scene"
                titleColor="text-cyan-600"
                isEnabled={nextSceneEnabled}
                onToggle={setNextSceneEnabled}
                canvasObjects={nextCanvasObjects}
                onCanvasObjectsChange={setNextCanvasObjects}
            />
        </div>
    );
};

export default SimRecorder; 