import { GridPending } from "../auth/SessionPending";
import { useEffect, useRef, useState } from "react";
import {
  getDocument,
  GlobalWorkerOptions,
  Util,
  VerbosityLevel,
  type PDFDocumentProxy,
} from "pdfjs-dist";
import worker from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import type { ProofFact } from "../../program-review/record";
import { Icon, IconButton, Select } from "../ui";
import { locateRow } from "./highlight";

GlobalWorkerOptions.workerSrc = worker;
type Region = {
  page: number;
  top: number;
  left: number;
  width: number;
  height: number;
};
type Reader = {
  onReady?: () => void;
  overlay?: (page: number) => React.ReactNode;
  showIntegrity?: boolean;
  region?: Region;
  load: () => Promise<ArrayBuffer>;
  fact: ProofFact;
  nameMatch?: string;
  issuer?: string;
};
export default function PdfReader({
  overlay,
  onReady,
  showIntegrity = true,
  load,
  fact,
  nameMatch,
  issuer,
  region,
}: Reader) {
  const request = useRef(load);
  const [pdf, ready] = useState<PDFDocumentProxy>();
  const [error, fail] = useState(false);
  const [zoom, setZoom] = useState(100);
  const [page, setPage] = useState(1);
  const [sizes, setSizes] = useState<number[]>([]);
  const viewport = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let cancel = false;
    let task: ReturnType<typeof getDocument> | undefined;
    async function open() {
      const bytes = await request.current();
      if (cancel) return;
      task = getDocument({
        data: new Uint8Array(bytes),
        useWorkerFetch: false,
        useWasm: false,
        disableFontFace: true,
        verbosity: VerbosityLevel.ERRORS,
        maxImageSize: 24_000_000,
      });
      const doc = await task.promise;
      if (cancel) return;
      if (!doc.numPages || doc.numPages > 40) throw Error();
      const ratios = await Promise.all(
        Array.from({ length: doc.numPages }, async (_, i) => {
          const v = (await doc.getPage(i + 1)).getViewport({ scale: 1 });
          if (
            !Number.isFinite(v.height / v.width) ||
            v.height / v.width > 6 ||
            v.height / v.width < 0.15
          )
            throw Error();
          return v.width / v.height;
        }),
      );
      if (!cancel) {
        setSizes(ratios);
        ready(doc);
      }
    }
    open().catch(() => {
      if (!cancel) fail(true);
    });
    return () => {
      cancel = true;
      void task?.destroy();
    };
  }, []);
  function jump(n: number) {
    const box = viewport.current;
    const target = box?.children[n - 1] as HTMLElement | undefined;
    if (!box || !target) return;
    const mark = target.querySelector("mark");
    const top = mark
      ? mark.getBoundingClientRect().top -
        box.getBoundingClientRect().top +
        box.scrollTop -
        box.clientHeight * 0.38
      : target.offsetTop - 10;
    box.scrollTo({ top, left: 0 });
    setPage(n);
  }
  useEffect(() => {
    if (pdf) {
      jump(fact.page ?? 1);
      onReady?.();
    }
  }, [pdf, fact.page, fact.search]);
  useEffect(() => {
    if (pdf) jump(page);
  }, [zoom]);
  if (error)
    return (
      <p className="pt-empty" role="alert">
        Preview unavailable. Refresh to check the latest upload.
      </p>
    );
  if (!pdf) return <GridPending label="Opening PDF" />;
  const badPage = fact.page && fact.page > pdf.numPages;
  return (
    <>
      <div className="pt-toolbar">
        <div className="pt-tools">
          <IconButton
            type="button"
            size="sm"
            icon="ChevronLeft"
            disabled={page <= 1}
            label="Previous page"
            onClick={() => jump(page - 1)}
          />
          <span>
            {page} / {pdf.numPages}
          </span>
          <IconButton
            type="button"
            size="sm"
            icon="chevron-right"
            disabled={page >= pdf.numPages}
            label="Next page"
            onClick={() => jump(page + 1)}
          />
        </div>
        {fact.page && !badPage && (
          <button
            type="button"
            className="pt-page-link"
            onClick={() => jump(fact.page!)}
          >
            Source p. {fact.page}
          </button>
        )}
        <Select
          ariaLabel="Zoom PDF"
          value={String(zoom)}
          options={[100, 125, 150, 200].map((n) => ({
            label: n === 100 ? "Fit" : n + "%",
            value: String(n),
          }))}
          onValueChange={(v) => setZoom(+v)}
        />
      </div>
      {badPage ? (
        <p role="alert">
          The cited page is unavailable. Check the original document.
        </p>
      ) : null}
      <div
        className="pt-pages"
        ref={viewport}
        role="region"
        tabIndex={0}
        aria-label="Scrollable PDF"
        onScroll={(e) => {
          const el = e.currentTarget;
          const i = Array.from(el.children).findIndex(
            (c) =>
              (c as HTMLElement).offsetTop + c.clientHeight >
              el.scrollTop + el.clientHeight * 0.35,
          );
          if (i !== -1) setPage(i + 1);
        }}
      >
        {sizes.map((ratio, i) => (
          <Page
            key={i}
            overlay={overlay?.(i + 1)}
            pdf={pdf}
            index={i + 1}
            zoom={zoom}
            ratio={ratio}
            region={i + 1 === region?.page ? region : undefined}
            search={i + 1 === fact.page ? fact.search : undefined}
            section={fact.section}
          />
        ))}
      </div>
      {showIntegrity && (
        <details className="pt-integrity">
          <summary>
            <Icon name="ShieldBulk" size={15} />
            File integrity checked · Issuer unverified
          </summary>
          <p>
            The PDF matches the bytes saved at upload. Only the issuer or a
            trusted verification service can confirm authenticity.
          </p>
          <p>
            {issuer ? "Institution read as " + issuer + ". " : ""}
            {nameMatch === "different"
              ? "Name differs from the profile. Check ownership."
              : !nameMatch || nameMatch === "unknown"
                ? "Name unavailable for matching."
                : "Name matches a profile spelling."}
          </p>
        </details>
      )}
    </>
  );
}
function Page({
  overlay,
  pdf,
  index,
  zoom,
  ratio,
  search,
  section,
  region,
}: {
  overlay?: React.ReactNode;
  region?: Region;
  pdf: PDFDocumentProxy;
  index: number;
  zoom: number;
  ratio: number;
  search?: string;
  section?: ProofFact["section"];
}) {
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const scrolled = useRef("");
  const [visible, setVisible] = useState(false);
  const [width, resize] = useState(0);
  const [mark, locate] = useState<number | null | undefined>();
  const [error, fail] = useState(false);
  useEffect(() => {
    const host = wrap.current!;
    const size = new ResizeObserver(() => resize(host.clientWidth));
    const observer = new IntersectionObserver(
      ([item]) => setVisible(item.isIntersecting),
      { root: host.parentElement, rootMargin: "360px" },
    );
    observer.observe(host);
    size.observe(host);
    return () => {
      observer.disconnect();
      size.disconnect();
    };
  }, []);
  useEffect(() => {
    const target = canvas.current!;
    let cancelled = false,
      stop: (() => void) | undefined;
    if (!visible || !width) {
      delete target.dataset.painted;
      target.width = target.height = 0;
      return;
    }
    fail(false);
    async function paint() {
      const page = await pdf.getPage(index);
      if (cancelled) return;
      const scale =
        Math.min(
          width * Math.min(2, Math.max(1.5, devicePixelRatio)),
          2200,
          Math.sqrt(5_000_000 * ratio),
        ) / page.getViewport({ scale: 1 }).width;
      const view = page.getViewport({ scale });
      target.width = Math.ceil(view.width);
      target.height = Math.ceil(view.height);
      const task = page.render({ canvas: target, viewport: view });
      stop = () => task.cancel();
      await task.promise;
      if (!cancelled) target.dataset.painted = "true";
    }
    paint().catch(() => {
      if (!cancelled) fail(true);
    });
    return () => {
      cancelled = true;
      stop?.();
    };
  }, [visible, width, pdf, index]);
  useEffect(() => {
    locate(undefined);
    if (!search) scrolled.current = "";
    if (!search || !visible) return;
    let cancel = false;
    async function find() {
      const page = await pdf.getPage(index);
      const view = page.getViewport({ scale: 1 });
      if (view.rotation !== 0) throw Error();
      const text = await page.getTextContent();
      const line = locateRow(
        text.items.flatMap((i) => ("str" in i ? [i] : [])),
        search!,
        section,
      );
      if (cancel) return;
      if (!line && !region) {
        locate(null);
        return;
      }
      const position = line
        ? (Util.transform(view.transform, line.transform)[5] -
            line.height * 0.35) /
          view.height
        : region!.top + region!.height / 2;
      if (position < 0 || position > 1) {
        locate(null);
        return;
      }
      locate(line ? position : null);
      const el = wrap.current,
        box = el?.parentElement;
      if (el && box && scrolled.current !== search) {
        box.scrollTop =
          el.offsetTop + position * el.clientHeight - box.clientHeight * 0.38;
        scrolled.current = search!;
      }
    }
    find().catch(() => {
      if (!cancel) locate(null);
    });
    return () => {
      cancel = true;
    };
  }, [visible, pdf, index, search, section, region]);
  return (
    <div
      className="pt-sheet"
      ref={wrap}
      style={{ width: zoom + "%", aspectRatio: ratio }}
    >
      {overlay}
      <canvas ref={canvas} aria-label={"PDF page " + index} />
      {typeof mark === "number" && (
        <mark
          aria-label="Matching text row"
          style={{ top: mark * 100 + "%" }}
        />
      )}
      {mark === null && region && !error && (
        <mark
          aria-label="Matching document block"
          style={{
            left: region.left * 100 + "%",
            top: region.top * 100 + "%",
            width: region.width * 100 + "%",
            height: region.height * 100 + "%",
            transform: "none",
          }}
        />
      )}
      {(error || (mark === null && !region)) && (
        <span className="pt-paper-note">
          {error
            ? "Page could not be rendered"
            : "Page reference only · No unique text match"}
        </span>
      )}
    </div>
  );
}
