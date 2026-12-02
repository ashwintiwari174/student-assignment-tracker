import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { BadgeCheck, IdCard, KeyRound, Mail, ShieldCheck, UserRound } from 'lucide-react';
import { PageHeader } from '../../../components/ui/organisms/PageHeader';
import { FormField } from '../../../components/ui/molecules/FormField';
import { Input } from '../../../components/ui/atoms/Input';
import { Button } from '../../../components/ui/atoms/Button';
import { Avatar } from '../../../components/ui/atoms/Avatar';
import { Badge } from '../../../components/ui/atoms/Badge';
import { Skeleton } from '../../../components/ui/atoms/Skeleton';
import { ErrorState } from '../../../components/ui/molecules/ErrorState';
import { useAuth } from '../../../hooks/useAuth';
import { useApiResource } from '../../../hooks/useApiResource';
import { profileSchema } from '../../auth/schemas/authSchemas';
import { studentService } from '../../students/services/studentService';
import { lecturerService } from '../../lecturers/services/lecturerService';

export function ProfilePage() {
  const { session, isLecturer, refreshProfile } = useAuth();
  const service = isLecturer ? lecturerService : studentService;

  const profileState = useApiResource(
    () => service.getProfile(session.user_id),
    [session.user_id, isLecturer],
    { enabled: Boolean(session?.user_id) },
  );

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting, isDirty },
  } = useForm({
    resolver: zodResolver(profileSchema),
    defaultValues: { name: '', email: '' },
  });

  useEffect(() => {
    if (profileState.data) {
      reset({ name: profileState.data.name || '', email: profileState.data.email || '' });
    }
  }, [profileState.data, reset]);

  const onSubmit = async (values) => {
    try {
      await service.updateProfile(session.user_id, {
        name: values.name.trim(),
        email: values.email.trim(),
      });
      await refreshProfile();
      profileState.refetch();
      toast.success('Profile updated.');
    } catch (error) {
      if (error?.fieldErrors) {
        Object.entries(error.fieldErrors).forEach(([field, message]) => {
          if (['name', 'email'].includes(field)) setError(field, { message });
        });
      }
      toast.error(error?.message || 'Could not update the profile.');
    }
  };

  const profile = profileState.data;

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader
        eyebrow={isLecturer ? 'Lecturer setting' : 'Student setting'}
        title="My profile"
        description="Your account details as stored by the API."
        breadcrumbs={[
          { label: isLecturer ? 'Lecturer' : 'Student', to: isLecturer ? '/lecturer' : '/student' },
          { label: 'Profile' },
        ]}
      />

      <div className="card mb-5 overflow-hidden">
        <div className="relative h-24 bg-brand-gradient">
          <div className="absolute inset-0 bg-[radial-gradient(60%_120%_at_20%_0%,rgba(255,255,255,0.25),transparent)]" />
        </div>
        <div className="px-6 pb-6">
          <div className="relative z-10 -mt-8 flex flex-wrap items-end justify-between gap-3">
            <Avatar name={profile?.name || session?.name} size="lg" className="h-16 w-16 text-lg ring-4 ring-white" />
            <div className="flex flex-wrap items-center gap-2 pb-1">
              <Badge tone="brand" dot>{session?.role}</Badge>
              <Badge tone={profile?.is_active ? 'success' : 'neutral'} dot>
                {profile?.is_active ? 'Active account' : 'Inactive'}
              </Badge>
            </div>
          </div>

          <div className="mt-4">
            <h2 className="font-display text-xl font-bold text-ink-900">{profile?.name || session?.name}</h2>
            <p className="text-sm text-ink-500">{profile?.email || session?.profile?.email || '—'}</p>
          </div>

          <dl className="mt-5 grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl bg-slate-50/80 px-3.5 py-3 ring-1 ring-inset ring-slate-100">
              <dt className="text-[11px] font-semibold uppercase tracking-wider text-ink-400">User ID</dt>
              <dd className="mt-0.5 truncate font-mono text-sm text-ink-800">{session?.user_id}</dd>
            </div>
            {profileState.loading ? (
              <>
                <Skeleton className="h-[58px] w-full rounded-xl" />
                <Skeleton className="h-[58px] w-full rounded-xl" />
              </>
            ) : isLecturer ? (
              <>
                <div className="rounded-xl bg-slate-50/80 px-3.5 py-3 ring-1 ring-inset ring-slate-100">
                  <dt className="text-[11px] font-semibold uppercase tracking-wider text-ink-400">Department</dt>
                  <dd className="mt-0.5 text-sm font-medium text-ink-800">{profile?.department || '—'}</dd>
                </div>
                <div className="rounded-xl bg-slate-50/80 px-3.5 py-3 ring-1 ring-inset ring-slate-100">
                  <dt className="text-[11px] font-semibold uppercase tracking-wider text-ink-400">Employee number</dt>
                  <dd className="mt-0.5 text-sm font-medium text-ink-800">{profile?.employee_number || '—'}</dd>
                </div>
              </>
            ) : (
              <>
                <div className="rounded-xl bg-slate-50/80 px-3.5 py-3 ring-1 ring-inset ring-slate-100">
                  <dt className="text-[11px] font-semibold uppercase tracking-wider text-ink-400">Student number</dt>
                  <dd className="mt-0.5 text-sm font-medium text-ink-800">{profile?.student_number || '—'}</dd>
                </div>
                <div className="rounded-xl bg-slate-50/80 px-3.5 py-3 ring-1 ring-inset ring-slate-100">
                  <dt className="text-[11px] font-semibold uppercase tracking-wider text-ink-400">Year of study</dt>
                  <dd className="mt-0.5 text-sm font-medium text-ink-800">{profile?.year_of_study ?? '—'}</dd>
                </div>
              </>
            )}
          </dl>
        </div>
      </div>

      {profileState.error ? (
        <ErrorState error={profileState.error} title="Profile could not be loaded" onRetry={profileState.refetch} />
      ) : (
        <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
          <section className="card p-6">
            <h2 className="flex items-center gap-2 font-display text-base font-semibold text-ink-900">
              <UserRound className="h-4 w-4 text-brand-600" aria-hidden="true" /> Edit profile
            </h2>
            <p className="mt-1 text-xs text-ink-500">The API only allows changing your name and email.</p>

            <form onSubmit={handleSubmit(onSubmit)} className="mt-5 space-y-4" noValidate>
              <FormField id="name" label="Full name" error={errors.name?.message} required>
                <Input id="name" invalid={Boolean(errors.name)} {...register('name')} />
              </FormField>
              <FormField id="email" label="Email address" error={errors.email?.message} required>
                <Input id="email" type="email" invalid={Boolean(errors.email)} {...register('email')} />
              </FormField>
              <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() =>
                    reset({
                      name: profile?.name || '',
                      email: profile?.email || '',
                    })
                  }
                  disabled={!isDirty || isSubmitting}
                >
                  Reset
                </Button>
                <Button type="submit" isLoading={isSubmitting} disabled={!isDirty}>
                  Save changes
                </Button>
              </div>
            </form>
          </section>

          <aside className="space-y-4">
            <div className="glass-card p-5">
              <h3 className="flex items-center gap-2 font-display text-sm font-semibold text-ink-900">
                <ShieldCheck className="h-4 w-4 text-emerald-600" aria-hidden="true" /> Account
              </h3>
              <ul className="mt-3 space-y-2.5 text-sm text-ink-600">
                <li className="flex items-center gap-2">
                  <BadgeCheck className="h-4 w-4 text-emerald-500" aria-hidden="true" /> Role-based access (UI only)
                </li>
                <li className="flex items-center gap-2">
                  <IdCard className="h-4 w-4 text-ink-400" aria-hidden="true" /> ID: {session?.user_id}
                </li>
                <li className="flex items-center gap-2">
                  <Mail className="h-4 w-4 text-ink-400" aria-hidden="true" /> {profile?.email || '—'}
                </li>
              </ul>
            </div>

            <div className="rounded-2xl border border-amber-100 bg-amber-50/60 p-5">
              <h3 className="flex items-center gap-2 text-sm font-semibold text-amber-900">
                <KeyRound className="h-4 w-4" aria-hidden="true" /> Password changes
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-amber-800">
                The API does not expose a password-change endpoint. Passwords cannot be updated or
                reset from this frontend.
              </p>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
