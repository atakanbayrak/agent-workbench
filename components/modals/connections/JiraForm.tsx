import { InputPassword, InputText } from "@motif-ui/react";
import { textValue } from "../../../lib/motif";
import { Field, FieldHint } from "../../shared/Field";
import { useT } from "../../providers/I18nProvider";

export interface JiraFormValue {
  baseUrl: string;
  email: string;
  token: string;
}

interface Props {
  value: JiraFormValue;
  onChange: (v: JiraFormValue) => void;
  error: string | null;
}

/** Jira Cloud site + email + API token. Verified server-side, stored only in .env.local. */
export default function JiraForm({ value, onChange, error }: Props) {
  const t = useT();
  return (
    <div className="stack-lg">
      <Field label={t("connections.jiraUrl")}>
        <InputText size="sm" value={value.baseUrl} onChange={(v) => onChange({ ...value, baseUrl: textValue(v) })} placeholder={t("connections.jiraUrlPlaceholder")} />
      </Field>
      <Field label={t("connections.jiraEmail")}>
        <InputText size="sm" value={value.email} onChange={(v) => onChange({ ...value, email: textValue(v) })} placeholder={t("connections.jiraEmailPlaceholder")} />
      </Field>
      <Field label={t("connections.jiraToken")} error={error}>
        <InputPassword size="sm" value={value.token} onChange={(v) => onChange({ ...value, token: textValue(v) })} toggleMask error={Boolean(error)} />
      </Field>
      <FieldHint>
        {t("connections.jiraHintPrefix")}{" "}
        <a href="https://id.atlassian.com/manage-profile/security/api-tokens" target="_blank" rel="noreferrer">
          {t("connections.jiraHintLink")}
        </a>{" "}
        {t("connections.jiraHintSuffix")}
      </FieldHint>
    </div>
  );
}
