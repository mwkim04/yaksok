"""실제 식당 자료 만들기: python3 -I tools/build-places.py <자료폴더> <subway-data.js> <출력폴더>
자료폴더: sg/sg.zip(상가정보 전국), lic/seoul2.csv(서울 일반음식점 인허가), cert/<번호>/data, mo/OA-*.csv(서울 구별 모범음식점)
이름과 도로명주소가 맞는 가게끼리 합치고, 지하철역 1km 안의 식당만 남긴다."""
import csv, re, sys, json, glob, io, zipfile, os, math, collections, time
from multiprocessing import Pool
SRC, SUB, OUT = sys.argv[1:4]
CAT = {'피자':'P','버거':'B','치킨':'C','김밥/만두/분식':'G','토스트/샌드위치/샐러드':'S','중국집':'K','마라탕/훠궈':'M','일식 회/초밥':'H','일식 면 요리':'N','일식 카레/돈가스/덮밥':'D','기타 일식 음식점':'J','파스타/스테이크':'F','경양식':'W','기타 서양식 음식점':'X','베트남식 전문':'V','기타 동남아식 전문':'T','백반/한정식':'E','국/탕/찌개류':'Q','국수/칼국수':'U','냉면/밀면':'O','돼지고기 구이/찜':'A','소고기 구이/찜':'Y','곱창 전골/구이':'Z','닭/오리고기 구이/찜':'L','족발/보쌈':'I','횟집':'a','해산물 구이/찜':'b','전/부침개':'j','요리 주점':'y','분류 안된 외국식 음식점':'z','패밀리레스토랑':'p','기타 한식 음식점':'k','복 요리 전문':'f','그 외 기타 간이 음식점':'g'}
UPTAE = [('중식|중국','K'),('일식|초밥','H'),('경양식|양식','W'),('분식','G'),('치킨|통닭','C'),('뷔페',''),('.','k')]
FILES = {'seoul': ['서울', '경기', '인천'], 'daegu': ['대구', '경북']}
def nn(s): return re.sub(r'(본점|직영점|지점)$', '', re.sub(r'[^0-9a-z가-힣]', '', re.sub(r'\(.*?\)|㈜|주식회사', '', s).lower()))
AK = re.compile(r'(?<![가-힣0-9])([가-힣][가-힣0-9·.]*(?:로|길)) ?(?:지하 ?)?(\d+(?:-\d+)?)(?![0-9가-힣]*[로길])')
def ak(a):
    a = re.sub(r'(로|길) +(\d+[가-힣]?길)', r'\1\2', a[:120]); m = AK.search(a); return m and m[1] + ' ' + m[2]
def gu(a): m = re.findall(r'[가-힣]+[시군구](?= )', a[:40]); return m[-1] if m else ''
def same(a, b): return a == b or (min(len(a), len(b)) >= 2 and (a in b or b in a)) or (len(a) > 3 and len(b) > 3 and len(set(zip(a, a[1:])) & set(zip(b, b[1:]))) * 2 / (len(a) + len(b) - 2) >= .6)
def rows(path):
    b = open(path, 'rb').read().replace(b'\0', b'')
    try: t = b.decode('utf-8-sig')
    except UnicodeDecodeError: t = b.decode('cp949', 'replace')
    r = list(csv.reader(t.strip().splitlines())); h = [c.strip() for c in r[0]]
    return [dict(zip(h, x)) for x in r[1:] if len(x) >= len(h) - 1]
def pick(d, *ks):
    for k in d:
        if any(w in k for w in ks) and '번호' not in k and d[k].strip(): return d[k].strip()
    return ''
