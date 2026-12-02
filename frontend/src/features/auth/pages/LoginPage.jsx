import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { GraduationCap, Presentation } from 'lucide-react';
import { toast } from 'sonner';
import { AuthCard } from '../components/AuthCard';
import { FormField } from '../../../components/ui/molecules/FormField';
import { Input } from '../../../components/ui/atoms/Input';
import { PasswordInput } from '../../../components/ui/molecules/PasswordInput';
import { Button } from '../../../components/ui/atoms/Button';
import { loginSchema } from '../schemas/authSchemas';
import { useAuth } from '../../../hooks/useAuth';
import { cn } from '../../../utils/cn';

const roleOptions = [
  { value: 'STUDENT', label: 'Student', icon: GraduationCap },
  { value: 'LECTURER', label: 'Lecturer', icon: Presentation },
];

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [role, setRole] = useState('STUDENT');

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '', role: 'STUDENT' },
  });

  const onSubmit = async (values) => {
    try {
      const session = await login({ ...values, role });
      toast.success(`Welcome back, ${session.name}`);
      const fallback = session.role === 'LECTURER' ? '/lecturer' : '/student';
      const from = location.state?.from;
      navigate(from && from.startsWith(`/${session.role.toLowerCase()}`) ? from : fallback, { replace: true });
    } catch (error) {
      if (error?.fieldErrors) {
        Object.entries(error.fieldErrors).forEach(([field, message]) => {
          if (['email', 'password', 'role'].includes(field)) setError(field, { message });
        });
      }
      toast.error(error?.message || 'Unable to sign in.');
    }
  };

  return (
    <AuthCard
      badge="Sign in"
      title="Welcome back"
      subtitle="Access your assignments, submissions, and grades."
      footer={
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <span>New here?</span>
          <div className="flex gap-3 font-medium text-brand-700">
            <Link to="/register/student" className="transition hover:text-brand-800 hover:underline">
              Student registration
            </Link>
            <span className="text-ink-300">·</span>
            <Link to="/register/lecturer" className="transition hover:text-brand-800 hover:underline">
              Lecturer registration
            </Link>
          </div>
        </div>
      }
    >
      <div className="mb-5 grid grid-cols-2 gap-1 rounded-xl bg-slate-100/80 p-1">
        {roleOptions.map((option) => {
          const Icon = option.icon;
          const active = role === option.value;
          return (
            <button
              key={option.value}
              type="button"
              onClick={() => setRole(option.value)}
              aria-pressed={active}
              className={cn(
                'inline-flex items-center justify-center gap-2 rounded-lg py-2 text-sm font-semibold transition',
                active ? 'bg-white text-ink-900 shadow-sm' : 'text-ink-500 hover:text-ink-800',
              )}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              {option.label}
            </button>
          );
        })}
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <FormField id="email" label="Email address" error={errors.email?.message} required>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            placeholder="you@university.ac.za"
            invalid={Boolean(errors.email)}
            {...register('email')}
          />
        </FormField>

        <FormField id="password" label="Password" error={errors.password?.message} required>
          <PasswordInput
            id="password"
            autoComplete="current-password"
            placeholder="Enter your password"
            invalid={Boolean(errors.password)}
            {...register('password')}
          />
        </FormField>

        <Button type="submit" size="lg" className="w-full" isLoading={isSubmitting}>
          Sign in as {role === 'STUDENT' ? 'student' : 'lecturer'}
        </Button>
      </form>

      <p className="mt-4 rounded-xl bg-amber-50/80 px-3.5 py-2.5 text-[11px] leading-relaxed text-amber-800 ring-1 ring-inset ring-amber-100">
        The API currently identifies users by role only — there is no JWT session yet. Signing in
        stores your identity in this browser for convenience; it is not server-side authorization.
      </p>
    </AuthCard>
  );
}
