import { describe, expect, it } from "vitest";

import {
  agreePercent,
  applyReaction,
  feedOrder,
  isFeedSort,
  nextReaction,
  rowToFeedItem,
  type FeedRow,
} from "@/lib/feed";

const row: FeedRow = {
  id: "t1",
  user_id: "u1",
  anime_id: "mal-1",
  anime_title: "Cowboy Bebop",
  anime_image: "https://cdn/1.jpg",
  anime_genre: "Ação",
  anime_year: 1998,
  rating: 9,
  tag: "Obra-Prima",
  comment: "Jazz",
  created_at: "2026-10-30T22:00:00Z",
  username: "Spike",
  avatar_url: null,
  agree_count: 4,
  disagree_count: 1,
};

describe("Feed sorting", () => {
  it("'Mais Recentes' orders by publication date", () => {
    expect(feedOrder("recentes")).toEqual(["created_at"]);
  });
  it("'Mais contestadas' orders by most 'Discordo' votes first", () => {
    expect(feedOrder("polemicos")[0]).toBe("disagree_count");
  });
  it("'Mais Aclamados' orders by most 'Concordo' votes first", () => {
    expect(feedOrder("aclamados")[0]).toBe("agree_count");
  });
  it("only accepts the three sort options", () => {
    expect(isFeedSort("polemicos")).toBe(true);
    expect(isFeedSort("antigos")).toBe(false);
  });
});

describe("Reactions", () => {
  it("clicking the same reaction again removes it", () => {
    expect(nextReaction("agree", "agree")).toBeNull();
  });
  it("switching from Concordo to Discordo moves the vote", () => {
    expect(nextReaction("agree", "disagree")).toBe("disagree");
    expect(applyReaction({ agree: 4, disagree: 1 }, "agree", "disagree")).toEqual({
      agree: 3,
      disagree: 2,
    });
  });
  it("a first vote adds one, removing it subtracts one", () => {
    expect(applyReaction({ agree: 0, disagree: 0 }, null, "agree")).toEqual({
      agree: 1,
      disagree: 0,
    });
    expect(applyReaction({ agree: 1, disagree: 0 }, "agree", null)).toEqual({
      agree: 0,
      disagree: 0,
    });
  });
  it("agreement share is null with no votes", () => {
    expect(agreePercent({ agree: 0, disagree: 0 })).toBeNull();
    expect(agreePercent({ agree: 3, disagree: 1 })).toBe(75);
  });
});

describe("Feed rows", () => {
  it("maps author, anime, rating, tag, comment, date and counts", () => {
    const item = rowToFeedItem(row)!;
    expect(item.username).toBe("Spike");
    expect(item.anime.title).toBe("Cowboy Bebop");
    expect(item.rating).toBe(9);
    expect(item.tag).toBe("Obra-Prima");
    expect(item.createdAt).toBe(Date.parse("2026-10-30T22:00:00Z"));
    expect(item.counts).toEqual({ agree: 4, disagree: 1 });
  });
  it("drops rows with an invalid rating or tag", () => {
    expect(rowToFeedItem({ ...row, rating: 11 })).toBeNull();
    expect(rowToFeedItem({ ...row, tag: "Mid" })).toBeNull();
  });
  it("names authors without a username", () => {
    expect(rowToFeedItem({ ...row, username: null })!.username).toBe("Otaku misterioso");
  });
});
