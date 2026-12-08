'use client';

import Link from 'next/link';
import FeedbackWidget from '@/components/FeedbackWidget';
import { useMemo, useState } from 'react';
import { useCareerStore } from '@/store/useCareerStore';
import { useUIStore } from '@/store/useUIStore';
import type { ApplicationStatus, JobApplication } from '@/types/career';

const statuses: ApplicationStatus[] = ['Saved', 'Applied', 'Interview', 'Second interview', 'Offer', 'Successful', 'Rejected', 'Withdrawn'];
const pipelineStatuses: ApplicationStatus[] = ['Saved', 'Applied', 'Interview', 'Second interview', 'Offer', 'Successful'];
type SortMode = 'updated' | 'applied' | 'company';

function formatDate(value: string) {
  if (!value) return 'Not set';
  const parsed = new Date(`${value}T12:00:00`);
  return Number.isNaN(parsed.getTime()) ? value : new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(parsed);
}

export default function TrackingPage() {
  const { jobApplications, addJobApplication, updateJobApplication, deleteJobApplication } = useCareerStore();
  const [filter, setFilter] = useState<'All' | ApplicationStatus>('All');
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<SortMode>('updated');
  const { studioTheme, toggleStudioTheme } = useUIStore();
  const update = (id: string, data: Partial<JobApplication>) => updateJobApplication(id, data);
  const nextPipelineStatus = (status: ApplicationStatus) => { const index = pipelineStatuses.indexOf(status); return index >= 0 && index < pipelineStatuses.length - 1 ? pipelineStatuses[index + 1] : null; };
  const counts = useMemo(() => Object.fromEntries(statuses.map((status) => [status, jobApplications.filter((job) => job.status === status).length])) as Record<ApplicationStatus, number>, [jobApplications]);
  const activeCount = counts.Applied + counts.Interview + counts['Second interview'] + counts.Offer;
  const visibleApplications = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return jobApplications
      .filter((job) => filter === 'All' || job.status === filter)
      .filter((job) => !normalizedQuery || [job.company, job.role, job.notes, job.nextStep].some((value) => value.toLowerCase().includes(normalizedQuery)))
      .sort((a, b) => {
        if (sort === 'company') return a.company.localeCompare(b.company);
        if (sort === 'applied') return (b.appliedOn || '').localeCompare(a.appliedOn || '');
        return b.updatedAt.localeCompare(a.updatedAt);
      });
  }, [filter, jobApplications, query, sort]);

  return (
    <main className="resume-studio career-tool min-h-screen" data-theme={studioTheme}>
      <header className="studio-header sticky top-0 z-50 flex items-center justify-between gap-3 px-4 py-3">
        <div className="flex items-center gap-3"><div className="studio-mark" aria-hidden="true">T</div><div><p className="studio-header-title studio-mobile-page-title text-lg font-bold">Application tracking</p><p className="studio-header-subtitle hidden text-xs sm:block">A private, browser-local job search board</p></div></div>
        <nav className="flex items-center gap-2" aria-label="Career tools"><Link href="/" className="studio-secondary-button inline-flex h-10 items-center px-3 text-sm font-semibold">Résumé</Link><Link href="/cover" className="studio-secondary-button inline-flex h-10 items-center px-3 text-sm font-semibold">Cover letter</Link></nav>
      </header>

      <div className="career-workspace mx-auto max-w-[1700px] p-4 lg:p-6">
        <section className="career-panel tracking-hero">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between"><div><p className="career-kicker">Job pipeline</p><h1 className="mt-1 text-2xl font-bold tracking-tight">Track every application</h1><p className="mt-2 max-w-2xl text-sm opacity-75">Keep companies, interview stages, notes, links, and next actions together. Everything saves automatically in this browser.</p></div><button type="button" className="career-primary-button" onClick={addJobApplication}><span aria-hidden="true">+</span> Add application</button></div>
          <div className="tracking-stat-grid mt-6" aria-label="Application summary"><div><span>All applications</span><strong>{jobApplications.length}</strong></div><div><span>Active pipeline</span><strong>{activeCount}</strong></div><div><span>Interviews</span><strong>{counts.Interview + counts['Second interview']}</strong></div><div><span>Offers</span><strong>{counts.Offer + counts.Successful}</strong></div></div>
        </section>

        <section className="career-panel mt-5" aria-label="Application controls">
          <div className="tracking-controls"><label className="tracking-search"><span aria-hidden="true">⌕</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search company, role, note, or next step" aria-label="Search applications" /></label><label className="tracking-sort">Sort <select value={sort} onChange={(event) => setSort(event.target.value as SortMode)}><option value="updated">Recently updated</option><option value="applied">Application date</option><option value="company">Company name</option></select></label></div>
          <div className="tracking-filter-row mt-4" role="group" aria-label="Filter application statuses"><button type="button" className={`tracking-filter ${filter === 'All' ? 'tracking-filter-active' : ''}`} onClick={() => setFilter('All')}>All <b>{jobApplications.length}</b></button>{statuses.map((status) => <button key={status} type="button" className={`tracking-filter tracking-filter-${status.toLowerCase().replace(/\s+/g, '-')} ${filter === status ? 'tracking-filter-active' : ''}`} onClick={() => setFilter(status)}>{status} <b>{counts[status]}</b></button>)}</div>
        </section>

        <section className="tracking-list mt-5" aria-live="polite">
          {visibleApplications.length === 0 ? <div className="tracking-empty-card"><span aria-hidden="true">◎</span><h2>No applications match this view</h2><p>{jobApplications.length ? 'Try another status or search term.' : 'Add your first application to start building a focused pipeline.'}</p>{jobApplications.length === 0 && <button type="button" className="career-primary-button" onClick={addJobApplication}>Add application</button>}</div> : visibleApplications.map((job) => <article key={job.id} className="tracking-application-card"><div className="tracking-card-main"><div className="tracking-card-heading"><input className="tracking-title-input" value={job.company} onChange={(event) => update(job.id, { company: event.target.value })} placeholder="Company" aria-label="Company" /><input className="tracking-role-input" value={job.role} onChange={(event) => update(job.id, { role: event.target.value })} placeholder="Role title" aria-label="Role" /></div><div className="tracking-card-meta"><label>Stage<select value={job.status} onChange={(event) => update(job.id, { status: event.target.value as ApplicationStatus })} className={`tracking-status-select tracking-status-${job.status.toLowerCase().replace(/\s+/g, '-')}`}>{statuses.map((status) => <option key={status}>{status}</option>)}</select></label><label>Applied<input type="date" value={job.appliedOn} onChange={(event) => update(job.id, { appliedOn: event.target.value })} /></label>{nextPipelineStatus(job.status) && <button type="button" className="tracking-advance" onClick={() => update(job.id, { status: nextPipelineStatus(job.status)! })}>Advance to {nextPipelineStatus(job.status)}</button>}<span className="tracking-updated">Updated {formatDate(job.updatedAt.slice(0, 10))}</span></div></div><div className="tracking-card-fields"><label>Next step<input value={job.nextStep} onChange={(event) => update(job.id, { nextStep: event.target.value })} placeholder="Follow up, interview, task…" /></label><label>Job link<input value={job.link} onChange={(event) => update(job.id, { link: event.target.value })} placeholder="https://…" /></label><label className="tracking-notes-field">Notes<textarea value={job.notes} onChange={(event) => update(job.id, { notes: event.target.value })} placeholder="Contacts, preparation notes, feedback, and reminders" rows={2} /></label></div><button type="button" className="tracking-delete" onClick={() => deleteJobApplication(job.id)} aria-label={`Delete ${job.company || 'application'}`} title="Delete application">×</button></article>)}
        </section>
      </div>
      <div className="studio-floating-controls fixed bottom-4 right-4 z-90 flex items-center gap-2"><FeedbackWidget /><button type="button" onClick={toggleStudioTheme} className="studio-theme-switch inline-flex h-10 items-center gap-2 px-2.5 text-xs font-bold uppercase tracking-[0.12em] sm:px-3" aria-label={`Switch to ${studioTheme === 'dark' ? 'light' : 'dark'} theme`} title={`Switch to ${studioTheme === 'dark' ? 'light' : 'dark'} theme`}><span aria-hidden="true">{studioTheme === 'dark' ? '☀' : '☾'}</span><span className="hidden sm:inline">{studioTheme === 'dark' ? 'Light' : 'Dark'}</span></button></div>
    </main>
  );
}