GOOD, MO, GU, BAEK = 8, 2, 4, 1
def certs():
    out = []
    for p in glob.glob(SRC + '/cert/*/data') + glob.glob(SRC + '/mo/OA-*.csv'):
        i = p.split('/')[-2] if p.endswith('data') else 'mo'
        if i in ('15102255', '3053840', '15117214'): continue
        for d in rows(p):
            if i == '3045247':
                if d['시도'][:2] not in ('서울', '경기', '인천', '대구', '경상') or d['업종'] not in ('한식', '중식', '일식', '양식', '기타요식업'): continue
                pr = [(d['메뉴%d' % k].strip(), re.sub(r'\D', '', d['가격%d' % k])) for k in (1, 2, 3, 4)]
                out.append((GOOD, d['업소명'], d['주소'], '', ';'.join(a.replace(':', ' ').replace(';', ' ') + ':' + b for a, b in pr if a and b and 500 <= int(b) <= 200000)[:120], d['업종'])); continue
            if i in ('15126761', '15007675'): continue
            f = BAEK if i == '15132695' else GU if i in ('15052602', '15052653', '15052408', '15103411', '15142513', '15144887') else MO
            n = pick(d, '업소명', '업체명', '상호'); a = pick(d, '도로명') or pick(d, '주소', '소재지', '업체주소')
            if n and a: out.append((f, n, a, re.sub(r'[+/·]', ', ', pick(d, '주된음식', '주메뉴', '주음식', '대표메뉴', '주요메뉴', '주된 음식', '지정메뉴', '주요음식') or '')[:40], '', pick(d, '업태', '유형', '업종')))
    return out
def licences():
    act, dead = collections.defaultdict(list), collections.defaultdict(list)
    with open(SRC + '/lic/seoul2.csv', encoding='cp949', errors='replace', newline='') as f:
        r = csv.reader(f); h = next(r); st, nm, ad, dt = (h.index(c) for c in ('영업상태명', '사업장명', '도로명주소', '인허가일자'))
        for x in r:
            if len(x) <= ad: continue
            k = ak(x[ad])
            if k: (act if x[st].startswith('영업') else dead)[k].append((nn(x[nm]), int(x[dt][:4] or 0)))
    return act, dead
def job(a):
    reg, name = a; t0 = time.time(); C = collections.defaultdict(list)
    P2 = {'서울': '서울', '경기': '경기', '인천': '인천', '대구': '대구', '경북': '경상북|경북'}[name]
    for i, c in enumerate(CERT):
        k = ak(c[2]); 
        if k and (re.match(r'\s*(' + P2 + ')', c[2]) or not re.match(r'\s*(서울|경기|인천|대구|경상|경북|부산|대전|광주|전|충|강원|울산|제주|세종|경남)', c[2])): C[k].append((i, nn(c[1]), c))
    act, dead = LIC if name == '서울' else ({}, {})
    raw = json.loads(re.search(r'export default (\{.*\})', open(SUB).read(), re.S)[1])[reg]['st']; grid = collections.defaultdict(list)
    for _, la, lo in raw: grid[int(la * 50), int(lo * 50)].append((la, lo))
    def near(la, lo):
        return any(math.hypot((la - y) * 111.2, (lo - x) * 111.3 * math.cos(math.radians(la))) <= 1 for i in (-1, 0, 1) for j in (-1, 0, 1) for y, x in grid.get((int(la * 50) + i, int(lo * 50) + j), ()))
    z = zipfile.ZipFile(SRC + '/sg/sg.zip'); out, used, geo, st = [], set(), {}, collections.Counter()
    def dec(n):
        try: return n.encode('cp437').decode('cp949')
        except Exception: return n
    zi = next(i for i in z.infolist() if '_' + name + '_' in dec(i.filename)); r = csv.reader(io.TextIOWrapper(z.open(zi), 'utf-8-sig', newline='')); h = next(r)
    I = {c: i for i, c in enumerate(h)}; g = lambda x, c: x[I[c]]
    for x in r:
        food = g(x, '상권업종대분류명') == '음식'; k = ak(g(x, '도로명') + ' ' + g(x, '건물본번지') + ('-' + g(x, '건물부번지') if g(x, '건물부번지') not in ('', '0') else ''))
        if not k: continue
        if k in C and k not in geo: geo[k] = (float(g(x, '위도')), float(g(x, '경도')), g(x, '시군구명'), g(x, '법정동명'))
        c = food and CAT.get(g(x, '상권업종소분류명').strip())
        if not c: continue
        nm = g(x, '상호명').strip(); a = nn(nm)
        if len(a) < 2 or '업소명없음' in nm or re.search(r'에프앤비|푸드시스템|주식회사|컴퍼니|유한회사', nm): continue
        la, lo = float(g(x, '위도')), float(g(x, '경도'))
        if not near(la, lo): continue
        st['역 근처 식당'] += 1; hit = [y for n, y in act.get(k, ()) if same(a, n)]
        if not hit and any(same(a, n) for n, _ in dead.get(k, ())): st['폐업 신고돼 뺌'] += 1; continue
        fl, dish, price = 32 if hit else 0, '', ''
        for i, n, cc in C.get(k, ()):
            if same(a, n): used.add(i); fl |= cc[0]; dish = dish or cc[3]; price = price or cc[4]
        # 분식·치킨·토스트처럼 휴게음식점으로 신고했을 수 있는 업종만 예외로 남긴다
        if name == '서울' and not hit and not fl & 15 and c not in 'GBCSPg': st['영업 신고를 못 찾아 뺌'] += 1; continue
        st['영업 신고 확인'] += bool(hit); st['인증'] += bool(fl & 15); br = g(x, '지점명').strip()
        out.append([nm + (' ' + br if br and br not in nm else ''), c, round(la * 1e5), round(lo * 1e5), g(x, '시군구명').split()[-1] + ' ' + k, g(x, '법정동명'), min(hit) if hit else 0, fl, dish, price])
    # 상가 목록에 없지만 인증 목록에 있는 집: 같은 건물 좌표를 쓴다
    add = {}
    for k in C:
        for i, n, cc in C[k]:
            if i in used or k not in geo or cc[0] == BAEK or len(n) < 2: continue
            la, lo, G, dong = geo[k]; hit = [y for m, y in act.get(k, ()) if same(n, m)]
            if name == '서울' and not hit: st['인증됐지만 영업 확인 안 돼 뺌'] += 1; continue
            if gu(cc[2]) and gu(cc[2])[:2] != G.split()[-1][:2] and not (name == '인천'): continue
            if not near(la, lo): continue
            c = next(v for p, v in UPTAE if re.search(p, cc[5] or '한식'))
            if not c: continue
            o = next((v for kk, v in add.items() if kk[0] == k and same(kk[1], n)), None)
            if o: o[7] |= cc[0]; o[8] = o[8] or cc[3]; o[9] = o[9] or cc[4]; continue
            add[k, n] = [re.sub(r'^\s*(\(주\)|㈜|\(유\))\s*', '', cc[1]).strip()[:40], c, round(la * 1e5), round(lo * 1e5), G.split()[-1] + ' ' + k, dong, min(hit) if hit else 0, cc[0] | (32 if hit else 0), cc[3], cc[4]]
    st['인증 목록에서 추가'] = len(add); return reg, name, out + list(add.values()), dict(st), round(time.time() - t0, 1)
