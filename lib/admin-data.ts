import type { Person } from "@/components/admin/project/member-picker";
import { createClient } from "@/lib/supabase/server";

/** Panelde kişi seçicide kullanılan liste (ada göre). */
export async function getPeopleOptions(): Promise<Person[]> {
  const { data } = await (await createClient()).from("authors").select("key, name, title, image_url").order("name");
  return (data ?? []).map((person) => ({ key: person.key, name: person.name, title: person.title, imageUrl: person.image_url }));
}

type MemberRow = { person_key: string; role: string | null; position: number; authors: { profile_id: string | null } | null };

/** Projenin ekibi (sıralı) ve oturumdaki kullanıcının bu ekipte olup olmadığı. */
export function readMembers(rows: MemberRow[] | null | undefined, userId: string) {
  const sorted = [...(rows ?? [])].sort((a, b) => a.position - b.position);
  return {
    members: sorted.map((row) => ({ key: row.person_key, role: row.role ?? "" })),
    isMember: sorted.some((row) => row.authors?.profile_id === userId),
  };
}
