import type { Worker } from '../types/worker';
import type { Job, WorkLog, Advance, ExtraEarning } from './workspace';
export interface DemoData { version: 1; activeId: string | null; workers: Worker[]; jobs: Job[]; logs: WorkLog[]; advances: Advance[]; extras: ExtraEarning[]; }
export const STORAGE_KEY = 'shramsaathi.demo.v1';
export const newId = () => globalThis.crypto.randomUUID();
export function readDemo(): DemoData {
  if (typeof localStorage === 'undefined') throw new Error('This demo requires a browser with local storage.');
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return { version: 1, activeId: null, workers: [], jobs: [], logs: [], advances: [], extras: [] };
  const data = JSON.parse(raw) as DemoData;
  if (data.version !== 1 || !['workers', 'jobs', 'logs', 'advances', 'extras'].every(key => Array.isArray(data[key as keyof DemoData]))) throw new Error('Invalid demo storage. Clear site data to reset.');
  return data;
}
export function writeDemo(data: DemoData) { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); }