if __name__ == '__main__':
    CERT = certs(); t = time.time(); LIC = licences(); print('인증', len(CERT), collections.Counter(c[0] for c in CERT), '인허가', sum(map(len, LIC[0].values())), sum(map(len, LIC[1].values())), round(time.time() - t), 's', flush=True)
    import multiprocessing as mp
    with mp.get_context('fork').Pool(3) as p: R = p.map(job, [(r, n) for r in FILES for n in FILES[r]], chunksize=1)
    cnt = collections.Counter(nn(x[0]) for _, _, o, _, _ in R for x in o); chain = {n for n, v in cnt.items() if v >= 8 and len(n) >= 3 and not re.search(r'(식당|집|분식|밥상|가든|반점|국밥|칼국수|냉면|족발|순대국?|추어탕|손만두|감자탕)$', n)}
    pre = {n[:3] for n in chain}; os.makedirs(OUT, exist_ok=True)
    for reg in FILES:
        L = []
        for r, n, o, s, dt in R:
            if r == reg: print(reg, n, len(o), s, dt, 's'); L += o
        seen, U = set(), []
        for x in L:
            a = nn(x[0]); key = (a, x[4])
            if key in seen: continue
            seen.add(key)
            if a[:3] in pre and any(a.startswith(a[:i]) and a[:i] in chain for i in range(3, len(a) + 1)): x[7] |= 16
            U.append(x)
        for q in glob.glob(f'{OUT}/{reg}_*.json'): os.remove(q)
        cell = collections.defaultdict(list)   # 필요한 동네만 읽도록 0.05도 칸으로 나눈다. 영업 신고 연도는 주인이 바뀌어도 남는 값이라 싣지 않는다
        for x in U: cell[x[2] // 5000, x[3] // 5000].append(x[:6] + x[7:])
        for (i, j), v in cell.items(): json.dump(v, open(f'{OUT}/{reg}_{i}_{j}.json', 'w'), ensure_ascii=False, separators=(',', ':'))
        print(reg, '저장', len(U), '칸', len(cell), '인증', sum(bool(x[7] & 15) for x in U), '체인', sum(x[7] >> 4 & 1 for x in U))
