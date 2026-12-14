import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import App from "./App";

test("shows the chord length for a 20 cm pentagon", () => {
  render(<App />);
  expect(
    screen.getByRole("heading", { name: /angle calculator/i })
  ).toBeInTheDocument();
  expect(screen.getByRole("status")).toHaveTextContent(/11\.76\s*cm/);
  expect(screen.getByRole("status")).toHaveTextContent(/Angle\s*72°/);
});

test("updates the chord when a hexagon is selected", async () => {
  render(<App />);
  await userEvent.click(screen.getByRole("button", { name: "Hexagon" }));
  expect(screen.getByRole("status")).toHaveTextContent(/10\.00\s*cm/);
  expect(screen.getByRole("status")).toHaveTextContent(/Angle\s*60°/);
});

test("renders footer credit and Buy me a coffee link", () => {
  render(<App />);
  const creditLink = screen.getByRole("link", { name: "@rain__pottery" });
  expect(creditLink).toHaveAttribute(
    "href",
    "https://www.instagram.com/rain__pottery/"
  );

  const bmcLink = screen.getByRole("link", { name: /buy me a coffee/i });
  expect(bmcLink).toHaveAttribute(
    "href",
    "https://www.buymeacoffee.com/richardhsueh"
  );
});
