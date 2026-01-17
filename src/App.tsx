import React, { useMemo, useState } from "react";
import { flushSync } from "react-dom";
import "./App.css";
import { open as dialogOpen } from "@tauri-apps/api/dialog";
import { invoke } from "@tauri-apps/api/tauri";
import { open as shellOpen } from "@tauri-apps/api/shell";

type ExportState = "idle" | "running" | "success" | "error";
type AppView = "export" | "settings";
type ExportMode = "image" | "editable";

const EDITABLE_PROMPT_STORAGE_KEY = "editablePromptTemplate";
const EDITABLE_PROMPT_UPDATED_AT_KEY = "editablePromptTemplateUpdatedAt";

const DEFAULT_EDITABLE_PROMPT = `You are an expert academic presenter and instructional designer specializing in Organizational Behavior.
I will upload a PDF of an academic research article. Using ONLY the content of that PDF, design a complete slide deck outline and generate the corresponding HTML code.

CONTEXT
- Topic/field: ORGANIZATIONAL BEHAVIOR
- Target audience: ACADEMIC COLLEAGUES and PHD STUDENTS at Beihang University (including faculty from Leadership, Strategy, Marketing, Management Science, Finance, etc.). The content must appeal to a broad academic audience, highlighting the study's significance across disciplines.
- Presentation length: 60 minutes

CRITICAL VISUAL CONSTRAINTS (READ CAREFULLY)
1. NO SCROLLING ALLOWED: Every slide must fit perfectly within a 1280px x 720px fixed container.
2. SPLIT CONTENT: Do NOT cram complex sections (like Methods or Results) into one slide. If a section is dense, split into multiple slides (e.g., "Method: Study 1", "Method: Study 2").
3. DENSITY LIMIT: Maximum 6 bullet points per slide. Maximum 2 lines of text per bullet point.
4. FONT SIZE: Use large, readable fonts (Title: ~48px, Body: ~28px) suitable for projection.

EDITABLE PPT CONSTRAINTS (FOR DOM-TO-PPTX MAPPING)
1. Each slide must use semantic, flat structure (no deep nesting):
   <div class="slide" data-slide-type="...">
     <h1 class="title">...</h1>
     <h2 class="subtitle">...</h2> (optional)
     <div class="content">
       <p class="lead">...</p> (optional)
       <ul class="bullets">...</ul> (optional)
       <div class="figure">
         <img .../> (optional)
       </div>
       <div class="caption">...</div> (optional)
     </div>
   </div>
2. Text MUST be real text nodes (no SVG text, no canvas, no images of text).
3. Images MUST be <img> tags with explicit width/height. No CSS background-image.
4. Allowed CSS only: font, color, background-color (solid), border, margin, padding, flex layout.
5. Forbidden CSS/elements: gradients, shadows, filters, transforms, absolute positioning, SVG, canvas.
6. Use only these classes: slide, title, subtitle, content, lead, bullets, figure, caption, notes.

STRUCTURE
Organize the slides as follows. Create as many slides as necessary to maintain constraints.
1. Title Slide
   - Full paper title, Authors, Year, Journal.
   - One-sentence "Hook" or overview.
2. Background & Problem
   - Practical/Theoretical problem.
   - Research gap (split into 2 slides if complex).
3. Theory & Conceptual Framework
   - Theoretical perspectives.
   - Key constructs & Model (describe simply; if a visual model exists, suggest a placeholder).
4. Research Questions / Hypotheses
   - Split if many hypotheses (e.g., "Hypotheses: Direct Effects", "Hypotheses: Moderation").
5. Method (CRITICAL: SPLIT BY STUDY)
   - For each study include: Sample/Context, Key Measures, Analytic Strategy.
6. Results (CRITICAL: SPLIT BY FINDING)
   - Separate slides for main effects vs interaction effects if needed.
   - Use simple language; no raw statistics tables.
7. Discussion & Contributions
   - Theoretical contributions (3-5 bullets).
8. Practical Implications
   - Actionable takeaways for Managers/Organizations.
9. Limitations & Future Research
   - 2-4 limitations & directions.
10. Take-Home Message
   - 3-4 concise summary points.
   - One "Big Picture" closing sentence.

OUTPUT FORMAT
Output ONLY valid HTML code. Do not include markdown explanations outside the code block.

HTML/CSS Specifications:
- Wrap the entire output in a main container.
- Each slide must be a <div class="slide">.
- CSS for .slide:
  width: 1280px;
  height: 720px;
  padding: 60px;
  background-color: white;
  border: 1px solid #ddd;
  margin-bottom: 20px;
  overflow: hidden;
  display: flex; flex-direction: column; justify-content: flex-start;
  font-family: 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
  color: #333;

- Typography:
  h1 (Slide Title): font-size 42px, color #0056b3, margin-bottom 30px.
  h2 (Subtitle): font-size 32px, color #003f80, margin-bottom 20px.
  .lead: font-size 28px, margin-bottom 20px.
  ul: margin-left 40px.
  li: font-size 28px, line-height 1.5, margin-bottom 15px.

- Speaker Notes: include speaker notes below each slide using <div class="notes" data-notes="true">. Notes must be OUTSIDE the slide.

SELF-CHECK (DO NOT OUTPUT THIS SECTION)
Before final HTML output, verify:
- Every slide is exactly 1280x720 and contains no overflow.
- Only allowed classes are used.
- No forbidden CSS/elements appear (no svg/canvas/absolute/gradient/shadow/filter/transform).
- All images are <img> with width/height attributes.
- All text is real text nodes.
If any rule is violated, fix it before output.`;

