import { test, expect } from "@playwright/test";
const url = process.env.LIVE_URL!;
test("silent score socket repairs the gap even while chat arrives", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 780 });
  const [match] = await (await page.request.get(url + "/api/matches")).json();
  const last = match.feed.at(-1);
  const earlier = match.feed.slice(0, -2);
  const cursor = last.seq - 2;
  let advanced = false;
  await page.route("**/api/matches", (route) => route.fulfill({
    json: advanced ? [match] : [{ ...match, seq: cursor, feed: earlier }],
  }));
  await page.route("**/balls?since=" + cursor, (route) =>
    route.fulfill({ json: { balls: match.feed.slice(-2) } }),
  );
  const subscriptions: string[] = [];
  let send!: (event: object) => void;
  await page.routeWebSocket("**/ws?*", (socket) => {
    subscriptions.push(new URL(socket.url()).searchParams.get("since")!);
    send = (event) => socket.send(JSON.stringify(event));
  });
  await page.clock.install();
  await page.goto(url);
  await expect(page.locator(".online")).toBeVisible();
  await page.clock.fastForward(8000);
  send({ type: "chat", id: 999999, name: "QA", text: "Still here" });
  await page.getByRole("button", { name: "Fan chat" }).click();
  await expect(page.locator(".chat")).toContainText("Still here");
  await page.clock.fastForward(4100);
  await expect(page.getByText("Saved score at", { exact: false })).toBeVisible();
  await page.clock.fastForward(600);
  await expect.poll(() => subscriptions.length).toBe(2);
  await expect(page.locator(".online")).toHaveCount(0);
  advanced = true;
  await page.clock.fastForward(14000);
  await expect(page.locator(".online")).toBeVisible();
  expect(subscriptions).toEqual([String(cursor), String(cursor), String(last.seq)]);
  await page.getByRole("button", { name: "Commentary" }).click();
  const rows = page.locator("[data-seq]");
  await expect(rows.first()).toHaveAttribute("data-seq", String(last.seq));
  await expect(rows.nth(1)).toHaveAttribute("data-seq", String(cursor + 1));
  await expect(rows.nth(2)).toHaveAttribute("data-seq", String(cursor));
});

test("socket awards beat stale standings and chat repairs the subscription gap", async ({ page }) => {
  await page.setViewportSize({ width: 380, height: 780 });
  const [match] = await (await page.request.get(url + "/api/matches")).json();
  const missed = { id: 501, name: "Test fan", text: "Before subscription" };
  const live = { ...missed, id: 502, text: "After subscription", type: "chat" };
  let reads = 0;
  await page.route("**/api/matches", (route) =>
    route.fulfill({ json: [{ ...match, chat: ++reads === 1 ? [] : [missed, live] }] }),
  );
  let release!: () => void;
  const pending = new Promise<void>((resolve) => { release = resolve; });
  await page.route("**/leaderboard", async (route) => {
    await pending;
    await route.fulfill({ json: [{ id: 1, name: "Old", points: 3 }] });
  });
  let publish!: (event: object) => void;
  await page.routeWebSocket("**/ws?*", (socket) => {
    publish = (event) => socket.send(JSON.stringify(event));
  });
  const loading = page.waitForRequest("**/leaderboard");
  await page.goto(url);
  await loading;
  await expect(page.locator(".online")).toBeVisible();
  publish({ type: "leaderboard", cycle: match.cycle, leaders: [{ id: 1, name: "New", points: 10 }] });
  publish(live);
  await expect(page.locator(".rank")).toContainText("10 pts");
  const loaded = page.waitForResponse("**/leaderboard");
  release();
  await loaded;
  await page.getByRole("button", { name: "Fan chat" }).click();
  await expect(page.locator(".chat p")).toHaveCount(2);
  await expect(page.locator(".chat p").first()).toContainText(missed.text);
  await expect(page.locator(".chat p").last()).toContainText(live.text);
  await expect(page.locator(".rank")).toContainText("10 pts");
});
test("a missed award repairs standings once and a late duplicate cannot rewind them", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  const [m] = await (await page.request.get(url + "/api/matches")).json();
  await page.route("**/api/matches", (r) => r.fulfill({ json: [m] }));
  const first = { id: 1, name: "Opening Fan", points: 3 };
  const second = { id: 2, name: "Chasing Fan", points: 0 };
  let reads = 0;
  await page.route("**/leaderboard", (r) => r.fulfill({
    json: ++reads === 1 ? [first, second] : [{ ...second, points: 10 }, first],
  }));
  let publish!: (event: object) => void;
  await page.routeWebSocket("**/ws?*", (socket) => {
    publish = (event) => socket.send(JSON.stringify(event));
  });
  await page.goto(url);
  const leader = page.locator(".rank").first();
  await expect(leader).toContainText("Opening Fan");
  publish({ ...m.feed.at(-1), type: "ball", seq: m.seq + 1, awards: { "0-5": 10 } });
  await expect(leader).toContainText("+10 pts / Up 1");
  await expect(page.locator(".rank").last()).toContainText("Down 1");
  expect(reads).toBe(2);
  publish({ type: "leaderboard", cycle: m.cycle, seq: m.seq + 2, leaders: [{ ...first, points: 13 }] });
  publish({ type: "leaderboard", cycle: m.cycle, seq: m.seq + 1, leaders: [second] });
  publish({ type: "chat", id: Number.MAX_SAFE_INTEGER, text: "Sync", name: "QA" });
  await page.getByRole("button", { name: "Fan chat" }).click();
  await expect(page.locator(".chat")).toContainText("Sync");
  await expect(leader).toContainText("13 pts");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});
