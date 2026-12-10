# -*- coding: utf-8 -*-
"""Builds the CafeDash report: copy of the original cover + report chapters.  Run from Report/tools."""
import copy, json, os, shutil, sys
from docx import Document
from docx.enum.section import WD_ORIENT, WD_SECTION
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_BREAK, WD_LINE_SPACING
from docx.enum.style import WD_STYLE_TYPE
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Inches, Pt, RGBColor
from PIL import Image

import rc_general as G
from rc_procs1 import P1, P2, P3
from rc_procs2 import P4, P5, P6
from rc_procs3 import P7, P8, P9
import rc_data as R

HERE = os.path.dirname(os.path.abspath(__file__))
REPORT = os.path.dirname(HERE)
ROOT = os.path.dirname(REPORT)
COVER = os.path.join(ROOT, 'AMCS2194 Assignment Front Cover and Declaration.docx')
OUT = os.path.join(REPORT, 'AMCS2194_Mini_Project_Report_DFTY2S2_G3_CafeDash.docx')
BUILD = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, '_build')
os.makedirs(BUILD, exist_ok=True)

PROCS = {'M1': P1, 'M2': P2, 'M3': P3, 'M4': P4, 'M5': P5, 'M6': P6, 'M7': P7, 'M8': P8, 'M9': P9}
OWNER = {m: mem for mem in G.MEMBERS for m in mem['mods']}

shutil.copyfile(COVER, OUT)
doc = Document(OUT)

# ------------------------------------------------------------------ styles (new styles only; Normal is left untouched)
def make_style(name, base='Normal', font='Times New Roman', size=12, bold=False, space_after=6, line=1.5, align=None):
    st = doc.styles.add_style(name, WD_STYLE_TYPE.PARAGRAPH)
    st.base_style = doc.styles[base]
    st.font.name = font; st.font.size = Pt(size); st.font.bold = bold
    rpr = st.element.get_or_add_rPr(); rf = rpr.find(qn('w:rFonts'))
    if rf is None: rf = OxmlElement('w:rFonts'); rpr.append(rf)
    for a in ('w:ascii', 'w:hAnsi', 'w:cs', 'w:eastAsia'): rf.set(qn(a), font)
    pf = st.paragraph_format; pf.space_after = Pt(space_after); pf.space_before = Pt(0)
    pf.line_spacing = line
    if align is not None: pf.alignment = align
    return st

BODY = make_style('Report Body', align=WD_ALIGN_PARAGRAPH.JUSTIFY)
make_style('Report Bullet', align=WD_ALIGN_PARAGRAPH.LEFT).paragraph_format.left_indent = Inches(0.3)
make_style('Report Cell', size=10, space_after=0, line=1.0)
make_style('Report Code', font='Consolas', size=9, space_after=0, line=1.0)
make_style('Report Caption', size=10, bold=True, space_after=10, line=1.0, align=WD_ALIGN_PARAGRAPH.CENTER)
make_style('Report Figure', space_after=2, line=1.0, align=WD_ALIGN_PARAGRAPH.CENTER)
for lvl, size in ((1, 16), (2, 14), (3, 12), (4, 12)):
    st = doc.styles['Heading %d' % lvl]
    st.font.name = 'Times New Roman'; st.font.size = Pt(size); st.font.bold = True; st.font.color.rgb = RGBColor(0, 0, 0)
    st.font.italic = (lvl == 4)
    rpr = st.element.get_or_add_rPr(); rf = rpr.find(qn('w:rFonts'))
    if rf is None: rf = OxmlElement('w:rFonts'); rpr.append(rf)
    for a in ('w:ascii', 'w:hAnsi', 'w:cs', 'w:eastAsia'): rf.set(qn(a), 'Times New Roman')
    for a in ('w:asciiTheme', 'w:hAnsiTheme', 'w:cstheme', 'w:eastAsiaTheme'):
        if rf.get(qn(a)) is not None: del rf.attrib[qn(a)]
    st.paragraph_format.space_before = Pt(12 if lvl > 1 else 0); st.paragraph_format.space_after = Pt(8)
    st.paragraph_format.keep_with_next = True

# ------------------------------------------------------------------ cover (fill the blanks only)
def set_text(par, text, font=None, size=None, bold=None):
    r = par.add_run(text)
    if font: r.font.name = font
    if size: r.font.size = Pt(size)
    if bold is not None: r.bold = bold
    return r

p11 = doc.paragraphs[11]
p11.alignment = WD_ALIGN_PARAGRAPH.CENTER
set_text(p11, G.PROJECT_TITLE, 'Book Antiqua', 16, True)

