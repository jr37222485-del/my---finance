from pathlib import Path
import re
from docx import Document
from docx.shared import Inches, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT, WD_CELL_VERTICAL_ALIGNMENT
from docx.oxml import OxmlElement
from docx.oxml.ns import qn

ROOT = Path(__file__).resolve().parent
FONT = "Noto Sans CJK TC"

def set_font(run, size=None, bold=None, color=None):
    run.font.name = FONT
    run._element.get_or_add_rPr().rFonts.set(qn("w:eastAsia"), FONT)
    if size is not None:
        run.font.size = Pt(size)
    if bold is not None:
        run.bold = bold
    if color is not None:
        run.font.color.rgb = RGBColor(*color)

def set_cell_fill(cell, fill):
    tcpr = cell._tc.get_or_add_tcPr()
    shade = OxmlElement("w:shd")
    shade.set(qn("w:fill"), fill)
    tcpr.append(shade)

def set_cell_padding(cell, top=100, start=110, bottom=100, end=110):
    tc = cell._tc
    tcpr = tc.get_or_add_tcPr()
    mar = tcpr.first_child_found_in("w:tcMar")
    if mar is None:
        mar = OxmlElement("w:tcMar")
        tcpr.append(mar)
    for side, value in (("top", top), ("start", start), ("bottom", bottom), ("end", end)):
        node = mar.find(qn("w:" + side))
        if node is None:
            node = OxmlElement("w:" + side)
            mar.append(node)
        node.set(qn("w:w"), str(value))
        node.set(qn("w:type"), "dxa")

def set_table_borders(table):
    tblpr = table._tbl.tblPr
    borders = tblpr.first_child_found_in("w:tblBorders")
    if borders is None:
        borders = OxmlElement("w:tblBorders")
        tblpr.append(borders)
    for edge in ("top", "left", "bottom", "right", "insideH", "insideV"):
        tag = "w:" + edge
        el = borders.find(qn(tag))
        if el is None:
            el = OxmlElement(tag)
            borders.append(el)
        el.set(qn("w:val"), "single")
        el.set(qn("w:sz"), "4")
        el.set(qn("w:space"), "0")
        el.set(qn("w:color"), "D9E1DC")

def add_rich_text(paragraph, text, font_size=10):
    pieces = re.split(r"(\*\*.*?\*\*)", text)
    for piece in pieces:
        if not piece:
            continue
        strong = piece.startswith("**") and piece.endswith("**")
        content = piece[2:-2] if strong else piece
        run = paragraph.add_run(content)
        set_font(run, font_size, bold=strong)

def add_table(doc, lines):
    parsed = []
    for line in lines:
        values = [v.strip() for v in line.strip().strip("|").split("|")]
        if values and all(re.fullmatch(r":?-{3,}:?", v.replace(" ", "")) for v in values):
            continue
        parsed.append(values)
    if len(parsed) < 2:
        return
    col_count = max(len(row) for row in parsed)
    table = doc.add_table(rows=0, cols=col_count)
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    table.autofit = True
    set_table_borders(table)
    for row_index, values in enumerate(parsed):
        cells = table.add_row().cells
        for col_index in range(col_count):
            cell = cells[col_index]
            cell.text = ""
            cell.vertical_alignment = WD_CELL_VERTICAL_ALIGNMENT.CENTER
            p = cell.paragraphs[0]
            p.paragraph_format.space_after = Pt(2)
            p.paragraph_format.line_spacing = 1.08
            content = values[col_index] if col_index < len(values) else ""
            add_rich_text(p, content, 8.3)
            set_cell_padding(cell)
            if row_index == 0:
                set_cell_fill(cell, "245B48")
                for run in p.runs:
                    set_font(run, 8.3, bold=True, color=(255,255,255))
            elif row_index % 2 == 0:
                set_cell_fill(cell, "F1F6F3")
        if row_index == 0:
            trpr = table.rows[0]._tr.get_or_add_trPr()
            repeat = OxmlElement("w:tblHeader")
            repeat.set(qn("w:val"), "true")
            trpr.append(repeat)
    doc.add_paragraph().paragraph_format.space_after = Pt(2)