test("missed commentary recovers while the socket stays open", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 780 });
  let deliver!: (ball: object) => void;
  await page.routeWebSocket("**/ws?*", (socket) => {
    deliver = (ball) => socket.send(JSON.stringify(ball));
  });
  const [match] = await (await page.request.get(url + "/api/matches")).json();
  const stored = match.feed.filter((b: { line?: string }) => b.line);
  expect(stored.length).toBeGreaterThan(11);
  // Keep scoring through the commentary retry and the quiet period after repair.
  const ongoing = stored.splice(-5);
  const ball = stored[0];
  const newest = stored.at(-1);
  let reads = 0;
  await page.route("**/api/matches", async (route) => {
    reads++;
    if (reads === 2) return route.fulfill({ status: 503 });
    const feed = stored.map((b: { seq: number }) =>
      reads === 1 && b.seq === ball.seq ? { ...b, line: null } : b,
    );
    await route.fulfill({ json: [{ ...match, seq: newest.seq, feed }] });
  });
  await page.clock.install();
  await page.goto(url);
  const row = page.locator(`[data-seq="${ball.seq}"]`);
  await expect(row).toContainText("AI commentary delayed");
  await expect.poll(() => reads).toBe(2);
  async function advance() {
    await page.clock.fastForward(9500);
    const next = ongoing.shift();
    deliver(next);
    await expect(page.locator("[data-seq]").first()).toHaveAttribute(
      "data-seq", String(next.seq),
    );
  }
  await advance();
  await advance();
  await expect(row).toContainText(ball.line);
  await advance();
  await advance();
  await advance();
  await page.clock.fastForward(2000);
  expect(reads).toBe(3);
  await expect(page.locator(".online")).toBeVisible();
});
test("completed scorecards stay on the chosen match", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 780 });
  await page.goto(url);
  const link = page.locator(".archive summary").first();
  await expect(link).toBeVisible();
  const cycle = (await link.getAttribute("aria-label"))!.split(" ").at(-1);
  const response = page.waitForResponse((r) =>
    r.url().endsWith("/results/" + cycle),
  );
  await link.press("Enter");
  const cards = await (await response).json();
  expect(cards).toHaveLength(2);
  expect(cards[0].runs + 1).toBe(cards[1].target);
  for (const card of cards) {
    expect(card.cycle).toBe(Number(cycle));
    const section = page.getByRole("region", {
      name: `Match ${cycle} innings ${card.innings}`,
    });
    await expect(section.getByRole("heading", { level: 3 })).toContainText(
      `${card.team} ${card.runs}/${card.wickets}`,
    );
    await expect(section.getByRole("table")).toHaveCount(2);
    expect(
      await section.evaluate((el) => el.scrollWidth <= el.clientWidth),
    ).toBe(true);
  }
  await page.setViewportSize({ width: 1280, height: 850 });
  await expect(page.locator(".archive[open] table")).toHaveCount(4);
  await link.press("Enter");
  await expect(page.locator(".archive[open]")).toHaveCount(0);
});
for (const width of [380, 1280]) {
  test("fan at " + width, async ({ page, context }) => {
    test.setTimeout(65000);
    await page.setViewportSize({ width, height: 850 });
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(url);
    await expect(page.locator(".online")).toBeVisible({ timeout: 15000 });
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(width);
    await page.getByText("Sign in", { exact: true }).click();
    await page.getByLabel("Display name").fill("Browser Fan");
    await page
      .getByLabel("Email")
      .fill(crypto.randomUUID() + "@example.invalid");
    await page.getByLabel("Password").fill(crypto.randomUUID());
    await page.getByRole("button", { name: "Create account" }).press("Enter");
    await expect(page.locator("dialog")).not.toBeVisible();
    await page.locator(".buckets button").first().click();
    await expect(page.getByText(/Locked in|Pick 0-5/).first()).toBeVisible();
    const second = await context.newPage();
    await second.addInitScript(
      (value) => {
        sessionStorage.fan = value;
      },
      await page.evaluate(() => sessionStorage.fan),
    );
    await second.goto(url);
    await expect(second.getByText(/Locked in|Pick 0-5/).first()).toBeVisible({
      timeout: 12000,
    });
    await expect(second.getByText("Recent results")).toBeVisible();
    await second.close();
    const guest = await context.browser()!.newContext();
    const other = await guest.newPage();
    await other.goto(url);
    await other.getByText("Sign in", { exact: true }).click();
    await other.getByLabel("Display name").fill("Other Fan");
    await other
      .getByLabel("Email")
      .fill(crypto.randomUUID() + "@example.invalid");
    await other.getByLabel("Password").fill(crypto.randomUUID());
    await other.getByRole("button", { name: "Create account" }).press("Enter");
    await expect(other.locator("dialog")).not.toBeVisible();
    await expect(other.getByText(/Locked in|Pick 0-5/)).toHaveCount(0);
    await other.getByText("Fan chat", { exact: true }).click();
    await page.getByText("Fan chat", { exact: true }).click();
    const text = "Great game " + width + " " + Date.now().toString().slice(-5);
    await page.getByLabel("Fan chat").fill(text);
    await page.getByLabel("Fan chat").press("Enter");
    await expect(page.locator(".chat")).toContainText(text, { timeout: 12000 });
    await expect(page.getByText("Message posted")).toBeVisible();
    await expect(other.locator(".chat")).toContainText(text, {
      timeout: 12000,
    });
    await expect(page.locator(".chat p").filter({ hasText: text })).toHaveCount(
      1,
    );
    await expect(page.locator(".chat time").last()).toBeVisible();
    const response = "Good contest " + width;
    await other.getByLabel("Fan chat").fill(response);
    await other.getByLabel("Fan chat").press("Enter");
    await expect(page.locator(".chat")).toContainText("Other Fan", {
      timeout: 12000,
    });
    await expect(page.locator(".chat")).toContainText(response, {
      timeout: 12000,
    });
    await guest.close();
    await page.getByText("Ask AI", { exact: true }).click();
    const result = page.waitForResponse((r) => r.url().endsWith("/ask"));
    await page.getByText("Score", { exact: true }).click();
    expect((await result).status()).toBe(200);
    await expect(page.locator(".ask")).toContainText(/\d+\/\d+/, {
      timeout: 10000,
    });
    await page.getByText("Commentary", { exact: true }).click();
    await expect(page.locator(".row").first()).toBeVisible();
    await context.setOffline(true);
    await page.reload();
    await expect(page.locator(".score")).toBeVisible();
    await context.setOffline(false);
    await expect(page.locator(".online")).toBeVisible({ timeout: 20000 });
    expect(errors).toEqual([]);
  });
}

