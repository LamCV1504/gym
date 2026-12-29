import { test } from "node:test";
import assert from "node:assert/strict";
import { readText } from "./inbody-values";

test("reads labelled measurements, excluding reference ranges and derived ratios", () => {
  assert.deepEqual(readText(`Test Date / Time 2026.12.03 11:02
Body Fat Mass (kg) 21.8
Waist-Hip Ratio 0.97
Weight (kg) 59.1 (43.9 ~ 59.5)
SMM (kg) 19.7
PBF (%) 36.8`), {date:"2026-12-03",weight:59.1,muscle:19.7,fat:36.8});
});

test("accepts Vietnamese labels, decimal commas and dates", () => {
  assert.deepEqual(readText(`Ngày đo: 03/12/2026
Cân nặng: 72,9 kg
Tỷ lệ mỡ: 21,8 %
Khối lượng cơ xương: 30,8 kg
Vòng eo: 85,2 cm`), {date:"2026-12-03",weight:72.9,muscle:30.8,fat:21.8,waist:85.2});
});

test("ignores chart scales, invalid values, wrong units and historical data", () => {
  assert.deepEqual(readText(`2026.02.31
Weight (kg) 55 70 85 100 115
Weight Control -7.4 kg
Target Weight 51.7 kg
SMM 48 lbs
Waist 32 inches
PBF 120 %
Body Composition History
Weight 60.1 kg`), {});
});
