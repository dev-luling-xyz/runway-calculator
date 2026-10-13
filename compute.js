/**
 * computeRunway — deterministic Startup Runway Calculator (formula_id: runway-1)
 * Pure function. Same inputs → same outputs. No I/O, no time, no randomness.
 */

'use strict';

const FORMULA_ID = 'runway-1';
const TOOL_ID = 'startup-runway';
const VERSION = '1.0.0';

const MONTHLY_KEYS = [
  'rent',
  'food',
  'utilities',
  'insurance',
  'transportation',
  'other',
];

const PROJECT_KEYS = ['domain', 'software', 'ads'];

const FUND_KEYS = ['emergency_fund', 'investments'];

function num(v, fallback = 0) {
  if (v === undefined || v === null || v === '') return fallback;
  const n = Number(v);
  if (!Number.isFinite(n) || n < 0) {
    const err = new Error(`Invalid number: ${v}`);
    err.code = 'INVALID_INPUT';
    throw err;
  }
  return n;
}

function int(v, fallback) {
  const n = num(v, fallback);
  return Math.floor(n);
}

/**
 * @param {object} raw
 * @returns {{ ok: true, result: object, human_summary: string, meta: object } | never}
 */
function computeRunway(raw) {
  if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) {
    const err = new Error('Input must be a JSON object');
    err.code = 'INVALID_INPUT';
    err.hint = 'Send a JSON object with burn, funds, and optional target fields.';
    throw err;
  }

  const inputs = {};
  for (const k of MONTHLY_KEYS) inputs[k] = num(raw[k], 0);
  for (const k of PROJECT_KEYS) inputs[k] = num(raw[k], 0);
  for (const k of FUND_KEYS) inputs[k] = num(raw[k], 0);

  inputs.target_months = int(raw.target_months, 12);
  if (inputs.target_months < 1) {
    const err = new Error('target_months must be >= 1');
    err.code = 'INVALID_INPUT';
    err.hint = 'Use an integer target_months of at least 1 (default 12).';
    throw err;
  }

  inputs.savings_rate = num(raw.savings_rate, 500);

  const monthly_burn =
    inputs.rent +
    inputs.food +
    inputs.utilities +
    inputs.insurance +
    inputs.transportation +
    inputs.other;

  const project_costs = inputs.domain + inputs.software + inputs.ads;
  const total_monthly_burn = monthly_burn + project_costs;
  const total_funds = inputs.emergency_fund + inputs.investments;

  let runway_months = 0;
  if (total_monthly_burn > 0) {
    runway_months = Math.floor(total_funds / total_monthly_burn);
  }

  let status;
  let recommendation_code;
  if (runway_months >= 12) {
    status = 'safe';
    recommendation_code = 'SAFE_SOLID';
  } else if (runway_months >= 6) {
    status = 'caution';
    recommendation_code = 'CAUTION_KEEP_JOB';
  } else {
    status = 'danger';
    recommendation_code = 'DANGER_DO_NOT_QUIT';
  }

  const required_for_target = total_monthly_burn * inputs.target_months;
  const additional_needed = Math.max(0, required_for_target - total_funds);

  let months_to_save = 0;
  if (additional_needed > 0) {
    if (inputs.savings_rate <= 0) {
      months_to_save = null; // cannot save toward target
    } else {
      months_to_save = Math.ceil(additional_needed / inputs.savings_rate);
    }
  }

  const result = {
    monthly_burn,
    project_costs,
    total_monthly_burn,
    total_funds,
    runway_months,
    status,
    recommendation_code,
    target: {
      target_months: inputs.target_months,
      required_funds: required_for_target,
      additional_needed,
      savings_rate: inputs.savings_rate,
      months_to_save,
    },
  };

  const human_summary = buildSummary(result);

  return {
    ok: true,
    result,
    human_summary,
    meta: {
      tool: TOOL_ID,
      version: VERSION,
      formula_id: FORMULA_ID,
      inputs_normalized: inputs,
    },
  };
}

function buildSummary(r) {
  const burn =
    r.total_monthly_burn === 0
      ? 'zero burn (runway undefined as months)'
      : `$${r.total_monthly_burn}/mo burn`;
  const funds = `$${r.total_funds} funds`;
  const runway =
    r.total_monthly_burn === 0
      ? '0 months (no burn)'
      : `${r.runway_months} months runway`;
  const target =
    r.target.additional_needed === 0
      ? `target ${r.target.target_months}mo already met`
      : r.target.months_to_save === null
        ? `need $${r.target.additional_needed} more for ${r.target.target_months}mo (savings_rate is 0)`
        : `need $${r.target.additional_needed} more (~${r.target.months_to_save} mo at $${r.target.savings_rate}/mo) for ${r.target.target_months}mo target`;

  return `${runway} (${r.status}/${r.recommendation_code}): ${funds}, ${burn}. ${target}.`;
}

module.exports = {
  computeRunway,
  FORMULA_ID,
  TOOL_ID,
  VERSION,
};
