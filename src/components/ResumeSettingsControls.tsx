'use client';

import ResumeImportContent from '@/components/ResumeImportContent';
import { useResumeStore } from '@/store/useResumeStore';
import { useUIStore } from '@/store/useUIStore';
import type { LayoutType, LocaleCode } from '@/types/resume';
import { getUiText } from '@/utils/uiTranslations';

const PRESET_SIDEBAR_COLORS = ['#dbeafe', '#fee2e2', '#dcfce7', '#ede9fe', '#fef3c7', '#cffafe', '#e5e7eb', '#e0e7ff'];

export const LOCALE_OPTIONS: { code: LocaleCode; label: string; flag: string }[] = [
  { code: "en", label: "English", flag: "🇬🇧" },
  { code: "fi", label: "Finnish", flag: "🇫🇮" },
  { code: "sv", label: "Swedish", flag: "🇸🇪" },
  { code: "es", label: "Spanish", flag: "🇪🇸" },
  { code: "de", label: "German", flag: "🇩🇪" },
  { code: "fr", label: "French", flag: "🇫🇷" },
  { code: "ne", label: "Nepali", flag: "🇳🇵" },
  { code: "zh", label: "Chinese", flag: "🇨🇳" },
  { code: "ja", label: "Japanese", flag: "🇯🇵" },
];

export function LayoutPickerContent() {
  const { layout, setLayout, style, setStyle, activeLocale } = useResumeStore();
  const ui = getUiText(activeLocale);
  const layouts: { type: LayoutType; name: string }[] = [
    { type: "classic", name: ui.layoutClassic },
    { type: "modern", name: ui.layoutModern },
    { type: "compact", name: ui.layoutCompact },
    { type: "two-column", name: ui.layoutTwoColumn },
  ];
  return (
    <div className="resume-settings-stack">
      <section className="resume-setting-card">
        <div className="resume-setting-card-heading"><div><p className="career-kicker">Template</p><h3>Choose a document layout</h3></div><span className="resume-setting-value">{layouts.find((item) => item.type === layout)?.name}</span></div>
      <div className="resume-layout-grid">
        {layouts.map((l) => (
          <button
            key={l.type}
            onClick={() => setLayout(l.type)}
            className={`resume-layout-option ${layout === l.type ? "resume-layout-option-active" : ""}`}
          >
            <div className="resume-layout-thumbnail">
              {l.type === "classic" && (
                <>
                  <div
                    className="h-2 w-1/2 mx-auto rounded-sm"
                    style={{ background: style.accentColor }}
                  />
                  <div className="flex-1 bg-gray-100 rounded-sm" />
                </>
              )}
              {l.type === "modern" && (
                <>
                  <div
                    className="h-3 w-full rounded-sm"
                    style={{ background: style.accentColor }}
                  />
                  <div className="flex-1 bg-gray-100 rounded-sm" />
                </>
              )}
              {l.type === "compact" && (
                <>
                  <div
                    className="h-1.5 w-1/3 rounded-sm"
                    style={{ background: style.accentColor }}
                  />
                  <div className="flex-1 bg-gray-100 rounded-sm" />
                </>
              )}
              {l.type === "two-column" && (
                <div className="flex gap-0.5 flex-1">
                  <div
                    className="w-1/3 rounded-sm"
                    style={{ background: style.sidebarColor }}
                  />
                  <div className="flex-1 bg-gray-100 rounded-sm" />
                </div>
              )}
            </div>
            <div className="resume-layout-option-label">{l.name}</div>
          </button>
        ))}
      </div>
      </section>
      {layout === "two-column" && (
        <section className="resume-setting-card space-y-4">
          <div className="resume-setting-card-heading"><div><p className="career-kicker">Columns</p><h3>Sidebar settings</h3></div></div>
          <label className="resume-range-control"><span>{ui.sidebarWidth}<output>{style.sidebarWidth}%</output></span><input type="range" min={20} max={50} value={style.sidebarWidth} onChange={(e) => setStyle({ sidebarWidth: +e.target.value })} /><small className="flex justify-between"><span>{ui.narrow}</span><span>{ui.wide}</span></small></label>
          <div>
            <label className="text-xs font-bold">{ui.styleSidebarColor}</label>
            <div className="mt-2 flex flex-wrap gap-2">{PRESET_SIDEBAR_COLORS.map((color) => <button key={color} type="button" onClick={() => setStyle({ sidebarColor: color })} className={`resume-color-swatch ${style.sidebarColor === color ? "resume-color-swatch-active" : ""}`} style={{ background: color }} />)}<input type="color" value={style.sidebarColor} onChange={(e) => setStyle({ sidebarColor: e.target.value })} className="h-7 w-7 cursor-pointer rounded-full border-0 bg-transparent p-0" /></div>
          </div>
        </section>
      )}
    </div>
  );
}

