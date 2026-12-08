import type { StylesConfig } from 'react-select';

export type MultiSelectOption<Value extends string> = {
  value: Value;
  label: string;
};

export const createSelectStyles = <Value extends string>(): StylesConfig<MultiSelectOption<Value>, true> => ({
  control: (base, state) => ({
    ...base,
    minHeight: 44,
    borderColor: state.isFocused ? 'var(--color-accent)' : 'var(--color-border)',
    borderRadius: 'var(--radius-md)',
    backgroundColor: 'var(--color-surface)',
    boxShadow: state.isFocused ? '0 0 0 2px var(--color-accent)' : 'none',
    ':hover': { borderColor: 'var(--color-accent)' },
  }),
  valueContainer: (base) => ({ ...base, gap: 'var(--spacing-xs)', padding: '4px 8px' }),
  input: (base) => ({ ...base, color: 'var(--color-text-primary)' }),
  placeholder: (base) => ({ ...base, color: 'var(--color-text-secondary)', fontSize: 'var(--font-size-sm)' }),
  indicatorsContainer: (base) => ({ ...base, color: 'var(--color-text-secondary)' }),
  indicatorSeparator: (base) => ({ ...base, backgroundColor: 'var(--color-border)' }),
  dropdownIndicator: (base) => ({ ...base, color: 'var(--color-text-secondary)' }),
  clearIndicator: (base) => ({ ...base, color: 'var(--color-text-secondary)' }),
  multiValue: (base) => ({
    ...base,
    maxWidth: '100%',
    borderRadius: 'var(--radius-sm)',
    backgroundColor: 'var(--color-surface-muted)',
  }),
  multiValueLabel: (base) => ({ ...base, color: 'var(--color-text-primary)', fontSize: 'var(--font-size-sm)' }),
  multiValueRemove: (base) => ({
    ...base,
    color: 'var(--color-text-secondary)',
    cursor: 'pointer',
    ':hover': {
      backgroundColor: 'var(--color-surface-muted)',
      color: 'var(--color-text-primary)',
    },
  }),
  menu: (base) => ({
    ...base,
    zIndex: 5,
    marginTop: 4,
    border: '1px solid var(--color-border)',
    borderRadius: 'var(--radius-md)',
    backgroundColor: 'var(--color-surface)',
    boxShadow: 'var(--shadow-md)',
    overflow: 'hidden',
  }),
  menuList: (base) => ({ ...base, maxHeight: 240, padding: 0 }),
  option: (base, state) => ({
    ...base,
    minHeight: 42,
    display: 'flex',
    alignItems: 'center',
    borderBottom: '1px solid var(--color-border)',
    backgroundColor: state.isFocused ? 'var(--color-surface-muted)' : 'var(--color-surface)',
    color: 'var(--color-text-primary)',
    fontSize: 'var(--font-size-sm)',
    fontWeight: 500,
    cursor: 'pointer',
    ':active': { backgroundColor: 'var(--color-surface-muted)' },
  }),
});