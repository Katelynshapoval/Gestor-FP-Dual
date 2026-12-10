// The cache of GET answers (utils/api.js, phase C): shared requests, last
// answer kept, catalogues for the session, emptied by any write or logout.
import { closeServerSession, datosGuardados, getJSON, postJSON, vaciarCache, SESSION_EXPIRED_EVENT } from "./api.js";
import { simularApi } from "../testUtils";

test("identical GETs in flight share one request; each caller gets its own copy", async () => {
  const { llamadas } = simularApi({ "GET /reservas": [{ id: 1 }] });
  const [a, b] = await Promise.all([getJSON("/reservas"), getJSON("/reservas")]);
  expect(llamadas).toHaveLength(1);
  a[0].id = 99;
  expect(b[0].id).toBe(1);
  expect(datosGuardados("/reservas")).toEqual([{ id: 1 }]);
});

test("lists are asked again after 2 s; catalogues come from memory for the session", async () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  const { llamadas } = simularApi({ "GET /reservas": [], "GET /especialidades": [{ id: 1 }] });
  await getJSON("/reservas");
  await getJSON("/reservas"); // under 2 s: the same answer
  vi.setSystemTime(Date.now() + 2500);
  await getJSON("/reservas");
  vi.useRealTimers();
  await getJSON("/especialidades");
  await getJSON("/especialidades");
  expect(llamadas.map((l) => l.path)).toEqual(["/reservas", "/reservas", "/especialidades"]);
});

test("a successful write, a logout or an expired session empty it", async () => {
  simularApi({ "GET /especialidades": [{ id: 1 }], "POST /especialidades": { ok: true }, "POST /auth/logout": {} });
  await getJSON("/especialidades");
  await postJSON("/especialidades", {});
  expect(datosGuardados("/especialidades")).toBeUndefined();

  await getJSON("/especialidades");
  await closeServerSession();
  expect(datosGuardados("/especialidades")).toBeUndefined();

  await getJSON("/especialidades");
  window.dispatchEvent(new CustomEvent(SESSION_EXPIRED_EVENT));
  expect(datosGuardados("/especialidades")).toBeUndefined();
});

test("a refused write empties it too; an answer that started before a write is not kept", async () => {
  let soltar;
  simularApi({
    "GET /reservas": () => new Promise((r) => { soltar = () => r([{ viejo: true }]); }),
    "POST /reservas/1/confirmar": { status: 409, body: { error: "Cambió" } },
    "POST /reservas/1/cancelar": { ok: true },
  });
  const pendiente = getJSON("/reservas");
  await postJSON("/reservas/1/confirmar", {}).catch(() => {});
  expect(datosGuardados("/reservas")).toBeUndefined();
  await postJSON("/reservas/1/cancelar", {});
  soltar();
  expect(await pendiente).toEqual([{ viejo: true }]);
  expect(datosGuardados("/reservas")).toBeUndefined();
  vaciarCache();
});
