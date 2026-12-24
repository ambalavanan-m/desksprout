import React, { useState } from 'react';
import { TodoItem } from '../../shared/types';
import { CheckIcon, ClockIcon, CloseIcon, SendIcon } from '../components/Icons';

interface TodoBubbleProps {
  todos: TodoItem[];
  onAdd: (text: string, dueAt: number | null) => Promise<void>;
  onToggle: (id: number) => Promise<void>;
  onDelete: (id: number) => Promise<void>;
  onMouseEnter: () => void;
  onMouseLeave: () => void;
  expanded: boolean;
  onToggleExpand: () => void;
}

function formatDue(dueAt: number | null): string | null {
  if (!dueAt) return null;
  const date = new Date(dueAt);
  const now = new Date();
  const sameDay =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate();
  if (sameDay) {
    return date.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
  }
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
}

export const TodoBubble: React.FC<TodoBubbleProps> = ({
  todos,
  onAdd,
  onToggle,
  onDelete,
  onMouseEnter,
  onMouseLeave,
  expanded,
  onToggleExpand,
}) => {
  const [text, setText] = useState('');
  const [dueInput, setDueInput] = useState('');
  const [showDuePicker, setShowDuePicker] = useState(false);

  const pendingCount = todos.filter((t) => !t.done).length;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed) return;
    let dueAt: number | null = null;
    if (dueInput) {
      const parsed = new Date(dueInput).getTime();
      if (Number.isFinite(parsed)) dueAt = parsed;
    }
    setText('');
    setDueInput('');
    setShowDuePicker(false);
    await onAdd(trimmed, dueAt);
  };

  return (
    <div
      className={`todo-bubble ${expanded ? 'is-expanded' : ''}`}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
    >
      <form className="todo-composer" onSubmit={(e) => void handleSubmit(e)}>
        <input
          type="text"
          className="todo-input"
          placeholder="Message a task..."
          value={text}
          maxLength={160}
          onChange={(e) => setText(e.target.value)}
        />
        <button
          type="button"
          className={`todo-icon-btn ${dueInput ? 'has-due' : ''}`}
          title="Set reminder time"
          onClick={() => setShowDuePicker((v) => !v)}
        >
          <ClockIcon size={13} />
        </button>
        <button
          type="button"
          className="todo-icon-btn todo-count-btn"
          title={expanded ? 'Collapse tasks' : 'Show tasks'}
          onClick={onToggleExpand}
        >
          {pendingCount}
        </button>
        <button type="submit" className="todo-send-btn" title="Add task" aria-label="Add task">
          <SendIcon size={12} />
        </button>
      </form>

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
              Clear
            </button>
          )}
        </div>
      )}

      {expanded && (
        <div className="todo-list">
          {todos.length === 0 ? (
            <p className="todo-empty">No tasks yet. Type one above!</p>
          ) : (
            todos.slice(0, 6).map((item) => {
              const dueLabel = formatDue(item.dueAt);
              const isOverdue = !item.done && item.dueAt !== null && item.dueAt <= Date.now();
              return (
                <div key={item.id} className={`todo-item ${item.done ? 'is-done' : ''}`}>
                  <button
                    type="button"
                    className="todo-check"
                    onClick={() => void onToggle(item.id)}
                    aria-label={item.done ? 'Mark incomplete' : 'Mark complete'}
                  >
                    {item.done ? <CheckIcon size={10} /> : null}
                  </button>
                  <div className="todo-item-body">
                    <span className="todo-item-text">{item.text}</span>
                    {dueLabel && (
                      <span className={`todo-item-due ${isOverdue ? 'is-overdue' : ''}`}>
                        {dueLabel}
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    className="todo-delete"
                    onClick={() => void onDelete(item.id)}
                    aria-label="Delete task"
                  >
                    <CloseIcon size={12} />
                  </button>
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
};
