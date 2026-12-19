import "server-only";
import type { Role, SignInGroup, User } from "@/lib/demo-store";
import { sql } from "./db";

/** The A-set account for this PlugNet person: by its link first, then by verified email. */
export async function findAccount(sub: string, email: string) {
  const [linked] = await sql()`select u.data from plugnet_links l join users u on u.id = l.user_id where l.plugnet_sub = ${sub}`;
  if (linked) return { user: linked.data as User, linked: true };
  if (!email) return null;
  const [byEmail] = await sql()`select u.data, l.plugnet_sub from users u left join plugnet_links l on l.user_id = u.id where lower(u.data->>'email') = lower(${email})`;
  if (!byEmail) return null;
  // Already linked to a different PlugNet account: don't take it over just because the email matches.
  if (byEmail.plugnet_sub && byEmail.plugnet_sub !== sub) return { user: byEmail.data as User, linked: false, conflict: true };
  return { user: byEmail.data as User, linked: false };
}

/** Remember which PlugNet account signs in to this A-set account. */
export async function linkAccount(userId: string, sub: string, email: string) {
  await sql()`insert into plugnet_links (user_id, plugnet_sub, email) values (${userId}, ${sub}, ${email.toLowerCase()})
    on conflict (user_id) do update set plugnet_sub = excluded.plugnet_sub, email = excluded.email, last_sign_in_at = now()`;
}

/** Same choice the email-and-password sign-in makes: the workspace that matches what they picked. */
export function roleFor(user: User, group?: string, staffRole?: string): Role | null {
  const g = group as SignInGroup | undefined;
  if (!g) return user.roles[0] ?? null;
  if (g === "student") return user.roles.includes("student") ? "student" : null;
  if (g === "teacher") return user.roles.find((r) => r === "class-teacher" || r === "subject-teacher") ?? null;
  if (g === "staff") return staffRole && user.roles.includes(staffRole as Role) ? (staffRole as Role) : null;
  if (g === "guardian") return user.roles.includes("guardian") ? "guardian" : null;
  return null;
}
