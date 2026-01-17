import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, test, vi } from "vitest";
import App from "./App";
import { open } from "@tauri-apps/api/dialog";
import { invoke } from "@tauri-apps/api/tauri";
import { open as shellOpen } from "@tauri-apps/api/shell";

vi.mock("@tauri-apps/api/dialog", () => ({
  open: vi.fn()
}));

vi.mock("@tauri-apps/api/tauri", () => ({
  invoke: vi.fn()
}));

vi.mock("@tauri-apps/api/shell", () => ({
  open: vi.fn()
}));

const openMock = open as unknown as ReturnType<typeof vi.fn>;
const invokeMock = invoke as unknown as ReturnType<typeof vi.fn>;
const shellOpenMock = shellOpen as unknown as ReturnType<typeof vi.fn>;

describe("App", () => {
  beforeEach(() => {
    openMock.mockReset();
    invokeMock.mockReset();
    shellOpenMock.mockReset();
    localStorage.clear();
  });

  test("export disabled until file selected", () => {
    render(<App />);
    const button = screen.getByRole("button", { name: /export/i });
    expect(button).toBeDisabled();
  });

  test("selecting a file enables export", async () => {
    openMock.mockResolvedValue("/tmp/deck.html");
    render(<App />);

    const chooseButton = screen.getByRole("button", { name: /choose file/i });
    fireEvent.click(chooseButton);

    expect(await screen.findByText(/deck\.html/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /export/i })).toBeEnabled();
  });

  test("export shows running and success states", async () => {
    openMock.mockResolvedValue("/tmp/deck.html");
    invokeMock.mockResolvedValue("/tmp/out.pptx");

    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: /choose file/i }));
    await screen.findByText(/deck\.html/);

    fireEvent.click(screen.getByRole("button", { name: /export/i }));

    await waitFor(() => {
      expect(screen.getAllByText(/exporting/i).length).toBeGreaterThan(0);
    });

    await waitFor(() => {
      expect(screen.getAllByText(/export complete/i).length).toBeGreaterThan(
        0
      );
    });
  });

  test("export shows loading label while running", async () => {
    openMock.mockResolvedValue("/tmp/deck.html");
    invokeMock.mockImplementation(
      () => new Promise((resolve) => setTimeout(() => resolve("/tmp/out.pptx"), 50))
    );

    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: /choose file/i }));
    await screen.findByText(/deck\.html/);

    fireEvent.click(screen.getByRole("button", { name: /export/i }));

    expect(
      await screen.findByRole("button", { name: /exporting/i })
    ).toBeDisabled();
  });

  test("export success shows open actions and triggers shell open", async () => {
    openMock.mockResolvedValue("/tmp/deck.html");
    invokeMock.mockResolvedValue("/tmp/out.pptx");
    render(<App />);

    fireEvent.click(screen.getByRole("button", { name: /choose file/i }));
    await screen.findByText(/deck\.html/);

    fireEvent.click(screen.getByRole("button", { name: /export/i }));

    const openFileButton = await screen.findByRole("button", {
      name: /open pptx/i
    });
    const openFolderButton = screen.getByRole("button", {
      name: /open folder/i
    });

    fireEvent.click(openFileButton);
    expect(shellOpenMock).toHaveBeenCalledWith("/tmp/out.pptx");

    fireEvent.click(openFolderButton);
    expect(shellOpenMock).toHaveBeenCalledWith("/tmp");
  });

  test("export shows error state on failure", async () => {
    openMock.mockResolvedValue("/tmp/deck.html");
    invokeMock.mockRejectedValue(new Error("boom"));

    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: /choose file/i }));
    await screen.findByText(/deck\.html/);

    fireEvent.click(screen.getByRole("button", { name: /export/i }));

    await waitFor(() => {
      expect(screen.getByText(/boom/i)).toBeInTheDocument();
    });
  });

  test("editable mode sends prompt on export", async () => {
    openMock.mockResolvedValue("/tmp/deck.html");
    invokeMock.mockResolvedValue("/tmp/out-editable.pptx");
    localStorage.setItem("editablePromptTemplate", "custom prompt");
    render(<App />);

    fireEvent.click(screen.getByRole("button", { name: /settings/i }));
    fireEvent.click(screen.getByRole("button", { name: /back/i }));

    fireEvent.click(screen.getByRole("button", { name: /choose file/i }));
    await screen.findByText(/deck\.html/);

    fireEvent.click(screen.getByRole("radio", { name: /editable/i }));
    fireEvent.click(screen.getByRole("button", { name: /export/i }));

    await waitFor(() => {
      expect(invokeMock).toHaveBeenCalledWith("export_pptx", {
        htmlPath: "/tmp/deck.html",
        selector: ".slide",
        mode: "editable",
        outputPath: null,
        promptTemplate: "custom prompt"
      });
    });
  });

  test("settings loads template from storage and allows reset", () => {
    localStorage.setItem("editablePromptTemplate", "saved template");
    localStorage.setItem(
      "editablePromptTemplateUpdatedAt",
      "2026-01-17T10:00:00.000Z"
    );
    render(<App />);

    fireEvent.click(screen.getByRole("button", { name: /settings/i }));

    const storedDate = new Date("2026-01-17T10:00:00.000Z");
    const expectedValue = `${storedDate.getFullYear()}-${String(
      storedDate.getMonth() + 1
    ).padStart(2, "0")}-${String(storedDate.getDate()).padStart(
      2,
      "0"
    )} ${String(storedDate.getHours()).padStart(2, "0")}:${String(
      storedDate.getMinutes()
    ).padStart(2, "0")}`;
    expect(screen.getByText(expectedValue)).toBeInTheDocument();

    const textarea = screen.getByRole("textbox", {
      name: /editable prompt template/i
    });
    expect(textarea).toHaveValue("saved template");

    fireEvent.change(textarea, { target: { value: "changed template" } });
    expect(localStorage.getItem("editablePromptTemplate")).toBe(
      "changed template"
    );
    expect(localStorage.getItem("editablePromptTemplateUpdatedAt")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: /reset to default/i }));
    expect((textarea as HTMLTextAreaElement).value).toContain(
      "You are an expert academic presenter"
    );
    expect(localStorage.getItem("editablePromptTemplateUpdatedAt")).toBeTruthy();
  });
});
