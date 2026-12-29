import { SEVERITY_COLORS } from '../constants';
import { SeverityLevel } from '../models/event';

function isSeverity(value: unknown): value is SeverityLevel {
  return typeof value === 'string' && Object.prototype.hasOwnProperty.call(SEVERITY_COLORS, value);
}

/** Resolve severity for a REST or WebSocket event. */
export function resolveSeverity(
  title: string,
  category: string,
  label: string | undefined,
  severityMap?: Record<string, SeverityLevel>,
  defaultSeverity?: SeverityLevel,
  explicitSeverity?: unknown,
): SeverityLevel {
  if (isSeverity(explicitSeverity)) return explicitSeverity;

  if (severityMap && !Array.isArray(severityMap)) {
    const searchText = [title, category, label].filter(Boolean).join(' ').toLowerCase();
    for (const [pattern, severity] of Object.entries(severityMap)) {
      if (pattern.trim() && isSeverity(severity) && searchText.includes(pattern.toLowerCase())) {
        return severity;
      }
    }
  }

  return isSeverity(defaultSeverity) ? defaultSeverity : 'info';
}
