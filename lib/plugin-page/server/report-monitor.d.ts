import { MONITOR_HTML_STYLE } from './report-monitor-style.js';
import { type MonitorInput } from './report-monitor-parse.js';
/**
 * Render one monitor report. Always returns a complete HTML document.
 */
export declare function renderMonitorHtml(input?: MonitorInput): string;
export { MONITOR_HTML_STYLE };