test("compact scorecard exposes extras, a free hit and wicket history", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.routeWebSocket("**/ws?*", () => {});
  await page.route("**/api/matches", async (route) => {
    const [match] = await (await route.fetch()).json();
    const snapshot = {
      ...match,
      innings: 1,
      runs: 9,
      wickets: 1,
      target: null,
      onStrike: "Ravi",
      nonStriker: "Dev",
      nextBowler: "Sid",
      bowling: {
        Niko: { wickets: 1, runs: 8, balls: 6 },
        Sid: { wickets: 0, runs: 1, balls: 2 },
      },
      end: false,
      result: null,
      overRuns: 1,
      started: true,
      overEnds: [[8, 1]],
      over: 2,
      legal: 8,
      overs: "1.2",
      wides: 1,
      noBalls: 1,
      freeHit: true,
      falls: [{ player: "Arin", runs: 8, overs: "0.2" }],
      partnerships: [
        { pair: ["Arin", "Dev"], runs: 8, balls: 2, out: "Arin", bowler: "Niko" },
        { pair: ["Dev", "Ravi"], runs: 1, balls: 6 },
      ],
    };
    await route.fulfill({ json: [{ ...match, feed: [snapshot] }] });
  });
  await page.goto(url);
  await expect(page.locator(".live-bowler")).toContainText("Sid 0/1");
  await expect(page.locator(".live-bowler")).toContainText("0.2 ov · Econ 3.00");
  await expect(page.locator(".strip")).toContainText("Free hit next");
  await expect(page.locator(".strip")).toContainText("2 of 6 legal balls");
  await expect(page.getByText(/1.2 ov = 1 full over/)).toBeVisible();
  await page.getByText(/Over by over/).press("Enter");
  const overs = page.locator(".overs li");
  await expect(overs).toHaveCount(2);
  await expect(overs.first()).toContainText("8 R / 1 W");
  await expect(overs.last()).toContainText("1 R / 0 W");
  await expect(overs.last().locator("strong")).toHaveText("9/1");
  expect(await page.locator(".overs").evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
  await page.locator(".partnerships summary").press("Enter");
  const pairs = page.locator(".partnerships li");
  await expect(pairs).toHaveCount(2);
  await expect(pairs.first()).toContainText("Arin & Dev");
  await expect(pairs.first()).toContainText("Bowler Niko");
  await expect(pairs.first()).toContainText("8 (2)");
  await expect(pairs.last()).toContainText("At the crease");
  await expect(pairs.last()).toContainText("1 (6)");
  await expect(page.getByText(/Extras 2/)).toBeVisible();
  await page.getByText(/Fall of wickets/).press("Enter");
  const falls = page.locator("details").filter({ hasText: "Fall of wickets" });
  await expect(falls.locator("p")).toContainText(/8\/1.*Arin.*0.2 ov/);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    320,
  );
});

