import { test, expect } from "@playwright/test";
test("个人评分独立于 Tier，支持加权、筛选和并列", async ({
  page,
  request,
  baseURL,
}) => {
  test.skip(
    process.env.SCORE_E2E !== "1" || baseURL !== "http://127.0.0.1:8279",
    "仅限独立评分测试实例",
  );
  const api = "/api/v1/boards/2026";
  const read = async () => (await request.get(api)).json();
  const initial = await read();
  expect(initial.sessions).toHaveLength(0);
  expect(
    (
      await request.post(api + "/import", {
        data: {
          revision: initial.board.revision,
          rows: ["Alpha", "Beta"].map((title, i) => ({
            title,
            event_date: "2026-01-0" + (i + 1),
          })),
        },
      })
    ).ok(),
  ).toBeTruthy();
  const before = await read();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/scores");
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  const rows = page.locator(".score-item");
  for (let i = 0; i < 2; i++) {
    await rows.nth(i).locator(".rate-link").click();
    await expect(button("保存评分")).toBeDisabled();
    await button("演出编排 8").click();
    if (i) await button("配信").click();
    else await button("歌单 10").click();
    await page.locator("dialog summary").click();
    await button("性价比 1").click();
    await expect(page.locator(".score-total")).toContainText(
      i ? "8.00" : "9.14",
    );
    expect(
      await page
        .locator("dialog")
        .evaluate((el) => el.scrollWidth <= el.clientWidth),
    ).toBe(true);
    await button("保存评分").click();
    await expect(page.locator("dialog")).toHaveCount(0);
  }
  await page.reload();
  await button("综合榜").click();
  await expect(rows.first()).toContainText("9.14");
  await page.getByLabel("观看方式").selectOption("配信");
  await expect(rows).toHaveCount(1);
  await page.getByLabel("观看方式").selectOption("全部");
  await button("雷达对比").click();
  await expect(page.locator(".score-radar circle")).toHaveCount(3);
  await button("单项奖").click();
  await expect(
    page.locator(".scores section").first().locator("a"),
  ).toHaveCount(2);
  await page.locator(".scores section a").first().click();
  await page.locator(".rate-link").click();
  page.once("dialog", (d) => d.accept());
  await button("清除评分").click();
  await expect(page.locator(".rate-link")).toHaveText("评分");
  const after = await read();
  expect(after.entries).toEqual(before.entries);
  expect(after.sessions.filter((s: any) => s.rating)).toHaveLength(1);
  for (const s of after.sessions)
    expect(
      (
        await request.post(api + "/remove", {
          data: { SessionID: s.id, revision: (await read()).board.revision },
        })
      ).ok(),
    ).toBeTruthy();
});
