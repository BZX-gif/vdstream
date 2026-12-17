import { Link } from "react-router-dom";
import { EmptyState } from "../components/States";

export default function NotFound() {
  return (
    <main className="page">
      <EmptyState
        title="404 — Page not found"
        message="The page you're looking for doesn't exist."
        action={
          <Link className="btn btn-primary" to="/">
            Go home
          </Link>
        }
      />
    </main>
  );
}