for i, v in enumerate([G.PROGRAMME, G.GROUP, G.TUTOR, G.SUBMITTED]):
    set_text(doc.tables[0].cell(i, 2).paragraphs[0], v, 'Cambria', 14)
for i, m in enumerate(G.MEMBERS):
    set_text(doc.tables[1].cell(i + 1, 1).paragraphs[0], m['name'].upper(), 'Cambria', 12)
    set_text(doc.tables[1].cell(i + 1, 2).paragraphs[0], m['id'], 'Cambria', 12)


def fill_after(cell, heading, lines, size=10):
    pars = cell.paragraphs
    idx = next(i for i, p in enumerate(pars) if p.text.strip().startswith(heading))
    slots = []
    for p in pars[idx + 1:]:
        if p.text.strip(): break
        slots.append(p)
    from docx.text.paragraph import Paragraph
    last = slots[-1] if slots else pars[idx]
    while len(slots) < len(lines):  # add paragraphs after the last blank one when more lines are needed
        new = copy.deepcopy(last._p)
        for r in new.findall(qn('w:r')): new.remove(r)
        last._p.addnext(new)
        last = Paragraph(new, pars[idx]._parent); slots.append(last)
    for par, line in zip(slots, lines):
        set_text(par, line, None, size, False)


MOD_NAME = {k: v[0] for k, v in G.MODULES.items()}
for i, m in enumerate(G.MEMBERS):
    row = doc.tables[2].rows[i + 1]
    fill_after(row.cells[1], 'Name:', [m['name'], m['id']], 11)
    fill_after(row.cells[2], 'Modules In-Charge:', ['Module %s – %s' % (k[1], MOD_NAME[k]) for k in m['mods']] +
               ['Unique feature: ' + m['unique']])
    fill_after(row.cells[2], 'Project Documentation', ['• ' + t for t in m['doc']])
    fill_after(row.cells[2], 'System / Prototype', ['• ' + t for t in m['prog']])
    c = row.cells[3].paragraphs[0]; c.alignment = WD_ALIGN_PARAGRAPH.CENTER; set_text(c, m['pct'], None, 12, True)
for i, m in enumerate(G.MEMBERS):
    set_text(doc.tables[3].cell(0, 2 + i).paragraphs[0], m['name'], None, 10)
    set_text(doc.tables[3].cell(3, 2 + i).paragraphs[0], G.SUBMITTED, None, 10)

# ------------------------------------------------------------------ page numbering
def field(par, instr, placeholder=''):
    r = par.add_run(); b = OxmlElement('w:fldChar'); b.set(qn('w:fldCharType'), 'begin'); r._r.append(b)
    r = par.add_run(); t = OxmlElement('w:instrText'); t.set(qn('xml:space'), 'preserve'); t.text = ' %s ' % instr; r._r.append(t)
    r = par.add_run(); s = OxmlElement('w:fldChar'); s.set(qn('w:fldCharType'), 'separate'); r._r.append(s)
    par.add_run(placeholder)
    r = par.add_run(); e = OxmlElement('w:fldChar'); e.set(qn('w:fldCharType'), 'end'); r._r.append(e)


def pg_num(section, fmt, start=None):
    sp = section._sectPr
    pn = sp.find(qn('w:pgNumType'))
    if pn is None: pn = OxmlElement('w:pgNumType'); sp.append(pn)
    pn.set(qn('w:fmt'), fmt)
    if start is None:
        if pn.get(qn('w:start')) is not None: del pn.attrib[qn('w:start')]
    else:
        pn.set(qn('w:start'), str(start))


sec0 = doc.sections[0]
sec0.footer.is_linked_to_previous = False
fp = sec0.footer.paragraphs[0] if sec0.footer.paragraphs else sec0.footer.add_paragraph()
fp.alignment = WD_ALIGN_PARAGRAPH.CENTER
field(fp, 'PAGE', '1')
for r in fp.runs: r.font.name = 'Times New Roman'; r.font.size = Pt(10)
pg_num(sec0, 'lowerRoman', 1)

# ------------------------------------------------------------------ layout helpers
A4P, A4L, A3P, A3L = (8.27, 11.69), (11.69, 8.27), (11.69, 16.54), (16.54, 11.69)
WIDE, SQUARE = (22.0, 11.5), (22.0, 22.0)
state = {'page': A4P, 'margin': 1.0, 'started': False}


def page_break():
    doc.add_paragraph(style='Report Body').add_run().add_break(WD_BREAK.PAGE)


