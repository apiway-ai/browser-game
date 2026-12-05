/**
 * The app speaks the language of its brief (`appConfig.locale`). Every interface string is written
 * in English and passed through `t()`; a module brings its own dictionary with `makeT({ ru: {…} })`.
 * A missing translation shows the English text. Adding a language = adding its dictionary.
 */
import { appConfig } from "@/app.config";

export type Dict = Record<string, string>;

const BASE: Record<string, Dict> = {
  ru: {
    Home: "Главная",
    "These are examples": "Это примеры",
    "They show how the app looks when it is filled in. Remove them when you are ready — your own data stays.": "Они показывают, как выглядит заполненная апка. Убери их, когда будешь готов, — твои данные останутся.",
    "Remove examples": "Убрать примеры",
    "Examples removed": "Примеры убраны",
    Tasks: "Задачи",
    Dashboard: "Дашборд",
    Forms: "Формы",
    Integrations: "Интеграции",
    Leads: "Заявки",
    // The bot kits' rail (bot-core, ai-responder).
    Requests: "Заявки",
    Subscribers: "Подписчики",
    Bot: "Бот",
    "What the bot knows": "Что знает бот",
    "AI answers": "Ответы ИИ",
    Assistant: "Ассистент",
    // The SaaS kit's admin sections (saas-admin) and the automations (flow-ui).
    Overview: "Обзор",
    Customers: "Клиенты",
    Subscriptions: "Подписки",
    Plans: "Тарифы",
    Landing: "Лендинг",
    Settings: "Настройки",
    Automations: "Автоматизации",
    Back: "Назад",
    Save: "Сохранить",
    Cancel: "Отмена",
    Delete: "Удалить",
    Edit: "Изменить",
    Add: "Добавить",
    Search: "Поиск",
    Close: "Закрыть",
    Done: "Готово",
    Saved: "Сохранено",
    Deleted: "Удалено",
    "Something went wrong — try again.": "Что-то пошло не так — попробуйте ещё раз.",
    "Nothing here yet.": "Здесь пока пусто.",
    Example: "Пример",
    More: "Ещё",
  },
};

function language(): string {
  return (appConfig.locale || "en").toLowerCase().split("-")[0];
}

function fill(text: string, vars?: Record<string, string | number>): string {
  return vars ? text.replace(/\{(\w+)\}/g, (m, k: string) => (vars[k] === undefined ? m : String(vars[k]))) : text;
}

/** A translator for a module: its own dictionary first, then the shared one. */
export function makeT(dicts: Record<string, Dict> = {}) {
  return (key: string, vars?: Record<string, string | number>): string => {
    const lang = language();
    return fill(dicts[lang]?.[key] ?? BASE[lang]?.[key] ?? key, vars);
  };
}

export const t = makeT();

/** Money in the app's currency and language. */
export function money(amount: number): string {
  try {
    return new Intl.NumberFormat(appConfig.locale || "en", { style: "currency", currency: appConfig.currency || "USD", maximumFractionDigits: 0 }).format(amount);
  } catch {
    return `${Math.round(amount)} ${appConfig.currency}`;
  }
}

/** A date in the app's language. */
export function dateText(value: string | Date, withTime = false): string {
  const d = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(d.getTime())) return "";
  return new Intl.DateTimeFormat(appConfig.locale || "en", withTime ? { dateStyle: "medium", timeStyle: "short" } : { dateStyle: "medium" }).format(d);
}
