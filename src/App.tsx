// The application entry screen: the playable match page (DES-007 / DEC-019). The starter
// item-list UI is retired; `src/api.ts` and `server/` stay in place but unreferenced until
// the deploy task (TASK-006).
import PlayPage from "./play/PlayPage";

export default function App() {
  return <PlayPage />;
}
