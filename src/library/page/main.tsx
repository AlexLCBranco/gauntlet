import { lazy, StrictMode, Suspense, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";

import { openFile } from "./nav";
import { SavedList } from "./SavedList";
import "./library.css";

// GT-32 step 2: the "Saved boards" page, its own address (/library/): every
// page the library holds (step 1, ../library.ts), newest first, with a
// search; "/library/?open=<file>" opens one, look-only and alive. tldraw and
// the widgets load only when a board is opened.
const SavedBoard = lazy(() => import("./SavedBoard"));

function LibraryPage() {
  const [file, setFile] = useState(openFile);
  useEffect(() => {
    const on = () => setFile(openFile());
    window.addEventListener("popstate", on);
    return () => window.removeEventListener("popstate", on);
  }, []);
  useEffect(() => {
    if (!file) document.title = "Saved boards — Gauntlet";
  }, [file]);
  return file ? (
    <Suspense fallback={<p className="lib-wait">Opening the board…</p>}>
      <SavedBoard key={file} file={file} />
    </Suspense>
  ) : (
    <SavedList />
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <LibraryPage />
  </StrictMode>,
);
