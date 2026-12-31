export interface ParsedQuickTodo {
  text: string;
  dueAt: number | null;
  tag: string | null;
}

function parseTimeToken(hourRaw: string, minuteRaw: string | undefined, meridiemRaw: string | undefined): {
  hours: number;
  minutes: number;
} | null {
  let hours = Number(hourRaw);
  const minutes = minuteRaw ? Number(minuteRaw) : 0;
  if (!Number.isInteger(hours) || !Number.isInteger(minutes) || minutes < 0 || minutes > 59) {
    return null;
  }

  const meridiem = meridiemRaw?.toLowerCase();
  if (meridiem === 'am' || meridiem === 'pm') {
    if (hours < 1 || hours > 12) return null;
    if (meridiem === 'pm' && hours < 12) hours += 12;
    if (meridiem === 'am' && hours === 12) hours = 0;
  } else if (hours < 0 || hours > 23) {
    return null;
  }

  return { hours, minutes };
}

function cleanText(raw: string): string {
  return raw.replace(/\s+/g, ' ').replace(/^[\s,;:–—-]+|[\s,;:–—-]+$/g, '').trim();
}

/**
 * Local-only regex parser for quick natural-language todo dates and optional `#tag`.
 * Examples:
 *  - "Drink water in 30m"
 *  - "Stretch in 2h"
 *  - "Standup tomorrow 9am"
 *  - "Review PR today 4:30pm #work"
 */
export function parseQuickTodoInput(raw: string, now: Date = new Date()): ParsedQuickTodo {
  let working = raw.trim();
  let tag: string | null = null;
  let dueAt: number | null = null;

  // Optional trailing or inline #tag
  const tagMatch = /(?:^|\s)#([a-zA-Z0-9_-]{1,24})(?=\s|$)/.exec(working);
  if (tagMatch) {
    tag = tagMatch[1].toLowerCase();
    working = `${working.slice(0, tagMatch.index)} ${working.slice(tagMatch.index + tagMatch[0].length)}`;
  }

  // 1) Relative duration: "in 30m", "in 45 min", "in 2h", "in 1.5 hours"
  const relativeMatch = /\bin\s+(\d+(?:\.\d+)?)\s*(m|min|mins|minute|minutes|h|hr|hrs|hour|hours)\b/i.exec(working);
  if (relativeMatch) {
    const amount = Number(relativeMatch[1]);
    const unit = relativeMatch[2].toLowerCase();
    if (Number.isFinite(amount) && amount > 0) {
      const multiplierMs = unit.startsWith('h') ? 60 * 60 * 1000 : 60 * 1000;
      dueAt = Math.round(now.getTime() + amount * multiplierMs);
      working = `${working.slice(0, relativeMatch.index)} ${working.slice(relativeMatch.index + relativeMatch[0].length)}`;
    }
  }

  // 2) "tomorrow [at] 9am / 9:30pm / 14:30" or bare "tomorrow"
  if (dueAt === null) {
    const tomorrowTimeMatch = /\btomorrow(?:\s+at)?\s+(\d{1,2})(?::(\d{2}))?\s*(am|pm)?\b/i.exec(working);
    if (tomorrowTimeMatch) {
      const parsedTime = parseTimeToken(tomorrowTimeMatch[1], tomorrowTimeMatch[2], tomorrowTimeMatch[3]);
      if (parsedTime) {
        const target = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, parsedTime.hours, parsedTime.minutes, 0, 0);
        dueAt = target.getTime();
        working = `${working.slice(0, tomorrowTimeMatch.index)} ${working.slice(tomorrowTimeMatch.index + tomorrowTimeMatch[0].length)}`;
      }
    } else {
      const bareTomorrowMatch = /\btomorrow\b/i.exec(working);
      if (bareTomorrowMatch) {
        const target = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 9, 0, 0, 0);
        dueAt = target.getTime();
        working = `${working.slice(0, bareTomorrowMatch.index)} ${working.slice(bareTomorrowMatch.index + bareTomorrowMatch[0].length)}`;
      }
    }
  }

  // 3) "today [at] 5pm / 17:00"
  if (dueAt === null) {
    const todayTimeMatch = /\btoday(?:\s+at)?\s+(\d{1,2})(?::(\d{2}))?\s*(am|pm)?\b/i.exec(working);
    if (todayTimeMatch) {
      const parsedTime = parseTimeToken(todayTimeMatch[1], todayTimeMatch[2], todayTimeMatch[3]);
      if (parsedTime) {
        const target = new Date(now.getFullYear(), now.getMonth(), now.getDate(), parsedTime.hours, parsedTime.minutes, 0, 0);
        if (target.getTime() <= now.getTime()) {
          target.setDate(target.getDate() + 1);
        }
        dueAt = target.getTime();
        working = `${working.slice(0, todayTimeMatch.index)} ${working.slice(todayTimeMatch.index + todayTimeMatch[0].length)}`;
      }
    }
  }

  // 4) Standalone "at 9am / at 14:30"
  if (dueAt === null) {
    const atTimeMatch = /\bat\s+(\d{1,2})(?::(\d{2}))?\s*(am|pm)?\b/i.exec(working);
    if (atTimeMatch) {
      const hasMinutesOrMeridiem = Boolean(atTimeMatch[2] || atTimeMatch[3]);
      if (hasMinutesOrMeridiem) {
        const parsedTime = parseTimeToken(atTimeMatch[1], atTimeMatch[2], atTimeMatch[3]);
        if (parsedTime) {
          const target = new Date(now.getFullYear(), now.getMonth(), now.getDate(), parsedTime.hours, parsedTime.minutes, 0, 0);
          if (target.getTime() <= now.getTime()) {
            target.setDate(target.getDate() + 1);
          }
          dueAt = target.getTime();
          working = `${working.slice(0, atTimeMatch.index)} ${working.slice(atTimeMatch.index + atTimeMatch[0].length)}`;
        }
      }
    }
  }

  const finalText = cleanText(working);
  return {
    text: finalText || raw.trim(),
    dueAt,
    tag,
  };
}
