import { readExplanationLevel, type ExplanationLevel } from './explanationLevel';

export function ExplanationLevelSelect({ value, onChange, disabled }: {
  value: ExplanationLevel; onChange: (level: ExplanationLevel) => void; disabled?: boolean;
}) {
  return <label className="explanation-level">Anlatım seviyesi
    <select value={value} disabled={disabled} onChange={event => onChange(readExplanationLevel(event.target.value))}>
      <option value="plain">Sade</option>
      <option value="standard">Standart</option>
      <option value="clinical">Akademik</option>
    </select>
  </label>;
}
