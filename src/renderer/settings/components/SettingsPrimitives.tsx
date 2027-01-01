import React from 'react';

export interface SettingsCardProps {
  id: string;
  hidden: boolean;
  children: React.ReactNode;
}

export const SettingsCard: React.FC<SettingsCardProps> = ({ id, hidden, children }) => (
  <section className="card" id={id} hidden={hidden}>
    {children}
  </section>
);

export interface SettingRowProps {
  title: React.ReactNode;
  description?: React.ReactNode;
  children: React.ReactNode;
  style?: React.CSSProperties;
}

export const SettingRow: React.FC<SettingRowProps> = ({ title, description, children, style }) => (
  <div className="row" style={style}>
    <div>
      <strong>{title}</strong>
      {description && <p className="muted">{description}</p>}
    </div>
    {children}
  </div>
);

export interface ToggleSwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  ariaLabel?: string;
  disabled?: boolean;
}

export const ToggleSwitch: React.FC<ToggleSwitchProps> = ({
  checked,
  onChange,
  ariaLabel,
  disabled,
}) => (
  <label className="switch">
    <input
      type="checkbox"
      aria-label={ariaLabel}
      checked={checked}
      disabled={disabled}
      onChange={(e) => onChange(e.target.checked)}
    />
    <span className="slider" />
  </label>
);
