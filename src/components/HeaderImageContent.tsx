'use client';

import type { PhotoHorizontalPosition, PhotoVerticalPosition } from '@/types/resume';
import { useResumeStore } from '@/store/useResumeStore';

function RangeControl({ label, value, min, max, onChange }: { label: string; value: number; min: number; max: number; onChange: (value: number) => void }) {
  return <label className="resume-range-control"><span>{label}<output>{value}px</output></span><input type="range" min={min} max={max} value={value} onChange={(event) => onChange(+event.target.value)} /></label>;
}

const placements: Array<{ vertical: PhotoVerticalPosition; horizontal: PhotoHorizontalPosition; label: string }> = [
  { vertical: 'top', horizontal: 'left', label: 'Top left' }, { vertical: 'top', horizontal: 'center', label: 'Top center' }, { vertical: 'top', horizontal: 'right', label: 'Top right' },
  { vertical: 'center', horizontal: 'left', label: 'Center left' }, { vertical: 'center', horizontal: 'right', label: 'Center right' },
  { vertical: 'bottom', horizontal: 'left', label: 'Bottom left' }, { vertical: 'bottom', horizontal: 'center', label: 'Bottom center' }, { vertical: 'bottom', horizontal: 'right', label: 'Bottom right' },
];

export default function HeaderImageContent() {
  const { photo, setPhoto } = useResumeStore();
  const verticalPosition = photo.verticalPosition ?? 'center';
  const horizontalPosition = photo.horizontalPosition ?? (verticalPosition === 'center' ? 'right' : 'center');
  const activePlacement = `${verticalPosition}-${horizontalPosition}`;
  function handlePhotoUpload(event: React.ChangeEvent<HTMLInputElement>) { const file = event.target.files?.[0]; if (!file) return; const reader = new FileReader(); reader.onload = () => setPhoto({ url: reader.result as string }); reader.readAsDataURL(file); }

  return <div className="resume-settings-stack">
    <section className="resume-setting-card resume-photo-card"><div className="resume-photo-preview">{photo.url ? <img src={photo.url} alt="Selected header portrait" /> : <span aria-hidden="true">⌾</span>}</div><div className="min-w-0 flex-1"><p className="career-kicker">Profile image</p><h3>{photo.url ? 'Header portrait ready' : 'Add a header portrait'}</h3><p className="mt-1 text-xs opacity-70">Use a square image for the cleanest crop. It is stored with this résumé.</p><div className="mt-3 flex flex-wrap gap-2"><label htmlFor="display-image-upload" className="resume-upload-button">{photo.url ? 'Replace image' : 'Choose image'}</label>{photo.url && <button type="button" className="resume-text-button" onClick={() => setPhoto({ url: '' })}>Remove</button>}</div><input id="display-image-upload" type="file" accept="image/*" onChange={handlePhotoUpload} className="sr-only" /></div></section>
    {photo.url && <><section className="resume-setting-card"><div className="resume-setting-card-heading"><div><p className="career-kicker">Placement</p><h3>Position on header</h3></div><span className="resume-setting-value">{placements.find((placement) => `${placement.vertical}-${placement.horizontal}` === activePlacement)?.label}</span></div><div className="resume-photo-placement" role="group" aria-label="Header photo placement">{placements.map((placement) => { const value = `${placement.vertical}-${placement.horizontal}`; return <button key={value} type="button" title={placement.label} aria-label={placement.label} className={activePlacement === value ? 'active' : ''} onClick={() => setPhoto({ verticalPosition: placement.vertical, horizontalPosition: placement.horizontal })}><i /></button>; })}</div><p className="mt-2 text-xs opacity-65">Choose a position, or drag the image directly in the résumé preview.</p></section><section className="resume-setting-card"><div className="resume-setting-card-heading"><div><p className="career-kicker">Image treatment</p><h3>Crop & breathing room</h3></div></div><div className="resume-range-grid"><RangeControl label="Image size" value={photo.size} min={40} max={150} onChange={(value) => setPhoto({ size: value })} /><RangeControl label="Roundness" value={photo.borderRadius} min={0} max={50} onChange={(value) => setPhoto({ borderRadius: value })} /><RangeControl label="Image / intro space" value={photo.contentGap ?? 14} min={0} max={120} onChange={(value) => setPhoto({ contentGap: value })} /></div></section></>}
  </div>;
}