def layout(page, margin=1.0, force_new=False):
    """Start a new section when the page size changes (or always for the first report section)."""
    if state['started'] and page == state['page'] and margin == state['margin'] and not force_new:
        page_break(); return
    sec = doc.add_section(WD_SECTION.NEW_PAGE)
    w, h = page
    sec.orientation = WD_ORIENT.LANDSCAPE if w > h else WD_ORIENT.PORTRAIT
    sec.page_width, sec.page_height = Inches(w), Inches(h)
    sec.left_margin = sec.right_margin = Inches(margin)
    sec.top_margin = sec.bottom_margin = Inches(min(margin, 0.9))
    sec.footer_distance = Inches(0.35)
    if not state['started']:
        pg_num(sec, 'decimal', 1); state['started'] = True
    else:
        pg_num(sec, 'decimal')
    state['page'], state['margin'] = page, margin


def avail():
    w, h = state['page']; m = state['margin']
    return w - 2 * m, h - 2 * min(m, 0.9)

# ------------------------------------------------------------------ content helpers
fig = {'ch': 0, 'n': 0}


def H(level, text):
    return doc.add_heading(text, level)


def P(text, style='Report Body', bold_prefix=None):
    p = doc.add_paragraph(style=style)
    if bold_prefix:
        p.add_run(bold_prefix).bold = True
    p.add_run(text)
    return p


def bullets(items, numbered=False):
    for i, t in enumerate(items, 1):
        p = doc.add_paragraph(style='Report Bullet')
        p.paragraph_format.first_line_indent = Inches(-0.25)
        p.paragraph_format.space_after = Pt(3)
        p.add_run(('%d.' % i if numbered else '•') + '\t' + t)
        p.paragraph_format.tab_stops.add_tab_stop(Inches(0.3))


def shade(cell, color):
    tcPr = cell._tc.get_or_add_tcPr(); sh = OxmlElement('w:shd')
    sh.set(qn('w:val'), 'clear'); sh.set(qn('w:color'), 'auto'); sh.set(qn('w:fill'), color); tcPr.append(sh)


def borders(table):
    tblPr = table._tbl.tblPr; b = OxmlElement('w:tblBorders')
    for e in ('top', 'left', 'bottom', 'right', 'insideH', 'insideV'):
        x = OxmlElement('w:' + e); x.set(qn('w:val'), 'single'); x.set(qn('w:sz'), '4'); x.set(qn('w:color'), '000000'); b.append(x)
    tblPr.append(b)


def repeat_header(row):
    trPr = row._tr.get_or_add_trPr(); x = OxmlElement('w:tblHeader'); x.set(qn('w:val'), 'true'); trPr.append(x)


def table(header, rows, widths=None, size=10, header_fill='D9E2F3', first_col_bold=False):
    t = doc.add_table(rows=1 + len(rows), cols=len(header))
    t.alignment = WD_TABLE_ALIGNMENT.CENTER; t.autofit = False; borders(t)
    if widths is None:
        aw = avail()[0]; widths = [aw / len(header)] * len(header)
    for r_i, vals in enumerate([header] + rows):
        row = t.rows[r_i]
        for c_i, v in enumerate(vals):
            cell = row.cells[c_i]; cell.width = Inches(widths[c_i])
            lines = str(v).split('\n')
            par = cell.paragraphs[0]; par.style = doc.styles['Report Cell']
            for k, line in enumerate(lines):
                if k: par = cell.add_paragraph(style='Report Cell')
                run = par.add_run(line); run.font.size = Pt(size)
                if r_i == 0 or (first_col_bold and c_i == 0): run.bold = True
            if r_i == 0: shade(cell, header_fill)
    repeat_header(t.rows[0])
    doc.add_paragraph(style='Report Body').paragraph_format.space_after = Pt(2)
    return t


def code(text):
    t = doc.add_table(rows=1, cols=1); borders(t); cell = t.rows[0].cells[0]; shade(cell, 'F2F2F2')
    cell.width = Inches(avail()[0])
    par = cell.paragraphs[0]; par.style = doc.styles['Report Code']
    for k, line in enumerate(text.split('\n')):
        if k: par = cell.add_paragraph(style='Report Code')
        par.add_run(line)
    doc.add_paragraph(style='Report Body').paragraph_format.space_after = Pt(2)


def jpeg(path):
    """Screenshots are embedded as high-quality JPEG copies to keep the document small."""
    if not path.lower().endswith('.png') or os.sep + 'Screenshots' + os.sep not in path:
        return path
    out = os.path.join(BUILD, os.path.basename(path)[:-4] + '.jpg')
    if not os.path.exists(out):
        Image.open(path).convert('RGB').save(out, 'JPEG', quality=88)
    return out


