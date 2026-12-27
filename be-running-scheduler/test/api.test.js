import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import sharp from "sharp";

process.env.DATABASE_PATH = ":memory:";
process.env.JWT_SECRET = "test";
const { default: app } = await import("../app.js");
const { db } = await import("../db/index.js");
const { usersTable, runsTable, scheduledWorkoutsTable } = await import("../db/schema.ts");

let server, base;
before(async () => {
  server = app.listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  base = `http://localhost:${server.address().port}`;
});
after(() => server.close());

const client = () => {
  let cookie = "";
  return async (method, path, body) => {
    const form = body instanceof FormData;
    const res = await fetch(base + path, {
      method,
      headers: { cookie, ...(body && !form && { "Content-Type": "application/json" }) },
      body: form ? body : body && JSON.stringify(body),
    });
    const set = res.headers.get("set-cookie");
    if (set) cookie = set.split(";")[0];
    const type = res.headers.get("content-type") ?? "";
    return {
      status: res.status, type, cookie: set,
      body: type.includes("json") ? await res.json() : Buffer.from(await res.arrayBuffer()),
    };
  };
};
let n = 0;
const newUser = async () => {
  const call = client();
  const email = `u${++n}@example.com`;
  const res = await call("POST", "/auth/signup", { userName: "Runner", email, password: "password1" });
  assert.equal(res.status, 201);
  return Object.assign(call, { email });
};
const journal = {
  title: "Block", startDate: "2025-03-24", endDate: "2025-04-06",
  workouts: [
    { date: "2025-03-24", type: "Easy Run", distance: 8000 },
    { date: "2025-03-25", type: "Rest Day" },
  ],
};
const imageForm = async () => {
  const png = await sharp({ create: { width: 20, height: 20, channels: 3, background: "red" } }).png().toBuffer();
  const form = new FormData();
  form.append("image", new Blob([png], { type: "image/png" }), "a.png");
  form.append("name", "shoe");
  return form;
};

test("authentication, password change and logout", async () => {
  const user = await newUser();
  const me = await user("GET", "/auth/me");
  assert.equal(me.body.userName, "Runner");
  assert.equal(me.body.passwordHash, undefined);
  assert.equal((await user("PUT", "/auth/me", { currentPassword: "wrong", newPassword: "password2" })).status, 401);
  assert.equal((await user("PUT", "/auth/me", { currentPassword: "password1", newPassword: "password2" })).status, 200);
  const out = await user("GET", "/auth/logout");
  assert.doesNotMatch(out.cookie, /Secure/i);
  assert.equal((await user("GET", "/auth/me")).status, 401);
  assert.equal((await user("POST", "/auth/login", { email: user.email, password: "password1" })).status, 401);
  assert.equal((await user("POST", "/auth/login", { email: user.email, password: "password2" })).status, 200);
  assert.equal((await client()("GET", "/runs")).status, 401);
});

test("profile update accepts only allowed fields", async () => {
  const user = await newUser();
  assert.equal((await user("PATCH", "/auth/me", { role: "admin" })).status, 400);
  assert.equal((await user("PATCH", "/auth/me", { userName: "New" })).body.userName, "New");
  assert.equal((await user("GET", "/auth/me")).body.userRole, "user");
});

test("journals with runs and workouts", async () => {
  const user = await newUser();
  const created = await user("POST", "/journals", journal);
  assert.equal(created.status, 201);
  assert.equal(created.body.workouts.length, 2);
  const id = created.body.id;

  const run = await user("POST", "/runs", {
    journalId: id, title: "Morning", localDate: "2025-03-24", startedAt: "2025-03-24T06:00:00Z",
    distance: 8010, duration: 2700, pace: 337, timeSeries: [0, 1.5], paceSeries: [5.5, 5.6],
  });
  assert.equal(run.status, 201);
  assert.equal((await user("PATCH", `/runs/${run.body.id}`, { effort: 6 })).body.effort, 6);
  assert.equal((await user("PATCH", `/runs/${run.body.id}`, { distance: 1.5 })).status, 400);

  const detail = (await user("GET", `/journals/${id}`)).body;
  assert.deepEqual(detail.runs[0].paceSeries, [5.5, 5.6]);
  assert.equal(detail.runs[0].startedAt, "2025-03-24T06:00:00.000Z");
  const list = (await user("GET", "/runs?from=2025-03-24&to=2025-03-24")).body;
  assert.equal(list.length, 1);
  assert.equal("paceSeries" in list[0], false);
  assert.equal((await user("GET", "/runs?from=2025-03-25")).body.length, 0);

  const workout = detail.workouts[0];
  assert.equal((await user("PATCH", `/workouts/${workout.id}`, { distance: 9000 })).body.distance, 9000);
  assert.equal((await user("DELETE", `/workouts/${workout.id}`)).status, 200);
  assert.equal((await user("GET", "/workouts")).body.length, 1);
  assert.equal((await user("PATCH", `/journals/${id}`, { title: "Renamed" })).body.title, "Renamed");
  assert.equal((await user("GET", "/journals")).body[0].title, "Renamed");

  assert.equal((await user("DELETE", `/journals/${id}`)).status, 200);
  assert.equal((await user("GET", "/runs")).body.length, 0);
  assert.equal((await user("GET", "/workouts")).body.length, 0);
});

