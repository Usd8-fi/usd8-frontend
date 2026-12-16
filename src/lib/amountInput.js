/// Reads a typed or pasted token amount. The input box keeps exactly what the
/// user typed; only the parsed `amount` feeds quotes, validation and submits,
/// so a comma is judged on the whole entry rather than keystroke by keystroke.
///
/// - Spaces (including non-breaking and thin spaces), `_` and apostrophes are
///   digit grouping in every locale, so they are dropped.
/// - With both `,` and `.`, the last one is the decimal point and the other one
///   must group digits in threes (1,234.56 and 1.234,56).
/// - Several commas, or several dots, are thousands groups (1,000,000; 1.000.000).
/// - One comma is a decimal comma (1,5 / 0,25 / 12,3456) unless it could also
///   be a thousands comma: 1–3 digits (not starting with 0) then exactly three
///   digits, as in 1,000 or 12,500. That case is `ambiguous`: no amount is
///   guessed, because the two readings differ by 1000x.
///
/// Anything else is returned with grouping removed and left to the normal
/// amount validation, which rejects it.
const GROUPING = /[\s\u00a0\u2007\u2009\u202f_'\u2019]/g;
const ZERO_AMOUNT = { amount: '', ambiguous: false };

function groupedWhole(whole, separator) {
  const escaped = separator === '.' ? '\\.' : separator;
  return new RegExp(`^\\d{1,3}(?:${escaped}\\d{3})+$`).test(whole);
}

export function parseAmountInput(value) {
  const text = String(value ?? '').replace(GROUPING, '');
  if (!text) return ZERO_AMOUNT;
  const commas = text.split(',').length - 1;
  const dots = text.split('.').length - 1;

  if (commas && dots) {
    const decimal = text.lastIndexOf(',') > text.lastIndexOf('.') ? ',' : '.';
    const group = decimal === ',' ? '.' : ',';
    const point = text.lastIndexOf(decimal);
    const whole = text.slice(0, point);
    const fraction = text.slice(point + 1);
    if (text.split(decimal).length - 1 !== 1 || !groupedWhole(whole, group) || !/^\d*$/.test(fraction)) {
      return { amount: text, ambiguous: false };
    }
    return { amount: `${whole.split(group).join('')}.${fraction}`, ambiguous: false };
  }
  if (commas > 1) {
    return { amount: groupedWhole(text, ',') ? text.replace(/,/g, '') : text, ambiguous: false };
  }
  if (dots > 1) {
    return { amount: groupedWhole(text, '.') ? text.replace(/\./g, '') : text, ambiguous: false };
  }
  if (commas === 1) {
    const [whole, fraction] = text.split(',');
    if (/^[1-9]\d{0,2}$/.test(whole) && /^\d{3}$/.test(fraction)) {
      return { amount: '', ambiguous: true, thousands: `${whole}${fraction}`, decimal: `${whole}.${fraction}` };
    }
    return { amount: `${whole}.${fraction}`, ambiguous: false };
  }
  return { amount: text, ambiguous: false };
}
