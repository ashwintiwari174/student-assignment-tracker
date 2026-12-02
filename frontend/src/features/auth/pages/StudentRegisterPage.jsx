import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { AuthCard } from '../components/AuthCard';
import { FormField } from '../../../components/ui/molecules/FormField';
import { Input } from '../../../components/ui/atoms/Input';
import { PasswordInput } from '../../../components/ui/molecules/PasswordInput';
import { Button } from '../../../components/ui/atoms/Button';
import { studentRegisterSchema } from '../schemas/authSchemas';
import { useAuth } from '../../../hooks/useAuth';
import { authService } from '../services/authService';
import { generateUserId } from '../utils/userId';

export function StudentRegisterPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(studentRegisterSchema),
    defaultValues: {
      name: '',
      email: '',
      password: '',
      student_number: '',
      year_of_study: 1,
    },
  });

  const onSubmit = async (values) => {
    const payload = { ...values, user_id: generateUserId('s') };
    try {
      await authService.registerStudent(payload);
      toast.success('Student account created. Signing you in…');
      await login({ email: values.email, password: values.password, role: 'STUDENT' });
      navigate('/student', { replace: true });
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
      badge="Student registration"
      title="Create your student account"
      subtitle="Track coursework, submit assignments, and follow your grades."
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
          <Input id="name" placeholder="Alice Dlamini" invalid={Boolean(errors.name)} {...register('name')} />
        </FormField>

        <FormField id="email" label="Email address" error={errors.email?.message} required>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            placeholder="alice@university.ac.za"
            invalid={Boolean(errors.email)}
            {...register('email')}
          />
        </FormField>

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            id="student_number"
            label="Student number"
            error={errors.student_number?.message}
            required
          >
            <Input
              id="student_number"
              placeholder="219181527"
              invalid={Boolean(errors.student_number)}
              {...register('student_number')}
            />
          </FormField>

          <FormField
            id="year_of_study"
            label="Year of study"
            error={errors.year_of_study?.message}
            hint="1–10"
            required
          >
            <Input
              id="year_of_study"
              type="number"
              min={1}
              max={10}
              invalid={Boolean(errors.year_of_study)}
              {...register('year_of_study')}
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
          Create student account
        </Button>
      </form>
    </AuthCard>
  );
}
