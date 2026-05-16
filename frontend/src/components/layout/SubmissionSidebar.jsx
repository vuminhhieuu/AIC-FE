import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { X, GripVertical, ChevronDown, ChevronUp } from 'lucide-react';
import { DndContext, closestCenter } from '@dnd-kit/core';
import { arrayMove, SortableContext, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { UI_TEXT, SHORTCUTS } from '@/config/constants';
import ShortcutHint from '@/components/ui/ShortcutHint';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";

const SortableItem = ({ item, onRemove, onSelect, queryType, onAnswerChange, onApplyToAll }) => {
    const {
        attributes,
        listeners,
        setNodeRef,
        transform,
        transition,
    } = useSortable({ id: item.id });

    const style = {
        transform: CSS.Transform.toString(transform),
        transition,
    };

    return (
        <div ref={setNodeRef} style={style} className="flex items-center space-x-2 p-2 bg-slate-50 rounded-lg">
            {/* Drag Handle */}
            <div {...attributes} {...listeners} className="cursor-grab p-1">
                <GripVertical className="h-5 w-5 text-slate-400" />
            </div>
            {/* Clickable Area */}
            <div className="flex-1 flex flex-col space-y-2">
                <div className="flex items-center space-x-2 cursor-pointer" onClick={() => onSelect(item)}>
                    <img src={item.thumbnail} alt={`thumbnail ${item.id}`} className="w-16 h-12 object-cover rounded" />
                    <div className="flex-1">
                        <p className="text-sm font-semibold truncate">{item.videoId}</p>
                        <p className="text-xs text-slate-600">Frame ID: {item.id}</p>
                    </div>
                </div>
                {queryType === 'VQA' && (
                    <div className="flex flex-col gap-2 w-full">
                        <Input
                            placeholder="Enter answer..."
                            value={item.answer || ''}
                            onChange={(e) => onAnswerChange(item.id, e.target.value)}
                            className="text-sm w-full min-w-0"
                            onClick={(e) => e.stopPropagation()}
                        />
                        {item.answer && (
                            <Button 
                                size="sm"
                                variant="outline"
                                className="w-full text-xs"
                                onClick={() => onApplyToAll(item.answer)}
                            >
                                Apply to All
                            </Button>
                        )}
                    </div>
                )}
            </div>
            {/* Remove Button */}
            <Button variant="ghost" size="icon" className="h-8 w-8 flex-shrink-0" onClick={() => onRemove(item.id)}>
                <X className="h-4 w-4" />
            </Button>
        </div>
    );
};


const SubmissionSidebar = ({ 
    isOpen, 
    onClose, 
    submittedItems, 
    onRemoveItem, 
    onClearAll, 
    onReorder, 
    onSelectItem, 
    onSubmitAll,
    searchResults,
    onAutoAppend,
    queryType,
    onQueryTypeChange,
    filename,
    onFilenameChange
}) => {
    const [groupedItems, setGroupedItems] = useState({});
    const [isGeneratingAnswers, setIsGeneratingAnswers] = useState(false);
    const [autoAnswerProgress, setAutoAnswerProgress] = useState(0);

    useEffect(() => {
        if (queryType === 'Temporal-alignment') {
            const grouped = submittedItems.reduce((acc, item) => {
                if (!acc[item.videoId]) {
                    acc[item.videoId] = [];
                }
                acc[item.videoId].push(item);
                return acc;
            }, {});
            setGroupedItems(grouped);
        }
    }, [submittedItems, queryType]);

    const handleAnswerChange = (id, answer) => {
        const itemIndex = submittedItems.findIndex(item => item.id === id);
        if (itemIndex !== -1) {
            const updatedItems = [...submittedItems];
            updatedItems[itemIndex] = { ...updatedItems[itemIndex], answer };
            onReorder(0, 0, updatedItems); // Pass the entire updated array
        }
    };

    const handleApplyToAll = (answer) => {
        const updatedItems = submittedItems.map(item => ({
            ...item,
            answer: answer
        }));
        // Use onReorder to update all items
        onReorder(0, 0, updatedItems);
        toast.success('Answer applied to all items');
    };

    const handleAutoAppend = () => {
        if (searchResults && searchResults.length > 0) {
            onAutoAppend(searchResults);
        }
    };

    if (!isOpen) {
        return null;
    }

    const handleDragEnd = (event) => {
        const { active, over } = event;
        if (active.id !== over.id) {
            const oldIndex = submittedItems.findIndex(item => item.id === active.id);
            const newIndex = submittedItems.findIndex(item => item.id === over.id);
            onReorder(oldIndex, newIndex);
        }
    };

    return (
        <aside className="w-80 min-w-80 bg-white border-l border-slate-200 h-[calc(100vh-69px)] flex flex-col sticky-sidebar">
            <CardHeader className="space-y-4">
                <div className="flex items-center justify-between">
                    <CardTitle>Submission List ({submittedItems.length})</CardTitle>
                    <Button variant="ghost" size="icon" onClick={onClose} className="h-8 w-8">
                        <X className="h-4 w-4" />
                    </Button>
                </div>
                <div className="space-y-3">
                    <div className="flex items-center gap-3">
                        <div className="flex-1">
                            <Select value={queryType} onValueChange={onQueryTypeChange}>
                                <SelectTrigger>
                                    <SelectValue placeholder="Select query type" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="Textual-KIS">Textual-KIS</SelectItem>
                                    <SelectItem value="VQA">VQA</SelectItem>
                                    <SelectItem value="Temporal-alignment">Temporal-alignment</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="flex-1">
                            <Input
                                placeholder="kis-001"
                                value={filename || ''}
                                onChange={(e) => onFilenameChange(e.target.value)}
                                className="text-sm"
                            />
                        </div>
                    </div>
                </div>
            </CardHeader>
            <DndContext
                collisionDetection={closestCenter}
                onDragEnd={handleDragEnd}
            >
                <CardContent className="flex-1 overflow-y-auto p-2 space-y-2">
                    {submittedItems.length === 0 ? (
                        <div className="text-center text-slate-500 pt-10">No items submitted.</div>
                    ) : queryType === 'Temporal-alignment' ? (
                        <Accordion type="single" collapsible className="w-full">
                            {Object.entries(groupedItems).map(([videoId, items]) => (
                                <AccordionItem key={videoId} value={videoId}>
                                    <AccordionTrigger className="text-sm">
                                        Video: {videoId} ({items.length} frames)
                                    </AccordionTrigger>
                                    <AccordionContent>
                                        <SortableContext
                                            items={items.map(item => item.id)}
                                            strategy={verticalListSortingStrategy}
                                        >
                                            <div className="space-y-2">
                                                {items.map(item => (
                                                    <SortableItem 
                                                        key={item.id} 
                                                        item={item} 
                                                        onRemove={onRemoveItem} 
                                                        onSelect={onSelectItem}
                                                        queryType={queryType}
                                                        onAnswerChange={handleAnswerChange}
                                                    />
                                                ))}
                                            </div>
                                        </SortableContext>
                                    </AccordionContent>
                                </AccordionItem>
                            ))}
                        </Accordion>
                    ) : (
                        <SortableContext
                            items={submittedItems.map(item => item.id)}
                            strategy={verticalListSortingStrategy}
                        >
                            {submittedItems.map(item => (
                                <SortableItem 
                                    key={item.id} 
                                    item={item} 
                                    onRemove={onRemoveItem} 
                                    onSelect={onSelectItem}
                                    queryType={queryType}
                                    onAnswerChange={handleAnswerChange}
                                    onApplyToAll={handleApplyToAll}
                                />
                            ))}
                        </SortableContext>
                    )}
                </CardContent>
            </DndContext>
            <div className="p-4 border-t space-y-2">
                <div className="relative">
                    <Button 
                        className="w-full" 
                        onClick={onSubmitAll}
                        disabled={submittedItems.length === 0}
                    >
                        {UI_TEXT.SUBMIT_ALL} ({submittedItems.length})
                    </Button>
                    <ShortcutHint hint={SHORTCUTS.SUBMIT_ALL} />
                </div>
                <Button 
                    variant="outline" 
                    className="w-full mb-2" 
                    onClick={onClearAll}
                    disabled={submittedItems.length === 0}
                >
                    Reset Submission
                </Button>
                <Button
                    variant="secondary"
                    className="w-full"
                    onClick={handleAutoAppend}
                    disabled={!searchResults || searchResults.length === 0}
                >
                    Auto Append Top 100
                </Button>
            </div>
        </aside>
    );
};

export default SubmissionSidebar; 