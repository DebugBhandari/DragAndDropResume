'use client';

import { useEffect, useRef, useState } from 'react';
import { type ResumeImportPreviewSnapshot, useResumeStore } from '@/store/useResumeStore';
import type { ResumeImportDraft, ResumeImportSelection } from '@/types/resume';
import { getResumeTransferSnapshot, parseResumeTransfer } from '@/utils/resumeTransfer';

function formatElapsedTime(milliseconds: number) {
  const totalSeconds = Math.floor(milliseconds / 1_000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return minutes ? `${minutes} min ${seconds} sec` : `${totalSeconds} sec`;
}

type Props = {
  onImportingChange?: (isImporting: boolean) => void;
};

export default function ResumeImportContent({ onImportingChange }: Props) {
  const { replaceImportDraft, captureImportPreviewSnapshot, restoreImportPreviewSnapshot, replaceResumeSnapshot, saveResumeVersion } = useResumeStore();
  const [extractedDraft, setExtractedDraft] = useState<ResumeImportDraft | null>(null);
  const [enhancedDraft, setEnhancedDraft] = useState<ResumeImportDraft | null>(null);
  const [isEnhancedDraftReady, setIsEnhancedDraftReady] = useState(false);
  const [selectedDraftSource, setSelectedDraftSource] = useState<'extracted' | 'enhanced'>('extracted');
  const [selection, setSelection] = useState<ResumeImportSelection>({ personalInfo: true, photo: true, experience: true, projects: true, education: true, skills: true, languages: true, certificates: true });
  const [status, setStatus] = useState<'idle' | 'uploading' | 'error'>('idle');
  const [message, setMessage] = useState('');
  const [isAiRefining, setIsAiRefining] = useState(false);
  const [importStartedAt, setImportStartedAt] = useState<number | null>(null);
  const [elapsedMilliseconds, setElapsedMilliseconds] = useState(0);
  const [backendStageName, setBackendStageName] = useState('Preparing import');
  const importRunRef = useRef(0);
  const previewSnapshotRef = useRef<ResumeImportPreviewSnapshot | null>(null);

  useEffect(() => {
    if (!importStartedAt || status !== 'uploading') return;
    const updateElapsed = () => setElapsedMilliseconds(Date.now() - importStartedAt);
    updateElapsed();
    const interval = window.setInterval(updateElapsed, 1_000);
    return () => window.clearInterval(interval);
  }, [importStartedAt, status]);

  useEffect(() => {
    onImportingChange?.(status === 'uploading');
  }, [onImportingChange, status]);

  function restoreImportPreview() {
    if (!previewSnapshotRef.current) return;
    restoreImportPreviewSnapshot(previewSnapshotRef.current);
  }

  function previewDraft(draft: ResumeImportDraft | null) {
    if (!draft) return;
    if (previewSnapshotRef.current) restoreImportPreviewSnapshot(previewSnapshotRef.current);
    replaceImportDraft(draft, { personalInfo: true, photo: true, experience: true, projects: true, education: true, skills: true, languages: true, certificates: true });
  }

  function selectDraftSource(source: 'extracted' | 'enhanced') {
    const nextDraft = source === 'enhanced' ? enhancedDraft : extractedDraft;
    if (!nextDraft) return;
    setSelectedDraftSource(source);
    previewDraft(nextDraft);
    setMessage(source === 'enhanced' ? 'Previewing PDF extract + AI data.' : 'Previewing PDF extract data.');
  }

  async function handleImport(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    const isJson = file.type === 'application/json' || /\.freesume\.json$|\.json$/i.test(file.name);
    if (window.confirm(`Save the current résumé as a version before importing this ${isJson ? 'JSON file' : 'PDF'}?`)) {
      const suggestedName = `Before importing ${file.name.replace(/\.(?:freesume\.)?json$|\.pdf$/i, '')}`;
      const versionName = window.prompt('Name this résumé version:', suggestedName);
      if (versionName?.trim()) saveResumeVersion(versionName);
    }

    if (isJson) {
      try {
        const transfer = parseResumeTransfer(JSON.parse(await file.text()));
        if (!transfer) throw new Error('This is not a valid Freesume résumé JSON file.');
        restoreImportPreview();
        replaceResumeSnapshot(getResumeTransferSnapshot(transfer));
        previewSnapshotRef.current = null;
        setExtractedDraft(null);
        setEnhancedDraft(null);
        setIsEnhancedDraftReady(false);
        setSelectedDraftSource('extracted');
        setIsAiRefining(false);
        setStatus('idle');
        setMessage(`Loaded ${transfer.name || file.name} as an editable résumé.`);
      } catch (error) {
        setStatus('error');
        setMessage(error instanceof Error ? error.message : 'Unable to read this résumé JSON file.');
      }
      return;
    }

    const importRun = importRunRef.current + 1;
    importRunRef.current = importRun;
    restoreImportPreview();
    setStatus('uploading');
    onImportingChange?.(true);
    setImportStartedAt(Date.now());
    setElapsedMilliseconds(0);
    setBackendStageName('Uploading PDF');
    setMessage('Starting private résumé import…');
    setIsAiRefining(false);
    previewSnapshotRef.current = captureImportPreviewSnapshot();
    setExtractedDraft(null);
    setEnhancedDraft(null);
    setIsEnhancedDraftReady(false);
    setSelectedDraftSource('extracted');
    try {
      const formData = new FormData();
      formData.set('file', file);
      const response = await fetch('/api/resume-import', { method: 'POST', body: formData });
      if (!response.ok) {
        const result = await response.json().catch(() => ({})) as { message?: string };
        throw new Error(result.message || 'Unable to import this résumé.');
      }
      if (!response.body) throw new Error('The import server did not return a progress stream.');

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let receivedDraft = false;
      let streamError = '';

      const processEvent = (line: string) => {
        if (importRunRef.current !== importRun) return;
        if (!line.trim()) return;
        let update: { type?: string; message?: string; stage?: string; detail?: string; draft?: ResumeImportDraft; source?: string };
        try {
          update = JSON.parse(line) as { type?: string; message?: string; draft?: ResumeImportDraft; source?: string };
        } catch {
          return;
        }
        if (update.type === 'progress' && update.message) {
          const progressMessage = update.message;
          setMessage(update.message);
          setIsAiRefining(/AI|Improving/i.test(progressMessage));
        }
        if (update.type === 'stage' && update.stage && update.detail) {
          const labels: Record<string, string> = { upload: 'Uploading PDF', docling: 'Docling extraction', parsing: 'Building PDF extract', ollama: 'Ollama AI parsing', finalizing: 'Finalizing import' };
          setBackendStageName(labels[update.stage] ?? 'Processing import');
          setIsAiRefining(update.stage === 'ollama' || update.stage === 'finalizing');
        }
        if (update.type === 'draft' && update.draft) {
          receivedDraft = true;
          if (update.source === 'extracted') {
            setExtractedDraft(update.draft);
            setSelectedDraftSource('extracted');
            previewDraft(update.draft);
          } else {
            setEnhancedDraft(update.draft);
            if (update.source === 'ai') setIsEnhancedDraftReady(true);
          }
          if (update.source === 'extracted') {
            setMessage('PDF extract is ready. Detected personal details are already in your résumé preview while AI continues…');
            setIsAiRefining(true);
          }
          if (update.source === 'ai-partial') {
            setMessage('PDF extract is ready to use now. Ollama is preparing the PDF extract + AI alternative in the background.');
            setIsAiRefining(true);
          }
          if (update.source === 'ai') {
            setMessage('AI extraction is complete. Choose PDF extract or PDF extract + AI before applying selected details.');
            setIsAiRefining(false);
          }
        }
        if (update.type === 'warning' && update.message) {
          setMessage(update.message);
          setIsAiRefining(false);
        }
        if (update.type === 'complete' && update.message) {
          setMessage(update.message);
          setIsAiRefining(false);
        }
        if (update.type === 'error') streamError = update.message || 'Unable to import this résumé.';
      };

      while (true) {
        const { value, done } = await reader.read();
        buffer += decoder.decode(value || new Uint8Array(), { stream: !done });
        const lines = buffer.split('\n');
        buffer = lines.pop() ?? '';
        lines.forEach(processEvent);
        if (done) break;
      }
      processEvent(buffer);
      if (streamError) throw new Error(streamError);
      if (!receivedDraft) throw new Error('No résumé details could be extracted from this file.');
      if (importRunRef.current === importRun) {
        setStatus('idle');
        onImportingChange?.(false);
      }
    } catch (error) {
      if (importRunRef.current !== importRun) return;
      restoreImportPreview();
      setStatus('error');
      onImportingChange?.(false);
      setIsAiRefining(false);
      setMessage(error instanceof Error ? error.message : 'Unable to import this résumé.');
    }
  }

  function applyNewSelectedItems() {
    const draft = selectedDraftSource === 'enhanced' && enhancedDraft ? enhancedDraft : extractedDraft;
    if (!draft) return;
    restoreImportPreview();
    replaceImportDraft(draft, selection);
    const importedName = draft.personalInfo.fullName?.trim() || 'Imported résumé';
    saveResumeVersion(importedName);
    previewSnapshotRef.current = null;
    setMessage(isAiRefining ? `Saved ${importedName} and applied its PDF extract. Ollama continues in the background…` : `Saved ${importedName} and applied the selected ${selectedDraftSource === 'enhanced' ? 'PDF extract + AI' : 'PDF extract'} details.`);
  }

  const draft = selectedDraftSource === 'enhanced' && enhancedDraft ? enhancedDraft : extractedDraft;
  const detected = draft ? [
    ['personalInfo', 'Personal details', Object.values(draft.personalInfo).some(Boolean)],
    ['photo', 'Profile photo embedded in the PDF', Boolean(draft.photoDataUrl)],
    ['experience', `${draft.experience.length} work experience${draft.experience.length === 1 ? '' : 's'}`, draft.experience.length > 0],
    ['projects', `${draft.projects.length} project${draft.projects.length === 1 ? '' : 's'}`, draft.projects.length > 0],
    ['education', `${draft.education.length} education item${draft.education.length === 1 ? '' : 's'}`, draft.education.length > 0],
    ['skills', `${draft.skills.length} skill${draft.skills.length === 1 ? '' : 's'}`, draft.skills.length > 0],
    ['languages', `${draft.languages.length} language${draft.languages.length === 1 ? '' : 's'}`, draft.languages.length > 0],
    ['certificates', `${draft.certificates.length} certificate${draft.certificates.length === 1 ? '' : 's'}`, draft.certificates.length > 0],
  ] as const : [];

  return (
    <div className="resume-import-card">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.12em]">Private AI import</p>
          <p className="mt-1 text-xs opacity-75">Import a PDF with local extraction and optional AI enrichment, or open a Freesume JSON file to restore a complete editable résumé, including its embedded profile image. PDF files are deleted after extraction.</p>
        </div>
        <label className={`resume-import-button shrink-0 ${status === 'uploading' ? 'pointer-events-none opacity-60' : ''}`}>
          {status === 'uploading' ? 'Importing…' : 'Import résumé'}
          <input type="file" accept="application/pdf,application/json,.json,.freesume.json" className="sr-only" onChange={handleImport} disabled={status === 'uploading'} />
        </label>
      </div>
      {message && status !== 'uploading' && <p className={`mt-3 text-xs ${status === 'error' ? 'text-red-700' : 'opacity-80'}`}>{message}</p>}
      {status === 'uploading' && (
        <div className="resume-import-status mt-3 p-3 text-xs">
          <div className="resume-import-status-title flex items-center gap-2 font-semibold">
            <span className="resume-import-status-dot inline-block h-2 w-2 animate-pulse rounded-full" aria-hidden="true" />
            <span>{draft?.personalInfo.fullName ? `Importing ${draft.personalInfo.fullName}’s résumé` : isAiRefining && draft ? 'PDF extract available — AI enrichment continues' : 'Import in progress'}</span>
          </div>
          <p className="resume-import-elapsed mt-2" aria-live="polite">Elapsed time: {formatElapsedTime(elapsedMilliseconds)} ({backendStageName})</p>
        </div>
      )}
      {draft && (
        <div className="mt-3 space-y-2 border-t pt-3">
          {isAiRefining && <p className="resume-import-refining-note text-xs">PDF extract is ready. AI enhancement continues in the background.</p>}
          {enhancedDraft && isEnhancedDraftReady && (
            <div className="resume-import-source-picker" role="group" aria-label="Choose import data source">
              <p className="text-xs font-semibold">Choose the data to review and apply</p>
              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                <div>
                  <button type="button" className={`resume-import-source w-full ${selectedDraftSource === 'extracted' ? 'resume-import-source-active' : ''}`} onClick={() => selectDraftSource('extracted')} aria-pressed={selectedDraftSource === 'extracted'}>Use PDF extract</button>
                  <p className="mt-1 text-xs opacity-75">Fast local Docling extract with TypeScript parsing, including work history, projects, certificates, and the embedded PDF profile image when available. No AI enrichment.</p>
                </div>
                <div>
                  <button type="button" className={`resume-import-source w-full ${selectedDraftSource === 'enhanced' ? 'resume-import-source-active' : ''}`} onClick={() => selectDraftSource('enhanced')} aria-pressed={selectedDraftSource === 'enhanced'}>Use PDF extract + AI</button>
                  <p className="mt-1 text-xs opacity-75">The same PDF extract and profile image, enhanced by local Ollama to improve work-history and project structure.</p>
                </div>
              </div>
            </div>
          )}
          {draft.photoDataUrl && (
            <div className="resume-import-photo-preview">
              <img src={draft.photoDataUrl} alt="Extracted profile photo candidate" />
              <p className="text-xs opacity-75">Review the embedded PDF image before applying it as your profile photo.</p>
            </div>
          )}
          {detected.filter(([, , available]) => available).map(([key, label]) => (
            <label key={key} className="flex items-center justify-between gap-3 text-xs cursor-pointer">
              <span>{label}</span>
              <input type="checkbox" checked={selection[key]} onChange={(event) => setSelection((current) => ({ ...current, [key]: event.target.checked }))} />
            </label>
          ))}
          {draft.warnings.length > 0 && <p className="text-xs text-amber-700">Check dates and names before exporting: {draft.warnings.join(' ')}</p>}
          <div className="flex gap-2 pt-1">
            <button type="button" className="resume-import-apply" onClick={applyNewSelectedItems}>Replace selected data with {selectedDraftSource === 'enhanced' ? 'PDF extract + AI' : 'PDF extract'}</button>
            <button type="button" className="resume-import-cancel" onClick={() => { restoreImportPreview(); previewSnapshotRef.current = null; importRunRef.current += 1; setExtractedDraft(null); setEnhancedDraft(null); setIsEnhancedDraftReady(false); setSelectedDraftSource('extracted'); setMessage(''); setIsAiRefining(false); setStatus('idle'); }}>Discard</button>
          </div>
        </div>
      )}
    </div>
  );
}