test("equipment totals follow the linked runs", async () => {
  const user = await newUser();
  const shoe = (await user("POST", "/equipment", { name: "Shoe", type: "Shoes", distance: 100000, duration: 3600 })).body;
  const total = async () => (await user("GET", `/equipment/${shoe.id}`)).body.distance;
  const run = (await user("POST", "/runs", { title: "R", localDate: "2025-01-01", distance: 10000, duration: 3000, equipmentIds: [shoe.id] })).body;
  assert.deepEqual(run.equipment, [{ id: shoe.id, name: "Shoe" }]);
  assert.equal(await total(), 110000);
  await user("PATCH", `/runs/${run.id}`, { distance: 12000 });
  assert.equal(await total(), 112000);
  await user("PATCH", `/equipment/${shoe.id}`, { distance: 50000 });
  assert.equal(await total(), 50000);
  await user("PATCH", `/runs/${run.id}`, { equipmentIds: [] });
  assert.equal(await total(), 38000);
  await user("PATCH", `/runs/${run.id}`, { equipmentIds: [shoe.id] });
  await user("DELETE", `/equipment/${shoe.id}`);
  assert.equal((await user("GET", "/equipment")).body.length, 0);
  assert.equal((await user("GET", `/runs/${run.id}`)).body.equipment[0].name, "Shoe");
});

test("images", async () => {
  const user = await newUser();
  const { id } = (await user("POST", "/images", await imageForm())).body;
  const image = await user("GET", `/images/${id}`);
  assert.equal(image.type, "image/jpeg");
  assert.equal((await sharp(image.body).metadata()).format, "jpeg");
  const shoe = (await user("POST", "/equipment", { name: "S", type: "Shoes", imageId: id })).body;
  const second = (await user("POST", "/images", await imageForm())).body.id;
  await user("PATCH", `/equipment/${shoe.id}`, { imageId: second });
  assert.equal((await user("GET", `/images/${id}`)).status, 404);

  const big = new FormData();
  big.append("image", new Blob([Buffer.alloc(6 * 1024 * 1024)]), "big.png");
  assert.equal((await user("POST", "/images", big)).status, 400);
  const text = new FormData();
  text.append("image", new Blob(["no image"]), "a.png");
  assert.equal((await user("POST", "/images", text)).status, 400);
});

test("data of other users is not accessible", async () => {
  const [owner, other] = [await newUser(), await newUser()];
  const j = (await owner("POST", "/journals", journal)).body;
  const r = (await owner("POST", "/runs", { title: "R", localDate: "2025-01-01" })).body;
  const e = (await owner("POST", "/equipment", { name: "S", type: "Shoes" })).body;
  const i = (await owner("POST", "/images", await imageForm())).body;
  const patch = {
    journals: { title: "x" }, runs: { title: "x" },
    workouts: { type: "x" }, equipment: { name: "x" },
  };
  const ids = { journals: j.id, runs: r.id, workouts: j.workouts[0].id, equipment: e.id, images: i.id };
  for (const [path, id] of Object.entries(ids)) {
    assert.equal((await other("GET", `/${path}/${id}`)).status, 404, path);
    if (patch[path]) assert.equal((await other("PATCH", `/${path}/${id}`, patch[path])).status, 404, path);
    assert.equal((await other("DELETE", `/${path}/${id}`)).status, 404, path);
    assert.equal((await owner("GET", `/${path}/${id}`)).status, 200, path);
  }
  const mine = { title: "R", localDate: "2025-01-01" };
  assert.equal((await other("POST", "/runs", { ...mine, journalId: j.id })).status, 400);
  assert.equal((await other("POST", "/runs", { ...mine, equipmentIds: [e.id] })).status, 400);
  assert.equal((await other("POST", "/workouts", { journalId: j.id })).status, 400);
  assert.equal((await other("PATCH", "/auth/me", { profileImageId: i.id })).status, 400);
});

test("deleting an account removes all its data", async () => {
  const user = await newUser();
  const userId = (await user("GET", "/auth/me")).body.userId;
  const j = (await user("POST", "/journals", journal)).body;
  await user("POST", "/runs", { title: "R", localDate: "2025-01-01", journalId: j.id });
  assert.equal((await user("DELETE", "/auth/me")).status, 200);
  for (const table of [runsTable, scheduledWorkoutsTable])
    assert.equal(db.select().from(table).all().filter((row) => row.userId === userId).length, 0);
});

test("demo users can only read", async () => {
  const user = await newUser();
  db.update(usersTable).set({ role: "demo" }).run();
  assert.equal((await user("GET", "/runs")).status, 200);
  assert.equal((await user("POST", "/journals", journal)).status, 403);
  assert.equal((await user("DELETE", "/auth/me")).status, 403);
});
