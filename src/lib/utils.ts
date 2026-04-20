import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function describeCronExpression(cron: string, locale: string = 'zh'): string {
  const parts = cron.trim().split(/\s+/);
  if (parts.length !== 5) return locale === 'zh' ? '无效的Cron表达式' : 'Invalid cron expression';
  
  const [minute, hour, dayOfMonth, month, dayOfWeek] = parts;
  
  // Helper functions
  const isWildcard = (v: string) => v === '*';
  const isSpecificNumber = (v: string) => /^\d+$/.test(v);
  const parseStep = (v: string) => v.match(/^\*\/(\d+)$/);
  const parseRange = (v: string) => v.match(/^(\d+)-(\d+)$/);
  
  const weekDays = locale === 'zh' 
    ? ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
    : ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  
  // Check patterns
  const minStep = parseStep(minute);
  const dowRange = parseRange(dayOfWeek);
  
  // Every X minutes
  if (minStep && isWildcard(hour) && isWildcard(dayOfMonth) && isWildcard(month) && isWildcard(dayOfWeek)) {
    return locale === 'zh' ? `每${minStep[1]}分钟` : `Every ${minStep[1]} minutes`;
  }
  
  // Every X hours
  const hourStep = parseStep(hour);
  if (isSpecificNumber(minute) && hourStep && isWildcard(dayOfMonth) && isWildcard(month) && isWildcard(dayOfWeek)) {
    return locale === 'zh' ? `每${hourStep[1]}小时的${minute}分` : `At ${minute} past every ${hourStep[1]} hours`;
  }
  
  // Daily at specific time
  if (isSpecificNumber(minute) && isSpecificNumber(hour) && isWildcard(dayOfMonth) && isWildcard(month) && isWildcard(dayOfWeek)) {
    return locale === 'zh' ? `每天 ${hour.padStart(2, '0')}:${minute.padStart(2, '0')}` : `Daily at ${hour.padStart(2, '0')}:${minute.padStart(2, '0')}`;
  }
  
  // Specific weekday
  if (isSpecificNumber(minute) && isSpecificNumber(hour) && isWildcard(dayOfMonth) && isWildcard(month) && isSpecificNumber(dayOfWeek)) {
    const weekDay = weekDays[parseInt(dayOfWeek) % 7];
    return locale === 'zh' 
      ? `每周${weekDay} ${hour.padStart(2, '0')}:${minute.padStart(2, '0')}`
      : `Every ${weekDay} at ${hour.padStart(2, '0')}:${minute.padStart(2, '0')}`;
  }
  
  // Week range (Mon-Fri)
  if (dowRange && isSpecificNumber(minute) && isSpecificNumber(hour)) {
    return locale === 'zh' 
      ? `周一至周五 ${hour.padStart(2, '0')}:${minute.padStart(2, '0')}`
      : `Mon-Fri at ${hour.padStart(2, '0')}:${minute.padStart(2, '0')}`;
  }
  
  // Monthly on specific day
  if (isSpecificNumber(minute) && isSpecificNumber(hour) && isSpecificNumber(dayOfMonth) && isWildcard(month) && isWildcard(dayOfWeek)) {
    return locale === 'zh' 
      ? `每月${parseInt(dayOfMonth)}号 ${hour.padStart(2, '0')}:${minute.padStart(2, '0')}`
      : `Monthly on day ${dayOfMonth} at ${hour.padStart(2, '0')}:${minute.padStart(2, '0')}`;
  }
  
  // Default: return parsed time
  if (isSpecificNumber(minute) && isSpecificNumber(hour)) {
    return locale === 'zh' 
      ? `${hour.padStart(2, '0')}:${minute.padStart(2, '0')}`
      : `At ${hour.padStart(2, '0')}:${minute.padStart(2, '0')}`;
  }
  
  return locale === 'zh' ? '自定义' : 'Custom';
}

export function formatRelativeTime(dateString: string, locale: string = 'zh'): string {
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = date.getTime() - now.getTime();
  const diffSec = Math.round(diffMs / 1000);
  const diffMin = Math.round(diffSec / 60);
  const diffHour = Math.round(diffMin / 60);
  const diffDay = Math.round(diffHour / 24);

  const isPast = diffMs < 0;
  const absSec = Math.abs(diffSec);
  const absMin = Math.abs(diffMin);
  const absHour = Math.abs(diffHour);
  const absDay = Math.abs(diffDay);

  if (locale === 'zh') {
    if (absSec < 60) return isPast ? '刚刚' : '即将';
    if (absMin < 60) return isPast ? `${absMin}分钟前` : `${absMin}分钟后`;
    if (absHour < 24) return isPast ? `${absHour}小时前` : `${absHour}小时后`;
    if (absDay === 1) return isPast ? '昨天' : '明天';
    if (absDay < 7) return isPast ? `${absDay}天前` : `${absDay}天后`;
    return `${absDay}天${isPast ? '前' : '后'}`;
  } else {
    if (absSec < 60) return isPast ? 'just now' : 'soon';
    if (absMin < 60) return isPast ? `${absMin} minutes ago` : `in ${absMin} minutes`;
    if (absHour < 24) return isPast ? `${absHour} hours ago` : `in ${absHour} hours`;
    if (absDay === 1) return isPast ? 'yesterday' : 'tomorrow';
    if (absDay < 7) return isPast ? `${absDay} days ago` : `in ${absDay} days`;
    return isPast ? `${absDay} days ago` : `in ${absDay} days`;
  }
}
