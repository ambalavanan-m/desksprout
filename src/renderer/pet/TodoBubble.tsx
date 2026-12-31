import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  DEFAULT_TODO_TAGS,
  TodoItem,
  TodoPriority,
  TodoRecurrence,
  TodoSortMode,
} from '../../shared/types';
import { parseQuickTodoInput } from '../../shared/todoParser';
import { CheckIcon, ClockIcon, CloseIcon, SendIcon } from '../components/Icons';
import { useTranslation } from '../shared/useTranslation';

interface TodoBubbleProps {
  todos: TodoItem[];
  streak?: number;
  onAdd: (
    text: string,
    dueAt: number | null,
    recurrence: TodoRecurrence,
    priority: TodoPriority,
    tag?: string,
    parentId?: number | null
  ) => Promise<void>;
  onToggle: (id: number) => Promise<void>;
  onDelete: (id: number) => Promise<void>;
  onUpdate: (
    id: number,
    text: string,
    dueAt: number | null,
    recurrence: TodoRecurrence,
    priority: TodoPriority,
    tag?: string
  ) => Promise<void>;
  onClearCompleted?: () => Promise<void>;
  onReorder?: (orderedIds: number[]) => Promise<void>;
  onMouseEnter: () => void;
  onMouseLeave: () => void;
  expanded: boolean;
  onToggleExpand: () => void;
  focusTrigger?: number;
}

type ViewFilter = 'active' | 'today' | 'archive';

function isSameLocalDay(aMs: number, now: Date): boolean {
  const d = new Date(aMs);
  return (
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate()
  );
}

