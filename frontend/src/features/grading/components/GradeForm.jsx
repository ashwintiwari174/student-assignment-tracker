import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { FormField } from '../../../components/ui/molecules/FormField';
import { Input } from '../../../components/ui/atoms/Input';
import { Textarea } from '../../../components/ui/atoms/Textarea';
import { Button } from '../../../components/ui/atoms/Button';
import { createGradingSchema } from '../schemas/gradingSchema';

export function GradeForm({ totalMarks, onSubmit, onCancel, isSubmitting, serverFieldErrors = {} }) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(createGradingSchema(totalMarks)),
    defaultValues: { score: '', feedback: '' },
  });

  const fieldError = (name) => errors[name]?.message || serverFieldErrors[name];

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
      <FormField
        id="score"
        label={`Score (out of ${totalMarks})`}
        error={fieldError('score')}
        hint={`Enter a value between 0 and ${totalMarks}.`}
        required
      >
        <Input
          id="score"
          type="number"
          min={0}
          max={totalMarks}
          step="0.5"
          placeholder="e.g. 85"
          invalid={Boolean(fieldError('score'))}
          {...register('score')}
        />
      </FormField>

      <FormField id="feedback" label="Feedback" error={fieldError('feedback')} required>
        <Textarea
          id="feedback"
          placeholder="Share constructive feedback for the student…"
          invalid={Boolean(fieldError('feedback'))}
          {...register('feedback')}
        />
      </FormField>

      <div className="rounded-xl bg-amber-50/70 px-4 py-3 text-xs leading-relaxed text-amber-800 ring-1 ring-inset ring-amber-100">
        Grading is final in this API — a submission cannot be re-graded once saved.
      </div>

      <div className="flex justify-end gap-2 border-t border-slate-100 pt-5">
        {onCancel ? (
          <Button type="button" variant="secondary" onClick={onCancel} disabled={isSubmitting}>
            Cancel
          </Button>
        ) : null}
        <Button type="submit" isLoading={isSubmitting}>
          Save grade
        </Button>
      </div>
    </form>
  );
}
