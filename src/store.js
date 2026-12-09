import { createClient } from "@supabase/supabase-js";
export const db =
  import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_ANON_KEY
    ? createClient(
        import.meta.env.VITE_SUPABASE_URL,
        import.meta.env.VITE_SUPABASE_ANON_KEY,
      )
    : null;
export async function loadCloud() {
  const { data, error } = await db
    .from("weddings")
    .select("data,revision")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data.map((x) => ({ ...x.data, revision: x.revision }));
}
export async function saveCloud(w, user) {
  const { revision, ...data } = w;
  const table = db.from("weddings");
  const q =
    revision === undefined
      ? table.insert({ id: w.id, owner: user.id, data })
      : table
          .update({ data, revision: revision + 1 })
          .eq("id", w.id)
          .eq("revision", revision);
  const result = await q.select("revision").maybeSingle();
  if (result.error) throw result.error;
  if (!result.data)
    throw Error("Esta boda cambió. Vuelve a abrirla para ver los cambios.");
  return { ...data, revision: result.data.revision };
}
