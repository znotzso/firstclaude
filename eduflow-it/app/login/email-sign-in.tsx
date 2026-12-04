"use client";

import { useActionState } from "react";
import { signInWithEmailAction } from "@/app/actions/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function EmailSignIn() {
  const [state, action, pending] = useActionState(signInWithEmailAction, null);
  return (
    <form action={action} className="flex flex-col gap-gutter-sm">
      <Label htmlFor="email">Email công việc</Label>
      <Input id="email" name="email" type="email" required autoComplete="email" placeholder="ten@congty.vn" />
      <Button type="submit" disabled={pending} className="mt-1">
        {pending ? "Đang gửi…" : "Gửi link đăng nhập"}
      </Button>
      {state && (
        <p
          role="status"
          className={state.ok ? "text-body-md text-success" : "text-body-md text-error"}
        >
          {state.message}
        </p>
      )}
    </form>
  );
}