def figure(path, caption, max_w=None, max_h=None):
    w_px, h_px = Image.open(path).size
    aw, ah = avail()
    max_w = min(max_w or aw, aw); max_h = min(max_h or ah - 0.9, ah - 0.6)
    w = min(max_w, max_h * w_px / h_px)
    p = doc.add_paragraph(style='Report Figure'); p.paragraph_format.keep_with_next = True
    p.add_run().add_picture(jpeg(path), width=Inches(w))
    fig['n'] += 1
    num = 'Figure %d.%d' % (fig['ch'], fig['n'])
    doc.add_paragraph('%s: %s' % (num, caption), style='Report Caption')
    return num


def est_h(texts, width):
    """Rough height (inches) of body paragraphs: 12 pt Times, 1.5 spacing."""
    import math
    return sum(math.ceil(len(t) / (15.0 * width)) * 0.25 + 0.12 for t in texts)


def diagram(path, text=(), extra=0.0, min_ppi=165):
    """Pick the smallest page on which the diagram text stays readable (CSS px per inch <= min_ppi),
    leaving room for the explanation text above it.  Falls back to a custom 22-inch-wide page."""
    w_px, h_px = Image.open(path).size
    css_w, css_h = w_px / 2, h_px / 2
    pages = ((A4L, 0.8), (A3L, 0.8), (A4P, 1.0), (A3P, 0.8), (WIDE, 0.6)) if css_w > css_h * 1.2 else             ((A4P, 1.0), (A3P, 0.8), (A4L, 0.8), (A3L, 0.8), (WIDE, 0.6))
    for page, margin in pages:
        aw = page[0] - 2 * margin
        ah = page[1] - 2 * min(margin, 0.9) - 1.0 - extra - est_h(text, aw)
        if ah > 2 and 1 / min(aw / css_w, ah / css_h) <= min_ppi:
            return (page, margin), ah
    scale = min(1 / min_ppi, 20.8 / css_w)
    tw = max(8.5, css_w * scale + 1.2)
    th = est_h(text, tw - 1.2)
    h = min(22.0, css_h * scale + 1.2 + 1.0 + extra + th)
    return ((round(tw, 2), round(h, 2)), 0.6), h - 1.2 - 1.0 - extra - th


def chapter(n, title, page=A4P, margin=1.0):
    layout(page, margin, force_new=not state['started'])
    fig['ch'], fig['n'] = n, 0
    H(1, 'Chapter %d – %s' % (n, title))


def items(content):
    for it in content:
        k = it[0]
        if k == 'p': P(it[1])
        elif k == 'b': bullets(it[1])
        elif k == 'n': bullets(it[1], True)
        elif k == 't':
            aw = avail()[0]; hdr = it[1]
            lens = [max(len(str(r[i])) for r in [hdr] + it[2]) for i in range(len(hdr))]
            tot = sum(min(l, 60) + 6 for l in lens)
            table(hdr, it[2], [aw * (min(l, 60) + 6) / tot for l in lens])
        elif k == 'h': H(4, it[1])
        elif k == 'code': code(it[1])
        elif k == 'img':
            figure(os.path.join(REPORT, it[1]), it[2], max_w=it[3])

# ------------------------------------------------------------------ Table of contents (front matter, roman pages)
page_break()
h = doc.add_paragraph(style='Report Body'); h.alignment = WD_ALIGN_PARAGRAPH.CENTER
r = h.add_run('Table of Contents'); r.bold = True; r.font.size = Pt(16)
toc = doc.add_paragraph(style='Report Body')
field(toc, 'TOC \\o "1-3" \\h \\z \\u', 'Right-click and choose Update Field to build the table of contents.')

# ================================================================== Chapter 1
chapter(1, 'Project Ideation and Development')
for i, (title, content) in enumerate(G.CH1.items(), 1):
    H(2, '1.%d %s' % (i, title)); items(content)

# ================================================================== Chapter 2
chapter(2, 'Project Analysis and Design')
H(2, '2.1 Requirement Acquisition')
H(3, '2.1.1 Functional Requirements')
P('The functional requirements are grouped by module. Each requirement is implemented by one process of the Data Flow Diagram (Diagram 1) and '
  'has its own activity diagram and test case. C, R, U and D mark the Create, Retrieve, Update and Delete function of each module, and '
  '“Unique” marks each member’s unique feature.')
