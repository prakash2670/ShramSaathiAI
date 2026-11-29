import type { RegisterWorkerInput, Worker } from '../types/worker';
import { newId, readDemo, writeDemo } from './demoStore';
export async function registerWorker(input: RegisterWorkerInput): Promise<Worker> {
  const name = input.fullName.trim();
  if (!name) throw new Error('Enter a fictional demo name.');
  const data = readDemo();
  const worker: Worker = { id: newId(), auth_user_id: null, full_name: name, phone: null,
    preferred_language: { en: 'English', hi: 'Hindi', te: 'Telugu' }[input.language], created_at: new Date().toISOString() };
  data.workers.push(worker); data.activeId = worker.id; writeDemo(data); return worker;
}
export async function getCurrentWorker() { const data = readDemo(); return data.workers.find(w => w.id === data.activeId) ?? null; }
export function listProfiles() { return readDemo().workers; }
export function switchProfile(id: string | null) { const data = readDemo(); if (id && !data.workers.some(w => w.id === id)) throw new Error('Profile unavailable'); data.activeId = id; writeDemo(data); }
export function updateLanguage(id: string, language: string) { const data = readDemo(); const worker = data.workers.find(w => w.id === id && id === data.activeId); if (!worker) throw new Error('Profile unavailable'); worker.preferred_language = language; writeDemo(data); }
