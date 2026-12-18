import type { ApiError } from "@/lib/api";

/** Friendly messages for each kind of API failure, with a way forward. */
export function ErrorState({ error, onRetry }: { error: ApiError; onRetry: () => void }) {
  let title: string;
  let body: string;
  let canRetry = true;
  switch (error.kind) {
    case "out_of_coverage":
      title = "No air-quality stations near this spot";
      body =
        "There are no CPCB stations within 25 km, so we can't make an honest estimate here. Try a place in a nearby city, or one of the places above.";
      canRetry = false;
      break;
    case "network":
      title = "You seem to be offline";
      body = "We couldn't reach the Saans server. Check your connection and try again.";
      break;
    case "bad_request":
      title = "That spot didn't work";
      body = "The location or activity wasn't accepted. Pick a place above and try again.";
      canRetry = false;
      break;
    default:
      title = "Something went wrong on our side";
      body = "The server couldn't answer just now. Please try again in a moment.";
  }

  return (
    <div role="alert" className="rounded-2xl bg-surface p-5 shadow-sm ring-1 ring-line">
      <p className="text-lg font-semibold">{title}</p>
      <p className="mt-1 text-muted">{body}</p>
      {canRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-4 min-h-11 rounded-xl border-2 border-brand px-4 py-2 font-semibold text-brand hover:bg-sky-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        >
          Try again
        </button>
      )}
    </div>
  );
}