for m, (name, owner_i) in G.MODULES.items():
    H(4, 'Module %s – %s (%s)' % (m[1], name, G.MEMBERS[owner_i]['name']))
    rows = [['FR%s' % p['id'], p['fr'], p['id'] + ' ' + p['name'].replace(' (Unique Feature)', ''), p['crud']] for p in PROCS[m]]
    table(['ID', 'Functional requirement', 'Process', 'Type'], rows, [0.6, 3.6, 1.6, 0.7], 9.5)
H(3, '2.1.2 Non-Functional Requirements')
rows = []
for cat, lst in G.NFR:
    for j, t in enumerate(lst, 1):
        rows.append(['NFR-%s%d' % (cat[:3].upper(), j), cat if j == 1 else '', t])
table(['ID', 'Category', 'Requirement'], rows, [0.9, 1.3, 4.3], 9.5)

H(2, '2.2 Requirement Specification')
H(3, '2.2.1 Data Flow Diagram (DFD)')
P('The DFDs use the Gane and Sarson notation: rounded rectangles are processes, open rectangles are data stores (D1–D15, numbered the same in every '
  'diagram) and shaded rectangles are external entities. Arrows are labelled with the data that flows.')
(pg, mg), mh = diagram(os.path.join(REPORT, 'Diagrams', 'DFD_Context_Diagram.png'), ['x' * 650], 0.5)
layout(pg, mg); H(4, 'Context Diagram')
P('The context diagram shows CafeDash as a single process and its six external entities. Customers send registration, orders, payments and '
  'reviews and receive menus, receipts and live tracking. Managers maintain menus, promotions, members, deliveries, reviews and bills. The Super '
  'Admin manages staff accounts. Kitchen staff receive tickets and send preparation updates, couriers receive deliveries and send status and GPS '
  'location, and the Stripe Payment Gateway receives payment and refund requests and returns confirmations.')
figure(os.path.join(REPORT, 'Diagrams', 'DFD_Context_Diagram.png'), 'Context Diagram of CafeDash', max_h=mh)
(pg, mg), mh = diagram(os.path.join(REPORT, 'Diagrams', 'DFD_Diagram_0.png'), ['x' * 250], 3.0)
layout(pg, mg); H(4, 'Diagram 0')
P('Diagram 0 breaks CafeDash into its nine modules (processes 1.0 – 9.0) and shows the data stores they share. The table below lists the data stores; '
  'each one is a table of the database described in Section 2.3.')
stores = [('D1', 'User'), ('D2', 'User_Address'), ('D3', 'Payment'), ('D4', 'Payment_Item'), ('D5', 'Promotion'), ('D6', 'Promotion_Redemption'),
          ('D7', 'User_Voucher'), ('D8', 'Staff'), ('D9', 'Restaurant'), ('D10', 'Food'), ('D11', 'Order_Tracking'), ('D12', 'Order_Tracking_Item'),
          ('D13', 'Order_Status_Log'), ('D14', 'Delivery_Location'), ('D15', 'Review')]
half = (len(stores) + 1) // 2
table(['Store', 'Name', 'Store', 'Name'], [[a[0], a[1]] + (list(stores[i + half]) if i + half < len(stores) else ['', ''])
                                           for i, a in enumerate(stores[:half])], [0.8, 2.4, 0.8, 2.4], 10)
figure(os.path.join(REPORT, 'Diagrams', 'DFD_Diagram_0.png'), 'Diagram 0 of CafeDash', max_h=mh)
for n, (m, (name, oi)) in enumerate(G.MODULES.items(), 1):
    path = os.path.join(REPORT, 'Diagrams', 'DFD_Diagram_1_Process_%d.png' % n)
    (pg, mg), mh = diagram(path, ['x' * 400], 0.5)
    layout(pg, mg); H(4, 'Diagram 1 – Process %d.0 %s' % (n, name))
    P('Process %d.0 (%s, by %s) is broken into %d sub-processes: %s. Each sub-process is explained with its activity diagram in Section 2.2.2.'
      % (n, name, G.MEMBERS[oi]['name'], len(PROCS[m]), '; '.join('%s %s' % (p['id'], p['name'].replace(' (Unique Feature)', '')) for p in PROCS[m])))
    figure(path, 'Diagram 1 of Process %d.0 – %s' % (n, name), max_h=mh)

