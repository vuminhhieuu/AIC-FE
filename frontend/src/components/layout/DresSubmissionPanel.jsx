import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from '@/components/ui/accordion';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import { X, GripVertical, LogIn, ListChecks, Send } from 'lucide-react';
import { DndContext, closestCenter } from '@dnd-kit/core';
import { SortableContext, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import searchApi from '@/services/searchApi';
import { SHORTCUTS } from '@/config/constants';
import ShortcutHint from '@/components/ui/ShortcutHint';
import { DRES_LOCAL_STORAGE_KEYS, DRES_DEFAULTS } from '@/config/dres.config';

const SortableItem = ({ item, onRemove, onSelect, queryType, onAnswerChange, onApplyToAll }) => {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id: item.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const timestampLabel = useMemo(() => {
    if (typeof item.timestamp === 'string') return item.timestamp;
    if (typeof item.timestampSeconds === 'number') {
      return `${item.timestampSeconds.toFixed(2)}s`;
    }
    if (typeof item.metadata?.timestamp === 'number') {
      return `${item.metadata.timestamp.toFixed(2)}s`;
    }
    return null;
  }, [item]);

  return (
    <div ref={setNodeRef} style={style} className="flex items-start space-x-2 p-3 bg-slate-50 rounded-lg">
      <div {...attributes} {...listeners} className="cursor-grab p-1">
        <GripVertical className="h-5 w-5 text-slate-400" />
      </div>
      <div className="flex-1 flex flex-col space-y-2">
        <div className="flex items-center space-x-2 cursor-pointer" onClick={() => onSelect(item)}>
          <img src={item.thumbnail} alt={`thumbnail ${item.id}`} className="w-16 h-12 object-cover rounded" />
          <div className="flex-1">
            <p className="text-sm font-semibold truncate">{item.videoId}</p>
            <p className="text-xs text-slate-600">Frame ID: {item.id}</p>
            {timestampLabel && <p className="text-xs text-slate-500">Timestamp: {timestampLabel}</p>}
          </div>
        </div>
        {queryType === 'VQA' && (
          <div className="flex flex-col gap-2 w-full">
            <Input
              placeholder="Nhập câu trả lời..."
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
                Áp dụng cho tất cả
              </Button>
            )}
          </div>
        )}
        {queryType === 'Temporal-alignment' && (
          <p className="text-xs text-slate-500">Sẽ được xếp vào nhóm {item.videoId}</p>
        )}
      </div>
      <Button variant="ghost" size="icon" className="h-8 w-8 flex-shrink-0" onClick={() => onRemove(item.id)}>
        <X className="h-4 w-4" />
      </Button>
    </div>
  );
};

const coerceNumber = (value) => {
  if (value === null || value === undefined) return null;
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  const parsed = parseFloat(String(value));
  return Number.isFinite(parsed) ? parsed : null;
};

const getTimestampMs = (item) => {
  const candidates = [
    item.timestampSeconds,
    item.metadata?.timestamp,
    item.metadata?.pts_time,
    item.metadata?.ptsTime,
  ];

  for (const candidate of candidates) {
    const numeric = coerceNumber(candidate);
    if (numeric !== null) {
      // Heuristic: assume seconds if value < 1e4
      if (numeric < 1e4) {
        return Math.max(0, Math.round(numeric * 1000));
      }
      return Math.max(0, Math.round(numeric));
    }
  }

  return 0;
};

const buildKisPayload = (items) => {
  const answers = items.map((item) => {
    let timestampMs = getTimestampMs(item);

    // If we have frame_idx and fps, calculate timestamp from frame index
    if (timestampMs === 0 || !timestampMs) {
      const frameIdx = coerceNumber(item.metadata?.frame_idx ?? item.metadata?.frameId ?? item.frame_idx);
      const fps = coerceNumber(item.fps ?? item.metadata?.fps);

      if (frameIdx !== null && fps && fps > 0) {
        const frameSeconds = frameIdx / fps;
        timestampMs = Math.round(frameSeconds * 1000);
      }
    }

    // start and end must be in milliseconds (TIME(ms) according to DRES spec)
    return {
      mediaItemName: item.videoId,
      start: timestampMs,
      end: timestampMs,
    };
  });

  return {
    answerSets: [
      {
        answers,
      },
    ],
  };
};

