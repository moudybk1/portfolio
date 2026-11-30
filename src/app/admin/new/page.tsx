import Link from "next/link";
import { redirect } from "next/navigation";
import { isAuthenticated } from "@/lib/auth";
import PostForm from "@/components/PostForm";
import { createPostAction } from "../actions";

export const metadata = { title: "New Article" };

export default async function NewPostPage() {
  if (!(await isAuthenticated())) redirect("/admin/login");

  return (
    <main className="flex-1">
      <div className="mx-auto max-w-[728px] px-6 pb-24 pt-10">
        <Link
          href="/admin"
          className="mb-4 inline-block text-sm text-muted transition-colors hover:text-foreground"
        >
          ← All articles
        </Link>
        <h1 className="sr-only">New article</h1>
        <PostForm action={createPostAction} />
      </div>
    </main>
  );
}
