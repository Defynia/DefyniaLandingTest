import re, zlib, sys
d = open(sys.argv[1], 'rb').read()
objs = {}
for m in re.finditer(rb'(\d+) 0 obj(.*?)endobj', d, re.S):
    body = m.group(2)
    st = None
    sm = re.search(rb'stream\r?\n', body)
    if sm and b'>>' in body[:sm.start()+1]:
        raw = body[sm.end():body.rfind(b'endstream')]
        head = body[:sm.start()]
        if b'FlateDecode' in head:
            try: st = zlib.decompress(raw)
            except Exception:
                try: st = zlib.decompressobj().decompress(raw)
                except Exception: st = None
        else: st = raw
        body = head
    objs[int(m.group(1))] = (body, st)
for n, (b, st) in list(objs.items()):
    if b'/ObjStm' in b and st:
        first = int(re.search(rb'/First (\d+)', b).group(1))
        nums = list(map(int, st[:first].split()))
        for i in range(0, len(nums), 2):
            s0 = first + nums[i+1]
            s1 = first + nums[i+3] if i + 3 < len(nums) else len(st)
            objs.setdefault(nums[i], (st[s0:s1], None))
def ref(b, key):
    m = re.search(rb'/' + key + rb'\s+(\d+) 0 R', b); return int(m.group(1)) if m else None
def resolve_dict(b, key):
    m = re.search(rb'/' + key + rb'\s*(\d+) 0 R', b)
    if m: return objs[int(m.group(1))][0]
    m = re.search(rb'/' + key + rb'\s*<<', b)
    if not m: return b''
    i, depth = m.end(), 1
    while depth:
        if b[i:i+2] == b'<<': depth += 1; i += 2
        elif b[i:i+2] == b'>>': depth -= 1; i += 2
        else: i += 1
    return b[m.end():i-2]
cmaps = {}
NAMES = dict(space=' ', period='.', comma=',', hyphen='-', colon=':', semicolon=';', slash='/', parenleft='(', parenright=')', percent='%', plus='+', ampersand='&', quoteright="'", quotesingle="'", quotedbl='"', quotedblleft='"', quotedblright='"', endash='–', emdash='—', bullet='•', multiply='×', registered='®', trademark='™', asterisk='*', numbersign='#', at='@', underscore='_', equal='=', less='<', greater='>', bracketleft='[', bracketright=']', degree='°', plusminus='±', mu='µ', fi='fi', fl='fl', question='?', exclam='!', dollar='$', copyright='©', periodcentered='·', ellipsis='…', bar='|')
DIG = 'zero one two three four five six seven eight nine'.split()
def glyph(n):
    n = n.split('.')[0].split('_')[0]
    if len(n) == 1: return n
    if n in DIG: return str(DIG.index(n))
    if n.startswith('uni') and len(n) >= 7: return chr(int(n[3:7], 16))
    return NAMES.get(n, '')
def cmap(fontnum):
    if fontnum in cmaps: return cmaps[fontnum]
    fb = objs[fontnum][0]; tu = ref(fb, b'ToUnicode'); mp = {}; w = 1
    if tu and objs[tu][1]:
        c = objs[tu][1]
        cs = re.search(rb'beginbf(?:char|range)\s*<([0-9A-Fa-f]+)>', c)
        if cs: w = len(cs.group(1)) // 2
        for blk in re.findall(rb'beginbfchar(.*?)endbfchar', c, re.S):
            for a, u in re.findall(rb'<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>', blk):
                mp[int(a, 16)] = bytes.fromhex(u.decode()).decode('utf-16-be', 'ignore')
        for blk in re.findall(rb'beginbfrange(.*?)endbfrange', c, re.S):
            for a, z, u in re.findall(rb'<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>', blk):
                base = int(u, 16)
                for k in range(int(a, 16), int(z, 16) + 1):
                    mp[k] = chr(base + k - int(a, 16))
    if not mp:
        enc = resolve_dict(fb, b'Encoding')
        dm = re.search(rb'/Differences\s*\[(.*?)\]', enc, re.S)
        if dm:
            code = 0
            for t in re.findall(rb'\d+|/[^\s/\[\]]+', dm.group(1)):
                if t[:1] == b'/':
                    mp[code] = glyph(t[1:].decode()); code += 1
                else: code = int(t)
        if not mp: mp = {k: chr(k) for k in range(32, 256)}
    cmaps[fontnum] = (mp, w); return cmaps[fontnum]
def pdfstr(s):
    out = bytearray(); i = 0
    while i < len(s):
        ch = s[i]
        if ch == 92:
            i += 1
            if i >= len(s): break
            e = s[i]
            if 48 <= e <= 55:
                j = i
                while j < i + 3 and j < len(s) and 48 <= s[j] <= 55: j += 1
                out.append(int(s[i:j], 8) & 255); i = j; continue
            out.append({110: 10, 114: 13, 116: 9, 98: 8, 102: 12}.get(e, e))
        else: out.append(ch)
        i += 1
    return bytes(out)
def decode(bs, f):
    mp, w = f
    return ''.join(mp.get(int.from_bytes(bs[i:i+w], 'big'), '') for i in range(0, len(bs), w))
tok = re.compile(rb'\((?:\.|[^\)])*\)|<[0-9A-Fa-f\s]*>|\[|\]|/[^\s/\[\]()<>]+|[^\s/\[\]()<>]+', re.S)
pages = [n for n, (b, _) in sorted(objs.items()) if re.search(rb'/Type\s*/Page[^s]', b)]
out = []
for pi, pn in enumerate(pages, 1):
    pb = objs[pn][0]
    fonts = {k.decode(): int(v) for k, v in re.findall(rb'/([^\s/]+)\s+(\d+) 0 R', resolve_dict(resolve_dict(pb, b'Resources') or pb, b'Font'))}
    cm = re.search(rb'/Contents\s*(\[[^\]]*\]|\d+ 0 R)', pb)
    cs = b''.join(objs[int(x)][1] or b'' for x in re.findall(rb'(\d+) 0 R', cm.group(1))) if cm else b''
    out.append(f'\n##### PAGE {pi}\n'); cur = None; stack = []
    for t in tok.findall(cs):
        if t in (b'Tj', b"'", b'"'):
            if stack and cur: out.append(decode(stack[-1], cur))
            stack = []
        elif t == b'TJ':
            if cur: out.append(''.join(decode(x, cur) if isinstance(x, bytes) else (' ' if x < -200 else '') for x in stack))
            stack = []
        elif t == b'Tf':
            name = stack[-2] if len(stack) >= 2 else None
            if isinstance(name, str) and name in fonts: cur = cmap(fonts[name])
            stack = []
        elif t in (b'Td', b'TD', b'T*', b'Tm', b'ET'):
            out.append('\n'); stack = []
        elif t == b'[': stack = []
        elif t == b']': pass
        elif t.startswith(b'('): stack.append(pdfstr(t[1:-1]))
        elif t.startswith(b'<'): stack.append(bytes.fromhex(re.sub(rb'\s', b'', t[1:-1]).decode() or ''))
        elif t.startswith(b'/'): stack.append(t[1:].decode('latin1'))
        else:
            try: stack.append(float(t))
            except ValueError: stack = []
open(sys.argv[2], 'w', encoding='utf-8').write(re.sub(r'\n\s*\n+', '\n', ''.join(out)))
print(len(pages), 'pages')
