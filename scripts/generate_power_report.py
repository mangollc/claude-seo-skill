#!/usr/bin/env python3
"""
Power Report generator — renders a branded, color-coded SEO/AEO/AIO/GEO/SXO
audit as both a PDF and a self-contained HTML file.

Usage:
    python3 generate_power_report.py --data report.json \
        --out-pdf report.pdf --out-html report.html

    # Write a sample data file you can copy / inspect the schema:
    python3 generate_power_report.py --emit-sample sample.json

The command /power_report compiles the audit into the JSON schema below and
then calls this script to produce the deliverables.
"""

import argparse
import base64
import json
import os
from datetime import date

from reportlab.lib.pagesizes import letter
from reportlab.lib.colors import HexColor
from reportlab.pdfgen import canvas

# ---------------------------------------------------------------------------
# BRAND CONFIG  —  edit these to re-skin the report
# ---------------------------------------------------------------------------
BRAND = {
    "name": "AppDesign360",
    "url": "appdesign360.com",
    "tagline": "We design web, mobile & software solutions for growth.",
    "badge": "Veteran-Owned  •  Certified SDVOSB",
    "logo_path": os.path.join(os.path.dirname(__file__), "assets", "appdesign360-logo.png"),
    # Colors pulled from the AppDesign360 logo
    "primary": "#1E5389",      # brand navy
    "primary_dark": "#16406B",
    "accent": "#008000",       # brand green
}

# Status palette (color-coding for scores / good / warn / broken)
GOOD = HexColor("#16A34A")
WARN = HexColor("#F59E0B")
BAD = HexColor("#DC2626")

PRIMARY = HexColor(BRAND["primary"])
PRIMARY_DARK = HexColor(BRAND["primary_dark"])
ACCENT = HexColor(BRAND["accent"])
INK = HexColor("#1F2937")
MUTED = HexColor("#6B7280")
WHITE = HexColor("#FFFFFF")
CARD = HexColor("#F8FAFC")
BORDER = HexColor("#E5E7EB")
TRACK = HexColor("#E5E7EB")

W, H = letter
MARGIN = 54

SECTION_BLURB = {
    "SEO": "Search Engine Optimization — classic organic visibility",
    "AEO": "Answer Engine Optimization — snippets, PAA, FAQ & voice",
    "AIO": "AI Overviews Optimization — Google's AI answer box",
    "GEO": "Generative Engine Optimization — ChatGPT, Perplexity, Gemini, Grok, Claude",
    "SXO": "Search Experience Optimization — speed, UX & conversion",
}


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------
def score_color(score):
    if score >= 80:
        return GOOD
    if score >= 60:
        return WARN
    return BAD


def grade(score):
    if score >= 90:
        return "A"
    if score >= 80:
        return "B"
    if score >= 70:
        return "C"
    if score >= 60:
        return "D"
    return "F"


def status_word(score):
    if score >= 80:
        return "Strong"
    if score >= 60:
        return "Needs Work"
    return "Critical"


def wrap(c, text, font, size, max_w):
    c.setFont(font, size)
    words, lines, cur = text.split(), [], ""
    for w in words:
        trial = (cur + " " + w).strip()
        if c.stringWidth(trial, font, size) <= max_w:
            cur = trial
        else:
            if cur:
                lines.append(cur)
            # Split a word that is wider than the line, such as a long address.
            while len(w) > 1 and c.stringWidth(w, font, size) > max_w:
                n = 1
                while c.stringWidth(w[:n + 1], font, size) <= max_w:
                    n += 1
                lines.append(w[:n])
                w = w[n:]
            cur = w
    if cur:
        lines.append(cur)
    return lines


def rrect(c, x, y, w, h, r, fill=None, stroke=None, lw=1):
    if fill is not None:
        c.setFillColor(fill)
    if stroke is not None:
        c.setStrokeColor(stroke)
        c.setLineWidth(lw)
    c.roundRect(x, y, w, h, r, fill=1 if fill is not None else 0,
                stroke=1 if stroke is not None else 0)


def chip(c, x, y, text, color, text_color=WHITE, pad=7, size=8):
    c.setFont("Helvetica-Bold", size)
    tw = c.stringWidth(text, "Helvetica-Bold", size)
    w = tw + pad * 2
    rrect(c, x, y, w, size + 8, (size + 8) / 2, fill=color)
    c.setFillColor(text_color)
    c.drawString(x + pad, y + 4, text)
    return w