first = True
for n, (m, (name, oi)) in enumerate(G.MODULES.items(), 1):
    for k, p in enumerate(PROCS[m]):
        path = os.path.join(REPORT, 'Diagrams', p['ad'] + '.png')
        (pg, mg), mh = diagram(path, list(p['desc']), 0.45 + (0.5 if k == 0 else 0) + (1.4 if first else 0))
        layout(pg, mg)
        if first:
            H(3, '2.2.2 UML Activity Diagrams')
            P('One activity diagram is drawn for every process of every module. Each diagram has two swimlanes: the user on the left and the '
              'CafeDash system on the right. Rounded boxes are actions, diamonds are decisions with guarded flows, the filled circle is the start and '
              'the ringed circle is the end of the activity.')
            first = False
        if k == 0:
            H(4, 'Module %s – %s (%s)' % (m[1], name, G.MEMBERS[oi]['name']))
        P('Process %s – %s' % (p['id'], p['name']), bold_prefix=None).runs[0].bold = True
        for d in p['desc']: P(d)
        figure(path, 'Activity diagram for Process %s %s' % (p['id'], p['name']), max_h=mh)

path = os.path.join(REPORT, 'Diagrams', 'Class_Diagram_CafeDash.png')
(pg, mg), mh = diagram(path, ['x' * 400], 0.4, 200)
layout(pg, mg); H(3, '2.2.3 UML Class Diagram')
P('The class diagram was reverse-engineered from the ERD. Each class matches one database table and lists all its attributes with their data types; '
  'operations are not shown. Associations carry the multiplicities from the ERD, for example one User places many Payments, one Payment contains many '
  'Payment_Items and one Restaurant offers many Food items.')
figure(path, 'UML Class Diagram of CafeDash', max_h=mh)

path = os.path.join(REPORT, 'Diagrams', 'ERD_CafeDash.png')
(pg, mg), mh = diagram(path, ['x' * 300], 1.0)
layout(pg, mg)
H(2, '2.3 Database Design')
H(3, '2.3.1 Entity Relationship Diagram (ERD)')
P('The ERD shows the 20 entities of CafeDash with their primary keys (PK), foreign keys (FK) and the crow’s-foot cardinality of every relationship. '
  'The legacy Admin table from the first prototype is still in the database for old data but is no longer used by the system, so it is not part '
  'of the design.')
figure(path, 'Entity Relationship Diagram of CafeDash', max_h=mh)

schema = json.load(open(os.path.join(HERE, 'schema.json'), encoding='utf-8'))
schema.pop('admin', None)
LOGICAL_FK = {('payment', 'Promo_ID'): 'promotion', ('payment', 'Archived_by'): 'staff', ('contact_us', 'User_ID'): 'user',
              ('password_resets', 'user_id'): 'user'}
ORDER = ['user', 'user_address', 'staff', 'restaurant', 'restaurant_application', 'food', 'promotion', 'promotion_redemption', 'user_voucher',
         'payment', 'payment_item', 'order_tracking', 'order_tracking_item', 'order_status_log', 'delivery_location', 'review', 'chat_thread',
         'chat_message', 'contact_us', 'password_resets']
NICE = {t: '_'.join(w.capitalize() for w in t.split('_')) for t in ORDER}


def fks(t):
    out = {f['c']: f['rt'] for f in schema[t]['fks']}
    for (tt, c), rt in LOGICAL_FK.items():
        if tt == t: out.setdefault(c, rt)
    return out


layout(A4P, 1.0)
H(3, '2.3.2 Third Normal Form (3NF)')
P('All tables are in Third Normal Form. Every table has a single-column primary key (1NF: atomic values, no repeating groups), so no attribute can '
  'depend on only part of the key (2NF), and no non-key attribute depends on another non-key attribute (3NF). For example, the receipt lines are '
  'stored in Payment_Item instead of repeating item columns in Payment, delivery addresses are stored in User_Address instead of in User, and the '
  'café name is stored once in Restaurant and referenced by Restaurant_ID. Where a combination of columns must be unique, a composite '
  'candidate key is enforced with a unique index.')
P('Notation: primary key underlined, foreign keys in italics and marked with *, composite keys listed under each relation.')
for t in ORDER:
    cols = schema[t]['cols']; f = fks(t)
    p = doc.add_paragraph(style='Report Body'); p.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.LEFT
    p.paragraph_format.space_after = Pt(2)
    p.add_run(NICE[t] + ' (').bold = True
    for i, c in enumerate(cols):
        r = p.add_run(c['n'] + ('*' if c['n'] in f else ''))
        if c['k'] == 'PRI': r.underline = True; r.bold = True
        if c['n'] in f: r.italic = True
        if i < len(cols) - 1: p.add_run(', ')
    p.add_run(')').bold = True
    u = schema[t]['unique']; comp = [v for v in (u.values() if isinstance(u, dict) else u) if len(v) > 1]
    notes = []
    if f: notes.append('FK: ' + ', '.join('%s → %s' % (c, NICE[rt]) for c, rt in f.items()))
    if comp: notes.append('Composite key: ' + '; '.join('(' + ', '.join(v) + ')' for v in comp))
    if notes:
        q = doc.add_paragraph(style='Report Body'); q.paragraph_format.left_indent = Inches(0.3); q.paragraph_format.space_after = Pt(8)
        r = q.add_run(' | '.join(notes)); r.font.size = Pt(10)

