import React from 'react';
import { ReactionRule } from '../../../shared/types';
import { RulesPanel } from '../RulesPanel';
import { SettingsCard } from '../components/SettingsPrimitives';

export interface RulesTabProps {
  active: boolean;
  rules: ReactionRule[];
  setRules: (rules: ReactionRule[]) => void;
}

export const RulesTab: React.FC<RulesTabProps> = ({ active, rules, setRules }) => (
  <SettingsCard id="settings-rules" hidden={!active}>
    <RulesPanel
      rules={rules}
      onSaveRules={async (nextRules) => {
        const res = await window.deskSprout.rules.save(nextRules);
        if (res.ok && res.rules) setRules(res.rules);
        return res;
      }}
    />
  </SettingsCard>
);
