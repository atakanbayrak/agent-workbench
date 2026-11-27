import { InputPassword } from "@motif-ui/react";
import { textValue } from "../../../lib/motif";
import { Field, FieldHint } from "../../shared/Field";

interface Props {
  apiKey: string;
  onApiKeyChange: (key: string) => void;
  error: string | null;
}

/** Anthropic API key input. Validation and storage happen server-side. */
export default function ClaudeKeyForm({ apiKey, onApiKeyChange, error }: Props) {
  return (
    <div className="stack-lg">
      <Field label="Anthropic API anahtarı" error={error}>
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
        Anahtarı{" "}
        <a href="https://platform.claude.com/settings/keys" target="_blank" rel="noreferrer">
          Claude Console → API Keys
        </a>{" "}
        sayfasından oluşturabilirsin. Anahtar Anthropic&apos;e bir model listesi isteğiyle doğrulanır ve yalnızca bu
        projedeki <code>.env.local</code> dosyasına <code>ANTHROPIC_API_KEY</code> olarak yazılır; tarayıcıda saklanmaz.
      </FieldHint>
    </div>
  );
}
