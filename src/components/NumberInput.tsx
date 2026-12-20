import { useId, useState, type InputHTMLAttributes } from 'react';

interface NumberInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'type'> {
  value: number | null;
  /** Called with `null` for a blank box when `allowBlank` is on. */
  onValue: (value: number | null) => void;
  allowBlank?: boolean;
}

const show = (value: number | null): string => (value === null ? '' : String(value));

/**
 * Keeps what the person typed ("5.", "") until they leave the box, and reports each valid number as they type.
 * Commas, dollar signs, percent signs, and spaces are ignored, so "$85,000" reads as 85000.
 */
export function NumberInput({ value, onValue, allowBlank = false, onBlur, ...rest }: NumberInputProps) {
  const [text, setText] = useState(show(value));
  const errorId = useId();
  const parse = (input: string): number | null | undefined => {
    if (input.trim() === '') return allowBlank ? null : 0;
    const number = Number(input.replace(/[,$%\s]/g, ''));
    return Number.isFinite(number) ? number : undefined;
  };

  // Re-sync the box when the value or the blank rule changes from outside, but keep what the person typed if it already
  // reads as that value. Adjusting state during render avoids an extra committed render with stale text.
  const [synced, setSynced] = useState({ value, allowBlank });
  if (synced.value !== value || synced.allowBlank !== allowBlank) {
    setSynced({ value, allowBlank });
    if (parse(text) !== value) setText(show(value));
  }

  const invalid = parse(text) === undefined;
  return (
    <>
      <input
        {...rest}
        aria-invalid={invalid || undefined}
        aria-describedby={
          invalid ? [rest['aria-describedby'], errorId].filter(Boolean).join(' ') : rest['aria-describedby']
        }
        type="text"
        inputMode="decimal"
        value={text}
        onChange={(event) => {
          setText(event.target.value);
          const parsed = parse(event.target.value);
          if (parsed !== undefined) onValue(parsed);
        }}
        onBlur={(event) => {
          setText(show(value));
          onBlur?.(event);
        }}
      />
      {invalid && (
        <span className="field__error" id={errorId}>
          Enter a number, for example 85000.
        </span>
      )}
    </>
  );
}
