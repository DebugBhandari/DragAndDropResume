import type { ResumeTransferData, ResumeTransferFile } from '@/types/resume';

export const RESUME_TRANSFER_FORMAT = 'freesume-resume' as const;
export const RESUME_TRANSFER_VERSION = 1 as const;

const resumeArrayKeys: Array<keyof ResumeTransferData> = [
  'education', 'experience', 'projects', 'languages', 'skills', 'certificates',
  'awards', 'volunteer', 'references', 'interests', 'sectionOrder', 'removedSections',
];

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

export function createResumeTransfer(resume: ResumeTransferData, name?: string): ResumeTransferFile {
  return {
    format: RESUME_TRANSFER_FORMAT,
    version: RESUME_TRANSFER_VERSION,
    exportedAt: new Date().toISOString(),
    ...(name?.trim() ? { name: name.trim() } : {}),
    // Embedded image data makes an otherwise small sharing file unnecessarily large.
    // Keep URL-based photos, but omit locally embedded photos from the transfer.
    resume: {
      ...resume,
      photo: {
        ...resume.photo,
        url: resume.photo.url.startsWith('data:') ? '' : resume.photo.url,
      },
    },
  };
}

export function parseResumeTransfer(value: unknown): ResumeTransferFile | null {
  if (!isRecord(value) || value.format !== RESUME_TRANSFER_FORMAT || value.version !== RESUME_TRANSFER_VERSION || !isRecord(value.resume)) return null;
  const resume = value.resume as Record<string, unknown>;
  if (!isRecord(resume.personalInfo) || !isRecord(resume.style) || !isRecord(resume.photo)) return null;
  if (typeof resume.layout !== 'string' || typeof resume.activeLocale !== 'string') return null;
  if (typeof resume.experienceManualOrder !== 'boolean' || typeof resume.projectsManualOrder !== 'boolean') return null;
  if (!resumeArrayKeys.every((key) => Array.isArray(resume[key]))) return null;

  return value as unknown as ResumeTransferFile;
}