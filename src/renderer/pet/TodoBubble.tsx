import React, { useEffect, useRef, useState } from 'react';
import { TodoItem, TodoPriority, TodoRecurrence } from '../../shared/types';
import { CheckIcon, ClockIcon, CloseIcon, SendIcon } from '../components/Icons';
import { useTranslation } from '../shared/useTranslation';

interface TodoBubbleProps {
  todos: TodoItem[];
  onAdd: (text: string, dueAt: number | null, recurrence: TodoRecurrence, priority: TodoPriority) => Promise<void>;
  onToggle: (id: number) => Promise<void>;
  onDelete: (id: number) => Promise<void>;
  onUpdate: (id: number, text: string, dueAt: number | null, recurrence: TodoRecurrence, priority: TodoPriority) => Promise<void>;
  onMouseEnter: () => void;
  onMouseLeave: () => void;
  expanded: boolean;
  onToggleExpand: () => void;
  focusTrigger?: number;
}

function formatDue(dueAt: number | null, locale: string): string | null {
  if (!dueAt) return null;
  const date = new Date(dueAt);
  const now = new Date();
  const dateLocale = locale === 'hi' ? 'hi-IN' : locale === 'gu' ? 'gu-IN' : 'en-US';
  const sameDay =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate();
  if (sameDay) {
    return date.toLocaleTimeString(dateLocale, { hour: '2-digit', minute: '2-digit' });
  }
  return date.toLocaleDateString(dateLocale, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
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

export const TodoBubble: React.FC<TodoBubbleProps> = ({
  todos,
  onAdd,
  onToggle,
  onDelete,
  onUpdate,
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
  const [showDuePicker, setShowDuePicker] = useState(false);
  const [filter, setFilter] = useState<'active' | 'completed'>('active');
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editText, setEditText] = useState('');
  const [editDueInput, setEditDueInput] = useState('');
  const [editRecurrence, setEditRecurrence] = useState<TodoRecurrence>('none');
  const [editPriority, setEditPriority] = useState<TodoPriority>('normal');

  const pendingCount = todos.filter((item) => !item.done).length;
  const visibleTodos = todos.filter((item) => item.done === (filter === 'completed'));

  useEffect(() => {
    if (focusTrigger && focusTrigger > 0) {
      inputRef.current?.focus();
    }
  }, [focusTrigger]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed) return;
    await onAdd(trimmed, parseDueInput(dueInput), recurrence, priority);
    setText('');
    setDueInput('');
    setRecurrence('none');
    setPriority('normal');
    setShowDuePicker(false);
  };

  const beginEdit = (item: TodoItem) => {
    setEditingId(item.id);
    setEditText(item.text);
    setEditDueInput(toLocalDateTimeInput(item.dueAt));
    setEditRecurrence(item.recurrence);
    setEditPriority(item.priority);
  };

  const saveEdit = async (id: number) => {
    const trimmed = editText.trim();
    if (!trimmed) return;
    await onUpdate(id, trimmed, parseDueInput(editDueInput), editRecurrence, editPriority);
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
      </div>

      {showDuePicker && (
        <div className="todo-due-row">
          <input
            type="datetime-local"
            className="todo-due-input"
            value={dueInput}
            onChange={(e) => setDueInput(e.target.value)}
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
              className={`todo-filter-btn ${filter === 'completed' ? 'is-selected' : ''}`}
              onClick={() => setFilter('completed')}
            >
              {t('ui.completedTasks')}
            </button>
          </div>
          {visibleTodos.length === 0 ? (
            <p className="todo-empty">{filter === 'active' ? t('ui.noTasks') : t('ui.noCompletedTasks')}</p>
          ) : (
            visibleTodos.slice(0, 6).map((item) => {
              const dueLabel = formatDue(item.dueAt, locale);
              const isOverdue = !item.done && item.dueAt !== null && item.dueAt <= Date.now();
              const isEditing = editingId === item.id;
              return (
                <div key={item.id} className={`todo-item ${item.done ? 'is-done' : ''}`}>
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
                        {(dueLabel || item.recurrence !== 'none') && (
                          <span className={`todo-item-due ${isOverdue ? 'is-overdue' : ''}`}>
                            {[dueLabel, item.recurrence !== 'none' ? t(`ui.recurrence.${item.recurrence}`) : null]
                              .filter(Boolean)
                              .join(' · ')}
                          </span>
                        )}
                      </div>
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
              );
            })
          )}
        </div>
      )}
    </div>
  );
};
