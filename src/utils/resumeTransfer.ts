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

function splitEmbeddedProfileImage(value: string) {
  const match = value.match(/^data:(image\/[a-z0-9.+-]+);base64,([a-z0-9+/=\s]+)$/i);
  if (!match) return null;
  return { mimeType: match[1], base64: match[2].replace(/\s/g, '') };
}

async function encodeProfileImage(value: string) {
  const embeddedImage = splitEmbeddedProfileImage(value);
  if (embeddedImage || !value) return embeddedImage;

  try {
    const response = await fetch(value);
    if (!response.ok) return null;
    const image = await response.blob();
    if (!image.type.startsWith('image/')) return null;
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(image);
    });
    return splitEmbeddedProfileImage(dataUrl);
  } catch {
    return null;
  }
}

export async function createResumeTransfer(resume: ResumeTransferData, name?: string): Promise<ResumeTransferFile> {
  const profileImage = await encodeProfileImage(resume.photo.url);
  return {
    format: RESUME_TRANSFER_FORMAT,
    version: RESUME_TRANSFER_VERSION,
    exportedAt: new Date().toISOString(),
    ...(name?.trim() ? { name: name.trim() } : {}),
    ...(profileImage ? { profileImage } : {}),
    // Store photo bytes independently so the image survives a JSON round-trip
    // without mixing a large data URL into display configuration.
    resume: profileImage ? {
      ...resume,
      photo: { ...resume.photo, url: '' },
    } : resume,
  };
}

export function parseResumeTransfer(value: unknown): ResumeTransferFile | null {
  if (!isRecord(value) || value.format !== RESUME_TRANSFER_FORMAT || value.version !== RESUME_TRANSFER_VERSION || !isRecord(value.resume)) return null;
  const resume = value.resume as Record<string, unknown>;
  if (!isRecord(resume.personalInfo) || !isRecord(resume.style) || !isRecord(resume.photo)) return null;
  if (typeof resume.layout !== 'string' || typeof resume.activeLocale !== 'string') return null;
  if (typeof resume.experienceManualOrder !== 'boolean' || typeof resume.projectsManualOrder !== 'boolean') return null;
  if (!resumeArrayKeys.every((key) => Array.isArray(resume[key]))) return null;
  if ('profileImage' in value) {
    if (!isRecord(value.profileImage) || typeof value.profileImage.mimeType !== 'string' || typeof value.profileImage.base64 !== 'string') return null;
    if (!/^image\/[a-z0-9.+-]+$/i.test(value.profileImage.mimeType) || !/^[a-z0-9+/=]+$/i.test(value.profileImage.base64)) return null;
  }

  return value as unknown as ResumeTransferFile;
}

export function getResumeTransferSnapshot(transfer: ResumeTransferFile): ResumeTransferData {
  if (!transfer.profileImage) return transfer.resume;
  return {
    ...transfer.resume,
    photo: {
      ...transfer.resume.photo,
      url: `data:${transfer.profileImage.mimeType};base64,${transfer.profileImage.base64}`,
    },
  };
}