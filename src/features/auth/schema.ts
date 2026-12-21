import { z } from "zod";

// bcrypt, which Supabase uses for passwords, ignores anything past 72 bytes.
export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 72;

const email = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email("Enter a valid email address."));

const newPassword = z
  .string()
  .min(PASSWORD_MIN, `Use at least ${PASSWORD_MIN} characters.`)
  .max(PASSWORD_MAX, `Use at most ${PASSWORD_MAX} characters.`);

export const signUpSchema = z.object({ email, password: newPassword });

// Sign-in doesn't repeat the sign-up rules, so it never hints at them.
export const signInSchema = z.object({
  email,
  password: z.string().min(1, "Enter your password."),
});

export const forgotPasswordSchema = z.object({ email });

export const resetPasswordSchema = z
  .object({ password: newPassword, confirm: z.string() })
  .refine((values) => values.password === values.confirm, {
    path: ["confirm"],
    message: "Passwords don't match.",
  });

export type FieldErrors = Partial<
  Record<"email" | "password" | "confirm", string>
>;

export function firstFieldErrors(error: z.ZodError): FieldErrors {
  const fields = z.flattenError(error).fieldErrors as Record<
    string,
    string[] | undefined
  >;
  return {
    email: fields.email?.[0],
    password: fields.password?.[0],
    confirm: fields.confirm?.[0],
  };
}