function loadEditablePrompt(): string {
  const stored = localStorage.getItem(EDITABLE_PROMPT_STORAGE_KEY);
  return stored ?? DEFAULT_EDITABLE_PROMPT;
}

function loadEditablePromptUpdatedAt(): Date | null {
  const stored = localStorage.getItem(EDITABLE_PROMPT_UPDATED_AT_KEY);
  if (!stored) return null;
  const date = new Date(stored);
  return Number.isNaN(date.getTime()) ? null : date;
}

function formatTimestamp(value: Date | null): string {
  if (!value) return "--";
  const year = value.getFullYear();
  const month = String(value.getMonth() + 1).padStart(2, "0");
  const day = String(value.getDate()).padStart(2, "0");
  const hours = String(value.getHours()).padStart(2, "0");
  const minutes = String(value.getMinutes()).padStart(2, "0");
  return `${year}-${month}-${day} ${hours}:${minutes}`;
}

function formatError(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }
  if (typeof error === "string") {
    return error;
  }
  try {
    return JSON.stringify(error);
  } catch {
    return "Unknown error";
  }
}

function getFileName(path: string): string {
  const parts = path.split(/[/\\]/);
  return parts[parts.length - 1] || path;
}

function getFolderPath(path: string): string | null {
  const slashIndex = Math.max(path.lastIndexOf("/"), path.lastIndexOf("\\"));
  if (slashIndex <= 0) return null;
  return path.slice(0, slashIndex);
}

function formatDuration(ms: number | null): string {
  if (ms === null) return "--";
  if (ms < 1000) return `${Math.max(1, Math.round(ms))}ms`;
  const seconds = Math.round((ms / 1000) * 10) / 10;
  return `${seconds}s`;
}

