import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { AuthCard } from '../components/AuthCard';
import { FormField } from '../../../components/ui/molecules/FormField';
import { Input } from '../../../components/ui/atoms/Input';
import { PasswordInput } from '../../../components/ui/molecules/PasswordInput';
import { Button } from '../../../components/ui/atoms/Button';
import { lecturerRegisterSchema } from '../schemas/authSchemas';
import { useAuth } from '../../../hooks/useAuth';
import { authService } from '../services/authService';
import { generateUserId } from '../utils/userId';

export function LecturerRegisterPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(lecturerRegisterSchema),
    defaultValues: { name: '', email: '', password: '', department: '', employee_number: '' },
  });

  const onSubmit = async (values) => {
    const payload = { ...values, user_id: generateUserId('l') };
    try {
      await authService.registerLecturer(payload);
      toast.success('Lecturer account created. Signing you in…');
      await login({ email: values.email, password: values.password, role: 'LECTURER' });
      navigate('/lecturer', { replace: true });
    } catch (error) {
      if (error?.fieldErrors) {
        Object.entries(error.fieldErrors).forEach(([field, message]) => {
          if (field in values) setError(field, { message });
        });
      }
      toast.error(error?.message || 'Registration failed.');
    }
  };

  return (
    <AuthCard
      badge="Lecturer registration"
      title="Create your lecturer account"
      subtitle="Publish assignments, review submissions, and grade work."
      footer={
        <span>
          Already registered?{' '}
          <Link to="/login" className="font-medium text-brand-700 hover:underline">
            Sign in
          </Link>
        </span>
      }
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <FormField id="name" label="Full name" error={errors.name?.message} required>
          <Input id="name" placeholder="Dr Nkosi" invalid={Boolean(errors.name)} {...register('name')} />
        </FormField>

        <FormField id="email" label="Email address" error={errors.email?.message} required>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            placeholder="nkosi@university.ac.za"
            invalid={Boolean(errors.email)}
            {...register('email')}
          />
        </FormField>

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField id="department" label="Department" error={errors.department?.message} required>
            <Input
              id="department"
              placeholder="Computer Science"
              invalid={Boolean(errors.department)}
              {...register('department')}
            />
          </FormField>

          <FormField
            id="employee_number"
            label="Employee number"
            error={errors.employee_number?.message}
            required
          >
            <Input
              id="employee_number"
              placeholder="EMP001"
              invalid={Boolean(errors.employee_number)}
              {...register('employee_number')}
            />
          </FormField>
        </div>

        <FormField
          id="password"
          label="Password"
          error={errors.password?.message}
          hint="Minimum 6 characters"
          required
        >
          <PasswordInput
            id="password"
            autoComplete="new-password"
            placeholder="Create a password"
            invalid={Boolean(errors.password)}
            {...register('password')}
          />
        </FormField>

        <Button type="submit" size="lg" className="w-full" isLoading={isSubmitting}>
          Create lecturer account
        </Button>
      </form>
    </AuthCard>
  );
}
