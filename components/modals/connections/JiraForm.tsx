import { InputPassword, InputText } from "@motif-ui/react";
import { textValue } from "../../../lib/motif";
import { Field, FieldHint } from "../../shared/Field";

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
  return (
    <div className="stack-lg">
      <Field label="Jira adresi">
        <InputText size="sm" value={value.baseUrl} onChange={(v) => onChange({ ...value, baseUrl: textValue(v) })} placeholder="sirket.atlassian.net" />
      </Field>
      <Field label="Atlassian e-posta adresin">
        <InputText size="sm" value={value.email} onChange={(v) => onChange({ ...value, email: textValue(v) })} placeholder="ad.soyad@sirket.com" />
      </Field>
      <Field label="API token" error={error}>
        <InputPassword size="sm" value={value.token} onChange={(v) => onChange({ ...value, token: textValue(v) })} toggleMask error={Boolean(error)} />
      </Field>
      <FieldHint>
        Token&apos;ı{" "}
        <a href="https://id.atlassian.com/manage-profile/security/api-tokens" target="_blank" rel="noreferrer">
          Atlassian hesabı → Güvenlik → API token&apos;ları
        </a>{" "}
        sayfasından oluştur. Bilgiler Jira&apos;ya bir “ben kimim” isteğiyle doğrulanır ve yalnızca bu projedeki <code>.env.local</code>{" "}
        dosyasına yazılır. Uygulama yalnızca sana atanmış işleri okur; PR açınca (istersen) issue&apos;ya yorum ekler.
      </FieldHint>
    </div>
  );
}
