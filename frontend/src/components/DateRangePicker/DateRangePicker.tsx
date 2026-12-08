import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { DayPicker, type DateRange } from 'react-day-picker';
import 'react-day-picker/style.css';
import {
  EMPTY_DATE_RANGE,
  formatDateRange,
  isDateRangeEmpty,
  normalizeDateRange,
} from '../../utils/dateRange';
import styles from './DateRangePicker.module.css';

type DateRangePickerProps = {
  value: DateRange;
  onChange: (range: DateRange) => void;
  placeholder?: string;
  label?: string;
  disabled?: boolean;
  maxDate?: Date;
  id?: string;
};

export function DateRangePicker({
  value,
  onChange,
  placeholder = 'Pick a date range',
  label = 'Date range',
  disabled = false,
  maxDate = new Date(),
  id,
}: DateRangePickerProps) {
  const generatedId = useId();
  const pickerId = id ?? generatedId;
  const descriptionId = `${pickerId}-instructions`;
  const popoverId = `${pickerId}-popover`;
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const [isOpen, setIsOpen] = useState(false);

  const closePicker = (restoreFocus = false) => {
    setIsOpen(false);
    if (restoreFocus) triggerRef.current?.focus();
  };

  useEffect(() => {
    if (!isOpen) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (
        event.target instanceof Node &&
        !popoverRef.current?.contains(event.target) &&
        !triggerRef.current?.contains(event.target)
      ) {
        closePicker();
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    return () => document.removeEventListener('pointerdown', handlePointerDown);
  }, [isOpen]);

  const handleRangeChange = (nextRange: DateRange | undefined) => {
    onChange(normalizeDateRange(nextRange));
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      closePicker(true);
    }
  };

  const rangeLabel = formatDateRange(value);

  return (
    <div className={styles.container} onKeyDown={handleKeyDown}>
      <button
        ref={triggerRef}
        id={pickerId}
        type="button"
        className={styles.trigger}
        aria-label={`${label}: ${isDateRangeEmpty(value) ? placeholder : rangeLabel}`}
        aria-describedby={descriptionId}
        aria-expanded={isOpen}
        aria-controls={popoverId}
        aria-haspopup="dialog"
        disabled={disabled}
        onClick={() => setIsOpen((open) => !open)}
      >
        <span aria-hidden="true">{isDateRangeEmpty(value) ? placeholder : rangeLabel}</span>
        <svg
          aria-hidden="true"
          className={styles.calendarIcon}
          viewBox="0 0 16 16"
          width="16"
          height="16"
        >
          <rect x="2" y="3" width="12" height="11" rx="1" fill="none" stroke="currentColor" />
          <path d="M5 1v4M11 1v4M2 6h12" fill="none" stroke="currentColor" />
        </svg>
      </button>
      <span id={descriptionId} className={styles.srOnly}>
        Use the calendar to select a start and end date. Press Escape to close.
      </span>
      {isOpen && (
        <div
          ref={popoverRef}
          id={popoverId}
          className={styles.popover}
          role="dialog"
          aria-label={label}
          aria-describedby={`${popoverId}-instructions`}
        >
          <p id={`${popoverId}-instructions`} className={styles.instructions}>
            Select start and end dates. Press Escape to close.
          </p>
          <DayPicker
            mode="range"
            selected={value}
            onSelect={handleRangeChange}
            disabled={{ after: maxDate }}
            endMonth={maxDate}
            autoFocus
            className={styles.calendar}
            aria-label={label}
          />
          {!isDateRangeEmpty(value) && (
            <button
              type="button"
              className={styles.clearButton}
              onClick={() => {
                onChange(EMPTY_DATE_RANGE);
                closePicker(true);
              }}
            >
              Clear date range
            </button>
          )}
        </div>
      )}
    </div>
  );
}
