import React from "react";
import { render, screen } from "@testing-library/react";
import { describe, expect, test } from "vitest";
import App from "./App";

describe("App", () => {
  test("export disabled until file selected", () => {
    render(<App />);
    const button = screen.getByRole("button", { name: /export/i });
    expect(button).toBeDisabled();
  });
});
