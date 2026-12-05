import { Gamepad2, Trophy, Users, SlidersHorizontal, ChartColumn } from "lucide-react";
import Link from "next/link";

import { AppShell, Tabs, btn, btnDangerGhost, btnGhost, card, cardGrid, input, label, panelTitle, tableWrap, td, th, tr, type NavItem } from "@/apiway-kit/design-system";
import { APP_NAME } from "@/lib/app";
import { getTuning, players, recentScores, stats } from "@/lib/game";
import { makeT } from "@/lib/i18n";
import { viewer } from "@/lib/viewer";

import { deletePlayer, removeScore, saveTuning, setBlocked } from "./actions";

// The owner's admin — the only part of a game drawn in the Apiway style: it is a work tool, not the game.
const t = makeT({
  ru: {
    Game: "Игра",
    Overview: "Обзор",
    Players: "Игроки",
    Leaderboard: "Рекорды",
    Settings: "Настройки",
    "Open the game": "Открыть игру",
    "Players in total": "Всего игроков",
    "New today": "Новых за сутки",
    "Played in 24 hours": "Играли за сутки",
    "Came back another day": "Вернулись в другой день",
    "Games played": "Сыграно партий",
    "Average game": "Средняя партия",
    "{n} s": "{n} с",
    "Everyone plays as a guest — no e-mail, no password. A nickname is asked once, after the first game.": "Все играют гостем — без почты и пароля. Ник спрашивается один раз, после первой партии.",
    Nickname: "Ник",
    Games: "Партий",
    Best: "Рекорд",
    "Last played": "Последняя игра",
    Hide: "Скрыть",
    Show: "Показать",
    Delete: "Удалить",
    Score: "Счёт",
    Length: "Длина",
    Remove: "Убрать",
    "No players yet. Share the link to the game.": "Игроков пока нет. Поделитесь ссылкой на игру.",
    Speed: "Скорость",
    Difficulty: "Сложность",
    "1 is the game as built. 0.5 is half, 2 is double. Applies from the next game.": "1 — как в игре. 0,5 — вдвое меньше, 2 — вдвое больше. Действует со следующей партии.",
    Save: "Сохранить",
    "Only the owner of the game sees this page.": "Эту страницу видит только владелец игры.",
    Guest: "Гость",
  },
});

const TABS = ["overview", "players", "leaderboard", "settings"] as const;
type Tab = (typeof TABS)[number];