test("offline gap uses ordered replay without reloading", async ({
  page,
  context,
}) => {
  test.setTimeout(50000);
  await page.goto(url);
  await expect(page.locator(".online")).toBeVisible({ timeout: 15000 });
  await expect(page.locator(".batters tbody tr").first()).toBeVisible({
    timeout: 10000,
  });
  const last = Number(
    await page.locator("[data-seq]").first().getAttribute("data-seq"),
  );
  await context.setOffline(true);
  await expect(page.getByRole("status").first()).toHaveText(
    /Offline|Reconnecting/,
  );
  await page.waitForTimeout(8900);
  const repaired = page.waitForResponse(
    (r) => r.url().includes("/balls?since=") && r.ok(),
  );
  await context.setOffline(false);
  const response = await repaired;
  const { balls } = await response.json();
  expect(balls.length).toBeGreaterThanOrEqual(2);
  expect(balls[0].seq).toBeGreaterThanOrEqual(last + 1);
  await expect(page.locator(".online")).toBeVisible({ timeout: 18000 });
  const seqs = await page
    .locator("[data-seq]")
    .evaluateAll((rows) => rows.map((n) => Number(n.getAttribute("data-seq"))));
  expect(seqs).toContain(last);
  expect(seqs).toContain(balls.at(-1).seq);
  expect(seqs.every((v, i) => i === 0 || v === seqs[i - 1] - 1)).toBe(true);
});

