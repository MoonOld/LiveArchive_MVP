import { test, expect } from "@playwright/test";
test("文字歌单保留感想，清空后恢复上传", async ({ page }) => {
  const session = {
    id: "s",
    event_id: "e",
    event_date: "2026-01-01",
    notes: "原感想",
    setlist_text:
      "【歌单待补】缺安可\n\n01. Song\n\n来源（部分记录）\nhttps://example.org/",
  };
  const board = {
    board: { revision: 1 },
    events: [{ id: "e", title: "Live" }],
    sessions: [session],
    tiers: [],
    entries: [{ id: "a", ids: ["s"] }],
    media: [],
    suggestions: [],
  };
  await page.route("**/api/v1/**", async (route) => {
    const req = route.request();
    if (req.url().endsWith("/notes")) {
      const { notes, setlist_text } = req.postDataJSON();
      Object.assign(session, { notes, setlist_text });
      return route.fulfill({ json: { ok: true } });
    }
    return route.fulfill({ json: board });
  });
  await page.goto("/lives/e");
  await expect(page.locator(".setlist pre")).toHaveText("01. Song");
  await expect(page.locator(".setlist a")).toHaveAttribute(
    "href",
    "https://example.org/",
  );
  await expect(page.locator("input[type=file]")).toHaveCount(0);
  await page.locator("[name=notes]").fill("新感想");
  await page.getByText("保存感想", { exact: true }).click();
  await expect.poll(() => session.notes).toBe("新感想");
  await page.getByText("编辑歌单", { exact: true }).click();
  const editor = page.locator("dialog textarea");
  await expect(editor).toHaveValue(/缺安可/);
  await editor.fill("");
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByText("保存歌单", { exact: true }).click();
  await expect(page.getByText(/粘贴歌单图片/)).toBeVisible();
  expect(session.notes).toBe("新感想");
});
