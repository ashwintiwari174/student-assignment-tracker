import { Label } from '../atoms/Label';

export function FormField({ id, label, error, hint, required, children, className }) {
  return (
    <div className={className}>
      {label ? (
        <Label htmlFor={id} className="mb-1.5 block">
          {label}
          {required ? <span className="ml-0.5 text-rose-500">*</span> : null}
        </Label>
      ) : null}
      {children}
      {error ? (
        <p className="mt-1.5 text-xs font-medium text-rose-600" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className="mt-1.5 text-xs text-ink-500">{hint}</p>
      ) : null}
    </div>
  );
}
