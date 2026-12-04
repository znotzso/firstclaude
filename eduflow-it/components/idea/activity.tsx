"use client";

import { useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import {
  addCommentAction,
  deleteAttachmentAction,
  uploadAttachmentAction,
} from "@/app/actions/ideas";
import { EmptyState, StatusTag, UserAvatar } from "@/components/ds";
import { Icon } from "@/components/icon";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { fmtBytes, fmtDateTime, fmtRelative } from "@/lib/format";
import type { Attachment, Comment, StatusChange, User } from "@/lib/types";

export function Activity({
  ideaId,
  comments,
  attachments,
  history,
  users,
  me,
  canDeleteAll,
  demo,
}: {
  ideaId: string;
  comments: (Comment & { author: User | null })[];
  attachments: Attachment[];
  history: StatusChange[];
  users: Pick<User, "id" | "fullName">[];
  me: string;
  canDeleteAll: boolean;
  demo: boolean;
}) {
  return (
    <section className="rounded-xl bg-surface-container-lowest p-gutter-lg shadow-sm">
      <Tabs defaultValue="comments">
        <TabsList className="mb-gutter-md">
          <TabsTrigger value="comments">Bình luận ({comments.length})</TabsTrigger>
          <TabsTrigger value="files">Tệp đính kèm ({attachments.length})</TabsTrigger>
          <TabsTrigger value="history">Lịch sử</TabsTrigger>
        </TabsList>
        <TabsContent value="comments">
          <Comments ideaId={ideaId} comments={comments} users={users} />
        </TabsContent>
        <TabsContent value="files">
          <Files ideaId={ideaId} attachments={attachments} me={me} canDeleteAll={canDeleteAll} demo={demo} />
        </TabsContent>
        <TabsContent value="history">
          <History history={history} />
        </TabsContent>
      </Tabs>
    </section>
  );
}

function Comments({
  ideaId,
  comments,
  users,
}: {
  ideaId: string;
  comments: (Comment & { author: User | null })[];
  users: Pick<User, "id" | "fullName">[];
}) {
  const [body, setBody] = useState("");
  const [pending, start] = useTransition();
  const ref = useRef<HTMLTextAreaElement>(null);

  const mention = (name: string) => {
    setBody((b) => `${b}${b && !b.endsWith(" ") ? " " : ""}@${name} `);
    ref.current?.focus();
  };

  return (
    <div className="flex flex-col gap-gutter-md">
      {comments.length === 0 ? (
        <EmptyState icon="forum" title="Chưa có bình luận">Trao đổi với người đề xuất và hội đồng tại đây.</EmptyState>
      ) : (
        <ul className="flex flex-col gap-gutter-md">
          {comments.map((c) => (
            <li key={c.id} className="flex gap-gutter-sm">
              {c.author && <UserAvatar user={c.author} size={32} />}
              <div className="min-w-0 flex-1 rounded-md bg-surface-container-low px-gutter-md py-gutter-sm">
                <p className="text-label-md">
                  {c.author?.fullName ?? "Người dùng"}{" "}
                  <span className="font-normal text-on-surface-variant" title={fmtDateTime(c.createdAt)}>
                    · {fmtRelative(c.createdAt)}
                  </span>
                </p>
                <p className="text-body-md whitespace-pre-line">{c.body}</p>
              </div>
            </li>
          ))}
        </ul>
      )}
      <form
        className="flex flex-col gap-gutter-sm"
        onSubmit={(e) => {
          e.preventDefault();
          start(async () => {
            const res = await addCommentAction(ideaId, body);
            if (!res.ok) toast.error(res.error);
            else setBody("");
          });
        }}
      >
        <Textarea
          ref={ref}
          rows={3}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="Viết bình luận… Nhắc tên đồng nghiệp bằng @Tên để gửi thông báo."
        />
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1 text-body-sm text-on-surface-variant">
            <span>Nhắc:</span>
            {users.slice(0, 6).map((u) => (
              <button
                key={u.id}
                type="button"
                onClick={() => mention(u.fullName)}
                className="rounded-full bg-surface-container px-2 py-0.5 text-label-sm hover:bg-surface-container-high"
              >
                @{u.fullName}
              </button>
            ))}
          </div>
          <Button type="submit" size="sm" disabled={pending || !body.trim()}>
            <Icon name="send" className="text-[18px]" /> Gửi
          </Button>
        </div>
      </form>
    </div>
  );
}

function Files({
  ideaId,
  attachments,
  me,
  canDeleteAll,
  demo,
}: {
  ideaId: string;
  attachments: Attachment[];
  me: string;
  canDeleteAll: boolean;
  demo: boolean;
}) {
  const [pending, start] = useTransition();
  const input = useRef<HTMLInputElement>(null);

  const upload = (file: File) => {
    const fd = new FormData();
    fd.set("ideaId", ideaId);
    fd.set("file", file);
    start(async () => {
      const res = await uploadAttachmentAction(fd);
      if (!res.ok) toast.error(res.error);
      else toast.success(`Đã tải lên ${file.name}.`);
      if (input.current) input.current.value = "";
    });
  };

  return (
    <div className="flex flex-col gap-gutter-md">
      <label
        className="flex cursor-pointer flex-col items-center gap-1 rounded-md border border-dashed border-outline-variant bg-surface-container-low p-gutter-lg text-center transition-colors hover:bg-surface-container"
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          const f = e.dataTransfer.files[0];
          if (f) upload(f);
        }}
      >
        <Icon name="upload_file" className="text-[28px] text-primary" />
        <span className="text-title-sm">{pending ? "Đang tải lên…" : "Kéo thả tệp vào đây hoặc bấm để chọn"}</span>
        <span className="text-body-sm text-on-surface-variant">
          PDF, Word, Excel, ảnh · tối đa 10 MB{demo ? " · Chế độ demo chỉ lưu tên tệp" : ""}
        </span>
        <input
          ref={input}
          type="file"
          className="sr-only"
          disabled={pending}
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) upload(f);
          }}
        />
      </label>
      {attachments.length > 0 && (
        <ul className="divide-y divide-surface-container">
          {attachments.map((a) => (
            <li key={a.id} className="flex items-center gap-gutter-sm py-gutter-sm">
              <span className="flex size-9 items-center justify-center rounded-base bg-tag-blue text-on-tag-blue">
                <Icon name="description" className="text-[20px]" />
              </span>
              <div className="min-w-0 flex-1">
                {a.storagePath ? (
                  <a href={`/api/attachments/${a.id}`} target="_blank" rel="noreferrer" className="block truncate text-title-sm hover:underline">
                    {a.name}
                  </a>
                ) : (
                  <p className="truncate text-title-sm">{a.name}</p>
                )}
                <p className="text-body-sm text-on-surface-variant">
                  {fmtBytes(a.size)} · {fmtDateTime(a.createdAt)}
                </p>
              </div>
              {(a.uploadedBy === me || canDeleteAll) && (
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Xóa ${a.name}`}
                  disabled={pending}
                  onClick={() =>
                    start(async () => {
                      const res = await deleteAttachmentAction(a.id);
                      if (!res.ok) toast.error(res.error);
                    })
                  }
                >
                  <Icon name="delete" className="text-[18px]" />
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function History({ history }: { history: StatusChange[] }) {
  if (history.length === 0)
    return <EmptyState icon="history" title="Chưa có lịch sử" />;
  return (
    <ol className="relative ml-3 flex flex-col gap-gutter-md border-l-2 border-surface-container-high pl-gutter-lg">
      {[...history].reverse().map((h) => (
        <li key={h.id} className="relative">
          <span className="absolute top-1 -left-[33px] size-4 rounded-full border-2 border-surface-container-lowest bg-primary-container" />
          <div className="flex flex-wrap items-center gap-2">
            <StatusTag status={h.toStatus} size="sm" />
            <span className="text-label-md">{h.actorName || "Hệ thống"}</span>
            <span className="text-body-sm text-on-surface-variant">{fmtDateTime(h.createdAt)}</span>
          </div>
          {h.note && <p className="mt-1 text-body-md text-on-surface-variant">{h.note}</p>}
        </li>
      ))}
    </ol>
  );
}
