// The page talks to the server only through these functions (easy to replace in the tests).
export type Item = { id: number; title: string; created_at: string };

export async function fetchItems(): Promise<Item[]> {
  const res = await fetch("/api/items");
  if (!res.ok) throw new Error(`GET /api/items: ${res.status}`);
  return res.json();
}

export async function createItem(title: string): Promise<Item> {
  const res = await fetch("/api/items", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ title }),
  });
  if (!res.ok) throw new Error((await res.json()).error ?? `POST /api/items: ${res.status}`);
  return res.json();
}
