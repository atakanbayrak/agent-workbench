import { InputPassword } from "@motif-ui/react";
import { textValue } from "../../../lib/motif";
import { Field, FieldHint } from "../../shared/Field";
import { useT } from "../../providers/I18nProvider";

interface Props {
  apiKey: string;
  onApiKeyChange: (key: string) => void;
  error: string | null;
}

/** Anthropic API key input. Validation and storage happen server-side. */
export default function ClaudeKeyForm({ apiKey, onApiKeyChange, error }: Props) {
  const t = useT();
  return (
    <div className="stack-lg">
      <Field label={t("connections.apiKey")} error={error}>
        <InputPassword
          size="sm"
          value={apiKey}
          onChange={(v) => onApiKeyChange(textValue(v))}
          placeholder="sk-ant-…"
          toggleMask
          error={Boolean(error)}
        />
      </Field>
      <FieldHint>
        {t("connections.apiKeyHintPrefix")}{" "}
        <a href="https://platform.claude.com/settings/keys" target="_blank" rel="noreferrer">
          {t("connections.apiKeyHintLink")}
        </a>{" "}
        {t("connections.apiKeyHintSuffix")}
      </FieldHint>
    </div>
  );
}