layout(A4L, 0.8)
H(3, '2.3.3 Data Dictionary')
P('The data dictionary lists every column of every table in the CafeDash database (MariaDB, InnoDB, utf8mb4).')
for t in ORDER:
    f = fks(t)
    H(4, '%s – %s' % (NICE[t], R.TABLE_DESC.get(t, '')))
    rows = []
    for c in schema[t]['cols']:
        key = 'PK' if c['k'] == 'PRI' else ''
        if c['n'] in f: key = (key + ', ' if key else '') + 'FK → ' + NICE[f[c['n']]]
        if c['k'] == 'UNI': key = (key + ', ' if key else '') + 'Unique'
        default = 'Auto increment' if 'auto_increment' in c['x'] else ('' if c['d'] in (None, 'NULL') else str(c['d']).strip("'"))
        if default.lower().startswith('current_timestamp'): default = 'Current time'
        rows.append([c['n'], c['t'], 'Yes' if c['nl'] == 'YES' else 'No', key, default, R.col_desc(t, c['n'], c['k'] == 'PRI')])
    table(['Column', 'Data type', 'Null', 'Key', 'Default', 'Description'], rows, [1.7, 2.2, 0.5, 1.9, 1.2, 2.5], 9)

first = True
for m, (name, oi) in G.MODULES.items():
    for k, (file, title, expl) in enumerate(R.MOCKUPS[m]):
        layout(A4L, 0.8)
        if first:
            H(2, '2.4 Mockup UI Development')
            P('The mockups were designed as static wireframes (they are not interactive) before the screens were coded. They are grouped by '
              'module; every screen of the system is covered.')
            first = False
        if k == 0: H(3, '2.4.%s Module %s – %s Mockups' % (m[1], m[1], name))
        q = P(expl); q.paragraph_format.keep_with_next = True
        figure(os.path.join(REPORT, 'Mockups', file + '.png'), '%s mockup – %s' % ('Module ' + m[1], title), max_h=4.7)

# ================================================================== Chapter 3
chapter(3, 'Project Implementation / Constructions')
H(2, '3.1 Development Environment Setup')
for i, (title, content) in enumerate(G.DEV_ENV.items(), 1):
    H(3, '3.1.%d %s' % (i, title)); items(content)
H(2, '3.2 Coding & Debugging')
H(3, '3.2.1 Team Section (Team Modules Allocation)')
for title, content in G.TEAM_CODING.items():
    H(4, title); items(content)
H(3, '3.2.2 Individual Section (Individual Module Allocation)')
for m, (name, oi) in G.MODULES.items():
    info = R.MOD_INFO[m]
    H(4, 'Module %s – %s (%s)' % (m[1], name, G.MEMBERS[oi]['name']))
    P('Module Description (Functionalities)', bold_prefix=None).runs[0].bold = True
    P(info['desc'])
    P('Features or Functions Implemented').runs[0].bold = True
    table(['Process', 'Function', 'Type', 'Description'],
          [[p['id'], p['name'].replace(' (Unique Feature)', ''), p['crud'], p['fr']] for p in PROCS[m]], [0.6, 1.6, 0.7, 3.6], 9.5)
    bullets(info['features'])
    P('Types of Input Validations Implemented').runs[0].bold = True
    P('All validations are done on the server (PHP) so they cannot be bypassed; HTML5 attributes (required, type, min, max, pattern) give the same '
      'feedback in the browser first. Error messages appear under the field, and successful actions show a green toast message.')
    table(['Field / rule', 'Validation', 'Error message shown'], [list(v) for v in info['val']], [1.4, 2.4, 2.7], 9.5)

# ================================================================== Chapter 4 (landscape)
chapter(4, 'Project Testing & Pitching', A4L, 0.8)
H(2, '4.1 Project Validation')
items(G.VALIDATION)
H(2, '4.2 Software Test Plan')
P('The test plan is categorised by module. Each process has one test case with at least one valid run and one invalid run. The planned test data and '
  'expected output are tabulated first; the screenshots that follow show the actual output: BEFORE screenshots show the input, AFTER screenshots show '
  'the error or success message. Every actual output matched the expected output.')
