import { getIndiaDate } from "../constants/workspace";
import { getCurrentWorker } from "./auth";
import { readDemo } from "./demoStore";

export interface Job {
  id: string;
  worker_id: string;
  household_name: string;
  address: string | null;
  tasks: string | null;
  start_time: string;
  monthly_salary: number | string;
  date_of_payment: number | null;
  active: boolean;
  work_days: string[];
  start_date: string | null;
  end_date: string | null;
}

export interface WorkLog {
  id: string;
  job_id: string;
  work_date: string;
  status: string;
  completed: boolean;
}

export interface Advance {
  id: string;
  job_id: string;
  amount: number | string;
  advance_date: string;
  notes: string | null;
}

export interface ExtraEarning {
  id: string;
  job_id: string;
  amount: number | string;
  work_date: string;
  description: string | null;
}

export function getTodayJobs(jobs: Job[]) {
  const today = getIndiaDate();

  const weekday = new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    timeZone: "Asia/Kolkata",
  }).format(new Date());

  return jobs
    .filter((job) => {
      if (!job.active) return false;

      if (job.start_date && job.start_date > today) {
        return false;
      }

      if (job.end_date && job.end_date < today) {
        return false;
      }

      return Array.isArray(job.work_days) && job.work_days.includes(weekday);
    })
    .sort((a, b) => a.start_time.localeCompare(b.start_time));
}

export async function getWorkspace() {
  const worker = await getCurrentWorker();

  if (!worker) {
    throw new Error("Worker profile unavailable");
  }

  const workerId = worker.id;

  const today = getIndiaDate();
  const monthStart = `${today.slice(0, 7)}-01`;

  const data = readDemo();
  const jobs = data.jobs.filter(job => job.worker_id === workerId);
  const ids = new Set(jobs.map(job => job.id));
  const logs = data.logs.filter(log => ids.has(log.job_id) && log.work_date === today);
  const advances = data.advances.filter(entry => ids.has(entry.job_id) && entry.advance_date >= monthStart && entry.advance_date <= today);
  const extras = data.extras.filter(entry => ids.has(entry.job_id) && entry.work_date >= monthStart && entry.work_date <= today);

  const activeJobs = jobs.filter(
    (job) =>
      job.active &&
      (!job.start_date || job.start_date <= today) &&
      (!job.end_date || job.end_date >= today),
  );

  const todayJobs = getTodayJobs(jobs);

  const completedIds = new Set(
    logs.filter((log) => log.completed === true).map((log) => log.job_id),
  );

  const monthlySalary = activeJobs.reduce(
    (sum, job) => sum + (Number(job.monthly_salary) || 0),
    0,
  );

  const totalAdvances = advances.reduce(
    (sum, entry) => sum + (Number(entry.amount) || 0),
    0,
  );

  const totalExtra = extras.reduce(
    (sum, entry) => sum + (Number(entry.amount) || 0),
    0,
  );

  return {
    worker,
    jobs,
    activeJobs,
    todayJobs,
    logs,
    advances,
    extras,
    completedIds,
    monthlySalary,
    totalAdvances,
    totalExtra,
    estimatedBalance: monthlySalary + totalExtra - totalAdvances,
  };
}

export type WorkspaceData = Awaited<ReturnType<typeof getWorkspace>>;
