"use server";

import { auth } from "@/auth";
import { prisma } from "@/lib/db";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

async function requireUser() {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/login?callbackUrl=/account/messages");
  }
  return session.user.id;
}

export async function submitUserSupportMessageAction(formData: FormData) {
  const userId = await requireUser();
  const body = String(formData.get("body") ?? "").trim();
  if (body.length < 1) {
    redirect("/account/messages?err=" + encodeURIComponent("请输入内容"));
  }
  if (body.length > 4000) {
    redirect("/account/messages?err=" + encodeURIComponent("内容请控制在 4000 字以内"));
  }
  await prisma.supportMessage.create({
    data: { userId, body, fromAdmin: false },
  });
  revalidatePath("/account/messages");
  redirect("/account/messages");
}