def setup_doc():
    doc = Document()
    section = doc.sections[0]
    section.page_width = Inches(8.5)
    section.page_height = Inches(11)
    section.top_margin = Inches(.68)
    section.bottom_margin = Inches(.7)
    section.left_margin = Inches(.72)
    section.right_margin = Inches(.72)
    styles = doc.styles
    for heading_name in ("Heading 1", "Heading 2", "Heading 3"):
        heading_ppr = styles[heading_name]._element.get_or_add_pPr()
        num_pr = heading_ppr.find(qn("w:numPr"))
        if num_pr is not None:
            heading_ppr.remove(num_pr)
    for name in ("Normal", "Title", "Subtitle", "Heading 1", "Heading 2", "Heading 3"):
        style = styles[name]
        style.font.name = FONT
        style._element.get_or_add_rPr().rFonts.set(qn("w:eastAsia"), FONT)
        style.font.color.rgb = RGBColor(0,0,0)
    normal = styles["Normal"]
    normal.font.size = Pt(10.5)
    normal.paragraph_format.space_after = Pt(6)
    normal.paragraph_format.line_spacing = 1.14
    styles["Title"].font.size = Pt(26)
    styles["Title"].font.bold = True
    styles["Title"].paragraph_format.space_after = Pt(12)
    styles["Subtitle"].font.size = Pt(14)
    styles["Subtitle"].paragraph_format.space_after = Pt(24)
    styles["Heading 1"].font.size = Pt(16)
    styles["Heading 1"].font.bold = True
    styles["Heading 1"].paragraph_format.space_before = Pt(13)
    styles["Heading 1"].paragraph_format.space_after = Pt(6)
    styles["Heading 1"].paragraph_format.keep_with_next = True
    styles["Heading 2"].font.size = Pt(12.5)
    styles["Heading 2"].font.bold = True
    styles["Heading 2"].paragraph_format.space_before = Pt(9)
    styles["Heading 2"].paragraph_format.space_after = Pt(4)
    styles["Heading 2"].paragraph_format.keep_with_next = True
    styles["Heading 3"].font.size = Pt(11)
    styles["Heading 3"].font.bold = True
    styles["Heading 3"].paragraph_format.keep_with_next = True
    footer = section.footer.paragraphs[0]
    footer.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = footer.add_run("拾光理財　｜　第 ")
    set_font(run, 8, color=(100,110,105))
    field = OxmlElement("w:fldSimple")
    field.set(qn("w:instr"), "PAGE")
    footer._p.append(field)
    run = footer.add_run(" 頁")
    set_font(run, 8, color=(100,110,105))
    return doc

def add_cover(doc, title, subtitle):
    p = doc.add_paragraph(style="Title")
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_before = Pt(108)
    add_rich_text(p, title, 26)
    p = doc.add_paragraph(style="Subtitle")
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.add_run(subtitle)
    for label, value in [
        ("專題", "拾光理財｜個人財務管理系統"),
        ("課程", "FinTech 資訊系統規劃與設計"),
        ("規格", "教師 PRD v0.1 草案"),
        ("日期", "2026 年 12 月 10 日"),
        ("學生姓名", "＿＿＿＿＿＿＿＿"),
        ("學號", "＿＿＿＿＿＿＿＿"),
    ]:
        p = doc.add_paragraph()
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p.paragraph_format.space_after = Pt(9)
        run = p.add_run(label + "　" + value)
        set_font(run, 11)
    doc.add_page_break()

def render_body(doc, source, combined=False):
    lines = source.read_text(encoding="utf-8-sig").splitlines()
    i = 0
    first_h1 = True
    while i < len(lines):
        s = lines[i].strip()
        if not s or s == "---":
            i += 1
            continue
        if s.startswith("|"):
            group = []
            while i < len(lines) and lines[i].strip().startswith("|"):
                group.append(lines[i].strip())
                i += 1
            add_table(doc, group)
            continue
        if s.startswith("# "):
            title = s[2:].strip()
            if first_h1:
                first_h1 = False
                i += 1
                continue
            if combined and title == "程式開發成果報告書":
                doc.add_page_break()
            p = doc.add_paragraph(style="Normal")
            add_rich_text(p, title, 16)
            i += 1
            continue
        if s.startswith("### "):
            p = doc.add_paragraph(style="Normal")
            add_rich_text(p, s[4:], 12.5)
            i += 1
            continue
        if s.startswith("## "):
            p = doc.add_paragraph(style="Normal")
            add_rich_text(p, s[3:], 16)
            i += 1
            continue
        if re.match(r"^\d+\. ", s):
            p = doc.add_paragraph(style="Normal")
            p.paragraph_format.left_indent = Inches(0.28)
            p.paragraph_format.first_line_indent = Inches(-0.28)
            add_rich_text(p, s, 10)
            i += 1
            continue
        if s.startswith("- "):
            p = doc.add_paragraph(style="List Bullet")
            add_rich_text(p, s[2:], 10)
            i += 1
            continue
        p = doc.add_paragraph()
        add_rich_text(p, s, 10.5)
        i += 1

def make_report(source_name, output_name, title, subtitle, combined=False):
    doc = setup_doc()
    add_cover(doc, title, subtitle)
    render_body(doc, ROOT / source_name, combined)
    doc.core_properties.title = title
    doc.core_properties.subject = subtitle
    doc.core_properties.author = ""
    doc.save(ROOT / output_name)
    print(output_name)

make_report("程式開發規劃書.md", "程式開發規劃書.docx",
            "程式開發規劃書", "拾光理財期末專題")
make_report("程式開發成果報告書.md", "程式開發成果報告書.docx",
            "程式開發成果報告書", "拾光理財期末專題實作結果")
make_report("個人財務管理系統_期末報告.md", "個人財務管理系統_期末報告.docx",
            "個人財務管理系統期末報告", "程式開發規劃與成果", combined=True)