export default function App() {
  const [activeView, setActiveView] = useState<AppView>("export");
  const [htmlPath, setHtmlPath] = useState<string | null>(null);
  const [exportState, setExportState] = useState<ExportState>("idle");
  const [exportMode, setExportMode] = useState<ExportMode>("image");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [outputPath, setOutputPath] = useState<string | null>(null);
  const [exportDurationMs, setExportDurationMs] = useState<number | null>(null);
  const [editablePrompt, setEditablePrompt] = useState<string>(() =>
    loadEditablePrompt()
  );
  const [editablePromptUpdatedAt, setEditablePromptUpdatedAt] =
    useState<Date | null>(() => loadEditablePromptUpdatedAt());

  const fileName = useMemo(() => {
    if (!htmlPath) return null;
    return getFileName(htmlPath);
  }, [htmlPath]);

  const isRunning = exportState === "running";
  const canExport = Boolean(htmlPath) && !isRunning;
  const outputFileName = outputPath ? getFileName(outputPath) : null;
  const outputFolderPath = outputPath ? getFolderPath(outputPath) : null;

  const statusText = useMemo(() => {
    if (exportState === "running") return "Exporting...";
    if (exportState === "success") return "Export complete";
    if (exportState === "error") return "Export failed";
    return htmlPath ? "Ready to export" : "Waiting for input";
  }, [exportState, htmlPath]);
  const footerText = activeView === "settings" ? "Settings" : statusText;

  const handleChooseFile = async () => {
    if (isRunning) return;
    setErrorMessage(null);
    setExportState("idle");
    setOutputPath(null);
    setExportDurationMs(null);
    const selection = await dialogOpen({
      multiple: false,
      filters: [{ name: "HTML", extensions: ["html", "htm"] }]
    });
    if (typeof selection === "string" && selection.length > 0) {
      setHtmlPath(selection);
    }
  };

  const handleExport = async () => {
    if (!htmlPath || isRunning) return;
    flushSync(() => {
      setExportState("running");
      setErrorMessage(null);
      setOutputPath(null);
      setExportDurationMs(null);
    });
    await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
    const startedAt = Date.now();
    try {
      const payload: Record<string, unknown> = {
        htmlPath,
        selector: ".slide",
        mode: exportMode,
        outputPath: null
      };
      if (exportMode === "editable") {
        payload.promptTemplate = editablePrompt;
      }
      const output = await invoke<string>("export_pptx", {
        ...payload
      });
      setOutputPath(output);
      setExportDurationMs(Date.now() - startedAt);
      setExportState("success");
    } catch (error) {
      setErrorMessage(formatError(error));
      setExportState("error");
    }
  };

  const handleOpenOutputFile = async () => {
    if (!outputPath) return;
    await shellOpen(outputPath);
  };

  const handleOpenOutputFolder = async () => {
    if (!outputFolderPath) return;
    await shellOpen(outputFolderPath);
  };

  const handleToggleSettings = () => {
    setActiveView((prev) => (prev === "settings" ? "export" : "settings"));
  };

  const handlePromptChange = (
    event: React.ChangeEvent<HTMLTextAreaElement>
  ) => {
    const value = event.target.value;
    setEditablePrompt(value);
    localStorage.setItem(EDITABLE_PROMPT_STORAGE_KEY, value);
    const now = new Date();
    setEditablePromptUpdatedAt(now);
    localStorage.setItem(EDITABLE_PROMPT_UPDATED_AT_KEY, now.toISOString());
  };

  const handlePromptReset = () => {
    setEditablePrompt(DEFAULT_EDITABLE_PROMPT);
    localStorage.setItem(EDITABLE_PROMPT_STORAGE_KEY, DEFAULT_EDITABLE_PROMPT);
    const now = new Date();
    setEditablePromptUpdatedAt(now);
    localStorage.setItem(EDITABLE_PROMPT_UPDATED_AT_KEY, now.toISOString());
  };

  return (
    <main className="app">
      <header className="app-header">
        <div>
          <h1 className="app-title">AIPPT</h1>
          <p className="app-subtitle">HTML to PPTX converter</p>
        </div>
        <div className="app-actions">
          <button
            className="secondary-button"
            type="button"
            onClick={handleToggleSettings}
          >
            {activeView === "settings" ? "Back" : "Settings"}
          </button>
          <span className="app-badge">Tool</span>
        </div>
      </header>
      {activeView === "settings" ? (
        <section className="panel">
          <div className="panel-section">
            <label className="field-label" htmlFor="editable-prompt">
              Editable prompt template
            </label>
            <textarea
              id="editable-prompt"
              className="field-textarea"
              value={editablePrompt}
              onChange={handlePromptChange}
              rows={18}
            />
            <p className="field-hint">
              This template is used when generating editable HTML decks.
            </p>
            <div className="field-meta">
              <span className="field-meta-label">Last updated</span>
              <span className="field-meta-value">
                {formatTimestamp(editablePromptUpdatedAt)}
              </span>
            </div>
          </div>
          <div className="panel-section settings-actions">
            <button
              className="secondary-button"
              type="button"
              onClick={handlePromptReset}
            >
              Reset to default
            </button>
          </div>
        </section>
      ) : (
        <section className="panel">
          <div className="panel-section">
            <label className="field-label">HTML file</label>
            <div className="field-row">
              <button
                className="secondary-button"
                type="button"
                onClick={handleChooseFile}
                disabled={isRunning}
              >
                Choose file
              </button>
              <div className="file-pill">
                {fileName ?? "No file selected"}
              </div>
            </div>
            <p className="field-hint">Select a local HTML deck file.</p>
          </div>
          <div className="panel-section">
            <span className="field-label">Export mode</span>
            <div className="mode-row">
              <label className="mode-option">
                <input
                  type="radio"
                  name="export-mode"
                  value="image"
                  checked={exportMode === "image"}
                  onChange={() => setExportMode("image")}
                  disabled={isRunning}
                />
                <span>Image</span>
              </label>
              <label className="mode-option">
                <input
                  type="radio"
                  name="export-mode"
                  value="editable"
                  checked={exportMode === "editable"}
                  onChange={() => setExportMode("editable")}
                  disabled={isRunning}
                />
                <span>Editable</span>
              </label>
            </div>
            <p className="field-hint">
              Editable uses the saved prompt template and exports text and images.
            </p>
          </div>
          <div className="panel-section panel-actions">
            <div className="action-meta">
              <span className="status-dot" aria-hidden="true" />
              <span className="status-text">{statusText}</span>
            </div>
            {isRunning ? (
              <span className="processing-hint">
                Processing... this usually takes a few seconds.
              </span>
            ) : null}
            <button
              className="primary-button"
              type="button"
              onClick={handleExport}
              disabled={!canExport}
            >
              {isRunning ? (
                <span className="button-content">
                  <span className="spinner" aria-hidden="true" />
                  Exporting...
                </span>
              ) : (
                "Export"
              )}
            </button>
          </div>
          {exportState === "success" && outputPath ? (
            <div className="result-card">
              <div className="result-header">
                <h2 className="result-title">Export complete</h2>
                <p className="result-subtitle">
                  Your PPTX is ready. Open it now or locate it in the folder.
                </p>
              </div>
              <div className="result-summary">
                <div className="result-item">
                  <span className="result-label">File</span>
                  <span className="result-value">{outputFileName}</span>
                </div>
                <div className="result-item">
                  <span className="result-label">Duration</span>
                  <span className="result-value">
                    {formatDuration(exportDurationMs)}
                  </span>
                </div>
              </div>
              <div className="result-actions">
                <button
                  className="primary-button"
                  type="button"
                  onClick={handleOpenOutputFile}
                >
                  Open PPTX
                </button>
                <button
                  className="secondary-button"
                  type="button"
                  onClick={handleOpenOutputFolder}
                  disabled={!outputFolderPath}
                >
                  Open folder
                </button>
              </div>
            </div>
          ) : null}
          {errorMessage ? (
            <div className="status-message status-error">{errorMessage}</div>
          ) : null}
        </section>
      )}
      <footer className="app-footer">{footerText}</footer>
    </main>
  );
}