export default async function Admin({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const who = await viewer();
  const owner = !process.env.APIWAY_OWNER_ID || who?.id === process.env.APIWAY_OWNER_ID;
  const tab: Tab = (TABS as readonly string[]).includes((await searchParams).tab ?? "") ? ((await searchParams).tab as Tab) : "overview";
  const nav: NavItem[] = [
    { key: "game", label: t("Game"), href: "/", icon: <Gamepad2 size={20} strokeWidth={1.75} /> },
    { key: "admin", label: t("Players"), href: "/admin", icon: <Users size={20} strokeWidth={1.75} /> },
  ];
  return (
    <AppShell appName={APP_NAME} nav={nav} active="admin" action={<Link className={btn} href="/">{t("Open the game")}</Link>}>
      {!owner ? (
        <p className="text-[14px] text-app-ink-muted">{t("Only the owner of the game sees this page.")}</p>
      ) : (
        <>
          <Tabs
            ariaLabel={t("Game")}
            active={tab}
            tabs={[
              { key: "overview", label: t("Overview"), href: "/admin" },
              { key: "players", label: t("Players"), href: "/admin?tab=players" },
              { key: "leaderboard", label: t("Leaderboard"), href: "/admin?tab=leaderboard" },
              { key: "settings", label: t("Settings"), href: "/admin?tab=settings" },
            ]}
          />
          <div className="mt-5">{tab === "overview" ? <Overview /> : tab === "players" ? <Players /> : tab === "leaderboard" ? <Scores /> : <Settings />}</div>
        </>
      )}
    </AppShell>
  );
}

async function Overview() {
  const s = await stats();
  const tiles: [string, string, typeof Users][] = [
    [t("Players in total"), String(s.players), Users],
    [t("New today"), String(s.newToday), Users],
    [t("Played in 24 hours"), String(s.active24h), ChartColumn],
    [t("Came back another day"), String(s.returning), ChartColumn],
    [t("Games played"), String(s.games), Trophy],
    [t("Average game"), t("{n} s", { n: s.avgSeconds }), SlidersHorizontal],
  ];
  return (
    <>
      <div className={cardGrid}>
        {tiles.map(([name, value, Icon]) => (
          <section key={name} className={card}>
            <h2 className={panelTitle + " flex items-center gap-2"}>
              <Icon size={16} strokeWidth={1.75} /> {name}
            </h2>
            <p className="mt-2 text-[28px] font-semibold text-app-foreground">{value}</p>
          </section>
        ))}
      </div>
      <p className="mt-4 text-[13px] text-app-ink-muted">{t("Everyone plays as a guest — no e-mail, no password. A nickname is asked once, after the first game.")}</p>
    </>
  );
}

async function Players() {
  const rows = await players();
  if (!rows.length) return <p className="text-[14px] text-app-ink-muted">{t("No players yet. Share the link to the game.")}</p>;
  return (
    <div className={tableWrap}>
      <table className="w-full table-fixed">
        <thead>
          <tr>
            <th className={th + " w-[34%]"}>{t("Nickname")}</th>
            <th className={th + " w-[12%]"}>{t("Games")}</th>
            <th className={th + " w-[12%]"}>{t("Best")}</th>
            <th className={th + " hidden w-[18%] sm:table-cell"}>{t("Last played")}</th>
            <th className={th + " w-[24%]"} />
          </tr>
        </thead>
        <tbody>
          {rows.map((p) => (
            <tr key={p.guest_id} className={tr + (p.blocked ? " opacity-50" : "")}>
              <td className={td + " truncate"}>{p.nickname || `${t("Guest")} ${p.guest_id.slice(0, 4)}`}</td>
              <td className={td}>{p.games}</td>
              <td className={td}>{p.best}</td>
              <td className={td + " hidden sm:table-cell"}>{p.last_seen_at.slice(0, 16)}</td>
              <td className={td + " whitespace-nowrap text-right"}>
                <form className="inline" action={setBlocked.bind(null, p.guest_id, !p.blocked)}>
                  <button className={btnGhost}>{p.blocked ? t("Show") : t("Hide")}</button>
                </form>{" "}
                <form className="inline" action={deletePlayer.bind(null, p.guest_id)}>
                  <button className={btnDangerGhost}>{t("Delete")}</button>
                </form>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

async function Scores() {
  const rows = await recentScores();
  if (!rows.length) return <p className="text-[14px] text-app-ink-muted">{t("No players yet. Share the link to the game.")}</p>;
  return (
    <div className={tableWrap}>
      <table className="w-full table-fixed">
        <thead>
          <tr>
            <th className={th + " w-[40%]"}>{t("Nickname")}</th>
            <th className={th + " w-[20%]"}>{t("Score")}</th>
            <th className={th + " w-[20%]"}>{t("Length")}</th>
            <th className={th + " w-[20%]"} />
          </tr>
        </thead>
        <tbody>
          {rows.map((s) => (
            <tr key={s.id} className={tr}>
              <td className={td + " truncate"}>{s.nickname || `${t("Guest")} ${s.guest_id.slice(0, 4)}`}</td>
              <td className={td}>{s.score}</td>
              <td className={td}>{t("{n} s", { n: Math.round(s.duration_ms / 1000) })}</td>
              <td className={td + " text-right"}>
                <form action={removeScore.bind(null, s.id)}>
                  <button className={btnDangerGhost}>{t("Remove")}</button>
                </form>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

async function Settings() {
  const tuning = await getTuning();
  return (
    <form action={saveTuning} className={card + " max-w-md"}>
      <label className={label} htmlFor="speed">
        {t("Speed")}
      </label>
      <input id="speed" name="speed" type="number" step="0.1" min="0.3" max="3" defaultValue={tuning.speed} className={input} />
      <label className={label + " mt-4"} htmlFor="difficulty">
        {t("Difficulty")}
      </label>
      <input id="difficulty" name="difficulty" type="number" step="0.1" min="0.3" max="3" defaultValue={tuning.difficulty} className={input} />
      <p className="mt-3 text-[12px] text-app-ink-muted">{t("1 is the game as built. 0.5 is half, 2 is double. Applies from the next game.")}</p>
      <button className={btn + " mt-4"}>{t("Save")}</button>
    </form>
  );
}
