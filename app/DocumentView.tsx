import { useRef, useState } from "react";
import type { ExtractedDocument } from "../lib/extract.ts";
import { splitByMarks } from "../lib/highlight.ts";
import { Icon } from "./icons.tsx";

export type Mark = { key: string; block: number; quote: string; status: "violation" | "to_verify" };

// The long sample is tests/long/proposal.docx with its three rules, copied to public/samples.
export const SAMPLES = [
  { file: "sample.docx", rules: "rules.txt", title: "1 page", detail: "A system description, 4 rules. About 12 seconds and $0.05." },
  { file: "proposal.docx", rules: "proposal-rules.txt", title: "10 pages", detail: "A commercial proposal, 3 rules. About 25 seconds and $0.15." },
];
export type Sample = (typeof SAMPLES)[number];

type Props = {
  document: (ExtractedDocument & { name: string }) | null;
  marks: Mark[];
  focused: string | null;
  error: string | null;
  locked: boolean;
  onFile: (file: File) => void;
  onHome: () => void;
  onSample: (sample: Sample) => void;
};

const SOURCE_LABELS = { header: "Header", body: null, footnote: "Footnote", endnote: "Endnote", comment: "Comment", footer: "Footer" };

export function DocumentView({ document, marks, focused, error, locked, onFile, onHome, onSample }: Props) {
  const [dragging, setDragging] = useState(false);
  const samples = useRef<HTMLDialogElement>(null);

  const picker = (label: string) => (
    <label className="file">
      {label}
      <input
        type="file"
        accept=".docx"
        disabled={locked}
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) onFile(file);
          event.target.value = ""; // lets the user open the same file again after editing it
        }}
      />
    </label>
  );

  return (
    <section
      className={`desk ${dragging ? "dragging" : ""}`}
      aria-label="Document"
      onDragOver={(event) => {
        event.preventDefault();
        setDragging(!locked);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(event) => {
        event.preventDefault();
        setDragging(false);
        const file = event.dataTransfer.files[0];
        if (file && !locked) onFile(file);
      }}
    >
      {error && <p className="error" role="alert">{error}</p>}
      {document ? (
        <>
          <div className="file-bar">
            <button className="ghost" disabled={locked} aria-label="Back to the home page" title="Back to the home page" onClick={onHome}>
              <Icon name="back" />
            </button>
            <h2><Icon name="document" /> {document.name}</h2>
            <p>
              {document.blocks.length} blocks
              {document.imageCount > 0 && `, ${document.imageCount} image(s) not analysed`}
            </p>
            {picker("Open another file")}
          </div>
          <ol className="sheet">
            {document.blocks.map((block) => (
              <li key={block.id} className={block.kind}>
                <span className="number">{block.id}</span>
                <p>
                  {SOURCE_LABELS[block.source] && <span className="source">{SOURCE_LABELS[block.source]}</span>}
                  {splitByMarks(block.text, marks.filter((mark) => mark.block === block.id)).map((part, i) =>
                    part.marks.length === 0 ? part.text : (
                      <mark
                        key={i}
                        className={part.marks.some((mark) => mark.status === "violation") ? "violation" : "to_verify"}
                        data-marks={part.marks.map((mark) => mark.key).join(" ")}
                        aria-current={part.marks.some((mark) => mark.key === focused)}
                      >
                        {part.text}
                      </mark>
                    ),
                  )}
                </p>
              </li>
            ))}
          </ol>
        </>
      ) : (
        <div className="sheet empty">
          <Icon name="document" />
          <h2>Drop a Word document here</h2>
          <p>The file stays on your computer. Only its text is sent to Claude for the check, and this app does not store it.</p>
          {picker("Choose a file")}
          <button className="link" disabled={locked} onClick={() => samples.current!.showModal()}>
            Try a sample document
          </button>
        </div>
      )}
      <dialog ref={samples} className="samples" aria-labelledby="samples-title">
        <h2 id="samples-title">Choose a sample document</h2>
        <p>Each one comes with its own rules. They replace the rules in the list, unless you wrote some yourself.</p>
        <ul>
          {SAMPLES.map((sample) => (
            <li key={sample.file}>
              <button
                onClick={() => {
                  samples.current!.close();
                  onSample(sample);
                }}
              >
                <Icon name="document" />
                <b>{sample.title}</b>
                <span>{sample.detail}</span>
              </button>
            </li>
          ))}
        </ul>
        <button className="link" onClick={() => samples.current!.close()}>Cancel</button>
      </dialog>
    </section>
  );
}