def score_ring(c, cx, cy, r, score, lw=10, show_grade=True):
    col = score_color(score)
    # track
    c.setStrokeColor(TRACK)
    c.setLineWidth(lw)
    c.setLineCap(1)
    c.circle(cx, cy, r, stroke=1, fill=0)
    # progress arc (start at top, clockwise)
    if score > 0:
        c.setStrokeColor(col)
        path = c.beginPath()
        path.arc(cx - r, cy - r, cx + r, cy + r, 90, -(score / 100.0) * 360.0)
        c.drawPath(path, stroke=1, fill=0)
    # center label
    c.setFillColor(col)
    c.setFont("Helvetica-Bold", r * 0.7)
    c.drawCentredString(cx, cy - r * 0.18, str(int(score)))
    if show_grade:
        c.setFillColor(MUTED)
        c.setFont("Helvetica-Bold", r * 0.32)
        c.drawCentredString(cx, cy - r * 0.6, grade(score))


def footer(c, page_num):
    c.setStrokeColor(BORDER)
    c.setLineWidth(0.75)
    c.line(MARGIN, 40, W - MARGIN, 40)
    c.setFillColor(MUTED)
    c.setFont("Helvetica", 8)
    c.drawString(MARGIN, 28, f"Prepared by {BRAND['name']}  ·  {BRAND['url']}")
    c.drawRightString(W - MARGIN, 28, f"Page {page_num}")


def draw_logo(c, x, y, target_w):
    try:
        from reportlab.lib.utils import ImageReader
        img = ImageReader(BRAND["logo_path"])
        iw, ih = img.getSize()
        ratio = ih / iw
        c.drawImage(img, x, y, width=target_w, height=target_w * ratio,
                    mask="auto", preserveAspectRatio=True)
        return target_w * ratio
    except Exception:
        c.setFillColor(PRIMARY)
        c.setFont("Helvetica-Bold", 22)
        c.drawString(x, y, BRAND["name"])
        return 22


# ---------------------------------------------------------------------------
# PDF pages
# ---------------------------------------------------------------------------
def cover_page(c, data):
    client = data["client"]
    # top logo
    lh = draw_logo(c, MARGIN, H - MARGIN - 46, 190)

    # title
    c.setFillColor(INK)
    c.setFont("Helvetica-Bold", 30)
    c.drawString(MARGIN, H - 200, "Search Visibility Audit")
    c.setFillColor(PRIMARY)
    c.setFont("Helvetica-Bold", 15)
    c.drawString(MARGIN, H - 224, "SEO  ·  AEO  ·  AIO  ·  GEO  ·  SXO")

    # client card
    cy = H - 250
    rrect(c, MARGIN, cy - 96, W - 2 * MARGIN, 84, 10, fill=CARD, stroke=BORDER)
    c.setFillColor(MUTED)
    c.setFont("Helvetica-Bold", 9)
    c.drawString(MARGIN + 18, cy - 34, "PREPARED FOR")
    c.setFillColor(INK)
    c.setFont("Helvetica-Bold", 18)
    c.drawString(MARGIN + 18, cy - 58, client.get("name", "—"))
    c.setFillColor(PRIMARY)
    c.setFont("Helvetica", 11)
    c.drawString(MARGIN + 18, cy - 78, client.get("domain", ""))
    c.setFillColor(MUTED)
    c.setFont("Helvetica", 10)
    c.drawRightString(W - MARGIN - 18, cy - 78,
                      client.get("date", date.today().isoformat()))

    # big composite ring
    comp = data["composite_score"]
    rcx, rcy = W / 2, 300
    score_ring(c, rcx, rcy, 96, comp, lw=20)
    c.setFillColor(INK)
    c.setFont("Helvetica-Bold", 13)
    c.drawCentredString(rcx, rcy - 132, "OVERALL SEARCH VISIBILITY SCORE")
    c.setFillColor(score_color(comp))
    c.setFont("Helvetica-Bold", 11)
    c.drawCentredString(rcx, rcy - 150, status_word(comp).upper())

    # brand footer band
    rrect(c, 0, 0, W, 78, 0, fill=PRIMARY)
    c.setFillColor(WHITE)
    c.setFont("Helvetica-Bold", 12)
    c.drawCentredString(W / 2, 48, BRAND["name"])
    c.setFont("Helvetica", 9)
    c.drawCentredString(W / 2, 33, BRAND["tagline"])
    c.setFillColor(HexColor("#BBD3E8"))
    c.setFont("Helvetica-Bold", 8)
    c.drawCentredString(W / 2, 18, BRAND["badge"] + "   ·   " + BRAND["url"])
    c.showPage()


