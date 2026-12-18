import { Fragment, useId, type ReactNode } from 'react';
import { fieldById, type FieldId } from '../help/fields.ts';
import { docsHref } from '../help/links.ts';

interface FieldProps {
  id: FieldId;
  error?: string;
  children: (control: { id: string; 'aria-describedby': string }) => ReactNode;
}

interface FieldHintProps {
  id: string;
  fields: readonly FieldId[];
}

/** One hint paragraph. Each field adds a sentence. Fields that share a docs section share one link. */
export function FieldHint({ id, fields }: FieldHintProps) {
  return (
    <p className="field__hint" id={id}>
      {fields.map((fieldId, index) => {
        const field = fieldById(fieldId);
        const sharesNextLink = index < fields.length - 1 && fieldById(fields[index + 1]).anchor === field.anchor;
        return (
          <Fragment key={fieldId}>
            {index > 0 && ' '}
            {field.hint}
            {!sharesNextLink && (
              <a className="field__link" href={docsHref(field.anchor)}>
                More →
              </a>
            )}
          </Fragment>
        );
      })}
    </p>
  );
}

interface FieldGroupProps {
  /** The fields whose sentences make up the one hint, in reading order. */
  hints: readonly FieldId[];
  children: (hintId: string) => ReactNode;
}

/** Several fields in one cell of the form, with one combined hint. */
export function FieldGroup({ hints, children }: FieldGroupProps) {
  const hintId = `${useId()}-hint`;
  return (
    <div className="field field--group">
      {children(hintId)}
      <FieldHint id={hintId} fields={hints} />
    </div>
  );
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
      <FieldHint id={hintId} fields={[id]} />
      {error && (
        <p className="field__error" id={errorId}>
          {error}
        </p>
      )}
    </div>
  );
}
