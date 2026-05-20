const request = require("supertest");
const app = require("../app");

const hasDb = Boolean(process.env.DATABASE_URL);

(hasDb ? describe : describe.skip)("Issues API (Prisma)", () => {
  let agent;

  beforeEach(async () => {
    agent = request.agent(app);
    await agent.post("/api/auth/signup").send({
      email: "tester@sprinto.local",
      password: "password123",
      name: "Tester",
    });
  });

  test("GET /health returns ok", async () => {
    const res = await request(app).get("/health");
    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
  });

  test("POST /api/issues creates issue in PostgreSQL", async () => {
    const res = await agent.post("/api/issues").send({ title: "Test issue", status: "todo" });
    expect(res.status).toBe(201);
    expect(res.body.issue.title).toBe("Test issue");
    expect(res.body.issue.id).toBeDefined();

    const list = await agent.get("/api/issues");
    expect(list.body.issues).toHaveLength(1);
  });

  test("PATCH /api/issues/:id returns 404 for unknown id", async () => {
    const res = await agent.patch("/api/issues/nonexistent-id").send({ title: "Nope" });
    expect(res.status).toBe(404);
  });
});
