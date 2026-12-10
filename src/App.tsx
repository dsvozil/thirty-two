// The example page: a list of items and a form to add one. Replace it with your own screens.
import { useEffect, useState, type FormEvent } from "react";
import { createItem, fetchItems, type Item } from "./api";

export default function App() {
  const [items, setItems] = useState<Item[]>([]);
  const [title, setTitle] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    fetchItems().then(setItems).catch((e: Error) => setError(e.message));
  }, []);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError("");
    try {
      const item = await createItem(title);
      setItems((list) => [...list, item]);
      setTitle("");
    } catch (e) {
      setError((e as Error).message);
    }
  }

  return (
    <main>
      <h1>Items</h1>
      <form onSubmit={onSubmit}>
        <label htmlFor="title">New item</label>
        <input id="title" value={title} onChange={(e) => setTitle(e.target.value)} />
        <button type="submit">Add</button>
      </form>
      {error && <p role="alert">{error}</p>}
      <ul>
        {items.map((item) => (
          <li key={item.id}>{item.title}</li>
        ))}
      </ul>
    </main>
  );
}