def overview_page(c, data, page_num):
    c.setFillColor(INK)
    c.setFont("Helvetica-Bold", 20)
    c.drawString(MARGIN, H - MARGIN - 6, "Executive Summary")
    c.setFillColor(MUTED)
    c.setFont("Helvetica", 10)
    summary_lines = wrap(c, data.get("executive_summary", ""), "Helvetica", 10, W - 2 * MARGIN)
    for i, line in enumerate(summary_lines):
        c.drawString(MARGIN, H - MARGIN - 26 - i * 13, line)

    # section score rows (start below the summary, however long it is)
    top = min(H - MARGIN - 90, H - MARGIN - 26 - len(summary_lines) * 13 - 18)
    row_h = 74
    for i, s in enumerate(data["sections"]):
        y = top - i * row_h
        rrect(c, MARGIN, y - row_h + 12, W - 2 * MARGIN, row_h - 10, 9,
              fill=CARD, stroke=BORDER)
        # left accent bar in status color
        rrect(c, MARGIN, y - row_h + 12, 6, row_h - 10, 3, fill=score_color(s["score"]))
        # ring
        score_ring(c, MARGIN + 48, y - 21, 24, s["score"], lw=6, show_grade=False)
        # key + name
        c.setFillColor(PRIMARY)
        c.setFont("Helvetica-Bold", 15)
        c.drawString(MARGIN + 86, y - 12, s["key"])
        c.setFillColor(INK)
        c.setFont("Helvetica-Bold", 11)
        # name only — the full blurb overruns the status chip
        c.drawString(MARGIN + 130, y - 12, SECTION_BLURB.get(s["key"], s.get("name", "")).split(" — ")[0])
        c.setFillColor(MUTED)
        c.setFont("Helvetica", 9)
        for j, line in enumerate(wrap(c, s.get("summary", ""), "Helvetica", 9,
                                      W - 2 * MARGIN - 230)[:2]):
            c.drawString(MARGIN + 130, y - 28 - j * 11, line)
        # status chip
        chip(c, W - MARGIN - 92, y - 18, f"{int(s['score'])}/100  {grade(s['score'])}",
             score_color(s["score"]))

    footer(c, page_num)
    c.showPage()


def section_page(c, s, page_num):
    key = s["key"]
    # header band
    rrect(c, 0, H - 86, W, 86, 0, fill=PRIMARY)
    c.setFillColor(WHITE)
    c.setFont("Helvetica-Bold", 30)
    c.drawString(MARGIN, H - 50, key)
    c.setFont("Helvetica", 10)
    c.setFillColor(HexColor("#CFE0F0"))
    for i, line in enumerate(wrap(c, SECTION_BLURB.get(key, s.get("name", "")),
                                  "Helvetica", 10, W - 2 * MARGIN - 130)[:2]):
        c.drawString(MARGIN, H - 66 - i * 12, line)
    # score ring on band (white track for contrast)
    rcx, rcy = W - MARGIN - 40, H - 43
    c.setStrokeColor(HexColor("#3A6E9E"))
    c.setLineWidth(8)
    c.setLineCap(1)
    c.circle(rcx, rcy, 28, stroke=1, fill=0)
    if s["score"] > 0:
        c.setStrokeColor(WHITE if s["score"] >= 60 else HexColor("#FCA5A5"))
        path = c.beginPath()
        path.arc(rcx - 28, rcy - 28, rcx + 28, rcy + 28, 90, -(s["score"] / 100.0) * 360.0)
        c.drawPath(path, stroke=1, fill=0)
    c.setFillColor(WHITE)
    c.setFont("Helvetica-Bold", 20)
    c.drawCentredString(rcx, rcy - 6, str(int(s["score"])))

    y = H - 120
    # summary
    c.setFillColor(INK)
    c.setFont("Helvetica-Oblique", 10)
    for line in wrap(c, s.get("summary", ""), "Helvetica-Oblique", 10, W - 2 * MARGIN):
        c.drawString(MARGIN, y, line)
        y -= 13
    y -= 8

    def block(title, items, color, glyph, cap):
        nonlocal y
        if y < 130:
            return
        c.setFillColor(color)
        c.setFont("Helvetica-Bold", 12)
        c.drawString(MARGIN, y, f"{glyph}  {title}")
        y -= 18
        if not items:
            c.setFillColor(MUTED)
            c.setFont("Helvetica-Oblique", 9)
            c.drawString(MARGIN + 16, y, "None identified.")
            y -= 16
            return
        for it in items[:cap]:
            if y < 70:
                break
            is_fix = isinstance(it, dict)
            text = it["action"] if is_fix else str(it)
            c.setFillColor(color)
            c.setFont("Helvetica-Bold", 10)
            c.drawString(MARGIN + 6, y, glyph[0] if not is_fix else "→")
            lines = wrap(c, text, "Helvetica", 9.5, W - 2 * MARGIN - (175 if is_fix else 150))
            c.setFillColor(INK)
            c.setFont("Helvetica", 9.5)
            for k, line in enumerate(lines[:2]):
                c.drawString(MARGIN + 20, y, line)
                if k < len(lines) - 1:
                    y -= 12
            if is_fix:
                ix = W - MARGIN - 132
                ix += chip(c, ix, y - 1, f"impact: {it.get('impact','?')}",
                           score_color({"high": 90, "medium": 70, "low": 50}
                                       .get(it.get("impact"), 70)), size=7) + 4
                chip(c, ix, y - 1, f"effort: {it.get('effort','?')}",
                     MUTED, size=7)
            y -= 16
        extra = len(items) - cap
        if extra > 0:
            c.setFillColor(MUTED)
            c.setFont("Helvetica-Oblique", 8.5)
            c.drawString(MARGIN + 20, y, f"…and {extra} more (full list in JSON export)")
            y -= 14
        y -= 8

    block("What's Working", s.get("good", []), GOOD, "✓", 6)
    block("What's Broken", s.get("broken", []), BAD, "✕", 6)
    block("Priority Fixes", s.get("fixes", []), WARN, "→", 7)

    footer(c, page_num)
    c.showPage()


