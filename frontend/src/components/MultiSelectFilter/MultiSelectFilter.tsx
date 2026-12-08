import { useId, useMemo } from 'react';
import Select from 'react-select';
import { createSelectStyles, type MultiSelectOption } from './consts';
import styles from './MultiSelectFilter.module.css';

type MultiSelectFilterProps<Value extends string> = {
  label: string;
  allLabel: string;
  options: MultiSelectOption<Value>[];
  selectedValues: Value[];
  onChange: (values: Value[]) => void;
};

export function MultiSelectFilter<Value extends string>({
  label,
  allLabel,
  options,
  selectedValues,
  onChange,
}: MultiSelectFilterProps<Value>) {
  const controlId = useId();
  const selectStyles = useMemo(() => createSelectStyles<Value>(), []);
  const selectedOptions = options.filter((option) => selectedValues.includes(option.value));

  return (
    <div className={styles.filterSelect}>
      <label htmlFor={controlId} className={styles.selectLabel}>{label}</label>
      <Select<MultiSelectOption<Value>, true>
        inputId={controlId}
        className={styles.multiSelect}
        options={options}
        value={selectedOptions}
        onChange={(selection) => onChange(selection.map((option) => option.value))}
        isMulti
        isSearchable={false}
        isClearable
        closeMenuOnSelect={false}
        hideSelectedOptions={false}
        placeholder={allLabel}
        maxMenuHeight={240}
        styles={selectStyles}
        noOptionsMessage={() => 'No options'}
      />
    </div>
  );
}