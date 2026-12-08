"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Dialog } from "@base-ui/react/dialog";
import { Button } from "@/components/ui/button";
import {
  isSessionExpired,
  SESSION_EXPIRED_EVENT,
} from "../_api/axios";

export function SessionExpiredDialog() {
  const router = useRouter();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    function handleSessionExpired() {
      setOpen(true);
    }

    window.addEventListener(SESSION_EXPIRED_EVENT, handleSessionExpired);
    if (isSessionExpired()) handleSessionExpired();

    return () => {
      window.removeEventListener(SESSION_EXPIRED_EVENT, handleSessionExpired);
    };
  }, []);

  function handleSignIn() {
    setOpen(false);
    router.replace("/");
  }

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(nextOpen) => {
        if (nextOpen) setOpen(true);
      }}
    >
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-[60] bg-black/50 backdrop-blur-[2px]" />
        <Dialog.Viewport className="fixed inset-0 z-[60] flex items-center justify-center p-4">
          <Dialog.Popup
            role="alertdialog"
            className="w-full max-w-md rounded-2xl border border-border bg-white p-6 shadow-2xl outline-none"
          >
            <Dialog.Title className="text-lg font-semibold text-foreground">
              Session expired
            </Dialog.Title>
            <Dialog.Description className="mt-2 text-sm leading-6 text-muted-foreground">
              Your session has expired or is no longer valid. Sign in again to
              continue.
            </Dialog.Description>
            <div className="mt-6 flex justify-end">
              <Button type="button" onClick={handleSignIn}>
                Sign in again
              </Button>
            </div>
          </Dialog.Popup>
        </Dialog.Viewport>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
