
import { describe, it, expect } from "vitest";
import {
  render,
  screen,
  fireEvent,
} from "@testing-library/react";

import LinksPage from "@/src/app/(app)/links/page";
import articles from "@/lib/articles.json";

describe("Feature 8 - Knowledge Vault", () => {
  it("displays the reference articles page", () => {
    render(<LinksPage />);

    expect(
      screen.getByRole("heading", {
        name: "Reference articles",
      })
    ).toBeTruthy();

    expect(
      screen.getByRole("searchbox")
    ).toBeTruthy();
  });

  it("displays all articles in the knowledge vault", () => {
    render(<LinksPage />);

    const links = screen.getAllByRole("link");

    expect(links).toHaveLength(articles.length);
  });

  it("displays the correct total article count", () => {
    render(<LinksPage />);

    expect(
      screen.getByRole("status").textContent
    ).toBe(`${articles.length} articles`);
  });

  it("displays the correct article titles and URLs", () => {
    render(<LinksPage />);

    const links = screen.getAllByRole("link");

    articles.forEach((article, index) => {
      expect(links[index].textContent).toBe(
        article.title
      );

      expect(
        links[index].getAttribute("href")
      ).toBe(article.url);
    });
  });

  it("opens article links safely in a new tab", () => {
    render(<LinksPage />);

    const links = screen.getAllByRole("link");

    links.forEach((link) => {
      expect(
        link.getAttribute("target")
      ).toBe("_blank");

      const rel = link.getAttribute("rel");

      expect(rel).toContain("noopener");
      expect(rel).toContain("noreferrer");
    });
  });

  it("filters articles using a search query", () => {
    render(<LinksPage />);

    const query = "metformin";

    const expectedArticles = articles.filter(
      (article) =>
        article.title.toLowerCase().includes(query)
    );

    expect(expectedArticles.length).toBeGreaterThan(0);

    fireEvent.change(
      screen.getByRole("searchbox"),
      {
        target: { value: query },
      }
    );

    const links = screen.getAllByRole("link");

    expect(links).toHaveLength(
      expectedArticles.length
    );

    expectedArticles.forEach((article, index) => {
      expect(links[index].textContent).toBe(
        article.title
      );
    });
  });

  it("performs case-insensitive searches", () => {
    render(<LinksPage />);

    const search = screen.getByRole("searchbox");

    fireEvent.change(search, {
      target: { value: "metformin" },
    });

    const lowercaseResults = screen
      .getAllByRole("link")
      .map((link) => link.textContent);

    fireEvent.change(search, {
      target: { value: "METFORMIN" },
    });

    const uppercaseResults = screen
      .getAllByRole("link")
      .map((link) => link.textContent);

    expect(uppercaseResults).toEqual(
      lowercaseResults
    );
  });

  it("ignores leading and trailing search whitespace", () => {
    render(<LinksPage />);

    const search = screen.getByRole("searchbox");

    fireEvent.change(search, {
      target: { value: "metformin" },
    });

    const originalResults = screen
      .getAllByRole("link")
      .map((link) => link.textContent);

    fireEvent.change(search, {
      target: { value: "  metformin  " },
    });

    const trimmedResults = screen
      .getAllByRole("link")
      .map((link) => link.textContent);

    expect(trimmedResults).toEqual(
      originalResults
    );
  });

  it("displays the number of matching articles", () => {
    render(<LinksPage />);

    const query = "metformin";

    const matchingCount = articles.filter(
      (article) =>
        article.title.toLowerCase().includes(query)
    ).length;

    fireEvent.change(
      screen.getByRole("searchbox"),
      {
        target: { value: query },
      }
    );

    expect(
      screen.getByRole("status").textContent
    ).toBe(
      `${matchingCount} of ${articles.length} articles`
    );
  });

  it("handles searches with no matching articles", () => {
    render(<LinksPage />);

    fireEvent.change(
      screen.getByRole("searchbox"),
      {
        target: {
          value: "nonexistentarticle123456",
        },
      }
    );

    expect(
      screen.queryAllByRole("link")
    ).toHaveLength(0);

    expect(
      screen.getByText(
        "No articles match your search."
      )
    ).toBeTruthy();

    expect(
      screen.getByRole("status").textContent
    ).toBe(`0 of ${articles.length} articles`);
  });

  it("restores all articles when the search is cleared", () => {
    render(<LinksPage />);

    const search = screen.getByRole("searchbox");

    fireEvent.change(search, {
      target: {
        value: "nonexistentarticle123456",
      },
    });

    expect(
      screen.queryAllByRole("link")
    ).toHaveLength(0);

    fireEvent.change(search, {
      target: { value: "" },
    });

    expect(
      screen.getAllByRole("link")
    ).toHaveLength(articles.length);

    expect(
      screen.getByRole("status").textContent
    ).toBe(`${articles.length} articles`);
  });
});
