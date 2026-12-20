import type { ApiError } from "@/lib/api";
import { useLang } from "./LangProvider";

/** Friendly messages for each kind of API failure, with a way forward. */
export function ErrorState({ error, onRetry }: { error: ApiError; onRetry: () => void }) {
  const { t } = useLang();
  let title: string;
  let body: string;
  let canRetry = true;
  switch (error.kind) {
    case "out_of_coverage":
      title = t.errCoverageTitle;
      body = t.errCoverageBody;
      canRetry = false;
      break;
    case "network":
      title = t.errNetworkTitle;
      body = t.errNetworkBody;
      break;
    case "bad_request":
      title = t.errBadTitle;
      body = t.errBadBody;
      canRetry = false;
      break;
    default:
      title = t.errServerTitle;
      body = t.errServerBody;
  }

  return (
    <div role="alert" className="rounded-2xl bg-surface p-5 shadow-card ring-1 ring-line">
      <p className="text-lg font-semibold">{title}</p>
      <p className="mt-1 text-muted">{body}</p>
      {canRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-4 min-h-11 rounded-xl border-2 border-brand px-4 py-2 font-semibold text-brand hover:bg-brand-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        >
          {t.tryAgain}
        </button>
      )}
    </div>
  );
}
