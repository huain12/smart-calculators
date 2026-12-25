/* Smart Calculator Hub UI wiring */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  // theme
  try {
    var saved = localStorage.getItem("sch-theme");
    if (saved) document.documentElement.setAttribute("data-theme", saved);
  } catch (e) {}
  document.addEventListener("DOMContentLoaded", function () {
    var t = $("themeToggle");
    if (t) t.addEventListener("click", function () {
      var cur = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
      document.documentElement.setAttribute("data-theme", cur);
      try { localStorage.setItem("sch-theme", cur); } catch (e) {}
    });
    var menu = $("menuBtn"), nav = $("mainNav");
    if (menu && nav) menu.addEventListener("click", function () { nav.classList.toggle("open"); });
    // homepage search + categories
    var search = $("toolSearch");
    if (search) {
      var cards = Array.prototype.slice.call(document.querySelectorAll(".card[data-name]"));
      var activeCat = "all";
      function filter() {
        var q = search.value.trim().toLowerCase(), shown = 0;
        cards.forEach(function (c) {
          var ok = (activeCat === "all" || c.getAttribute("data-cat") === activeCat) &&
                   (!q || c.getAttribute("data-name").indexOf(q) >= 0);
          c.style.display = ok ? "" : "none"; if (ok) shown++;
        });
        var none = $("noResults"); if (none) none.style.display = shown ? "none" : "block";
      }
      search.addEventListener("input", filter);
      document.querySelectorAll(".cat-btn").forEach(function (b) {
        b.addEventListener("click", function () {
          document.querySelectorAll(".cat-btn").forEach(function (x) { x.classList.remove("active"); });
          b.classList.add("active"); activeCat = b.getAttribute("data-cat"); filter();
        });
      });
    }
    initCalculator();
  });

  function val(id) { var el = $(id); return el ? parseFloat(el.value) : NaN; }
  function str(id) { var el = $(id); return el ? el.value : ""; }
  function cur() { var el = $("currency"); return el ? el.value : "$"; }
  function money(n) { return cur() + fmtNum(n, 2); }
  function need(id, label) { var v = val(id); if (isNaN(v)) throw new Error("Please enter " + label + "."); if (Math.abs(v) > 1e15) throw new Error(label + " is too large."); return v; }
  function dateVal(id, label) { var v = str(id); if (!v) throw new Error("Please choose " + label + "."); var p = v.split("-"); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function rows(pairs) {
    return pairs.map(function (p) {
      return '<div class="result-row"><span>' + p[0] + '</span><strong>' + p[1] + "</strong></div>";
    }).join("");
  }
  function drawChart(canvas, points, label) {
    if (!canvas || !points.length) return;
    var dpr = window.devicePixelRatio || 1, w = canvas.clientWidth || 640, h = 240;
    canvas.width = w * dpr; canvas.height = h * dpr; canvas.style.height = h + "px";
    var ctx = canvas.getContext("2d"); ctx.scale(dpr, dpr);
    var dark = document.documentElement.getAttribute("data-theme") === "dark";
    var max = Math.max.apply(null, points.map(function (p) { return p.y; })) || 1;
    var min = Math.min(0, Math.min.apply(null, points.map(function (p) { return p.y; })));
    var pad = 44, iw = w - pad - 12, ih = h - 36;
    ctx.strokeStyle = dark ? "#3a3f5c" : "#d8dcf0"; ctx.fillStyle = dark ? "#aab" : "#667";
    ctx.font = "11px system-ui";
    for (var g = 0; g <= 4; g++) {
      var y = 8 + ih - ih * g / 4, v = min + (max - min) * g / 4;
      ctx.beginPath(); ctx.moveTo(pad, y); ctx.lineTo(w - 12, y); ctx.stroke();
      ctx.fillText(fmtNum(v, 0), 2, y + 3);
    }
    ctx.beginPath();
    points.forEach(function (p, i) {
      var x = pad + iw * (points.length === 1 ? 0 : i / (points.length - 1));
      var y = 8 + ih - ih * (p.y - min) / (max - min || 1);
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    });
    ctx.strokeStyle = "#6d28d9"; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.lineTo(pad + iw, 8 + ih); ctx.lineTo(pad, 8 + ih); ctx.closePath();
    ctx.fillStyle = "rgba(109,40,217,.14)"; ctx.fill();
    ctx.fillStyle = dark ? "#ccd" : "#445";
    ctx.fillText(label + " — start " + points[0].x + " → end " + points[points.length - 1].x, pad, h - 6);
  }
  function amortTable(schedule) {
    var html = '<details class="amort"><summary>Amortization schedule (' + schedule.length + ' monthly payments)</summary><div class="table-wrap"><table><thead><tr><th>Month</th><th>Payment</th><th>Principal</th><th>Interest</th><th>Balance</th></tr></thead><tbody>';
    schedule.forEach(function (r) {
      html += "<tr><td>" + r.month + "</td><td>" + money(r.payment) + "</td><td>" + money(r.principal) + "</td><td>" + money(r.interest) + "</td><td>" + money(r.balance) + "</td></tr>";
    });
    return html + "</tbody></table></div></details>";
  }

  var handlers = {
    percentage: function () {
      var mode = str("mode"), out = "";
      if (mode === "of") { var p = need("a", "the percentage"), x = need("b", "the number");
        out = rows([[fmtNum(p) + "% of " + fmtNum(x), fmtNum(Calc.percentageOf(p, x))],
          ["Remaining " + fmtNum(100 - p) + "%", fmtNum(x - Calc.percentageOf(p, x))]]); }
      else if (mode === "change") { var a = need("a", "the starting value"), b = need("b", "the new value");
        var ch = Calc.percentageChange(a, b);
        out = rows([["Percentage change", (ch >= 0 ? "+" : "") + fmtNum(ch) + "%"], ["Difference", fmtNum(b - a)]]); }
      else { var part = need("a", "the part value"), pp = need("b", "the percentage");
        out = rows([["Original whole value", fmtNum(Calc.reversePercentage(part, pp))]]); }
      return out;
    },
    age: function () {
      var r = Calc.ageYMD(dateVal("birth", "date of birth"), dateVal("on", "the second date"));
      return rows([["Exact age", r.years + " years, " + r.months + " months, " + r.days + " days"],
        ["Total months", fmtNum(r.totalMonths, 0)], ["Total weeks", fmtNum(r.totalWeeks, 0)],
        ["Total days", fmtNum(r.totalDays, 0)], ["Total hours (approx.)", fmtNum(r.totalDays * 24, 0)]]);
    },
    bmi: function () {
      var kg, m;
      if (str("units") === "metric") { kg = need("weight", "weight in kg"); m = need("height", "height in cm") / 100; }
      else { kg = need("weight", "weight in lb") * 0.45359237; m = need("height", "height in inches") * 0.0254; }
      var b = Calc.bmi(kg, m);
      var lo = 18.5 * m * m, hi = 24.9 * m * m;
      return rows([["Your BMI", fmtNum(b, 1)], ["Category (adults)", Calc.bmiCategory(b)],
        ["Healthy weight range for your height", fmtNum(lo, 1) + " – " + fmtNum(hi, 1) + " kg"]]) +
        '<p class="note">BMI is a screening measure for adults only. It does not diagnose body fat or health — athletes, pregnant people and older adults can be misclassified. Talk to a clinician for personal advice.</p>';
    },
    loan: function () {
      var r = Calc.loan(need("principal", "loan amount"), need("rate", "interest rate"), need("years", "term in years"));
      setTimeout(function () { drawChart($("chart"), r.schedule.filter(function (_, i) { return i % Math.ceil(r.schedule.length / 60 || 1) === 0 || i === r.schedule.length - 1; }).map(function (s) { return { x: "month " + s.month, y: s.balance }; }), "Remaining balance"); }, 0);
      return rows([["Monthly payment", money(r.payment)], ["Number of payments", r.months],
        ["Total interest", money(r.totalInterest)], ["Total paid", money(r.totalPaid)]]) +
        '<canvas id="chart" class="chart" aria-label="Loan balance chart"></canvas>' + amortTable(r.schedule);
    },
    mortgage: function () {
      var r = Calc.mortgage(need("price", "home price"), val("down") || 0, need("rate", "interest rate"),
        need("years", "term in years"), val("tax") || 0, val("insurance") || 0);
      setTimeout(function () { drawChart($("chart"), r.schedule.filter(function (_, i) { return i % Math.ceil(r.schedule.length / 60 || 1) === 0 || i === r.schedule.length - 1; }).map(function (s) { return { x: "month " + s.month, y: s.balance }; }), "Remaining balance"); }, 0);
      return rows([["Loan amount", money(r.principal)], ["Principal & interest / month", money(r.pi)],
        ["Property tax / month", money(r.taxMonthly)], ["Insurance / month", money(r.insMonthly)],
        ["Total monthly payment", money(r.totalMonthly)], ["Total interest over term", money(r.totalInterest)],
        ["Total cost over term", money(r.totalPaid)]]) +
        '<canvas id="chart" class="chart" aria-label="Mortgage balance chart"></canvas>' + amortTable(r.schedule);
    },
    compound: function () {
      var r = Calc.compound(need("principal", "initial balance"), val("monthly") || 0,
        need("rate", "annual rate"), need("years", "years"), parseInt(str("freq"), 10));
      setTimeout(function () { drawChart($("chart"), r.yearly.map(function (y) { return { x: "year " + y.year, y: y.balance }; }), "Balance"); }, 0);
      return rows([["Final balance (estimate)", money(r.final)], ["Total contributed", money(r.contributed)],
        ["Interest earned (estimate)", money(r.interest)]]) +
        '<canvas id="chart" class="chart" aria-label="Compound growth chart"></canvas>' +
        '<p class="note">Projection only — real returns vary and are not guaranteed.</p>';
    },
    salary: function () {
      var r = Calc.salary(need("amount", "pay amount"), str("per"), need("hours", "hours per week"), need("weeks", "weeks per year"));
      return rows([["Hourly", money(r.hourly)], ["Daily (5-day week)", money(r.daily)], ["Weekly", money(r.weekly)],
        ["Monthly", money(r.monthly)], ["Annual (gross)", money(r.annual)]]) +
        '<p class="note">Gross pay conversions only. Take-home pay depends on your country\'s tax, pension and deductions, so it is not estimated here.</p>';
    },
    discount: function () {
      var price = need("price", "original price"), r = Calc.discount(price, need("pct", "discount percentage"));
      var extra = val("extra");
      var html = rows([["You save", money(r.saved)], ["Final price", money(r.final)]]);
      if (!isNaN(extra) && extra > 0) { var r2 = Calc.discount(r.final, extra);
        html += rows([["After extra " + fmtNum(extra) + "% off", money(r2.final)], ["Total saved", money(price - r2.final)]]); }
      return html;
    },
    salestax: function () {
      var r = Calc.salesTax(need("amount", "amount"), need("rate", "tax rate"), str("mode"));
      return rows([["Price before tax", money(r.before)], ["Tax amount", money(r.tax)], ["Price after tax", money(r.after)]]);
    },
    tip: function () {
      var r = Calc.tip(need("bill", "bill amount"), need("pct", "tip percentage"), Math.max(1, Math.round(need("people", "number of people"))));
      return rows([["Tip amount", money(r.tip)], ["Total with tip", money(r.total)],
        ["Each person pays", money(r.perPerson)], ["Tip per person", money(r.tipPerPerson)]]);
    },
    datediff: function () {
      var r = Calc.dateDiff(dateVal("start", "start date"), dateVal("end", "end date"));
      return rows([["Difference", r.years + " years, " + r.months + " months, " + r.remDays + " days"],
        ["Total days", fmtNum(r.absDays, 0) + (r.days < 0 ? " (end is before start)" : "")],
        ["Total weeks", fmtNum(r.weeks, 2)], ["Total months", fmtNum(r.totalMonths, 0)],
        ["Weekdays between (Mon–Fri)", fmtNum(r.weekdays, 0)]]);
    },
    timeduration: function () {
      function mins(id, label) { var v = str(id); if (!v) throw new Error("Please enter " + label + "."); var p = v.split(":"); return (+p[0]) * 60 + (+p[1]); }
      var r = Calc.timeDuration(mins("start", "start time"), mins("end", "end time"), $("overnight").checked);
      var breakMin = val("break") || 0, net = r.minutes - breakMin;
      var html = rows([["Elapsed time", r.hours + " h " + r.remMinutes + " min"], ["Decimal hours", fmtNum(r.decimalHours, 2)],
        ["Total minutes", fmtNum(r.minutes, 0)], ["Total seconds", fmtNum(r.seconds, 0)]]);
      if (breakMin > 0) html += rows([["After " + breakMin + " min break", Math.floor(net / 60) + " h " + (net % 60) + " min (" + fmtNum(net / 60, 2) + " h)"]]);
      return html;
    },
    hoursminutes: function () {
      var h = val("hours") || 0, m = val("minutes") || 0, s = val("seconds") || 0;
      if (h < 0 || m < 0 || s < 0) throw new Error("Values cannot be negative.");
      var totalSec = h * 3600 + m * 60 + s;
      return rows([["Total hours", fmtNum(totalSec / 3600, 4)], ["Total minutes", fmtNum(totalSec / 60, 2)],
        ["Total seconds", fmtNum(totalSec, 0)],
        ["As h:mm:ss", Math.floor(totalSec / 3600) + ":" + String(Math.floor(totalSec % 3600 / 60)).padStart(2, "0") + ":" + String(Math.round(totalSec % 60)).padStart(2, "0")]]);
    },
    fraction: function () {
      var r = Calc.fraction(need("n1", "first numerator"), need("d1", "first denominator"), str("op"),
        need("n2", "second numerator"), need("d2", "second denominator"));
      var mixed = r.d !== 1 && Math.abs(r.n) > r.d ? (r.n < 0 ? "-" : "") + Math.abs(r.mixed) + " " + r.rem + "/" + r.d : "—";
      return rows([["Simplified result", r.n + "/" + r.d], ["Mixed number", mixed], ["Decimal", trimNum(r.decimal)],
        ["Percentage", fmtNum(r.decimal * 100) + "%"]]);
    },
    average: function () {
      var list = str("numbers").split(/[\s,;]+/).filter(Boolean).map(Number);
      if (list.some(isNaN)) throw new Error("Only numbers, commas and spaces are allowed.");
      var r = Calc.average(list);
      return rows([["Count", r.count], ["Sum", trimNum(r.sum)], ["Mean (average)", fmtNum(r.mean, 4)],
        ["Median", trimNum(r.median)], ["Mode", r.modes.length ? r.modes.join(", ") : "No mode (all values unique)"],
        ["Minimum", trimNum(r.min)], ["Maximum", trimNum(r.max)], ["Range", trimNum(r.range)]]);
    },
    scientific: function () {
      var expr = str("expr"); if (!expr.trim()) throw new Error("Enter an expression, for example 3*(4+5)^2.");
      var deg = str("angle") === "deg";
      var r = Calc.scientific(expr, deg);
      return rows([["Result", trimNum(r)], ["Mode", deg ? "Degrees" : "Radians"]]);
    },
    unit: function () {
      var cat = str("category"), v = need("value", "value to convert");
      var r = Calc.convertUnit(cat, v, str("from"), str("to"));
      return rows([["Result", trimNum(r) + " " + str("to")],
        ["Formula", v + " " + str("from") + " → " + trimNum(r) + " " + str("to")]]);
    },
    profitloss: function () {
      var r = Calc.profitLoss(need("cost", "cost price"), need("sell", "selling price"), need("qty", "quantity"));
      var label = r.perUnit >= 0 ? "Profit" : "Loss";
      return rows([[label + " per unit", money(Math.abs(r.perUnit))], ["Total " + label.toLowerCase(), money(Math.abs(r.total))],
        ["Total cost", money(r.totalCost)], ["Total revenue", money(r.totalRevenue)],
        ["Margin (on selling price)", isNaN(r.margin) ? "—" : fmtNum(r.margin) + "%"],
        ["Markup / ROI (on cost)", isNaN(r.markup) ? "—" : fmtNum(r.markup) + "%"]]);
    },
    fuel: function () {
      var r = Calc.fuel(need("distance", "distance in km"), need("efficiency", "fuel efficiency"),
        need("price", "fuel price per litre"), $("roundtrip").checked, str("per"));
      return rows([["Trip distance", fmtNum(r.distance, 1) + " km"], ["Fuel needed", fmtNum(r.litres) + " litres (" + fmtNum(r.gallons) + " US gal)"],
        ["Trip fuel cost", money(r.cost)], ["Cost per km", money(r.costPerKm)]]);
    },
    investment: function () {
      var r = Calc.investment(need("initial", "initial investment"), need("final", "final value"), val("years") || 0);
      return rows([["Gain / loss", money(r.gain)], ["Total return", fmtNum(r.totalReturn) + "%"],
        ["Annualized return (CAGR)", isNaN(r.annualized) ? "Enter years to calculate" : fmtNum(r.annualized) + "% per year"],
        ["Growth multiple", fmtNum(r.multiple, 3) + "×"]]) +
        '<p class="note">Past or hypothetical returns are estimates only and do not guarantee future performance.</p>';
    }
  };

  function initCalculator() {
    var form = $("calcForm"); if (!form) return;
    var kind = form.getAttribute("data-calc"), result = $("result"), error = $("error");
    function run() {
      try {
        error.textContent = ""; error.style.display = "none";
        result.innerHTML = handlers[kind]();
        result.style.display = "block";
      } catch (e) {
        result.style.display = "none";
        error.textContent = e.message; error.style.display = "block";
      }
    }
    form.addEventListener("submit", function (e) { e.preventDefault(); run(); });
    form.addEventListener("input", function () { run(); });
    form.addEventListener("change", function () { run(); });
    var reset = $("resetBtn");
    if (reset) reset.addEventListener("click", function () { form.reset(); run(); });
    var copy = $("copyBtn");
    if (copy) copy.addEventListener("click", function () {
      var text = result.innerText.trim();
      if (!text) return;
      function done() { copy.textContent = "Copied ✓"; setTimeout(function () { copy.textContent = "Copy Result"; }, 1600); }
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, function () { fallback(); });
      else fallback();
      function fallback() {
        var ta = document.createElement("textarea"); ta.value = text; document.body.appendChild(ta);
        ta.select(); try { document.execCommand("copy"); done(); } catch (e) { copy.textContent = "Select & copy manually"; }
        document.body.removeChild(ta);
      }
    });
    // unit converter option lists
    if (kind === "unit") setupUnits(run);
    if (kind === "bmi") setupBmi(run);
    if (kind === "percentage") setupPercentage(run);
    run();
  }
  function setupUnits(run) {
    var labels = { mm: "Millimetres (mm)", cm: "Centimetres (cm)", m: "Metres (m)", km: "Kilometres (km)", in: "Inches (in)", ft: "Feet (ft)", yd: "Yards (yd)", mi: "Miles (mi)",
      g: "Grams (g)", kg: "Kilograms (kg)", t: "Tonnes (t)", oz: "Ounces (oz)", lb: "Pounds (lb)", st: "Stone (st)",
      cm2: "Square cm (cm²)", m2: "Square metres (m²)", ha: "Hectares (ha)", km2: "Square km (km²)", ft2: "Square feet (ft²)", acre: "Acres", mi2: "Square miles (mi²)",
      ml: "Millilitres (ml)", l: "Litres (l)", m3: "Cubic metres (m³)", gal: "US gallons (gal)", qt: "US quarts (qt)", pt: "US pints (pt)", cup: "US cups", floz: "Fluid ounces (fl oz)",
      kmh: "km per hour (km/h)", mph: "Miles per hour (mph)", ms: "Metres per second (m/s)", knot: "Knots",
      c: "Celsius (°C)", f: "Fahrenheit (°F)", k: "Kelvin (K)" };
    var sets = { length: ["mm", "cm", "m", "km", "in", "ft", "yd", "mi"], weight: ["g", "kg", "t", "oz", "lb", "st"],
      temperature: ["c", "f", "k"], area: ["cm2", "m2", "ha", "km2", "ft2", "acre", "mi2"],
      volume: ["ml", "l", "m3", "gal", "qt", "pt", "cup", "floz"], speed: ["kmh", "mph", "ms", "knot"] };
    function fill() {
      var cat = $("category").value, list = sets[cat];
      ["from", "to"].forEach(function (id, idx) {
        var sel = $(id); sel.innerHTML = list.map(function (u) { return '<option value="' + u + '">' + labels[u] + "</option>"; }).join("");
        sel.selectedIndex = idx === 0 ? Math.min(2, list.length - 1) : Math.min(3, list.length - 1);
      });
    }
    $("category").addEventListener("change", function () { fill(); run(); });
    var swap = $("swapBtn");
    if (swap) swap.addEventListener("click", function () { var f = $("from").value; $("from").value = $("to").value; $("to").value = f; run(); });
    fill();
  }
  function setupBmi(run) {
    $("units").addEventListener("change", function () {
      var metric = $("units").value === "metric";
      $("weightLabel").textContent = metric ? "Weight (kg)" : "Weight (lb)";
      $("heightLabel").textContent = metric ? "Height (cm)" : "Height (inches)";
      $("weight").value = metric ? 70 : 154; $("height").value = metric ? 175 : 69;
      run();
    });
  }
  function setupPercentage(run) {
    var labels = { of: ["Percentage (%)", "Of this number"], change: ["Starting value", "New value"], reverse: ["Part value (result)", "That is this percentage (%)"] };
    $("mode").addEventListener("change", function () {
      $("aLabel").textContent = labels[$("mode").value][0];
      $("bLabel").textContent = labels[$("mode").value][1];
      run();
    });
  }
})();
