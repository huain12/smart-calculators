/* Smart Calculator Hub - pure calculation functions + page wiring. No eval anywhere. */
(function (root) {
  "use strict";
  function num(v) { var n = parseFloat(v); return isFinite(n) ? n : NaN; }
  function fmt(n, d) {
    if (!isFinite(n)) return "—";
    d = (d === undefined) ? 2 : d;
    return n.toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });
  }
  function trim(n) { return parseFloat(n.toFixed(10)).toString(); }

  var Calc = {
    percentageOf: function (p, x) { return p / 100 * x; },
    percentageChange: function (a, b) { if (a === 0) throw new Error("Starting value cannot be zero for percentage change."); return (b - a) / Math.abs(a) * 100; },
    reversePercentage: function (part, p) { if (p === 0) throw new Error("Percentage cannot be zero."); return part / (p / 100); },

    ageYMD: function (birth, on) {
      if (on < birth) throw new Error("The second date must be after the birth date.");
      var y = on.getFullYear() - birth.getFullYear();
      var m = on.getMonth() - birth.getMonth();
      var d = on.getDate() - birth.getDate();
      if (d < 0) { m--; var prev = new Date(on.getFullYear(), on.getMonth(), 0); d += prev.getDate(); }
      if (m < 0) { y--; m += 12; }
      var totalDays = Math.floor((Date.UTC(on.getFullYear(), on.getMonth(), on.getDate()) - Date.UTC(birth.getFullYear(), birth.getMonth(), birth.getDate())) / 86400000);
      return { years: y, months: m, days: d, totalDays: totalDays, totalWeeks: Math.floor(totalDays / 7), totalMonths: y * 12 + m };
    },

    bmi: function (kg, m) { if (m <= 0) throw new Error("Height must be greater than zero."); if (kg <= 0) throw new Error("Weight must be greater than zero."); return kg / (m * m); },
    bmiCategory: function (b) { return b < 18.5 ? "Underweight" : b < 25 ? "Healthy weight" : b < 30 ? "Overweight" : "Obesity"; },

    loan: function (principal, annualRate, years) {
      if (principal <= 0) throw new Error("Loan amount must be greater than zero.");
      if (years <= 0) throw new Error("Term must be greater than zero.");
      if (annualRate < 0) throw new Error("Interest rate cannot be negative.");
      var n = Math.round(years * 12), r = annualRate / 100 / 12;
      var pay = r === 0 ? principal / n : principal * r / (1 - Math.pow(1 + r, -n));
      var bal = principal, totalInterest = 0, schedule = [];
      for (var i = 1; i <= n; i++) {
        var interest = bal * r, princ = pay - interest;
        if (i === n) { princ = bal; }
        bal = Math.max(0, bal - princ); totalInterest += interest;
        schedule.push({ month: i, payment: princ + interest, principal: princ, interest: interest, balance: bal });
      }
      return { payment: pay, months: n, totalInterest: totalInterest, totalPaid: principal + totalInterest, schedule: schedule };
    },

    mortgage: function (price, down, annualRate, years, taxYear, insYear) {
      var principal = price - down;
      if (principal <= 0) throw new Error("Down payment must be less than the home price.");
      var l = Calc.loan(principal, annualRate, years);
      var taxM = (taxYear || 0) / 12, insM = (insYear || 0) / 12;
      return { principal: principal, pi: l.payment, taxMonthly: taxM, insMonthly: insM,
        totalMonthly: l.payment + taxM + insM, totalInterest: l.totalInterest,
        totalPaid: l.totalPaid + (taxYear || 0) * years + (insYear || 0) * years, schedule: l.schedule, months: l.months };
    },

    compound: function (principal, monthly, annualRate, years, perYear) {
      if (principal < 0 || monthly < 0) throw new Error("Amounts cannot be negative.");
      if (years <= 0) throw new Error("Duration must be greater than zero.");
      var r = annualRate / 100 / perYear, periods = Math.round(years * perYear);
      var contribPerPeriod = monthly * 12 / perYear, bal = principal, yearly = [{ year: 0, balance: bal }];
      for (var i = 1; i <= periods; i++) {
        bal = bal * (1 + r) + contribPerPeriod;
        if (i % perYear === 0) yearly.push({ year: i / perYear, balance: bal });
      }
      var contributed = principal + monthly * 12 * years;
      return { final: bal, contributed: contributed, interest: bal - contributed, yearly: yearly };
    },

    salary: function (amount, per, hoursPerWeek, weeksPerYear) {
      if (amount < 0) throw new Error("Pay cannot be negative.");
      if (hoursPerWeek <= 0 || hoursPerWeek > 168) throw new Error("Hours per week must be between 1 and 168.");
      var annual;
      if (per === "hour") annual = amount * hoursPerWeek * weeksPerYear;
      else if (per === "day") annual = amount * 5 * weeksPerYear; // assumes 5 working days/week
      else if (per === "week") annual = amount * weeksPerYear;
      else if (per === "month") annual = amount * 12;
      else annual = amount;
      return { hourly: annual / (hoursPerWeek * weeksPerYear), daily: annual / (5 * weeksPerYear),
        weekly: annual / weeksPerYear, monthly: annual / 12, annual: annual };
    },

    discount: function (price, pct) {
      if (price < 0) throw new Error("Price cannot be negative.");
      if (pct < 0 || pct > 100) throw new Error("Discount must be between 0% and 100%.");
      var saved = price * pct / 100;
      return { saved: saved, final: price - saved };
    },

    salesTax: function (amount, rate, mode) {
      if (amount < 0) throw new Error("Amount cannot be negative.");
      if (rate < 0) throw new Error("Tax rate cannot be negative.");
      if (mode === "add") { var tax = amount * rate / 100; return { before: amount, tax: tax, after: amount + tax }; }
      var before = amount / (1 + rate / 100);
      return { before: before, tax: amount - before, after: amount };
    },

    tip: function (bill, pct, people) {
      if (bill < 0) throw new Error("Bill cannot be negative.");
      if (people < 1) throw new Error("At least one person is required.");
      var t = bill * pct / 100, total = bill + t;
      return { tip: t, total: total, perPerson: total / people, tipPerPerson: t / people };
    },

    dateDiff: function (a, b) {
      var ms = Date.UTC(b.getFullYear(), b.getMonth(), b.getDate()) - Date.UTC(a.getFullYear(), a.getMonth(), a.getDate());
      var days = Math.round(ms / 86400000);
      var sign = days < 0 ? -1 : 1, lo = sign > 0 ? a : b, hi = sign > 0 ? b : a;
      var ymd = Calc.ageYMD(lo, hi);
      return { days: days, absDays: Math.abs(days), weeks: Math.abs(days) / 7, years: ymd.years, months: ymd.months, remDays: ymd.days,
        totalMonths: ymd.totalMonths, weekdays: Calc.countWeekdays(lo, hi) };
    },
    countWeekdays: function (a, b) {
      var count = 0, d = new Date(Date.UTC(a.getFullYear(), a.getMonth(), a.getDate()));
      var end = Date.UTC(b.getFullYear(), b.getMonth(), b.getDate());
      while (d.getTime() < end) { d.setUTCDate(d.getUTCDate() + 1); var w = d.getUTCDay(); if (w !== 0 && w !== 6) count++; }
      return count;
    },

    timeDuration: function (startMin, endMin, overnight) {
      var diff = endMin - startMin;
      if (diff < 0) { if (overnight) diff += 1440; else throw new Error("End time is before start time. Tick the overnight option if it ends the next day."); }
      return { minutes: diff, hours: Math.floor(diff / 60), remMinutes: diff % 60, decimalHours: diff / 60, seconds: diff * 60 };
    },

    gcd: function (a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { var t = b; b = a % b; a = t; } return a || 1; },
    fraction: function (n1, d1, op, n2, d2) {
      if (d1 === 0 || d2 === 0) throw new Error("Denominator cannot be zero.");
      var n, d;
      if (op === "+") { n = n1 * d2 + n2 * d1; d = d1 * d2; }
      else if (op === "-") { n = n1 * d2 - n2 * d1; d = d1 * d2; }
      else if (op === "*") { n = n1 * n2; d = d1 * d2; }
      else { if (n2 === 0) throw new Error("Cannot divide by a zero fraction."); n = n1 * d2; d = d1 * n2; }
      if (d < 0) { d = -d; n = -n; }
      var g = Calc.gcd(n, d);
      return { n: n / g, d: d / g, decimal: n / d, mixed: Math.trunc(n / g / (d / g)), rem: Math.abs(n / g) % (d / g) };
    },

    average: function (list) {
      if (!list.length) throw new Error("Enter at least one number.");
      var sorted = list.slice().sort(function (a, b) { return a - b; });
      var sum = list.reduce(function (a, b) { return a + b; }, 0);
      var mid = Math.floor(sorted.length / 2);
      var median = sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
      var freq = {}, maxF = 0;
      list.forEach(function (v) { freq[v] = (freq[v] || 0) + 1; if (freq[v] > maxF) maxF = freq[v]; });
      var modes = Object.keys(freq).filter(function (k) { return freq[k] === maxF; }).map(Number);
      if (maxF === 1) modes = [];
      return { count: list.length, sum: sum, mean: sum / list.length, median: median, modes: modes,
        min: sorted[0], max: sorted[sorted.length - 1], range: sorted[sorted.length - 1] - sorted[0] };
    },

    /* Scientific expression parser (shunting-yard). No eval. */
    scientific: function (expr, degMode) {
      var s = String(expr).replace(/\s+/g, "").replace(/×/g, "*").replace(/÷/g, "/").replace(/−/g, "-").replace(/π/g, "pi");
      if (!s) throw new Error("Enter an expression.");
      var tokens = [], i = 0;
      var funcs = ["asin", "acos", "atan", "sin", "cos", "tan", "log", "ln", "sqrt", "abs"];
      while (i < s.length) {
        var c = s[i];
        if (/[0-9.]/.test(c)) { var j = i; while (j < s.length && /[0-9.]/.test(s[j])) j++; var v = parseFloat(s.slice(i, j)); if (isNaN(v)) throw new Error("Invalid number."); tokens.push({ t: "num", v: v }); i = j; }
        else if (/[a-zA-Z]/.test(c)) {
          var matched = null;
          for (var f = 0; f < funcs.length; f++) if (s.substr(i, funcs[f].length) === funcs[f]) { matched = funcs[f]; break; }
          if (matched) { tokens.push({ t: "func", v: matched }); i += matched.length; }
          else if (s.substr(i, 2) === "pi") { tokens.push({ t: "num", v: Math.PI }); i += 2; }
          else if (c === "e") { tokens.push({ t: "num", v: Math.E }); i++; }
          else throw new Error("Unknown name near '" + c + "'.");
        }
        else if ("+-*/^()!%".indexOf(c) >= 0) { tokens.push({ t: "op", v: c }); i++; }
        else throw new Error("Unexpected character '" + c + "'.");
      }
      // implicit multiplication: 2pi, 2(3), )( , 3sin
      var out = [];
      for (var k = 0; k < tokens.length; k++) {
        var cur = tokens[k], prev = out[out.length - 1];
        if (prev && (prev.t === "num" || prev.v === ")" || prev.v === "!") && (cur.t === "num" || cur.t === "func" || cur.v === "("))
          out.push({ t: "op", v: "*" });
        out.push(cur);
      }
      tokens = out;
      var prec = { "+": 1, "-": 1, "*": 2, "/": 2, "^": 3, "u-": 4 };
      var rpn = [], stack = [], prevTok = null;
      tokens.forEach(function (tok) {
        if (tok.t === "num") rpn.push(tok);
        else if (tok.t === "func") stack.push(tok);
        else if (tok.v === "!") rpn.push({ t: "op", v: "!" });
        else if (tok.v === "%") rpn.push({ t: "op", v: "%" });
        else if (tok.v === "(") stack.push(tok);
        else if (tok.v === ")") {
          var found = false;
          while (stack.length) { var top = stack.pop(); if (top.v === "(") { found = true; break; } rpn.push(top); }
          if (!found) throw new Error("Mismatched parentheses.");
          if (stack.length && stack[stack.length - 1].t === "func") rpn.push(stack.pop());
        } else {
          var op = tok.v;
          if ((op === "-" || op === "+") && (!prevTok || prevTok.v === "(" || (prevTok.t === "op" && prevTok.v !== ")" && prevTok.v !== "!" && prevTok.v !== "%"))) {
            if (op === "-") { stack.push({ t: "op", v: "u-" }); prevTok = tok; return; }
            prevTok = tok; return;
          }
          while (stack.length) {
            var t2 = stack[stack.length - 1];
            if (t2.t === "func") { rpn.push(stack.pop()); continue; }
            if (t2.t === "op" && t2.v !== "(" && (prec[t2.v] > prec[op] || (prec[t2.v] === prec[op] && op !== "^"))) { rpn.push(stack.pop()); continue; }
            break;
          }
          stack.push({ t: "op", v: op });
        }
        prevTok = tok;
      });
      while (stack.length) { var t3 = stack.pop(); if (t3.v === "(") throw new Error("Mismatched parentheses."); rpn.push(t3); }
      var st = [];
      function fact(n) { if (n < 0 || Math.floor(n) !== n) throw new Error("Factorial needs a non-negative whole number."); var r = 1; for (var x = 2; x <= n; x++) r *= x; return r; }
      rpn.forEach(function (tok) {
        if (tok.t === "num") st.push(tok.v);
        else if (tok.t === "func") {
          if (!st.length) throw new Error("Missing value for " + tok.v + ".");
          var a = st.pop(), res;
          var toRad = degMode ? Math.PI / 180 : 1, toDeg = degMode ? 180 / Math.PI : 1;
          switch (tok.v) {
            case "sin": res = Math.sin(a * toRad); break;
            case "cos": res = Math.cos(a * toRad); break;
            case "tan": res = Math.tan(a * toRad); break;
            case "asin": res = Math.asin(a) * toDeg; break;
            case "acos": res = Math.acos(a) * toDeg; break;
            case "atan": res = Math.atan(a) * toDeg; break;
            case "log": if (a <= 0) throw new Error("log needs a positive number."); res = Math.log10(a); break;
            case "ln": if (a <= 0) throw new Error("ln needs a positive number."); res = Math.log(a); break;
            case "sqrt": if (a < 0) throw new Error("Square root of a negative number is not real."); res = Math.sqrt(a); break;
            case "abs": res = Math.abs(a); break;
          }
          st.push(res);
        } else if (tok.v === "u-") { if (!st.length) throw new Error("Missing value."); st.push(-st.pop()); }
        else if (tok.v === "!") { if (!st.length) throw new Error("Missing value."); st.push(fact(st.pop())); }
        else if (tok.v === "%") { if (!st.length) throw new Error("Missing value."); st.push(st.pop() / 100); }
        else {
          if (st.length < 2) throw new Error("Incomplete expression.");
          var b = st.pop(), a2 = st.pop();
          if (tok.v === "+") st.push(a2 + b);
          else if (tok.v === "-") st.push(a2 - b);
          else if (tok.v === "*") st.push(a2 * b);
          else if (tok.v === "/") { if (b === 0) throw new Error("Division by zero."); st.push(a2 / b); }
          else if (tok.v === "^") st.push(Math.pow(a2, b));
        }
      });
      if (st.length !== 1) throw new Error("Incomplete expression.");
      if (!isFinite(st[0])) throw new Error("Result is too large or undefined.");
      return st[0];
    },

    units: {
      length: { base: "m", list: { mm: 0.001, cm: 0.01, m: 1, km: 1000, in: 0.0254, ft: 0.3048, yd: 0.9144, mi: 1609.344 } },
      weight: { base: "kg", list: { g: 0.001, kg: 1, t: 1000, oz: 0.028349523125, lb: 0.45359237, st: 6.35029318 } },
      area: { base: "m2", list: { cm2: 0.0001, m2: 1, ha: 10000, km2: 1e6, ft2: 0.09290304, acre: 4046.8564224, mi2: 2589988.110336 } },
      volume: { base: "l", list: { ml: 0.001, l: 1, m3: 1000, gal: 3.785411784, qt: 0.946352946, pt: 0.473176473, cup: 0.2365882365, floz: 0.0295735295625 } },
      speed: { base: "kmh", list: { kmh: 1, mph: 1.609344, ms: 3.6, knot: 1.852 } }
    },
    convertUnit: function (cat, value, from, to) {
      if (cat === "temperature") {
        var c = from === "c" ? value : from === "f" ? (value - 32) * 5 / 9 : value - 273.15;
        return to === "c" ? c : to === "f" ? c * 9 / 5 + 32 : c + 273.15;
      }
      var u = Calc.units[cat];
      if (!u || !(from in u.list) || !(to in u.list)) throw new Error("Unknown unit.");
      return value * u.list[from] / u.list[to];
    },

    profitLoss: function (cost, sell, qty) {
      if (cost < 0 || sell < 0) throw new Error("Prices cannot be negative.");
      if (qty <= 0) throw new Error("Quantity must be at least 1.");
      var per = sell - cost;
      return { perUnit: per, total: per * qty, totalCost: cost * qty, totalRevenue: sell * qty,
        margin: sell === 0 ? NaN : per / sell * 100, markup: cost === 0 ? NaN : per / cost * 100,
        roi: cost === 0 ? NaN : per / cost * 100 };
    },

    fuel: function (distance, efficiency, price, roundTrip, per) {
      if (distance < 0) throw new Error("Distance cannot be negative.");
      if (efficiency <= 0) throw new Error("Fuel efficiency must be greater than zero.");
      var d = distance * (roundTrip ? 2 : 1), litres;
      if (per === "mpg") litres = (d / 1.609344) / efficiency * 3.785411784;
      else if (per === "l100") litres = d * efficiency / 100;
      else litres = d / efficiency;
      return { distance: d, litres: litres, gallons: litres / 3.785411784, cost: litres * price, costPerKm: d ? litres * price / d : 0 };
    },

    investment: function (initial, final, years) {
      if (initial <= 0) throw new Error("Initial investment must be greater than zero.");
      if (final < 0) throw new Error("Final value cannot be negative.");
      var gain = final - initial, total = gain / initial * 100;
      var ann = years > 0 ? (Math.pow(final / initial, 1 / years) - 1) * 100 : NaN;
      return { gain: gain, totalReturn: total, annualized: ann, multiple: final / initial };
    }
  };

  if (typeof module !== "undefined" && module.exports) { module.exports = Calc; return; }
  root.Calc = Calc; root.fmtNum = fmt; root.trimNum = trim; root.parseNum = num;
})(typeof window !== "undefined" ? window : this);