function formatDue(dueAt: number | null, locale: string): string | null {
  if (!dueAt) return null;
  const date = new Date(dueAt);
  const now = new Date();
  const dateLocale = locale === 'hi' ? 'hi-IN' : locale === 'gu' ? 'gu-IN' : 'en-US';
  const sameDay = isSameLocalDay(dueAt, now);
  if (sameDay) {
    return date.toLocaleTimeString(dateLocale, { hour: '2-digit', minute: '2-digit' });
  }
  return date.toLocaleDateString(dateLocale, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function toLocalDateTimeInput(timestamp: number | null): string {
  if (timestamp === null) return '';
  const date = new Date(timestamp);
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
  return date.toISOString().slice(0, 16);
}

function parseDueInput(value: string): number | null {
  if (!value) return null;
  const parsed = new Date(value).getTime();
  return Number.isFinite(parsed) ? parsed : null;
}

function formatTagLabel(tag: string): string {
  if (!tag) return '';
  return tag.charAt(0).toUpperCase() + tag.slice(1);
}

export const TodoBubble: React.FC<TodoBubbleProps> = ({
  todos,
  streak = 0,
  onAdd,
  onToggle,
  onDelete,
  onUpdate,
  onClearCompleted,
  onReorder,
  onMouseEnter,
  onMouseLeave,
  expanded,
  onToggleExpand,
  focusTrigger,
}) => {
  const { t, locale } = useTranslation();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [text, setText] = useState('');
  const [dueInput, setDueInput] = useState('');
  const [recurrence, setRecurrence] = useState<TodoRecurrence>('none');
  const [priority, setPriority] = useState<TodoPriority>('normal');
  const [selectedTag, setSelectedTag] = useState('');
  const [customTagInput, setCustomTagInput] = useState('');
  const [showDuePicker, setShowDuePicker] = useState(false);

  const [filter, setFilter] = useState<ViewFilter>('active');
  const [activeTagFilter, setActiveTagFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortMode, setSortMode] = useState<TodoSortMode>('due');

  const [subtaskParentId, setSubtaskParentId] = useState<number | null>(null);
  const [subtaskText, setSubtaskText] = useState('');

  const [editingId, setEditingId] = useState<number | null>(null);
  const [editText, setEditText] = useState('');
  const [editDueInput, setEditDueInput] = useState('');
  const [editRecurrence, setEditRecurrence] = useState<TodoRecurrence>('none');
  const [editPriority, setEditPriority] = useState<TodoPriority>('normal');
  const [editTag, setEditTag] = useState('');

  const parsedPreview = useMemo(() => {
    const trimmed = text.trim();
    if (!trimmed) return null;
    const parsed = parseQuickTodoInput(trimmed);
    return parsed.dueAt || parsed.tag ? parsed : null;
  }, [text]);

  const topLevelTodos = useMemo(() => todos.filter((item) => item.parentId === null), [todos]);
  const subtasksByParent = useMemo(() => {
    const map = new Map<number, TodoItem[]>();
    for (const item of todos) {
      if (item.parentId === null) continue;
      const list = map.get(item.parentId) ?? [];
      list.push(item);
      map.set(item.parentId, list);
    }
    return map;
  }, [todos]);

  const availableTags = useMemo(() => {
    const set = new Set<string>(DEFAULT_TODO_TAGS);
    for (const item of todos) {
      if (item.tag) set.add(item.tag);
    }
    return [...set];
  }, [todos]);

  const pendingCount = topLevelTodos.filter((item) => !item.done).length;
  const completedCount = todos.filter((item) => item.done).length;

  const visibleTodos = useMemo(() => {
    const now = new Date();
    const query = searchQuery.trim().toLowerCase();

    const filtered = topLevelTodos.filter((item) => {
      if (filter === 'active' && item.done) return false;
      if (filter === 'today' && (!item.done || !item.completedAt || !isSameLocalDay(item.completedAt, now))) {
        return false;
      }
      if (filter === 'archive' && !item.done) return false;

      if (activeTagFilter !== 'all' && item.tag !== activeTagFilter) return false;

      if (query) {
        const subMatches = (subtasksByParent.get(item.id) ?? []).some((s) =>
          s.text.toLowerCase().includes(query)
        );
        const matches =
          item.text.toLowerCase().includes(query) ||
          item.tag.toLowerCase().includes(query) ||
          subMatches;
        if (!matches) return false;
      }
      return true;
    });

    const sorted = [...filtered];
    sorted.sort((a, b) => {
      if (sortMode === 'manual') {
        return a.sortOrder - b.sortOrder || a.createdAt - b.createdAt;
      }
      if (sortMode === 'created') {
        return b.createdAt - a.createdAt;
      }
      if (sortMode === 'priority') {
        const pa = a.priority === 'high' ? 0 : 1;
        const pb = b.priority === 'high' ? 0 : 1;
        if (pa !== pb) return pa - pb;
        return (a.dueAt ?? Number.MAX_SAFE_INTEGER) - (b.dueAt ?? Number.MAX_SAFE_INTEGER);
      }
      // due
      const da = a.dueAt ?? Number.MAX_SAFE_INTEGER;
      const db = b.dueAt ?? Number.MAX_SAFE_INTEGER;
      if (da !== db) return da - db;
      return (a.priority === 'high' ? 0 : 1) - (b.priority === 'high' ? 0 : 1);
    });
    return sorted;
  }, [topLevelTodos, filter, activeTagFilter, searchQuery, sortMode, subtasksByParent]);

  useEffect(() => {
    if (focusTrigger && focusTrigger > 0) {
      inputRef.current?.focus();
    }
  }, [focusTrigger]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const raw = text.trim();
    if (!raw) return;

    const parsed = parseQuickTodoInput(raw);
    const manualDue = parseDueInput(dueInput);
    const effectiveDue = manualDue ?? parsed.dueAt;
    const effectiveTag = customTagInput.trim() || selectedTag || parsed.tag || '';

    await onAdd(parsed.text, effectiveDue, recurrence, priority, effectiveTag, null);
    setText('');
    setDueInput('');
    setRecurrence('none');
    setPriority('normal');
    setCustomTagInput('');
    setShowDuePicker(false);
  };

  const handleAddSubtask = async (parentId: number) => {
    const trimmed = subtaskText.trim();
    if (!trimmed) return;
    await onAdd(trimmed, null, 'none', 'normal', '', parentId);
    setSubtaskText('');
    setSubtaskParentId(null);
  };

  const moveItem = async (index: number, delta: -1 | 1) => {
    if (!onReorder) return;
    const targetIndex = index + delta;
    if (targetIndex < 0 || targetIndex >= visibleTodos.length) return;
    const nextOrder = visibleTodos.map((item) => item.id);
    const [moved] = nextOrder.splice(index, 1);
    nextOrder.splice(targetIndex, 0, moved);
    await onReorder(nextOrder);
  };

  const beginEdit = (item: TodoItem) => {
    setEditingId(item.id);
    setEditText(item.text);
    setEditDueInput(toLocalDateTimeInput(item.dueAt));
    setEditRecurrence(item.recurrence);
    setEditPriority(item.priority);
    setEditTag(item.tag);
  };

  const saveEdit = async (id: number) => {
    const trimmed = editText.trim();
    if (!trimmed) return;
    await onUpdate(id, trimmed, parseDueInput(editDueInput), editRecurrence, editPriority, editTag);
    setEditingId(null);
  };

  const recurrenceOptions: TodoRecurrence[] = ['none', 'daily', 'weekdays', 'weekly'];

  return (
    <div
      className={`todo-bubble ${expanded ? 'is-expanded' : ''}`}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
    >
      <form className="todo-composer" onSubmit={(e) => void handleSubmit(e)}>
        <input
          ref={inputRef}
          type="text"
          className="todo-input"
          placeholder={t('ui.taskPlaceholder')}
          value={text}
          maxLength={160}
          onChange={(e) => setText(e.target.value)}
        />
        <button
          type="button"
          className={`todo-icon-btn ${dueInput ? 'has-due' : ''}`}
          title={t('ui.setReminderTime')}
          onClick={() => setShowDuePicker((v) => !v)}
        >
          <ClockIcon size={13} />
        </button>
        <button
          type="button"
          className="todo-icon-btn todo-count-btn"
          title={expanded ? t('ui.collapseTasks') : t('ui.showTasks')}
          onClick={onToggleExpand}
        >
          {pendingCount}
        </button>
        <button type="submit" className="todo-send-btn" title={t('ui.addTask')} aria-label={t('ui.addTask')}>
          <SendIcon size={12} />
        </button>
      </form>

      {parsedPreview && (
        <div className="todo-nlp-preview" aria-live="polite">
          {parsedPreview.dueAt && <span>Due {formatDue(parsedPreview.dueAt, locale)}</span>}
          {parsedPreview.tag && <span>#{parsedPreview.tag}</span>}
        </div>
      )}

      <div className="todo-options-row">
        <label className="todo-select-label">
          {t('ui.repeat')}
          <select value={recurrence} onChange={(e) => setRecurrence(e.target.value as TodoRecurrence)}>
            {recurrenceOptions.map((option) => (
              <option key={option} value={option}>{t(`ui.recurrence.${option}`)}</option>
            ))}
          </select>
        </label>
        <label className={`todo-priority-select ${priority === 'high' ? 'is-high' : ''}`}>
          <span aria-hidden="true">{priority === 'high' ? '!' : '•'}</span>
          <select value={priority} onChange={(e) => setPriority(e.target.value as TodoPriority)} aria-label={t('ui.priority')}>
            <option value="normal">{t('ui.normalPriority')}</option>
            <option value="high">{t('ui.highPriority')}</option>
          </select>
        </label>
        <select
          className="todo-tag-select"
          aria-label="Tag"
          value={selectedTag}
          onChange={(e) => {
            setSelectedTag(e.target.value);
            if (e.target.value) setCustomTagInput('');
          }}
        >
          <option value="">No tag</option>
          {availableTags.map((tag) => (
            <option key={tag} value={tag}>{formatTagLabel(tag)}</option>
          ))}
        </select>
      </div>

      {showDuePicker && (
        <div className="todo-due-row">
          <input
            type="datetime-local"
            className="todo-due-input"
            value={dueInput}
            onChange={(e) => setDueInput(e.target.value)}
          />
          <input
            type="text"
            className="todo-custom-tag-input"
            placeholder="#tag"
            maxLength={24}
            value={customTagInput}
            onChange={(e) => setCustomTagInput(e.target.value)}
            aria-label="Custom tag"
          />
          {dueInput && (
            <button type="button" className="todo-clear-due" onClick={() => setDueInput('')}>
              {t('ui.clear')}
            </button>
          )}
        </div>
      )}

      {expanded && (
        <div className="todo-list">
          <div className="todo-meta-bar">
            <span className="todo-streak-pill" title="Daily completion streak">
              Streak: {streak}d
            </span>
            {completedCount > 0 && onClearCompleted && (
              <button
                type="button"
                className="todo-clear-completed-btn"
                onClick={() => void onClearCompleted()}
              >
                Clear Completed ({completedCount})
              </button>
            )}
          </div>

          <div className="todo-filter-row" role="group" aria-label={t('ui.taskFilter')}>
            <button
              type="button"
              className={`todo-filter-btn ${filter === 'active' ? 'is-selected' : ''}`}
              onClick={() => setFilter('active')}
            >
              {t('ui.activeTasks')}
            </button>
            <button
              type="button"
              className={`todo-filter-btn ${filter === 'today' ? 'is-selected' : ''}`}
              onClick={() => setFilter('today')}
            >
              Today
            </button>
            <button
              type="button"
              className={`todo-filter-btn ${filter === 'archive' ? 'is-selected' : ''}`}
              onClick={() => setFilter('archive')}
            >
              Archive
            </button>
          </div>

          <div className="todo-tag-pills" role="group" aria-label="Filter by tag">
            <button
              type="button"
              className={`todo-tag-pill ${activeTagFilter === 'all' ? 'is-selected' : ''}`}
              onClick={() => setActiveTagFilter('all')}
            >
              All
            </button>
            {availableTags.map((tag) => (
              <button
                key={tag}
                type="button"
                className={`todo-tag-pill ${activeTagFilter === tag ? 'is-selected' : ''}`}
                onClick={() => setActiveTagFilter(tag)}
              >
                {formatTagLabel(tag)}
              </button>
            ))}
          </div>

          <div className="todo-search-sort-row">
            <input
              type="text"
              className="todo-search-input"
              placeholder="Search tasks..."
              aria-label="Search tasks"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            <select
              className="todo-sort-select"
              aria-label="Sort tasks"
              value={sortMode}
              onChange={(e) => setSortMode(e.target.value as TodoSortMode)}
            >
              <option value="due">Due Date</option>
              <option value="priority">Priority</option>
              <option value="created">Created</option>
              <option value="manual">Manual</option>
            </select>
          </div>

          {visibleTodos.length === 0 ? (
            <p className="todo-empty">
              {filter === 'active' ? t('ui.noTasks') : t('ui.noCompletedTasks')}
            </p>
          ) : (
            visibleTodos.slice(0, 8).map((item, idx) => {
              const dueLabel = formatDue(item.dueAt, locale);
              const isOverdue = !item.done && item.dueAt !== null && item.dueAt <= Date.now();
              const isEditing = editingId === item.id;
              const subtasks = subtasksByParent.get(item.id) ?? [];

              return (
                <div key={item.id} className="todo-item-group">
                  <div className={`todo-item ${item.done ? 'is-done' : ''}`}>
                    <button
                      type="button"
                      className="todo-check"
                      onClick={() => void onToggle(item.id)}
                      aria-label={item.done ? t('ui.markIncomplete') : t('ui.markComplete')}
                    >
                      {item.done ? <CheckIcon size={10} /> : null}
                    </button>
                    {isEditing ? (
                      <div className="todo-item-body todo-edit-body">
                        <input
                          className="todo-edit-text"
                          value={editText}
                          maxLength={160}
                          aria-label={t('ui.editTask')}
                          onChange={(e) => setEditText(e.target.value)}
                        />
                        <input
                          type="datetime-local"
                          className="todo-due-input"
                          value={editDueInput}
                          aria-label={t('ui.setReminderTime')}
                          onChange={(e) => setEditDueInput(e.target.value)}
                        />
                        <div className="todo-options-row todo-edit-options">
                          <select value={editRecurrence} onChange={(e) => setEditRecurrence(e.target.value as TodoRecurrence)} aria-label={t('ui.repeat')}>
                            {recurrenceOptions.map((option) => (
                              <option key={option} value={option}>{t(`ui.recurrence.${option}`)}</option>
                            ))}
                          </select>
                          <select value={editPriority} onChange={(e) => setEditPriority(e.target.value as TodoPriority)} aria-label={t('ui.priority')}>
                            <option value="normal">{t('ui.normalPriority')}</option>
                            <option value="high">{t('ui.highPriority')}</option>
                          </select>
                          <input
                            type="text"
                            className="todo-custom-tag-input"
                            placeholder="#tag"
                            maxLength={24}
                            value={editTag}
                            onChange={(e) => setEditTag(e.target.value)}
                            aria-label="Edit tag"
                          />
                        </div>
                        <div className="todo-edit-actions">
                          <button type="button" onClick={() => void saveEdit(item.id)}>{t('ui.save')}</button>
                          <button type="button" onClick={() => setEditingId(null)}>{t('ui.cancel')}</button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <div className="todo-item-body">
                          <span className="todo-item-text">
                            {item.priority === 'high' && <span className="todo-priority-marker" title={t('ui.highPriority')}>!</span>}
                            {item.text}
                          </span>
                          {(dueLabel || item.recurrence !== 'none' || item.tag) && (
                            <span className={`todo-item-due ${isOverdue ? 'is-overdue' : ''}`}>
                              {[
                                item.tag ? `#${item.tag}` : null,
                                dueLabel,
                                item.recurrence !== 'none' ? t(`ui.recurrence.${item.recurrence}`) : null,
                              ]
                                .filter(Boolean)
                                .join(' · ')}
                            </span>
                          )}
                        </div>
                        {sortMode === 'manual' && (
                          <div className="todo-reorder-btns">
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => void moveItem(idx, -1)}
                              aria-label="Move task up"
                            >
                              ↑
                            </button>
                            <button
                              type="button"
                              disabled={idx === visibleTodos.length - 1}
                              onClick={() => void moveItem(idx, 1)}
                              aria-label="Move task down"
                            >
                              ↓
                            </button>
                          </div>
                        )}
                        <button
                          type="button"
                          className="todo-edit-btn"
                          onClick={() => {
                            setSubtaskParentId(subtaskParentId === item.id ? null : item.id);
                            setSubtaskText('');
                          }}
                          title="Add subtask"
                          aria-label="Add subtask"
                        >
                          +
                        </button>
                        <button type="button" className="todo-edit-btn" onClick={() => beginEdit(item)} aria-label={t('ui.editTask')}>
                          {t('ui.edit')}
                        </button>
                        <button
                          type="button"
                          className="todo-delete"
                          onClick={() => void onDelete(item.id)}
                          aria-label={t('ui.deleteTask')}
                        >
                          <CloseIcon size={12} />
                        </button>
                      </>
                    )}
                  </div>

                  {subtasks.length > 0 && (
                    <div className="todo-subtasks">
                      {subtasks.map((sub) => (
                        <div key={sub.id} className={`todo-subtask-row ${sub.done ? 'is-done' : ''}`}>
                          <button
                            type="button"
                            className="todo-check todo-subcheck"
                            onClick={() => void onToggle(sub.id)}
                            aria-label={sub.done ? t('ui.markIncomplete') : t('ui.markComplete')}
                          >
                            {sub.done ? <CheckIcon size={8} /> : null}
                          </button>
                          <span className="todo-subtask-text">{sub.text}</span>
                          <button
                            type="button"
                            className="todo-delete"
                            onClick={() => void onDelete(sub.id)}
                            aria-label={t('ui.deleteTask')}
                          >
                            <CloseIcon size={10} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  {subtaskParentId === item.id && (
                    <div className="todo-subtask-composer">
                      <input
                        type="text"
                        className="todo-search-input"
                        placeholder="Add subtask..."
                        maxLength={120}
                        value={subtaskText}
                        autoFocus
                        onChange={(e) => setSubtaskText(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            void handleAddSubtask(item.id);
                          } else if (e.key === 'Escape') {
                            setSubtaskParentId(null);
                          }
                        }}
                      />
                      <button
                        type="button"
                        className="todo-edit-btn"
                        onClick={() => void handleAddSubtask(item.id)}
                      >
                        Add
                      </button>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
};
