import { toast } from "@/components/ui/toast";

type PromiseToastMessages = {
  loading: string;
  success: string;
  error: string;
};

export function toastPromise<T>(
  promise: Promise<T>,
  messages: PromiseToastMessages,
) {
  return toast.promise(promise, {
    loading: { title: messages.loading, type: "loading" },
    success: { title: messages.success, type: "success" },
    error: (error: unknown) => ({
      title: messages.error,
      description:
        error instanceof Error ? error.message : "Please try again.",
      type: "error",
    }),
  });
}
