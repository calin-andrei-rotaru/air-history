import snapshot from "../public/data/snapshot.json";
import Dashboard from "./dashboard";
export default function Page() { return <Dashboard snapshot={snapshot} />; }
