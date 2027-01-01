import { useEffect, useEffectEvent, useState } from "react";
import { FormField } from "./FormField";

const DEBOUNCE_MS = 300;

/** Input pencarian yang baru melapor setelah pengguna berhenti mengetik. */
export function SearchField({
  label,
  value,
  onSearch,
  placeholder,
}: {
  label: string;
  /** Kata kunci yang sedang berlaku. */
  value: string;
  onSearch: (query: string) => void;
  placeholder?: string;
}) {
  const [text, setText] = useState(value);
  const [seen, setSeen] = useState(value);
  const [sent, setSent] = useState(value);

  // Ikuti perubahan dari luar (reset, tombol kembali), bukan gema dari kiriman sendiri:
  // pengguna mungkin sudah mengetik lagi saat gema itu tiba.
  if (value !== seen) {
    setSeen(value);
    if (value !== sent) {
      setSent(value);
      setText(value);
    }
  }

  const query = text.trim();
  const send = useEffectEvent(() => {
    setSent(query);
    onSearch(query);
  });
  useEffect(() => {
    if (query === sent) return;
    const timer = setTimeout(send, DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [query, sent]);

  return (
    <FormField
      type="search"
      label={label}
      placeholder={placeholder}
      maxLength={200}
      value={text}
      onChange={(event) => setText(event.target.value)}
    />
  );
}
