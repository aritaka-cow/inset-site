import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { snsProfileRoutes } from "./redirect-contracts.mjs";
import { expectedLocation, snsProfileUserAgents } from "./sns-profile-user-agents.mjs";
import worker, { classifyDevice, resolveSnsProfileRedirect } from "../workers/site.js";

test("covers exactly /go/x, /go/threads and /go/instagram", () => {
  assert.deepEqual(snsProfileRoutes.map((route) => route.source), ["/go/x", "/go/threads", "/go/instagram"]);
});

test("Apple keeps the App Store campaign token; Android gets Play with UTM per medium", () => {
  for (const route of snsProfileRoutes) {
    assert.equal(route.apple, `https://apps.apple.com/app/apple-store/id6776488290?pt=128992117&ct=${route.medium}_profile_jp&mt=8`);
    assert.equal(
      route.android,
      `https://play.google.com/store/apps/details?id=app.inset.android&referrer=utm_source%3D${route.medium}%26utm_medium%3Dprofile%26utm_campaign%3Dprofile_jp`
    );
  }
});

test("wrangler run_worker_first lists exactly the SNS profile paths", async () => {
  const config = await readFile(new URL("../wrangler.jsonc", import.meta.url), "utf8");
  const match = config.match(/"run_worker_first":\s*(\[[^\]]*\])/);
  assert.ok(match, "run_worker_first array missing");
  assert.deepEqual(JSON.parse(match[1]), snsProfileRoutes.map((route) => route.source));
  assert.match(config, /"main":\s*"\.\/workers\/site\.js"/);
  assert.match(config, /"binding":\s*"ASSETS"/);
});

for (const { label, device, ua } of snsProfileUserAgents) {
  test(`classifies ${label} as ${device}`, () => {
    assert.equal(classifyDevice(ua), device);
  });
}

test("other devices go to the Japanese or default top page by Accept-Language", () => {
  const route = snsProfileRoutes[0];
  const windows = snsProfileUserAgents.find((entry) => entry.label === "Windows Chrome").ua;
  assert.equal(resolveSnsProfileRedirect(route.source, new Headers({ "user-agent": windows, "accept-language": "ja-JP,ja;q=0.9" })), "https://inset.page/ja/");
  assert.equal(resolveSnsProfileRedirect(route.source, new Headers({ "user-agent": windows, "accept-language": "en-US" })), "https://inset.page/");
  assert.equal(resolveSnsProfileRedirect(route.source, new Headers({ "user-agent": windows })), "https://inset.page/");
});

test("worker returns an uncached 302 for each route and device, and defers other paths to assets", async () => {
  const env = { ASSETS: { fetch: () => new Response("asset", { status: 200 }) } };
  for (const route of snsProfileRoutes) {
    for (const { device, ua } of snsProfileUserAgents) {
      const response = await worker.fetch(
        new Request(`https://inset.page${route.source}`, { headers: { "user-agent": ua, "accept-language": "ja" } }),
        env
      );
      assert.equal(response.status, 302);
      assert.equal(response.headers.get("location"), expectedLocation(route, device, "ja"));
      assert.equal(response.headers.get("cache-control"), "private, no-store");
    }
  }
  const passthrough = await worker.fetch(new Request("https://inset.page/go/app-store/ja/hero"), env);
  assert.equal(await passthrough.text(), "asset");
});
