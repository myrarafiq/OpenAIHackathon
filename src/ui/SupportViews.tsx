import type { PetPreferences, PlatformClient, SessionSummary, SproutSettings } from '../contracts';
import { CompanionComfort } from './CompanionComfort';
import { RuntimeSettings } from './RuntimeControls';
export function MethodView({ summary }: { summary: SessionSummary | null }) {
  return <section className="support-view"><h2>How we estimate</h2>
    <p>These are estimates. Posie cannot measure OpenAI’s actual electricity use.</p>
    <p>The prototype calculation is completed eligible text exchanges × 0.3 Wh. This coarse GPT-4o proxy is based on Epoch AI’s February 2025 analysis, cited by OpenAI Academy.</p>
    <p>Current models, response length, reasoning and infrastructure can differ. Interrupted responses and unsupported workloads are excluded; coverage gaps are shown beside totals.</p>
    <p>Electricity is distinct from carbon emissions. This figure excludes training and full lifecycle impacts and does not establish environmental savings.</p>
    <p>Active profile: {summary?.activeProfileId || 'No active estimator'}{summary?.activeProfileVersion ? ` · ${summary.activeProfileVersion}` : ''}.</p>
    <p>The LED comparison uses Wh ÷ 10 W × 60 minutes. It describes an equivalent, not a device actually powered.</p>
    <a href="https://academy.openai.com/en/public/clubs/higher-education-05x4z/resources/environmental-impact-of-ai" target="_blank" rel="noreferrer">OpenAI Academy source ↗</a><br/>
    <a href="https://epoch.ai/gradient-updates/how-much-energy-does-chatgpt-use" target="_blank" rel="noreferrer">Epoch AI analysis ↗</a>
    <p>Normal use is local. Choosing a source link opens that external site. Method copy reviewed December 5, 2026.</p>
  </section>;
}
export function SettingsView({ settings, client, preferences }: { settings: SproutSettings | null; client?: PlatformClient; preferences?: PetPreferences }) {
  return <section className="support-view"><h2>Settings</h2><dl>
    <dt>Observation</dt><dd>{settings?.enabled ? 'Enabled' : 'Off'}</dd>
    <dt>Tips</dt><dd>{settings?.tipsEnabled ? 'On' : 'Off'}</dd>
    <dt>Theme</dt><dd>{settings?.theme ?? 'Unavailable'}</dd>
    <dt>Retention</dt><dd>30 days</dd>
  </dl><CompanionComfort client={client} preferences={preferences}/><RuntimeSettings settings={settings} client={client}/></section>;
}