# ---------------------------------------------------------------------------
# Optional extra pages  (data["extra_pages"] — rendered after the sections)
#   {"type": "table", "title", "subtitle", "columns": [...], "widths": [fractions],
#    "rows": [[cells] | {"cells": [...], "status": "good|warn|bad"}],
#    "status_col": index, "note": "..."}
#   {"type": "roadmap", "title", "subtitle", "phases": [{"name", "goal", "items": [...]}]}
# ---------------------------------------------------------------------------
STATUS = {"good": GOOD, "warn": WARN, "bad": BAD}


def page_header(c, title, subtitle):
    rrect(c, 0, H - 86, W, 86, 0, fill=PRIMARY)
    c.setFillColor(WHITE)
    c.setFont("Helvetica-Bold", 22)
    c.drawString(MARGIN, H - 46, title)
    c.setFillColor(HexColor("#CFE0F0"))
    for i, line in enumerate(wrap(c, subtitle, "Helvetica", 10, W - 2 * MARGIN)[:2]):
        c.drawString(MARGIN, H - 64 - i * 12, line)


def page_note(c, note, y):
    c.setFillColor(MUTED)
    for line in wrap(c, note, "Helvetica-Oblique", 8.5, W - 2 * MARGIN):
        c.drawString(MARGIN, y, line)
        y -= 11


def continue_page(c, title, page_num):
    """Close this page and start the next one for the same table or roadmap. Return its number."""
    footer(c, page_num)
    c.showPage()
    page_header(c, title, "Continued from the previous page")
    return page_num + 1


def table_pages(c, p, page_num):
    """Draw the table on as many pages as it needs. Return the last page number."""
    page_header(c, p["title"], p.get("subtitle", ""))
    cols = p["columns"]
    tw = W - 2 * MARGIN
    widths = [f * tw for f in p.get("widths", [1.0 / len(cols)] * len(cols))]
    sc = p.get("status_col")

    def column_names():
        y = H - 116
        rrect(c, MARGIN, y - 7, tw, 20, 4, fill=CARD, stroke=BORDER)
        c.setFillColor(MUTED)
        c.setFont("Helvetica-Bold", 7.5)
        x = MARGIN
        for col, w in zip(cols, widths):
            c.drawString(x + 6, y, col.upper())
            x += w
        return y - 24

    y = column_names()
    for row in p["rows"]:
        cells = row["cells"] if isinstance(row, dict) else row
        status = row.get("status") if isinstance(row, dict) else None
        # Measure in the font that draws the cell: the first column is bold.
        wrapped = [wrap(c, str(t), "Helvetica" if k else "Helvetica-Bold", 8.5, w - 12)
                   for k, (t, w) in enumerate(zip(cells, widths))]
        rh = max(len(l) for l in wrapped) * 11 + 9
        if y - rh < 100:
            page_num = continue_page(c, p["title"], page_num)
            y = column_names()
        x = MARGIN
        for k, (lines, w) in enumerate(zip(wrapped, widths)):
            if k == sc and status:
                chip(c, x + 4, y - 4, str(cells[k]), STATUS.get(status, MUTED), size=7.5)
            else:
                c.setFillColor(INK if k == 0 else HexColor("#374151"))
                c.setFont("Helvetica-Bold" if k == 0 else "Helvetica", 8.5)
                for j, line in enumerate(lines):
                    c.drawString(x + 6, y - j * 11, line)
            x += w
        y -= rh
        c.setStrokeColor(BORDER)
        c.setLineWidth(0.5)
        c.line(MARGIN, y + 7, W - MARGIN, y + 7)
    if p.get("note"):
        page_note(c, p["note"], min(y - 6, 88))
    footer(c, page_num)
    c.showPage()
    return page_num


