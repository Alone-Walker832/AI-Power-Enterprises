"use client";

import { LoaderCircle } from "lucide-react";
import {
  createContext,
  startTransition,
  useActionState,
  useContext,
  useEffect,
  useRef,
  type ComponentProps,
  type ReactNode,
} from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { IDLE_RESULT, type ActionResult } from "@/lib/admin/result";

type Action = (state: ActionResult, data: FormData) => Promise<ActionResult>;

const FormContext = createContext<{ state: ActionResult; pending: boolean }>({
  state: IDLE_RESULT,
  pending: false,
});
export const useFormResult = () => useContext(FormContext);

/**
 * A form that runs a server action and reports the result. It is submitted by hand, so React does
 * not clear what was typed when the action reports a mistake.
 */
export function ActionForm({
  action,
  children,
  className,
  resetOnSuccess = false,
}: {
  action: Action;
  children: ReactNode;
  className?: string;
  resetOnSuccess?: boolean;
}) {
  // The message is shown as soon as the answer arrives, not from an effect: saving can replace
  // this form with something else (Block becomes Unblock), and it must still be reported.
  const [state, run, pending] = useActionState(async (previous: ActionResult, data: FormData) => {
    const result = await action(previous, data);
    if (result?.status === "success" && result.message) toast.success(result.message);
    if (result?.status === "error" && result.message) toast.error(result.message);
    return result;
  }, IDLE_RESULT);
  const form = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.status === "success" && resetOnSuccess) form.current?.reset();
    if (state.status === "error" && state.errors) {
      form.current?.querySelector<HTMLElement>("[aria-invalid='true']")?.focus();
    }
  }, [state, resetOnSuccess]);

  return (
    <FormContext value={{ state, pending }}>
      <form
        ref={form}
        noValidate
        className={className}
        onSubmit={(event) => {
          event.preventDefault();
          if (pending) return;
          const data = new FormData(event.currentTarget);
          startTransition(() => run(data));
        }}
      >
        {children}
      </form>
    </FormContext>
  );
}

export function SubmitButton({ children, disabled, ...props }: ComponentProps<typeof Button>) {
  const { pending } = useFormResult();
  return (
    <Button type="submit" className="h-10 rounded-xl" {...props} disabled={pending || disabled}>
      {pending && <LoaderCircle className="animate-spin" aria-hidden="true" />}
      {children}
    </Button>
  );
}

export function FieldError({ name, id }: { name: string; id?: string }) {
  const error = useFormResult().state.errors?.[name];
  return error ? (
    <p id={id} className="mt-1 text-xs text-destructive">
      {error}
    </p>
  ) : null;
}
