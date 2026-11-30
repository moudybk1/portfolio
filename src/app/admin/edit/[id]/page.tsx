import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { isAuthenticated } from "@/lib/auth";
import { getPostById } from "@/lib/posts";
import PostForm from "@/components/PostForm";
import { updatePostAction } from "../../actions";

export const metadata = { title: "Edit Article" };

type Props = { params: Promise<{ id: string }> };

export default async function EditPostPage({ params }: Props) {
  if (!(await isAuthenticated())) redirect("/admin/login");

  const { id } = await params;
  const post = await getPostById(Number(id));
  if (!post) notFound();

  return (
    <main className="flex-1">
      <div className="mx-auto max-w-[728px] px-6 pb-24 pt-10">
        <Link
          href="/admin"
          className="mb-4 inline-block text-sm text-muted transition-colors hover:text-foreground"
        >
          ← All articles
        </Link>
        <h1 className="sr-only">Edit article</h1>
        <PostForm post={post} action={updatePostAction} />
      </div>
    </main>
  );
}
