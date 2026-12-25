/* =============================================================
   Elite Butchery — CATALOG MARKUP
   Turns the product list into the shop cards, the price list and the
   structured data search engines read. No page access in here, so the
   same code runs in the browser (app.js) and in tools/prerender.js.
   ============================================================= */
(function (w) {
  "use strict";
  var S = w.Store;
  var SITE = "https://elitebutchery.co.ke/";

  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function isEach(p) { return !!p && p.unit === "each"; }
  function unitLabel(p) { return isEach(p) ? "each" : "per kg"; }
  function priceText(p) { return (p.priceFrom ? "from " : "") + S.format(p.price); }
  function qtyText(p, n) {
    n = Math.round(n * 100) / 100;
    if (!isEach(p)) return n + " kg";
    if (n === 0.5) return "Half";
    return (n % 1 === 0.5 ? Math.floor(n) + "½" : n) + (n === 1 ? " pc" : " pcs");
  }

  /* "Open daily: 9:00am – 11:00pm" -> minutes after midnight, and tidy labels */
  function parseHours(text) {
    var m = /(\d{1,2})(?::(\d{2}))?\s*(am|pm)\s*[–—-]\s*(\d{1,2})(?::(\d{2}))?\s*(am|pm)/i.exec(text || "");
    if (!m) return null;
    function side(h, mm, ap) {
      return { mins: ((+h % 12) + (/pm/i.test(ap) ? 12 : 0)) * 60 + (+mm || 0), label: h + (+mm ? ":" + mm : "") + ap.toLowerCase() };
    }
    return { from: side(m[1], m[2], m[3]), to: side(m[4], m[5], m[6]) };
  }

  /* products by category, in the order they first appear */
  function grouped(products) {
    var order = [], groups = {};
    products.forEach(function (p) {
      var c = p.category || "Other";
      if (!groups[c]) { groups[c] = []; order.push(c); }
      groups[c].push(p);
    });
    return { order: order, groups: groups };
  }

  function cardHtml(p) {
    var out = p.available === false, id = esc(p.id), first = p.start || p.min || 0.5;
    return '<article class="card' + (out ? ' out' : '') + '" id="cut-' + id + '">'
      + '<div class="hang">'
      + '<svg class="hook" viewBox="0 0 28 60" aria-hidden="true"><use href="#hook"/></svg>'
      + '<div class="art">'
      +   (p.tag ? '<span class="tagchip">' + esc(p.tag) + '</span>' : '')
      +   (out ? '<span class="outchip">Out of stock</span>' : '')
      +   S.icon(p.art).replace("<svg ", '<svg aria-hidden="true" ')
      +   (p.img ? '<img class="art-photo" src="' + esc(p.img) + '" alt="' + esc(p.name) + '" width="720" height="450" loading="lazy" />' : '')
      + '</div>'
      + '<div class="body">'
      +   '<div class="top"><div><h3>' + esc(p.name) + '</h3>' + (p.swahili ? '<span class="sw">' + esc(p.swahili) + '</span>' : '') + '</div>'
      +     '<span class="price num">' + (p.priceFrom ? '<small>from</small>' : '') + S.format(p.price) + '<small>' + unitLabel(p) + '</small></span></div>'
      +   '<p class="desc">' + esc(p.desc) + '</p>'
      +   (out ? '<button class="btn btn--ghost btn--block" disabled>Unavailable</button>'
            : '<div class="buy">'
              + '<div class="stepper" role="group" aria-label="Quantity for ' + esc(p.name) + '">'
              +   '<button type="button" data-step="' + id + '" data-d="-1" aria-label="Less">−</button>'
              +   '<span class="val num" data-val="' + id + '" data-qty="' + first + '" aria-live="polite">' + qtyText(p, first) + '</span>'
              +   '<button type="button" data-step="' + id + '" data-d="1" aria-label="More">+</button>'
              + '</div>'
              + '<button class="btn" type="button" data-add="' + id + '" aria-label="Add ' + esc(p.name) + ' to your order">Add</button>'
            + '</div>')
      + '</div></div></article>';
  }

  function shopHtml(products) {
    var g = grouped(products);
    return g.order.map(function (cat) {
      var list = g.groups[cat], low = Math.min.apply(null, list.map(function (p) { return Number(p.price) || 0; }));
      return '<div class="cat-group">'
        + '<h3 class="cat-head">' + esc(cat) + ' <small class="num">' + list.length + (list.length === 1 ? " cut" : " cuts") + ', from ' + S.format(low) + '</small></h3>'
        + '<div class="cat-grid">' + list.map(cardHtml).join("\n") + '</div></div>';
    }).join("\n");
  }

  function priceListHtml(products) {
    var g = grouped(products);
    return g.order.map(function (cat) {
      return '<div class="pl-group"><table class="pricelist"><caption>' + esc(cat) + '</caption>'
        + '<thead class="vh"><tr><th scope="col">Cut</th><th scope="col">Price</th></tr></thead><tbody>'
        + g.groups[cat].map(function (p) {
            return '<tr' + (p.available === false ? ' class="pl-out"' : '') + '>'
              + '<td class="pl-name">' + esc(p.name) + (p.swahili ? ' <span>(' + esc(p.swahili) + ')</span>' : '') + (p.priceNote ? ' <span>· ' + esc(p.priceNote) + '</span>' : '') + '</td>'
              + '<td class="pl-price num">' + (p.priceFrom ? '<em>from</em> ' : '') + S.format(p.price) + (isEach(p) ? ' <em>each</em>' : ' <em>/kg</em>') + (p.available === false ? ' <em>· out</em>' : '') + '</td></tr>';
          }).join("\n")
        + '</tbody></table></div>';
    }).join("\n");
  }

  /* schema.org description of the shop and every cut, as a JSON string */
  function jsonLd(b, products) {
    function hhmm(m) { return ("0" + Math.floor(m / 60)).slice(-2) + ":" + ("0" + m % 60).slice(-2); }
    var place = String(b.location || "").split(",").map(function (x) { return x.trim(); }), hours = parseHours(b.hours);
    var prices = products.map(function (p) { return Number(p.price) || 0; });
    var shop = {
      "@type": "Store", "@id": SITE + "#shop", name: b.name, description: b.tagline, url: SITE,
      logo: SITE + "assets/img/logo.png", image: SITE + "assets/img/share.jpg",
      telephone: String(b.phone || "").replace(/[^\d+]/g, ""),
      address: { "@type": "PostalAddress", addressLocality: place[0], addressRegion: place[1] || place[0], addressCountry: "KE" },
      areaServed: { "@type": "City", name: "Nairobi" },
      currenciesAccepted: "KES", paymentAccepted: b.mpesaTill ? "Pay on delivery, M-Pesa" : "Pay on delivery",
      priceRange: S.format(Math.min.apply(null, prices)) + " - " + S.format(Math.max.apply(null, prices))
    };
    if (b.maps) shop.hasMap = b.maps;
    if (b.estYear) shop.foundingDate = String(b.estYear);
    if (hours) shop.openingHoursSpecification = {
      "@type": "OpeningHoursSpecification", opens: hhmm(hours.from.mins), closes: hhmm(hours.to.mins),
      dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]
    };
    var cuts = products.map(function (p) {
      var stock = "https://schema.org/" + (p.available === false ? "OutOfStock" : "InStock"), url = SITE + "#cut-" + p.id;
      var offer = p.priceFrom
        ? { "@type": "AggregateOffer", lowPrice: p.price, priceCurrency: "KES", availability: stock, url: url, seller: { "@id": SITE + "#shop" } }
        : { "@type": "Offer", price: p.price, priceCurrency: "KES", availability: stock, url: url, seller: { "@id": SITE + "#shop" },
            priceSpecification: { "@type": "UnitPriceSpecification", price: p.price, priceCurrency: "KES",
              referenceQuantity: { "@type": "QuantitativeValue", value: 1, unitCode: isEach(p) ? "C62" : "KGM" } } };
      var out = { "@type": "Product", "@id": url, name: p.name, category: p.category, description: p.desc, offers: offer };
      if (p.swahili) out.alternateName = p.swahili;
      if (p.img) out.image = SITE + p.img;
      return out;
    });
    return JSON.stringify({ "@context": "https://schema.org", "@graph": [shop, { "@type": "WebSite", "@id": SITE + "#site", name: b.name, url: SITE, publisher: { "@id": SITE + "#shop" } }].concat(cuts) }).replace(/</g, "\\u003c");
  }

  w.Catalog = { esc: esc, isEach: isEach, unitLabel: unitLabel, priceText: priceText, qtyText: qtyText, parseHours: parseHours,
    grouped: grouped, shopHtml: shopHtml, priceListHtml: priceListHtml, jsonLd: jsonLd };
})(window);
