"use client";

import { useResumeStore } from "@/store/useResumeStore";
import { useUIStore } from "@/store/useUIStore";
import { getUiText } from "@/utils/uiTranslations";

const presetColors = ["#2563eb", "#dc2626", "#059669", "#7c3aed", "#d97706", "#0891b2", "#1f2937", "#4f46e5"];

function RangeControl({ label, value, min, max, suffix = "px", onChange }: { label: string; value: number; min: number; max: number; suffix?: string; onChange: (value: number) => void }) {
  return <label className="resume-range-control"><span>{label}<output>{value}{suffix}</output></span><input type="range" min={min} max={max} value={value} onChange={(event) => onChange(+event.target.value)} /></label>;
}

export default function StyleEditor() {
  const { style, setStyle, photo, setPhoto, activeLocale } = useResumeStore();
  const { showHeaderIcons, showBodyIcons, toggleHeaderIcons, toggleBodyIcons } = useUIStore();
  const ui = getUiText(activeLocale);

  return (
    <div className="resume-settings-stack">
      <section className="resume-setting-card" aria-label="Typography">
        <div className="resume-setting-card-heading"><div><p className="career-kicker">Typography</p><h3>Type & accent</h3></div><span className="resume-setting-value">{style.fontSize === "sm" ? "12" : style.fontSize === "lg" ? "14" : "13"} px</span></div>
        <div className="resume-choice-grid resume-choice-grid-2">
          {([['serif', 'Serif', 'Aa'], ['sans-serif', 'Sans', 'Ag'], ['mono', 'Mono', '01']] as const).map(([value, label, sample]) => <button key={value} type="button" onClick={() => setStyle({ fontFamily: value })} className={`resume-choice-card ${style.fontFamily === value ? 'resume-choice-card-active' : ''}`}><b className={`resume-font-sample resume-font-${value}`}>{sample}</b><span>{label}</span></button>)}
        </div>
        <div className="resume-setting-divider" />
        <div className="resume-segment-row" role="group" aria-label="Font size"><span>Size</span><div>{([['sm', '12'], ['md', '13'], ['lg', '14']] as const).map(([value, label]) => <button key={value} type="button" className={style.fontSize === value ? 'active' : ''} onClick={() => setStyle({ fontSize: value })}>{label}</button>)}</div></div>
        <div className="resume-color-row"><span>Accent color</span><div>{presetColors.map((color) => <button key={color} type="button" aria-label={`Use ${color} as accent color`} className={`resume-color-swatch ${style.accentColor === color ? 'resume-color-swatch-active' : ''}`} style={{ backgroundColor: color }} onClick={() => setStyle({ accentColor: color })} />)}<label className="resume-custom-color"><span className="sr-only">Custom accent color</span><input type="color" value={style.accentColor} onChange={(event) => setStyle({ accentColor: event.target.value })} /></label></div></div>
      </section>

      <details className="career-disclosure resume-settings-disclosure">
        <summary className="career-disclosure-summary"><span><strong>More style</strong><small>Icons, headings, spacing, and header layout</small></span></summary>
        <div className="resume-settings-disclosure-body">
          <section className="resume-setting-card"><div className="resume-setting-card-heading"><div><p className="career-kicker">Content</p><h3>Section rhythm</h3></div></div>
            <div className="resume-toggle-grid"><label className={showHeaderIcons ? 'resume-toggle-card active' : 'resume-toggle-card'}><input type="checkbox" checked={showHeaderIcons} onChange={toggleHeaderIcons} /><span><b>{ui.styleHeader} icons</b><small>Contact details in the header</small></span><i aria-hidden="true" /></label><label className={showBodyIcons ? 'resume-toggle-card active' : 'resume-toggle-card'}><input type="checkbox" checked={showBodyIcons} onChange={toggleBodyIcons} /><span><b>{ui.styleBody} icons</b><small>Icons inside résumé sections</small></span><i aria-hidden="true" /></label></div>
            <div className="resume-segment-stack"><div className="resume-segment-row"><span>{ui.styleHeadingSize}</span><div>{(['sm', 'md', 'lg'] as const).map((value) => <button key={value} type="button" className={style.headingSize === value ? 'active' : ''} onClick={() => setStyle({ headingSize: value })}>{value.toUpperCase()}</button>)}</div></div><div className="resume-segment-row"><span>{ui.styleSectionSpacing}</span><div>{(['tight', 'normal', 'relaxed'] as const).map((value) => <button key={value} type="button" className={style.sectionSpacing === value ? 'active' : ''} onClick={() => setStyle({ sectionSpacing: value })}>{value}</button>)}</div></div></div>
          </section>
          <section className="resume-setting-card"><div className="resume-setting-card-heading"><div><p className="career-kicker">Header</p><h3>Alignment & spacing</h3></div></div>
            <div className="resume-alignment-picker" role="group" aria-label={ui.styleHeaderAlignment}>{([['left', ui.alignLeft, '≡'], ['center', ui.alignCenter, '☰'], ['right', ui.alignRight, '≡']] as const).map(([value, label, icon]) => <button key={value} type="button" className={style.headerAlignment === value ? 'active' : ''} onClick={() => setStyle({ headerAlignment: value })}><b className={`resume-align-icon resume-align-${value}`}>{icon}</b><span>{label}</span></button>)}</div>
            <div className="resume-range-grid"><RangeControl label="Header height" value={photo.headerHeight ?? 180} min={80} max={360} onChange={(value) => setPhoto({ headerHeight: value })} /><RangeControl label="Top margin" value={photo.marginTop ?? 0} min={0} max={48} onChange={(value) => setPhoto({ marginTop: value })} /><RangeControl label="Bottom margin" value={photo.marginBottom ?? 0} min={0} max={48} onChange={(value) => setPhoto({ marginBottom: value })} /><RangeControl label="Left margin" value={photo.marginLeft ?? 0} min={0} max={48} onChange={(value) => setPhoto({ marginLeft: value })} /><RangeControl label="Right margin" value={photo.marginRight ?? 0} min={0} max={48} onChange={(value) => setPhoto({ marginRight: value })} /></div>
          </section>
        </div>
      </details>
    </div>
  );
}