import type { Body } from "./model";

export type Reading = Partial<Body> & { date?: string };

function normalize(text: string) {
  return text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
}

export function metric(label: string): keyof Body | undefined {
  const line = normalize(label);
  if (/\b(lb|lbs|pounds|inch|inches|ratio|whr|target|control|goal|ideal|history)\b/.test(line)) return;
  if (/^(weight|body weight|can nang|trong luong)\b/.test(line)) return "weight";
  if (/^(smm|skeletal muscle mass|muscle mass|khoi luong co(?: xuong)?|co xuong)\b/.test(line)) return "muscle";
  if (/^(pbf|percent body fat|body fat percentage|ty le mo|ti le mo)\b|^body fat\s*\(?%/.test(line)) return "fat";
  if (/^(waist( circumference)?|vong eo|vong bung)\b/.test(line) && !/hip|hong/.test(line)) return "waist";
}

export function validValue(key: keyof Body, value: number) {
  return Number.isFinite(value) && value > 0 && value <= ({fat:100,weight:500,muscle:200,waist:300})[key];
}

export function readText(text: string): Reading {
  const result: Reading = {};
  const date = text.match(/\b(20\d{2})[./-](\d{1,2})[./-](\d{1,2})\b/);
  const reversed = text.match(/\b(\d{1,2})[./-](\d{1,2})[./-](20\d{2})\b/);
  const parts = date?.slice(1) ?? reversed?.slice(1).reverse();
  if (parts) {
    const iso = parts.map(x => x.padStart(2, "0")).join("-");
    if (Number.isFinite(Date.parse(iso)) && new Date(iso).toISOString().startsWith(iso)) result.date = iso;
  }

  for (const raw of text.split("\n")) {
    const line = normalize(raw).replace(/^[|•\s]+/, "");
    if (/^(body composition history|lich su)/.test(line)) break;
    const key = metric(line);
    if (!key || result[key] !== undefined) continue;
    // Ignore multi-value chart axes, other units and reference ranges.
    const match = line.match(/^([^\d]+?)\s*(\d{1,3}(?:[.,]\d{1,2})?)\s*(kg|%|cm)?\s*(?:\([^)]*[~–-][^)]*\))?$/);
    if (!match) continue;
    const unit = match[3] ?? match[1].match(/kg|%|cm/)?.[0];
    const expected = key === "fat" ? "%" : key === "waist" ? "cm" : "kg";
    if (unit && unit !== expected) continue;
    const value = Number(match[2].replace(",", "."));
    if (validValue(key, value)) result[key] = value;
  }
  return result;
}
