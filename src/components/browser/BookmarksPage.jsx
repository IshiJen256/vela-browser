import { useState } from "react";
import { ArrowUpRight, Bookmark, FolderPlus, Trash2 } from "lucide-react";
import { faviconFor, hostLabel } from "@/lib/browser-utils";
import { cn } from "@/lib/utils";

export default function BookmarksPage({ bookmarks, folders, onOpen, onRemove, onMove, onAddFolder, onRemoveFolder }) {
  const [folder, setFolder] = useState("all");
  const [name, setName] = useState("");

  const active = folder === "all" || folders.includes(folder) ? folder : "all";
  const visible = active === "all" ? bookmarks : bookmarks.filter((item) => item.folder === active);

  return (
    <div className="scroll-slim h-full overflow-y-auto">
      <div className="mx-auto w-full max-w-3xl px-5 py-8 sm:px-8">
        <h1 className="font-display text-2xl font-semibold tracking-tight text-foreground">Bookmarks</h1>
        <p className="mt-1 text-xs text-muted-foreground">
          Saved pages live on this device. Sort them into folders to keep things tidy.
        </p>

        <div className="mt-6 flex flex-wrap items-center gap-1.5">
          <FolderChip active={active === "all"} onClick={() => setFolder("all")}>
            All · {bookmarks.length}
          </FolderChip>
          {folders.map((item) => (
            <span key={item} className="group inline-flex items-center gap-1">
              <FolderChip active={active === item} onClick={() => setFolder(item)}>
                {item} · {bookmarks.filter((bookmark) => bookmark.folder === item).length}
              </FolderChip>
              {item !== "Unsorted" && (
                <button
                  type="button"
                  onClick={() => onRemoveFolder(item)}
                  className="rounded-full p-1 text-muted-foreground opacity-0 transition hover:text-destructive group-hover:opacity-100"
                  aria-label={`Remove ${item} folder`}
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              )}
            </span>
          ))}
        </div>

        <form
          onSubmit={(event) => {
            event.preventDefault();
            onAddFolder(name);
            setName("");
          }}
          className="mt-4 flex items-center gap-2"
        >
          <div className="flex flex-1 items-center gap-2 rounded-full border border-border/70 bg-card px-3 py-1.5">
            <FolderPlus className="h-3.5 w-3.5 text-muted-foreground" />
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="New folder name"
              className="min-w-0 flex-1 bg-transparent text-xs text-foreground placeholder:text-muted-foreground/60 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="rounded-full bg-primary px-3.5 py-1.5 text-xs font-medium text-primary-foreground transition hover:opacity-90"
          >
            Add folder
          </button>
        </form>

        {visible.length === 0 ? (
          <div className="mt-10 flex flex-col items-center gap-2 text-center">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
              <Bookmark className="h-5 w-5" />
            </div>
            <p className="text-sm text-muted-foreground">
              Nothing saved here yet. Use the bookmark icon in the toolbar while browsing.
            </p>
          </div>
        ) : (
          <div className="mt-6 divide-y divide-border/60">
            {visible.map((bookmark) => (
              <div key={bookmark.id} className="group flex items-center gap-3 py-3">
                <button
                  type="button"
                  onClick={() => onOpen(bookmark.url)}
                  className="flex min-w-0 flex-1 items-center gap-3 text-left"
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-border/60 bg-card">
                    <img
                      src={faviconFor(bookmark.url, 64)}
                      alt=""
                      className="h-4 w-4 rounded-sm"
                      onError={(event) => {
                        event.currentTarget.style.visibility = "hidden";
                      }}
                    />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-foreground">{bookmark.title}</span>
                    <span className="block truncate text-[11px] text-muted-foreground">
                      {hostLabel(bookmark.url)}
                    </span>
                  </span>
                </button>
                <select
                  value={bookmark.folder}
                  onChange={(event) => onMove(bookmark.id, event.target.value)}
                  className="hidden rounded-full border border-border/70 bg-card px-2 py-1 text-[11px] text-muted-foreground sm:block"
                  aria-label="Move to folder"
                >
                  {folders.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => onOpen(bookmark.url)}
                  className="rounded-full p-1.5 text-muted-foreground transition hover:bg-muted hover:text-foreground"
                  aria-label="Open bookmark"
                >
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onRemove(bookmark.id)}
                  className="rounded-full p-1.5 text-muted-foreground transition hover:bg-destructive/10 hover:text-destructive"
                  aria-label="Remove bookmark"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function FolderChip({ active, onClick, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "shrink-0 rounded-full border px-3 py-1 text-xs transition",
        active
          ? "border-primary/60 bg-primary/10 text-primary"
          : "border-border/70 bg-card/60 text-muted-foreground hover:text-foreground"
      )}
    >
      {children}
    </button>
  );
}