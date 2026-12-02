import { useMemo, type ReactElement } from 'react';
import { COUNTRY_CODES } from '../../core/countries';
import { useI18n } from '../../i18n';

export function CountrySelect({ value, onChange, id }: { value: string; onChange: (code: string) => void; id?: string }): ReactElement {
  const { t, countryName, lang } = useI18n();
  const options = useMemo(
    () => COUNTRY_CODES.map((code) => ({ code, name: countryName(code) })).sort((a, b) => a.name.localeCompare(b.name, lang)),
    [countryName, lang],
  );
  return (
    <select id={id} value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="">{t('share.countryNone')}</option>
      {options.map((o) => (
        <option key={o.code} value={o.code}>
          {o.name}
        </option>
      ))}
    </select>
  );
}