export function LanguagePickerContent() {
  const { activeLocale, setLocale, style } = useResumeStore();
  const ui = getUiText(activeLocale);

  return (
    <section className="resume-setting-card">
      <div className="resume-setting-card-heading"><div><p className="career-kicker">Locale</p><h3>Language profile</h3></div><span className="resume-setting-value">{LOCALE_OPTIONS.find((option) => option.code === activeLocale)?.label}</span></div>
      <p className="mb-3 text-xs opacity-70">{ui.chooseLanguageProfile}</p>
      <div className="resume-language-grid">
        {LOCALE_OPTIONS.map((localeOption) => {
          const checked = activeLocale === localeOption.code;
          return (
            <label
              key={localeOption.code}
              className={`resume-language-option ${checked ? "resume-language-option-active" : ""}`}
              style={checked ? { borderColor: style.accentColor, boxShadow: `0 0 0 2px color-mix(in srgb, ${style.accentColor} 30%, transparent)` } : undefined}
            >
              <input
                type="radio"
                name="resume-language"
                value={localeOption.code}
                checked={checked}
                onChange={() => setLocale(localeOption.code)}
                className="sr-only"
              />
              <span className="text-lg leading-none">{localeOption.flag}</span><span>{localeOption.label}</span>
            </label>
          );
        })}
      </div>
    </section>
  );
}

// ─── Personal Info ───
export function PersonalInfoContent() {
  const { personalInfo, updatePersonalInfo, activeLocale } = useResumeStore();
  const { showHeaderIcons, toggleHeaderIcons } = useUIStore();
  const ui = getUiText(activeLocale);
  return (
    <div className="space-y-3">
      <ResumeImportContent />
      <label className="flex items-center gap-2 cursor-pointer">
        <input
          type="checkbox"
          checked={showHeaderIcons}
          onChange={toggleHeaderIcons}
          className="w-3.5 h-3.5 rounded"
        />
        <span className="text-xs text-gray-600">{ui.showIconOnResume} ({ui.introduction})</span>
      </label>
      <input
        className="input-field"
        placeholder="Full Name"
        value={personalInfo.fullName}
        onChange={(e) => updatePersonalInfo({ fullName: e.target.value })}
      />
      <input
        className="input-field"
        placeholder="Email"
        value={personalInfo.email}
        onChange={(e) => updatePersonalInfo({ email: e.target.value })}
      />
      <input
        className="input-field"
        placeholder="Phone"
        value={personalInfo.phone}
        onChange={(e) => updatePersonalInfo({ phone: e.target.value })}
      />
      <input
        className="input-field"
        placeholder="Location"
        value={personalInfo.location}
        onChange={(e) => updatePersonalInfo({ location: e.target.value })}
      />
      <input
        className="input-field"
        placeholder="LinkedIn URL"
        value={personalInfo.linkedin}
        onChange={(e) => updatePersonalInfo({ linkedin: e.target.value })}
      />
      <input
        className="input-field"
        placeholder="Website / Portfolio"
        value={personalInfo.website}
        onChange={(e) => updatePersonalInfo({ website: e.target.value })}
      />
      <textarea
        className="input-field min-h-[80px]"
        placeholder="Professional Summary"
        value={personalInfo.summary}
        onChange={(e) => updatePersonalInfo({ summary: e.target.value })}
      />
    </div>
  );
}
