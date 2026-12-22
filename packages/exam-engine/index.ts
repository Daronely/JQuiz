import * as z from "zod";
export const joinCode = z
  .string()
  .trim()
  .regex(
    /(?:^|\/e\/)[a-f0-9]{36}\/?(?:\?(?:compat=1(?:&(?:invite|resume)=[a-f0-9]{36})?|(?:invite|resume)=[a-f0-9]{36}(?:&compat=1)?))?$/,
  )
  .transform((v) => {
    const [slug, query] = v.split("/e/").pop()!.split("?");
    return slug.replace(/\/$/, "") + (query ? "?" + query : "");
  });
export function csvCell(value: unknown) {
  const text = String(value).replace(
    /^[\s\u0000-\u001f]*[=+@-]/,
    (pattern) => "'" + pattern,
  );
  return '"' + text.replaceAll('"', '""') + '"';
}
export function median(values: number[]) {
  if (!values.length) return null;
  const a = [...values].sort((a, b) => a - b);
  return (a[Math.floor(a.length / 2)] + a[Math.floor((a.length - 1) / 2)]) / 2;
}
