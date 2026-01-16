import React, { useState } from "react";

export default function App() {
  const [htmlPath, setHtmlPath] = useState<string | null>(null);

  return (
    <main>
      <h1>AIPPT</h1>
      <p>HTML to PPTX converter</p>
      <div>
        <label htmlFor="htmlPath">HTML file</label>
        <input
          id="htmlPath"
          type="text"
          placeholder="/path/to/deck.html"
          value={htmlPath ?? ""}
          onChange={(event) =>
            setHtmlPath(event.target.value ? event.target.value : null)
          }
        />
      </div>
      <button type="button" disabled={!htmlPath}>
        Export
      </button>
    </main>
  );
}