def roadmap_pages(c, p, page_num):
    """Draw the roadmap on as many pages as it needs. Return the last page number."""
    page_header(c, p["title"], p.get("subtitle", ""))
    y = H - 118
    low = 100 if p.get("note") else 70  # a note needs room above the footer
    phase_colors = [BAD, WARN, GOOD]
    for i, ph in enumerate(p["phases"]):
        col = phase_colors[i % len(phase_colors)]
        items = [wrap(c, it, "Helvetica", 9.5, W - 2 * MARGIN - 22) for it in ph.get("items", [])]
        goal = wrap(c, ph.get("goal") or "", "Helvetica-Oblique", 9, W - 2 * MARGIN)
        # Keep the name and the goal of a phase on the same page as its first item.
        if y - 22 - 12 * sum(len(lines) for lines in [goal, *items[:1]]) < low:
            page_num = continue_page(c, p["title"], page_num)
            y = H - 118
        chip(c, MARGIN, y - 4, ph["name"], col, size=9)
        y -= 20
        if goal:
            c.setFillColor(MUTED)
            c.setFont("Helvetica-Oblique", 9)
            for line in goal:
                c.drawString(MARGIN, y, line)
                y -= 12
            y -= 2
        for lines in items:
            if y - len(lines) * 12 < low:
                page_num = continue_page(c, p["title"], page_num)
                y = H - 118
                chip(c, MARGIN, y - 4, ph["name"], col, size=9)
                y -= 20
            c.setFillColor(col)
            c.setFont("Helvetica-Bold", 10)
            c.drawString(MARGIN + 6, y, "→")
            c.setFillColor(INK)
            c.setFont("Helvetica", 9.5)
            for line in lines:
                c.drawString(MARGIN + 22, y, line)
                y -= 12
            y -= 3
        y -= 12
    if p.get("note"):
        page_note(c, p["note"], min(y - 6, 88))
    footer(c, page_num)
    c.showPage()
    return page_num


def build_pdf(data, path):
    c = canvas.Canvas(path, pagesize=letter)
    c.setTitle(f"Search Visibility Audit — {data['client'].get('name','')}")
    c.setAuthor(BRAND["name"])
    cover_page(c, data)
    pn = 2
    overview_page(c, data, pn)
    for s in data["sections"]:
        pn += 1
        section_page(c, s, pn)
    for p in data.get("extra_pages", []):
        pn = (roadmap_pages if p.get("type") == "roadmap" else table_pages)(c, p, pn + 1)
    c.save()


# ---------------------------------------------------------------------------
# HTML (self-contained, in-terminal previewable)
# ---------------------------------------------------------------------------
def html_color(score):
    return "#16A34A" if score >= 80 else "#F59E0B" if score >= 60 else "#DC2626"


