import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Info } from 'lucide-react';
import { FormField } from '../../../components/ui/molecules/FormField';
import { Input } from '../../../components/ui/atoms/Input';
import { Select } from '../../../components/ui/atoms/Select';
import { Textarea } from '../../../components/ui/atoms/Textarea';
import { Button } from '../../../components/ui/atoms/Button';
import { createAssignmentSchema, editAssignmentSchema, todayInputValue } from '../schemas/assignmentSchema';
import { toDateInputValue } from '../../../utils/dateUtils';

export function AssignmentForm({
  mode = 'create',
  assignment,
  courses = [],
  onSubmit,
  onCancel,
  isSubmitting,
  serverFieldErrors = {},
}) {
  const isEdit = mode === 'edit';
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(isEdit ? editAssignmentSchema : createAssignmentSchema),
    defaultValues: isEdit
      ? { title: assignment?.title || '', due_date: toDateInputValue(assignment?.due_date) }
      : {
          course_id: '',
          title: '',
          description: '',
          due_date: todayInputValue(),
          total_marks: 100,
        },
  });

  const fieldError = (name) => errors[name]?.message || serverFieldErrors[name];

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
      {!isEdit ? (
        <FormField
          id="course_id"
          label="Course"
          error={fieldError('course_id')}
          hint={
            courses.length
              ? 'Only active courses from the MongoDB catalogue are shown.'
              : 'No courses exist yet. Create one from the Courses page first.'
          }
          required
        >
          <Select
            id="course_id"
            invalid={Boolean(fieldError('course_id'))}
            disabled={courses.length === 0}
            {...register('course_id')}
          >
            <option value="">Select a course…</option>
            {courses.map((course) => (
              <option key={course.course_id} value={course.course_id}>
                {course.course_id} — {course.course_name} ({course.course_code})
              </option>
            ))}
          </Select>
        </FormField>
      ) : null}

      <FormField id="title" label="Assignment title" error={fieldError('title')} required>
        <Input
          id="title"
          placeholder="e.g. Sprint 1 — Domain Model"
          invalid={Boolean(fieldError('title'))}
          {...register('title')}
        />
      </FormField>

      {!isEdit ? (
        <FormField
          id="description"
          label="Description"
          error={fieldError('description')}
          hint="Explain the task, deliverables, and expected submission format."
          required
        >
          <Textarea
            id="description"
            placeholder="Describe the assignment…"
            invalid={Boolean(fieldError('description'))}
            {...register('description')}
          />
        </FormField>
      ) : (
        <div className="rounded-xl bg-slate-50 px-4 py-3 text-xs leading-relaxed text-ink-500 ring-1 ring-inset ring-slate-200/70">
          <p className="flex items-center gap-1.5 font-semibold text-ink-600">
            <Info className="h-3.5 w-3.5" aria-hidden="true" /> Backend limitation
          </p>
          The API only allows editing the title and due date. Description, course, and total marks
          cannot be changed after creation.
        </div>
      )}

      <div className={isEdit ? '' : 'grid gap-4 sm:grid-cols-2'}>
        <FormField id="due_date" label="Due date" error={fieldError('due_date')} required>
          <Input
            id="due_date"
            type="date"
            invalid={Boolean(fieldError('due_date'))}
            {...register('due_date')}
          />
        </FormField>

        {!isEdit ? (
          <FormField
            id="total_marks"
            label="Total marks"
            error={fieldError('total_marks')}
            hint="Must be greater than zero."
            required
          >
            <Input
              id="total_marks"
              type="number"
              min={1}
              invalid={Boolean(fieldError('total_marks'))}
              {...register('total_marks')}
            />
          </FormField>
        ) : null}
      </div>

      <div className="flex flex-wrap justify-end gap-2 border-t border-slate-100 pt-5">
        {onCancel ? (
          <Button type="button" variant="secondary" onClick={onCancel} disabled={isSubmitting}>
            Cancel
          </Button>
        ) : null}
        <Button type="submit" isLoading={isSubmitting}>
          {isEdit ? 'Save changes' : 'Create draft assignment'}
        </Button>
      </div>
    </form>
  );
}