test("guest error recovery, keyboard login and voice routing", async ({
  page,
  context,
}) => {
  const email = crypto.randomUUID() + "@example.invalid";
  const password = crypto.randomUUID();
  await page.addInitScript(() => {
    class Speech {
      onresult!: (v: any) => void;
      onend!: () => void;
      start() {
        this.onresult({ results: [[{ transcript: "What is the score?" }]] });
        this.onend();
      }
    }
    Object.defineProperty(window, "webkitSpeechRecognition", {
      value: Speech,
      configurable: true,
    });
    Object.defineProperty(window, "SpeechRecognition", {
      value: Speech,
      configurable: true,
    });
  });
  await page.goto(url);
  await expect(page.locator(".online")).toBeVisible({ timeout: 15000 });
  await page
    .getByRole("button", { name: "Sign in", exact: true })
    .press("Enter");
  await page.getByLabel("Display name").fill("Replay fan");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByLabel("Password").press("Enter");
  await expect(page.getByRole("dialog")).not.toBeVisible();
  await page.getByRole("button", { name: /Sign out/ }).press("Enter");
  await page.getByText("Sign in", { exact: true }).press("Enter");
  await page.getByText(/Already registered/).click();
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill("badpassword");
  await page.getByLabel("Password").press("Enter");
  await expect(page.locator("dialog [role=alert]")).toBeVisible();
  await page.getByLabel("Password").fill(password);
  await page.getByLabel("Password").press("Enter");
  await expect(page.getByRole("dialog")).not.toBeVisible();
  await page.getByRole("button", { name: "Ask AI" }).press("Enter");
  await page.getByRole("button", { name: "Use voice" }).press("Enter");
  await expect(page.locator(".ask")).toContainText(/\d+\/\d+/, {
    timeout: 12000,
  });
  const summaryResult = page.waitForResponse(
    (r) => r.url().endsWith("/summary"),
    { timeout: 12000 },
  );
  await page.getByText("Innings recap", { exact: true }).click();
  expect((await summaryResult).status()).toBe(200);
  await expect(page.locator(".ask")).toContainText(/#\d+/, { timeout: 12000 });
  await expect(page.locator(".ask")).not.toContainText(" ? ");
  await context.grantPermissions(["notifications"]);
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await page.getByRole("button", { name: "Wicket alerts" }).press("Enter");
  await expect(page.locator(".alerts")).toHaveAttribute(
    "aria-pressed",
    "true",
    { timeout: 14000 },
  );
  console.log("alert method", await page.locator(".alerts").innerText());
  await page.locator(".alerts").press("Enter");
  await expect(page.locator(".alerts")).toHaveAttribute(
    "aria-pressed",
    "false",
  );
});

test("service worker requests notification from synthetic push", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["notifications"]);
  await page.goto(url);
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  const worker = context.serviceWorkers()[0];
  await worker.evaluate(() => {
    const sw = self as any;
    sw.observed = [];
    const real = sw.registration.showNotification.bind(sw.registration);
    sw.registration.showNotification = (
      title: string,
      options: NotificationOptions,
    ) => {
      sw.observed.push({ title, body: options.body, tag: options.tag });
      return real(title, options);
    };
  });
  const cdp = await context.newCDPSession(page);
  const registration = new Promise<string>((resolve) => {
    cdp.on("ServiceWorker.workerRegistrationUpdated", ({ registrations }) => {
      for (const r of registrations) {
        if (!r.isDeleted && r.scopeURL === new URL(url).origin + "/")
          resolve(r.registrationId);
      }
    });
  });
  await cdp.send("ServiceWorker.enable");
  await cdp.send("ServiceWorker.deliverPushMessage", {
    origin: new URL(url).origin,
    registrationId: await registration,
    data: JSON.stringify({
      seq: 1234,
      team: "Playwright",
      player: "Demo",
      runs: 21,
      wickets: 1,
    }),
  });
  await expect
    .poll(() => worker.evaluate(() => (self as any).observed))
    .toEqual([
      {
        title: "Wicket - Playwright",
        body: "Demo out | 21/1",
        tag: "wicket-1234",
      },
    ]);
  await page.evaluate(async () => {
    const reg = await navigator.serviceWorker.ready;
    for (const n of await reg.getNotifications({ tag: "wicket-1234" }))
      n.close();
  });
});

