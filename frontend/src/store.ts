import { create } from "zustand";
export type Live = {
  id: string;
  title: string;
  project: string;
  description: string;
  poster_asset_id: string | null;
  updated_at: string;
};
export type Session = {
  original_title?: string;
  original_poster?: string;
  id: string;
  event_id: string;
  event_date: string;
  day_label: string;
  venue: string;
  city: string;
  country: string;
  performers: string[];
  source_url: string;
  source_event_id: string | null;
  notes: string;
  setlist_text: string;
};
export type Entry = {
  id: string;
  event_id: string;
  tier_id: string | null;
  ids: string[];
};
export type Tier = { id: string; label: string; color: string };
export type Media = {
  id: string;
  session_id: string;
  kind: string;
  url: string;
  provider: string;
  title: string;
  notes: string;
  asset_id: string;
  category: string;
  position: number;
};
type SeriesDay = { ID: string; Title: string; Venue: string; Date: string };
export type Data = {
  suggestions: { Title: string; First: SeriesDay; Second: SeriesDay }[];
  events: Live[];
  sessions: Session[];
  entries: Entry[];
  tiers: Tier[];
  media: Media[];
  board: {
    revision: number;
    title: string;
    year: number;
    settings: Record<string, unknown>;
  };
};
export const api = "/api/v1/";
export const asset = (id: string) => api + "assets/" + id;
export async function request(path: string, body?: BodyInit) {
  const r = await fetch(api + path, body ? { method: "POST", body } : {});
  const j = await r.json().catch(() => null);
  if (!r.ok || !j) throw Error(j?.error?.message || "请求失败 " + r.status);
  return j;
}
type State = {
  data?: Data;
  year: number;
  msg: string;
  busy: boolean;
  failed: boolean;
};
export const useArchive = create<State>(() => ({
  year: Number(localStorage.year) || 2026,
  msg: "",
  busy: false,
  failed: false,
}));
let timer: number;
export function toast(msg: string) {
  clearTimeout(timer);
  useArchive.setState({ msg });
  timer = window.setTimeout(() => useArchive.setState({ msg: "" }), 4200);
}
export function report(e: unknown) {
  toast(e instanceof Error ? e.message : String(e));
}
export async function load(year = useArchive.getState().year) {
  try {
    const data = await request("boards/" + year);
    localStorage.year = year;
    useArchive.setState({ data, year, failed: false });
  } catch (e) {
    report(e);
    useArchive.setState({ failed: true });
  }
}
export async function save(op: string, args: object, quiet = false) {
  const { year, data, busy } = useArchive.getState();
  if (busy) {
    toast("正在保存，请稍后再试");
    return;
  }
  useArchive.setState({ busy: true });
  try {
    const result = await request(
      "boards/" + year + "/" + op,
      JSON.stringify({ ...args, Revision: data!.board.revision }),
    );
    await load();
    if (!quiet) toast("已保存");
    return result;
  } catch (e) {
    report(e);
    await load();
  } finally {
    useArchive.setState({ busy: false });
  }
}
export async function upload(f: File) {
  const fd = new FormData();
  fd.append("file", f);
  return (await request("assets", fd)).id as string;
}
export function filter(e: Live, q: string, project: string) {
  return (
    (!project || e.project === project) &&
    [e.title, e.project]
      .join(" ")
      .toLowerCase()
      .includes(q.trim().toLowerCase())
  );
}
export const date = (s: Session) =>
  [s.event_date, s.day_label, s.city, s.venue].filter(Boolean).join(" · ");
