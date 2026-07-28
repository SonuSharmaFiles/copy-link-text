import { ViewHeader } from '../components/common';
import { SettingsPanel } from '@/components/SettingsPanel';

export function SettingsView() {
  return (
    <div>
      <ViewHeader title="Settings" description="Preferences, scanning, history & shortcuts" icon="Settings2" />
      <SettingsPanel />
    </div>
  );
}
