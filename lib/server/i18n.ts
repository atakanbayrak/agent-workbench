// Server-side translation: the UI language travels in the `aw-lang` cookie.
import { localeFromCookieHeader, translate, type TFunction, type TKey, type TParams } from "../i18n";

export function serverT(req: Request): TFunction {
  const locale = localeFromCookieHeader(req.headers.get("cookie"));
  return (key, params) => translate(locale, key, params);
}

/** An error whose message is translated where it is reported (routes call `localizedMessage`). */
export class LocalizedError extends Error {
  readonly key: TKey;
  readonly params?: TParams;
  readonly status: number;
  constructor(key: TKey, params?: TParams, status = 400) {
    super(translate("tr", key, params));
    this.key = key;
    this.params = params;
    this.status = status;
  }
}

/** The message of any error in the request's language. */
export function localizedMessage(e: unknown, t: TFunction) {
  if (e instanceof LocalizedError) return t(e.key, e.params);
  return e instanceof Error ? e.message : String(e);
}
