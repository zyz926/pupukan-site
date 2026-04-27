import { handlers } from "@/auth";

/** Auth routes must not be statically cached. */
export const dynamic = "force-dynamic";

export const { GET, POST } = handlers;