test("chase compares only finished overs and resets the new bowler", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.routeWebSocket("**/ws?*", () => {});
  await page.route("**/api/matches", async (route) => {
    const [match] = await (await route.fetch()).json();
    const firstCard = {
      ...match, team: "First XI", innings: 1, end: true, runs: 30, wickets: 1,
      overEnds: [[8, 1], [14, 1], [20, 1], [24, 1], [30, 1]],
    };
    const snapshot = {
      ...match, innings: 2, target: 31, end: false, result: null,
      runs: 7, wickets: 0, overEnds: [[7, 0]], started: false,
      over: 1, legal: 6, overs: "1.0", overRuns: 7,
      onStrike: "Dev", nonStriker: "Ravi", nextBowler: "Arin",
      bowling: { Jay: { balls: 6, runs: 7, wickets: 0 } },
    };
    await route.fulfill({ json: [{ ...match, firstCard, feed: [snapshot] }] });
  });
  await page.goto(url);
  await expect(page.locator(".live-bowler")).toContainText("Arin 0/0");
  await expect(page.locator(".live-bowler")).toContainText("0.0 ov · Econ -");
  await page.locator(".overs summary").press("Enter");
  await expect(page.locator(".overs li > small")).toHaveText("First XI 8/1 · 1 run behind");
  for (const width of [320, 1280]) {
    await page.setViewportSize({ width, height: 780 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  }
  await page.getByText("First innings scorecard").click();
  await expect(page.locator(".overs li > small")).toHaveCount(0);
});


test("league table, real fixtures and match navigation at phone widths", async ({ page }) => {
  await page.goto(url);
  await expect(page.locator(".online")).toBeVisible({timeout:15000});
  const dock = page.locator(".dock");
  for (const width of [320,360,390,430,768,1280]) {
    await page.setViewportSize({width,height:820});
    for (const [button,panel] of Object.entries({
      Scorecard:".fullcard",Predict:".picks",Ranks:".ranks", Results:".results",
      Chat:".chat",Recap:".ask",League:"#league",Live:".hero",
    })) {
      await dock.getByRole("button",{name:button,exact:true}).click();
      await expect(page.locator(panel)).toBeVisible();
      if(button==="League") {
        await expect(page.locator(".fixture")).toHaveCount(15);
        await page.getByRole("button",{name:"Table",exact:true}).click();
        await expect(page.locator("#league tbody tr")).toHaveCount(6);
        await page.getByRole("button",{name:"Squads"}).click();
        await expect(page.locator(".squad")).toHaveCount(6);
      }
      expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);
    }
  }
});