def build_html(data, path):
    client = data["client"]
    logo_b64 = ""
    try:
        with open(BRAND["logo_path"], "rb") as f:
            logo_b64 = base64.b64encode(f.read()).decode()
    except Exception:
        pass
    logo_html = (f'<img src="data:image/png;base64,{logo_b64}" alt="{BRAND["name"]}" style="height:46px">'
                 if logo_b64 else f'<strong style="font-size:24px;color:{BRAND["primary"]}">{BRAND["name"]}</strong>')

    def ring(score, size=120):
        col = html_color(score)
        deg = score / 100 * 360
        return (f'<div class="ring" style="width:{size}px;height:{size}px;'
                f'background:conic-gradient({col} {deg}deg,#E5E7EB 0deg)">'
                f'<div class="ring-in" style="width:{size-20}px;height:{size-20}px">'
                f'<span style="color:{col};font-size:{size*0.3}px;font-weight:800">{int(score)}</span>'
                f'<small style="color:#6B7280">{grade(score)}</small></div></div>')

    rows = ""
    for s in data["sections"]:
        col = html_color(s["score"])
        rows += f'''
        <div class="srow" style="border-left:6px solid {col}">
          {ring(s["score"], 64)}
          <div class="smeta">
            <div><span class="skey">{s["key"]}</span> <span class="sname">{SECTION_BLURB.get(s["key"], s.get("name",""))}</span></div>
            <p>{s.get("summary","")}</p>
          </div>
          <span class="badge" style="background:{col}">{int(s["score"])}/100 · {grade(s["score"])} · {status_word(s["score"])}</span>
        </div>'''

    sections = ""
    for s in data["sections"]:
        col = html_color(s["score"])
        good = "".join(f"<li>{g}</li>" for g in s.get("good", [])) or "<li class='none'>None identified.</li>"
        broken = "".join(f"<li>{b}</li>" for b in s.get("broken", [])) or "<li class='none'>None identified.</li>"
        fixes = "".join(
            f'<li>{f["action"]} <span class="tag" style="background:{html_color({"high":90,"medium":70,"low":50}.get(f.get("impact"),70))}">impact: {f.get("impact","?")}</span> <span class="tag muted">effort: {f.get("effort","?")}</span></li>'
            for f in s.get("fixes", [])) or "<li class='none'>None identified.</li>"
        sections += f'''
        <section class="card">
          <div class="card-head" style="background:{BRAND["primary"]}">
            <div><span class="bigkey">{s["key"]}</span><span class="blurb">{SECTION_BLURB.get(s["key"], "")}</span></div>
            {ring(s["score"], 84)}
          </div>
          <p class="summary">{s.get("summary","")}</p>
          <div class="cols">
            <div><h4 class="good">✓ What's Working</h4><ul class="good-l">{good}</ul></div>
            <div><h4 class="bad">✕ What's Broken</h4><ul class="bad-l">{broken}</ul></div>
            <div><h4 class="warn">→ Priority Fixes</h4><ul class="warn-l">{fixes}</ul></div>
          </div>
        </section>'''

    for p in data.get("extra_pages", []):
        if p.get("type") == "roadmap":
            body = "".join(
                f'<h4>{ph["name"]}</h4><p class="goal">{ph.get("goal","")}</p>'
                f'<ul>{"".join(f"<li>{it}</li>" for it in ph.get("items", []))}</ul>'
                for ph in p["phases"])
        else:
            sc = p.get("status_col")
            head = "".join(f"<th>{col}</th>" for col in p["columns"])
            trs = ""
            for row in p["rows"]:
                cells = row["cells"] if isinstance(row, dict) else row
                status = row.get("status") if isinstance(row, dict) else None
                tag = html_color({"good": 90, "warn": 70, "bad": 50}[status]) if status in STATUS else "#6B7280"
                tds = "".join(
                    f'<td><span class="tag" style="background:{tag}">{t}</span></td>'
                    if k == sc and status else f"<td>{t}</td>"
                    for k, t in enumerate(cells))
                trs += f"<tr>{tds}</tr>"
            body = f'<table class="xt"><thead><tr>{head}</tr></thead><tbody>{trs}</tbody></table>'
            if p.get("note"):
                body += f'<p class="goal">{p["note"]}</p>'
        sections += f'''
        <section class="card">
          <div class="card-head" style="background:{BRAND["primary"]}"><div><span class="bigkey" style="font-size:22px">{p["title"]}</span><br><span class="blurb">{p.get("subtitle","")}</span></div></div>
          <div class="xp">{body}</div>
        </section>'''

    comp = data["composite_score"]
    html = f'''<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Search Visibility Audit — {client.get("name","")}</title>
<style>
:root{{--navy:{BRAND["primary"]};--green:{BRAND["accent"]}}}
*{{box-sizing:border-box}}
body{{margin:0;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#1F2937;background:#F1F5F9}}
.wrap{{max-width:980px;margin:0 auto;padding:24px}}
.topbar{{display:flex;justify-content:space-between;align-items:center;padding:16px 24px;background:#fff;border-radius:14px;box-shadow:0 1px 3px rgba(0,0,0,.08)}}
.topbar .tag{{color:#6B7280;font-size:13px}}
.hero{{display:flex;gap:28px;align-items:center;background:#fff;border-radius:16px;padding:28px;margin-top:18px;box-shadow:0 1px 3px rgba(0,0,0,.08)}}
.hero h1{{margin:0 0 4px;font-size:26px}}
.hero .sub{{color:var(--navy);font-weight:700;letter-spacing:.5px}}
.hero .client{{margin-top:10px;color:#6B7280}}
.hero .client b{{color:#1F2937;font-size:18px;display:block}}
.ring{{border-radius:50%;display:grid;place-items:center;flex:none}}
.ring-in{{background:#fff;border-radius:50%;display:flex;flex-direction:column;align-items:center;justify-content:center;line-height:1}}
.ring-in small{{font-weight:700;font-size:13px}}
h2.sec{{margin:28px 4px 12px;font-size:20px}}
.srow{{display:flex;align-items:center;gap:16px;background:#fff;border-radius:12px;padding:12px 16px;margin-bottom:10px;box-shadow:0 1px 2px rgba(0,0,0,.06)}}
.srow .smeta{{flex:1}}
.srow .skey{{color:var(--navy);font-weight:800;font-size:16px}}
.srow .sname{{color:#1F2937;font-weight:600}}
.srow p{{margin:4px 0 0;color:#6B7280;font-size:13px}}
.badge{{color:#fff;font-weight:700;font-size:12px;padding:6px 12px;border-radius:20px;white-space:nowrap}}
.card{{background:#fff;border-radius:16px;margin:18px 0;overflow:hidden;box-shadow:0 1px 3px rgba(0,0,0,.08)}}
.card-head{{display:flex;justify-content:space-between;align-items:center;padding:18px 22px;color:#fff}}
.card-head .bigkey{{font-size:30px;font-weight:800;margin-right:12px}}
.card-head .blurb{{opacity:.9;font-size:13px}}
.card-head .ring-in{{background:var(--navy)}}
.card-head .ring-in span{{color:#fff!important}}
.card-head .ring-in small{{color:#CFE0F0}}
.summary{{font-style:italic;color:#374151;padding:16px 22px 0;margin:0}}
.cols{{display:grid;grid-template-columns:1fr 1fr 1fr;gap:18px;padding:16px 22px 22px}}
.cols h4{{margin:0 0 8px;font-size:13px;text-transform:uppercase;letter-spacing:.5px}}
.cols ul{{margin:0;padding-left:0;list-style:none}}
.cols li{{font-size:13px;line-height:1.45;padding:6px 0 6px 18px;border-bottom:1px solid #F1F5F9;position:relative}}
.good{{color:#16A34A}}.bad{{color:#DC2626}}.warn{{color:#F59E0B}}
.good-l li:before{{content:"✓";position:absolute;left:0;color:#16A34A;font-weight:800}}
.bad-l li:before{{content:"✕";position:absolute;left:0;color:#DC2626;font-weight:800}}
.warn-l li:before{{content:"→";position:absolute;left:0;color:#F59E0B;font-weight:800}}
.none{{color:#9CA3AF;font-style:italic}}
.tag{{display:inline-block;color:#fff;font-size:10px;padding:1px 7px;border-radius:10px;font-weight:700}}
.tag.muted{{background:#6B7280}}
.xp{{padding:16px 22px 22px;overflow-x:auto}}
.xt{{width:100%;border-collapse:collapse;font-size:13px}}
.xt th{{text-align:left;font-size:11px;text-transform:uppercase;color:#6B7280;background:#F8FAFC;padding:8px}}
.xt td{{padding:8px;border-bottom:1px solid #F1F5F9;vertical-align:top}}
.xt td:first-child{{font-weight:600}}
.xp h4{{margin:14px 0 4px;color:var(--navy)}}.xp .goal{{color:#6B7280;font-style:italic;font-size:13px;margin:4px 0}}
.xp ul{{margin:0;padding-left:20px}}.xp li{{font-size:13px;line-height:1.5;padding:2px 0}}
.footer{{text-align:center;color:#6B7280;font-size:12px;padding:26px;margin-top:10px}}
.footer .band{{background:var(--navy);color:#fff;border-radius:14px;padding:18px}}
.footer .band b{{font-size:15px}}.footer .band small{{color:#BBD3E8}}
@media(max-width:760px){{.cols{{grid-template-columns:1fr}}.hero{{flex-direction:column;text-align:center}}}}
</style></head><body><div class="wrap">
<div class="topbar">{logo_html}<span class="tag">Search Visibility Audit · {client.get("date", date.today().isoformat())}</span></div>
<div class="hero">
  {ring(comp,140)}
  <div>
    <h1>Search Visibility Audit</h1>
    <div class="sub">SEO · AEO · AIO · GEO · SXO</div>
    <div class="client"><b>{client.get("name","—")}</b>{client.get("domain","")}</div>
  </div>
</div>
<p style="color:#374151;margin:20px 6px">{data.get("executive_summary","")}</p>
<h2 class="sec">Section Scores</h2>
{rows}
<h2 class="sec">Detailed Findings</h2>
{sections}
<div class="footer"><div class="band">
  <b>{BRAND["name"]}</b><br>{BRAND["tagline"]}<br>
  <small>{BRAND["badge"]} · {BRAND["url"]}</small>
</div></div>
</div></body></html>'''
    with open(path, "w") as f:
        f.write(html)