for m, (name, oi) in G.MODULES.items():
    layout(A4L, 0.8)
    H(3, '4.2.%s Module %s – %s (%s)' % (m[1], m[1], name, G.MEMBERS[oi]['name']))
    for p in PROCS[m]:
        H(4, 'Test Case TC%s – %s' % (p['id'], p['name']))
        rows = []
        for j, t in enumerate(p['tests'], 1):
            rows.append(['TC%s-%02d' % (p['id'], j), t['kind'], t['scenario'], t['data'], t['expected'], t['actual'], 'Pass'])
        table(['Run ID', 'Type', 'Scenario', 'Test data', 'Expected output', 'Actual output', 'Result'], rows,
              [0.8, 0.6, 1.3, 2.2, 2.3, 2.3, 0.55], 9)
        for j, t in enumerate(p['tests'], 1):
            for file, label, expl in t['shots']:
                tag = 'BEFORE' if any(x in file for x in ('input', 'before', 'confirm', '_modal', 'Row_menu', 'locked')) else 'AFTER'
                q = doc.add_paragraph(style='Report Body'); q.paragraph_format.keep_with_next = True
                q.add_run('TC%s-%02d %s (%s): ' % (p['id'], j, tag, t['kind'].lower())).bold = True
                q.add_run(expl)
                figure(os.path.join(REPORT, 'Screenshots', file + '.png'), '%s – %s' % (label, 'TC%s-%02d' % (p['id'], j)), max_h=5.0)

layout(A4L, 0.8)
H(2, '4.3 User Acceptance Testing (UAT)')
P(G.UAT_INTRO)
P('Tester details', ).runs[0].bold = True
table(['Tester role', 'Tester name', 'Date tested', 'Signature'], [[r, '', '', ''] for r in G.UAT_TESTERS], [2.0, 3.2, 1.8, 3.0], 10)
ROLE = {'M1': 'Customer', 'M2': 'Manager', 'M3': 'Super Admin / Manager', 'M4': 'Customer', 'M5': 'Manager / Courier / Customer',
        'M6': 'Kitchen Staff', 'M7': 'Manager / Customer', 'M8': 'Customer / Manager', 'M9': 'Customer / Manager'}
rows = []
for m in G.MODULES:
    for p in PROCS[m]:
        exp = p['tests'][-1]['expected'] if p['tests'][-1]['kind'] == 'Valid' else next(t['expected'] for t in p['tests'] if t['kind'] == 'Valid')
        rows.append(['UAT%s' % p['id'], ROLE[m], p['fr'].replace('The system shall ', 'Check that the system can '), exp, '', '', ''])
table(['ID', 'Tester', 'Task / acceptance criterion', 'Expected result', 'Accepted (Yes / No)', 'Rating (1–5)', 'Comments'], rows,
      [0.6, 1.2, 2.7, 2.4, 0.9, 0.7, 1.5], 9)
P('Overall acceptance', ).runs[0].bold = True
table(['Question', 'Answer'], [['Is the system acceptable for daily use?', '☐ Yes   ☐ Yes, with changes   ☐ No'],
                               ['Overall satisfaction (1 = very poor, 5 = excellent)', '☐ 1   ☐ 2   ☐ 3   ☐ 4   ☐ 5'],
                               ['Suggestions for improvement', '\n\n']], [4.0, 6.0], 10)

H(2, '4.4 User Manual')
P('This user manual explains how to use CafeDash. It is categorised by module, and inside each module the screenshots are ordered by the steps of '
  'each task. Customers use the website at the home page; staff sign in on the staff sign-in page (Admin, Kitchen or Courier).')
for m, (name, oi) in G.MODULES.items():
    layout(A4L, 0.8)
    H(3, '4.4.%s Module %s – %s' % (m[1], m[1], name))
    for task, steps in R.MANUAL[m]:
        H(4, task)
        for s_i, (text, shot) in enumerate(steps, 1):
            q = doc.add_paragraph(style='Report Body'); q.paragraph_format.keep_with_next = True
            q.add_run('Step %d: ' % s_i).bold = True; q.add_run(text)
            if shot:
                figure(os.path.join(REPORT, 'Screenshots', shot + '.png'), '%s – step %d' % (task, s_i), max_h=4.6)

# ================================================================== References (last page)
layout(A4P, 1.0)
H(1, 'References')
for ref in sorted(G.REFERENCES, key=str.lower):
    p = doc.add_paragraph(style='Report Body'); p.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.LEFT
    p.paragraph_format.left_indent = Inches(0.5); p.paragraph_format.first_line_indent = Inches(-0.5)
    p.add_run(ref)

doc.core_properties.title = G.PROJECT_TITLE
doc.save(OUT)
print('saved', OUT)