const buildQaPayload = (items) => {
  if (!items.length) {
    throw new Error('Không có frame nào để submit');
  }

  const { answer, videoId } = items[0];
  const trimmedAnswer = (answer || '').trim();
  if (!trimmedAnswer) {
    throw new Error('Cần nhập câu trả lời cho QA');
  }

  const timestamp = getTimestampMs(items[0]);
  const text = `QA-${trimmedAnswer}-${videoId}-${timestamp}`;

  return {
    answerSets: [
      {
        answers: [
          {
            text,
          },
        ],
      },
    ],
  };
};

const buildTrakePayload = (items) => {
  if (!items.length) {
    throw new Error('Không có frame nào để submit');
  }

  const grouped = items.reduce((acc, item) => {
    acc[item.videoId] = acc[item.videoId] || [];
    acc[item.videoId].push(item.id);
    return acc;
  }, {});

  const answers = Object.entries(grouped).map(([videoId, frames]) => ({
    text: `TR-${videoId}-${frames.join(',')}`,
  }));

  return {
    answerSets: [
      {
        answers,
      },
    ],
  };
};

const buildDresPayload = (queryType, items) => {
  switch (queryType) {
    case 'Textual-KIS':
      return buildKisPayload(items);
    case 'VQA':
      return buildQaPayload(items);
    case 'Temporal-alignment':
      return buildTrakePayload(items);
    default:
      throw new Error(`Kiểu truy vấn không hỗ trợ: ${queryType}`);
  }
};