# ---------------------------------------------------------------------------
SAMPLE = {
    "client": {"name": "Acme Co", "domain": "acme.com", "date": "2026-06-09"},
    "composite_score": 71,
    "executive_summary": "Acme has a solid technical SEO foundation and ranks for core branded terms, but is largely invisible in AI-driven search surfaces (AI Overviews, ChatGPT, Perplexity). The fastest gains are in AEO and GEO: adding FAQ schema, direct-answer content, and unblocking AI crawlers.",
    "sections": [
        {"key": "SEO", "name": "Search Engine Optimization", "score": 82,
         "summary": "Strong technical base; content depth and internal linking need work.",
         "good": ["HTTPS + valid SSL, clean robots.txt and XML sitemap",
                  "Mobile-friendly, passes Core Web Vitals on key templates",
                  "Branded queries rank #1"],
         "broken": ["12 pages missing meta descriptions",
                    "Thin content on 8 service pages (<400 words)"],
         "fixes": [{"action": "Expand 8 thin service pages to 1,200+ words", "impact": "high", "effort": "medium"},
                   {"action": "Add meta descriptions to 12 pages", "impact": "medium", "effort": "low"}]},
        {"key": "AEO", "name": "Answer Engine Optimization", "score": 58,
         "summary": "Almost no answer-engine readiness; competitors own the snippets.",
         "good": ["A few blog posts have clear H2 question headings"],
         "broken": ["No FAQPage schema anywhere on the site",
                    "No featured snippets captured for target queries",
                    "Content rarely leads with a direct answer"],
         "fixes": [{"action": "Add FAQPage schema to top 10 pages", "impact": "high", "effort": "low"},
                   {"action": "Rewrite intros to answer the query in the first 50 words", "impact": "high", "effort": "medium"}]},
        {"key": "AIO", "name": "AI Overviews Optimization", "score": 44,
         "summary": "Not cited in Google AI Overviews for any tracked keyword.",
         "good": [],
         "broken": ["0 of 20 tracked keywords cite the client in AI Overviews",
                    "Competitor cited in 11 of 20 AI Overviews"],
         "fixes": [{"action": "Build comparison tables + definition blocks competitors get cited for", "impact": "high", "effort": "medium"}]},
        {"key": "GEO", "name": "Generative Engine Optimization", "score": 51,
         "summary": "Limited presence in generative engines; entity signals are weak.",
         "good": ["Active, linked LinkedIn and X profiles"],
         "broken": ["GPTBot and CCBot blocked in robots.txt (opted out of training)",
                    "No Wikipedia/Wikidata entity", "No llms.txt"],
         "fixes": [{"action": "Unblock GPTBot/CCBot if AI visibility is desired", "impact": "high", "effort": "low"},
                   {"action": "Publish an llms.txt index of key pages", "impact": "medium", "effort": "low"}]},
        {"key": "SXO", "name": "Search Experience Optimization", "score": 74,
         "summary": "Good speed; conversion path and engagement signals can improve.",
         "good": ["Fast LCP (1.9s) on mobile", "Clear primary navigation"],
         "broken": ["No clear CTA above the fold on service pages",
                    "High bounce on blog (no related-content links)"],
         "fixes": [{"action": "Add above-the-fold CTA + sticky contact on service pages", "impact": "medium", "effort": "low"}]},
    ],
}


def main():
    ap = argparse.ArgumentParser(description="Generate a branded Power Report (PDF + HTML).")
    ap.add_argument("--data", help="Path to report JSON")
    ap.add_argument("--out-pdf", default="power-report.pdf")
    ap.add_argument("--out-html", default="power-report.html")
    ap.add_argument("--emit-sample", help="Write a sample data JSON to this path and exit")
    args = ap.parse_args()

    if args.emit_sample:
        with open(args.emit_sample, "w") as f:
            json.dump(SAMPLE, f, indent=2)
        print(f"Wrote sample data → {args.emit_sample}")
        return

    data = SAMPLE if not args.data else json.load(open(args.data))
    build_pdf(data, args.out_pdf)
    build_html(data, args.out_html)
    print(f"PDF  → {args.out_pdf}")
    print(f"HTML → {args.out_html}")


if __name__ == "__main__":
    main()
