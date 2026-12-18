import { useId, type ReactNode } from 'react';
import { fieldById, type FieldId } from '../help/fields.ts';
import { docsHref } from '../help/links.ts';

interface FieldProps {
  id: FieldId;
  error?: string;
  children: (control: { id: string; 'aria-describedby': string }) => ReactNode;
}

export function Field({ id, error, children }: FieldProps) {
  const field = fieldById(id);
  const controlId = useId();
  const hintId = `${controlId}-hint`;
  const errorId = `${controlId}-error`;
  return (
    <div className="field" data-field={id}>
      <label className="field__label" htmlFor={controlId}>
        {field.label}
      </label>
      {children({ id: controlId, 'aria-describedby': error ? `${hintId} ${errorId}` : hintId })}
      <p className="field__hint" id={hintId}>
        {field.hint}
        <a className="field__link" href={docsHref(field.anchor)}>
          Instructions →
        </a>
      </p>
      {error && (
        <p className="field__error" id={errorId}>
          {error}
        </p>
      )}
    </div>
  );
}
