import { useAgentStore } from "../../store/agentStore";
import { PROVIDER_LABELS, PROVIDER_MODELS } from "../../config/modes";
import { X, Settings, Sliders, Cpu, Eye } from "lucide-react";
import type { LLMProvider } from "../../store/agentStore";

export function SettingsModal() {
  const { settings, updateSettings, setSettingsOpen } = useAgentStore();

  const handleProviderChange = (provider: LLMProvider) => {
    const defaultModel = PROVIDER_MODELS[provider]?.[0] ?? "";
    updateSettings({ provider, model: defaultModel });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
      onClick={(e) => { if (e.target === e.currentTarget) setSettingsOpen(false); }}
    >
      <div className="bg-surface-900 border border-surface-700 rounded-2xl shadow-2xl w-full max-w-lg
        animate-slide-up overflow-hidden">
        {/* Header */}
        <div className="flex items-center gap-3 px-5 py-4 border-b border-surface-800">
          <Settings size={16} className="text-accent-400" />
          <h2 className="text-sm font-semibold text-white flex-1">Settings</h2>
          <button
            onClick={() => setSettingsOpen(false)}
            className="btn-ghost p-1.5"
          >
            <X size={15} />
          </button>
        </div>

        <div className="p-5 space-y-6 max-h-[70vh] overflow-y-auto">
          {/* Provider */}
          <section>
            <SectionHeader icon={<Cpu size={13} />} label="AI Provider" />
            <div className="space-y-3">
              <div>
                <label className="field-label">Provider</label>
                <select
                  value={settings.provider}
                  onChange={(e) => handleProviderChange(e.target.value as LLMProvider)}
                  className="input-base text-sm mt-1"
                >
                  {Object.entries(PROVIDER_LABELS).map(([k, v]) => (
                    <option key={k} value={k}>{v}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="field-label">Model</label>
                <select
                  value={settings.model}
                  onChange={(e) => updateSettings({ model: e.target.value })}
                  className="input-base text-sm mt-1"
                >
                  {(PROVIDER_MODELS[settings.provider] || []).map((m) => (
                    <option key={m} value={m}>{m}</option>
                  ))}
                </select>
              </div>
            </div>
          </section>

          {/* Generation */}
          <section>
            <SectionHeader icon={<Sliders size={13} />} label="Generation" />
            <div className="space-y-4">
              <SliderField
                label="Temperature"
                value={settings.temperature}
                min={0}
                max={2}
                step={0.05}
                onChange={(v) => updateSettings({ temperature: v })}
                hint="Higher = more creative, lower = more deterministic"
              />
              <SliderField
                label="Max Tokens"
                value={settings.maxTokens}
                min={256}
                max={32768}
                step={256}
                onChange={(v) => updateSettings({ maxTokens: v })}
                hint="Maximum length of the response"
              />
            </div>
          </section>

          {/* UI */}
          <section>
            <SectionHeader icon={<Eye size={13} />} label="Interface" />
            <div className="space-y-3">
              <ToggleField
                label="Streaming"
                description="Show responses token by token"
                value={settings.streamingEnabled}
                onChange={(v) => updateSettings({ streamingEnabled: v })}
              />
              <ToggleField
                label="Show Token Usage"
                description="Display input/output token counts"
                value={settings.showTokenUsage}
                onChange={(v) => updateSettings({ showTokenUsage: v })}
              />
              <ToggleField
                label="Show Timings"
                description="Display response time"
                value={settings.showTimings}
                onChange={(v) => updateSettings({ showTimings: v })}
              />
              <div>
                <label className="field-label">Font Size</label>
                <div className="flex gap-2 mt-1.5">
                  {(["sm", "md", "lg"] as const).map((size) => (
                    <button
                      key={size}
                      onClick={() => updateSettings({ fontSize: size })}
                      className={`
                        flex-1 py-1.5 rounded-lg text-xs font-medium border transition-all
                        ${settings.fontSize === size
                          ? "border-accent-500 bg-accent-600/10 text-accent-400"
                          : "border-surface-700 text-zinc-500 hover:border-surface-600 hover:text-zinc-300"}
                      `}
                    >
                      {size.toUpperCase()}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </section>
        </div>

        {/* Footer */}
        <div className="px-5 py-4 border-t border-surface-800 flex justify-end">
          <button onClick={() => setSettingsOpen(false)} className="btn-primary text-sm px-5 py-2">
            Done
          </button>
        </div>
      </div>
    </div>
  );
}

function SectionHeader({ icon, label }: { icon: React.ReactNode; label: string }) {
  return (
    <div className="flex items-center gap-2 mb-3">
      <span className="text-accent-400">{icon}</span>
      <p className="text-xs font-semibold text-zinc-300 uppercase tracking-wider">{label}</p>
    </div>
  );
}

function SliderField({
  label, value, min, max, step, onChange, hint,
}: {
  label: string; value: number; min: number; max: number;
  step: number; onChange: (v: number) => void; hint?: string;
}) {
  return (
    <div>
      <div className="flex items-center justify-between mb-1.5">
        <label className="field-label">{label}</label>
        <span className="text-xs font-mono text-accent-400">{value}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="w-full h-1.5 bg-surface-700 rounded-full appearance-none
          [&::-webkit-slider-thumb]:appearance-none
          [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4
          [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-accent-500
          [&::-webkit-slider-thumb]:cursor-pointer [&::-webkit-slider-thumb]:transition-all
          [&::-webkit-slider-thumb]:hover:bg-accent-400
          accent-accent-500"
      />
      {hint && <p className="text-[10px] text-zinc-600 mt-1">{hint}</p>}
    </div>
  );
}

function ToggleField({
  label, description, value, onChange,
}: {
  label: string; description?: string; value: boolean; onChange: (v: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between py-1">
      <div>
        <p className="text-sm text-zinc-300">{label}</p>
        {description && <p className="text-xs text-zinc-600">{description}</p>}
      </div>
      <button
        onClick={() => onChange(!value)}
        className={`
          relative w-9 h-5 rounded-full transition-all duration-200
          ${value ? "bg-accent-600" : "bg-surface-700"}
        `}
      >
        <span
          className={`
            absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-all duration-200
            ${value ? "left-4.5 translate-x-0.5" : "left-0.5"}
          `}
          style={{ left: value ? "calc(100% - 18px)" : "2px" }}
        />
      </button>
    </div>
  );
}

// Add field-label to global CSS (inline here for safety)
const style = document.createElement("style");
style.textContent = `.field-label { font-size: 0.75rem; font-weight: 500; color: #a1a1aa; }`;
document.head.appendChild(style);