const DresSubmissionPanel = ({
  isOpen,
  onClose,
  submittedItems,
  onRemoveItem,
  onReorder,
  onSelectItem,
  queryType,
  onQueryTypeChange,
}) => {
  const [sessionId, setSessionId] = useState('');
  const [sessionUpdatedAt, setSessionUpdatedAt] = useState(null);
  const [isFetchingSession, setIsFetchingSession] = useState(false);
  const [evaluations, setEvaluations] = useState([]);
  const [evaluationId, setEvaluationId] = useState('');
  const [isFetchingEvaluations, setIsFetchingEvaluations] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [payloadPreview, setPayloadPreview] = useState('');
  const [groupedItems, setGroupedItems] = useState({});

  useEffect(() => {
    if (!submittedItems.length) {
      setGroupedItems({});
      return;
    }

    if (queryType === 'Temporal-alignment') {
      const grouped = submittedItems.reduce((acc, item) => {
        if (!acc[item.videoId]) {
          acc[item.videoId] = [];
        }
        acc[item.videoId].push(item);
        return acc;
      }, {});
      setGroupedItems(grouped);
    } else {
      setGroupedItems({});
    }
  }, [submittedItems, queryType]);

  useEffect(() => {
    const storedSession = localStorage.getItem(DRES_LOCAL_STORAGE_KEYS.SESSION_ID);
    const storedUpdatedAt = localStorage.getItem(DRES_LOCAL_STORAGE_KEYS.SESSION_UPDATED_AT);
    const storedEvaluation = localStorage.getItem(DRES_LOCAL_STORAGE_KEYS.EVALUATION_ID);

    if (storedSession) {
      setSessionId(storedSession);
    }
    if (storedUpdatedAt) {
      setSessionUpdatedAt(Number(storedUpdatedAt));
    }
    if (storedEvaluation) {
      setEvaluationId(storedEvaluation);
    }
  }, []);

  const handleDragEnd = (event) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = submittedItems.findIndex((item) => item.id === active.id);
    const newIndex = submittedItems.findIndex((item) => item.id === over.id);
    onReorder(oldIndex, newIndex);
  };

  const handleAnswerChange = (id, answer) => {
    const index = submittedItems.findIndex((item) => item.id === id);
    if (index === -1) return;
    const updated = [...submittedItems];
    updated[index] = { ...updated[index], answer };
    onReorder(0, 0, updated);
  };

  const handleApplyToAll = (answer) => {
    const updated = submittedItems.map((item) => ({ ...item, answer }));
    onReorder(0, 0, updated);
    toast.success('Đã áp dụng câu trả lời cho tất cả frame');
  };

  const handleFetchSession = async () => {
    setIsFetchingSession(true);
    try {
      const data = await searchApi.dresLogin();
      if (!data?.sessionId) {
        throw new Error('Không nhận được sessionId từ DRES');
      }
      setSessionId(data.sessionId);
      const now = Date.now();
      setSessionUpdatedAt(now);
      localStorage.setItem(DRES_LOCAL_STORAGE_KEYS.SESSION_ID, data.sessionId);
      localStorage.setItem(DRES_LOCAL_STORAGE_KEYS.SESSION_UPDATED_AT, String(now));
      toast.success('Lấy sessionId thành công');
    } catch (error) {
      console.error(error);
      toast.error(error?.message || 'Không lấy được sessionId');
    } finally {
      setIsFetchingSession(false);
    }
  };

  const handleFetchEvaluations = async () => {
    if (!sessionId) {
      toast.error('Cần lấy sessionId trước');
      return;
    }

    setIsFetchingEvaluations(true);
    try {
      const data = await searchApi.dresGetEvaluations(sessionId);
      setEvaluations(data || []);
      toast.success('Đã tải danh sách evaluation');
    } catch (error) {
      console.error(error);
      toast.error(error?.message || 'Không lấy được evaluation');
    } finally {
      setIsFetchingEvaluations(false);
    }
  };

  const handleSelectEvaluation = (value) => {
    setEvaluationId(value);
    localStorage.setItem(DRES_LOCAL_STORAGE_KEYS.EVALUATION_ID, value);
  };

  useEffect(() => {
    if (!submittedItems.length) {
      setPayloadPreview('');
      return;
    }
    try {
      const payload = buildDresPayload(queryType, submittedItems);
      setPayloadPreview(JSON.stringify(payload, null, 2));
    } catch (error) {
      setPayloadPreview(`Lỗi tạo payload: ${error.message}`);
    }
  }, [submittedItems, queryType]);

  const handleSubmit = async (shouldClear = false) => {
    if (!sessionId) {
      toast.error('Chưa có sessionId');
      return;
    }
    if (!evaluationId) {
      toast.error('Chưa chọn evaluation');
      return;
    }
    if (!submittedItems.length) {
      toast.error('Không có frame để submit');
      return;
    }

    let payload;
    try {
      payload = JSON.parse(payloadPreview);
    } catch (error) {
      toast.error('Payload không hợp lệ, vui lòng kiểm tra JSON.');
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await searchApi.dresSubmit({ sessionId, evaluationId, payload });
      const responseData = response?.data || response;
      
      const message = responseData?.description || responseData?.submission || responseData?.message || 'Submit thành công';
      toast.success(message, {
        duration: 5000,
      });

      if (shouldClear) {
        onReorder(0, 0, []);
      }
    } catch (error) {
      console.error(error);
      const errorMessage = error?.response?.data?.description || 
                          error?.response?.data?.submission || 
                          error?.response?.data?.message || 
                          error?.message || 
                          'Submit thất bại';
      toast.error(errorMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

  const sessionAgeMinutes = useMemo(() => {
    if (!sessionUpdatedAt) return null;
    return Math.floor((Date.now() - sessionUpdatedAt) / 60000);
  }, [sessionUpdatedAt]);

  const sessionExpired = useMemo(() => {
    if (!sessionAgeMinutes && sessionAgeMinutes !== 0) return false;
    return sessionAgeMinutes >= DRES_DEFAULTS.SESSION_EXPIRY_MINUTES;
  }, [sessionAgeMinutes]);

  const selectedEvaluation = useMemo(() => {
    if (!evaluationId || !evaluations.length) return null;
    return evaluations.find((e) => e.id === evaluationId) || null;
  }, [evaluationId, evaluations]);

  if (!isOpen) {
    return null;
    }

  return (
    <aside className="w-[330px] max-w-[340px] bg-white border-l border-slate-200 h-[calc(100vh-69px)] sticky-sidebar">
      <div className="flex h-full flex-col overflow-hidden">
        <div className="border-b px-4 py-3 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold">DRES Submission ({submittedItems.length})</h2>
            <Button variant="ghost" size="icon" onClick={onClose} className="h-8 w-8">
              <X className="h-4 w-4" />
            </Button>
          </div>

          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                className="flex-1"
                onClick={handleFetchSession}
                disabled={isFetchingSession}
              >
                <LogIn className="h-4 w-4 mr-2" />
                Lấy sessionId
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="flex-1"
                onClick={handleFetchEvaluations}
                disabled={isFetchingEvaluations || !sessionId}
              >
                <ListChecks className="h-4 w-4 mr-2" />
                Lấy evaluation
              </Button>
            </div>
            <div className="space-y-1 text-xs text-slate-500">
              <p>
                Session: {sessionId ? <span className="text-green-600 font-medium break-all">{sessionId}</span> : 'Chưa có'}
              </p>
              {sessionId && sessionAgeMinutes !== null && (
                <p>
                  Cập nhật {sessionAgeMinutes} phút trước
                  {sessionExpired && <span className="text-red-500"> (có thể đã hết hạn)</span>}
                </p>
              )}
              <p className="break-all">
                Evaluation: {selectedEvaluation ? (
                  <span className="text-blue-600 font-medium">
                    {selectedEvaluation.name || selectedEvaluation.id}
                  </span>
                ) : 'Chưa chọn'}
              </p>
            </div>
            {evaluations.length > 0 && (
              <Select value={evaluationId} onValueChange={handleSelectEvaluation}>
                <SelectTrigger>
                  <SelectValue placeholder="Chọn evaluation" />
                </SelectTrigger>
                <SelectContent className="max-h-64">
                  {evaluations.map((evaluation) => (
                    <SelectItem key={evaluation.id} value={evaluation.id}>
                      {evaluation.name || evaluation.id} ({evaluation.status})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
            <Select value={queryType} onValueChange={onQueryTypeChange}>
              <SelectTrigger>
                <SelectValue placeholder="Chọn kiểu truy vấn" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Textual-KIS">Textual-KIS</SelectItem>
                <SelectItem value="VQA">QA</SelectItem>
                <SelectItem value="Temporal-alignment">TRAKE</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <DndContext collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
          <div className="flex-1 overflow-y-auto px-3 py-3 space-y-2">
          {submittedItems.length === 0 ? (
            <div className="text-center text-slate-500 pt-10">Chưa có frame nào.</div>
          ) : queryType === 'Temporal-alignment' ? (
            <Accordion type="single" collapsible>
              {Object.entries(groupedItems).map(([videoId, items]) => (
                <AccordionItem key={videoId} value={videoId}>
                  <AccordionTrigger className="text-sm flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span>Video: {videoId}</span>
                      <Badge variant="secondary">{items.length}</Badge>
                    </div>
                  </AccordionTrigger>
                  <AccordionContent>
                    <SortableContext items={items.map((item) => item.id)} strategy={verticalListSortingStrategy}>
                      <div className="space-y-2">
                        {items.map((item) => (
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
                      </div>
                    </SortableContext>
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          ) : (
            <SortableContext items={submittedItems.map((item) => item.id)} strategy={verticalListSortingStrategy}>
              {submittedItems.map((item) => (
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
          </div>
        </DndContext>

        <div className="border-t px-4 py-3 space-y-3">
          <div className="relative">
            <Button className="w-full" onClick={() => handleSubmit(false)} disabled={isSubmitting || !submittedItems.length}>
              <Send className="h-4 w-4 mr-2" /> Submit
            </Button>
            <ShortcutHint hint={SHORTCUTS.SUBMIT_ALL} />
          </div>
          <div className="space-y-2">
            <p className="text-xs font-semibold text-slate-600">Payload preview</p>
            <Textarea
              value={payloadPreview}
              onChange={(e) => setPayloadPreview(e.target.value)}
              rows={6}
              className="text-xs font-mono"
            />
          </div>
        </div>
      </div>
    </aside>
  );
};

export default DresSubmissionPanel;

