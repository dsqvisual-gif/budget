# Прогон приложения на Android-эмуляторе: скриншоты ключевых экранов и лог ошибок.
import subprocess, time, re, os, sys, xml.etree.ElementTree as ET
OUT = os.environ.get('OUT', 'e2e'); os.makedirs(OUT, exist_ok=True)
PKG = 'kz.koiiielek.app'
def sh(*a, check=False):
    r = subprocess.run(['adb', *a], capture_output=True, text=True); 
    if check and r.returncode: print(r.stderr)
    return r.stdout
def shot(name): 
    time.sleep(1.2); subprocess.run(f'adb exec-out screencap -p > {OUT}/{name}.png', shell=True); print('shot', name)
_dumped = [0]
def dump():
    r = subprocess.run(['adb', 'shell', 'uiautomator', 'dump', '/sdcard/ui.xml'], capture_output=True, text=True)
    x = sh('shell', 'cat', '/sdcard/ui.xml')
    if _dumped[0] < 3: _dumped[0] += 1; print('DUMP:', (r.stdout + r.stderr).strip()[:200], '| xml len', len(x), '| texts:', re.findall(r'text="([^"]+)"', x)[:12])
    try: return ET.fromstring(x[x.index('<?xml'):] if '<?xml' in x else x)
    except Exception: return None
def anr(root):
    # системное окно «приложение не отвечает» закрывает экран — нажимаем «Подождать»
    if root is None: return False
    for n in root.iter('node'):
        if "isn't responding" in (n.get('text') or '') or 'не отвечает' in (n.get('text') or ''):
            for m in root.iter('node'):
                if (m.get('text') or '') in ('Wait', 'Подождать', 'Close app', 'Закрыть приложение'):
                    b = [int(v) for v in re.findall(r'\d+', m.get('bounds'))]; sh('shell', 'input', 'tap', str((b[0]+b[2])//2), str((b[1]+b[3])//2)); time.sleep(2); return True
    return False
def find(txt, exact=False):
    for _ in range(8):
        root = dump()
        if anr(root): continue
        if root is not None:
            for n in root.iter('node'):
                t = (n.get('text') or '') + '|' + (n.get('content-desc') or '')
                if (exact and (n.get('text') == txt or n.get('content-desc') == txt)) or (not exact and txt.lower() in t.lower()):
                    b = [int(v) for v in re.findall(r'\d+', n.get('bounds'))]; return ((b[0]+b[2])//2, (b[1]+b[3])//2)
        time.sleep(1.5)
    print('NOT FOUND:', txt); return None
def tap(txt, exact=False):
    p = find(txt, exact)
    if p: sh('shell', 'input', 'tap', str(p[0]), str(p[1])); time.sleep(1.5)
    return p
def edits():
    root = dump(); r = []
    if root is not None:
        for n in root.iter('node'):
            if n.get('class') == 'android.widget.EditText':
                b = [int(v) for v in re.findall(r'\d+', n.get('bounds'))]; r.append(((b[0]+b[2])//2, (b[1]+b[3])//2))
    return r

sh('install', '-r', sys.argv[1], check=True)
sh('logcat', '-c')
time.sleep(40)
for _ in range(4): anr(dump())
sh('shell', 'am', 'start', '-W', '-n', PKG + '/.MainActivity'); time.sleep(20)
for _ in range(3): anr(dump())
shot('01-start'); print('FOCUS:', sh('shell', 'dumpsys', 'window').split('mCurrentFocus')[1][:120] if 'mCurrentFocus' in sh('shell', 'dumpsys', 'window') else '?')
# вход по почте с заведомо неверными данными — проверяем, что Firebase отвечает
if tap('Продолжить с почтой'):
    shot('02-email'); e = edits(); print('edits', e)
    if len(e) >= 2:
        sh('shell', 'input', 'tap', *map(str, e[0])); sh('shell', 'input', 'text', 'check-only@example.com')
        sh('shell', 'input', 'tap', *map(str, e[1])); sh('shell', 'input', 'text', 'wrongpass123')
        sh('shell', 'input', 'keyevent', '111'); time.sleep(1)
        tap('Войти', exact=True); time.sleep(6); shot('03-email-result')
        root = dump(); texts = [n.get('text') for n in root.iter('node') if n.get('text')] if root is not None else []
        print('EMAIL RESULT TEXTS:', [t for t in texts if 'парол' in t.lower() or 'ошиб' in t.lower() or 'auth' in t.lower() or 'error' in t.lower() or 'сети' in t.lower() or 'интернет' in t.lower()])
    sh('shell', 'input', 'keyevent', '4'); time.sleep(2); sh('shell', 'input', 'keyevent', '4'); time.sleep(2)
# без регистрации → обзор
if not find('Попробовать без регистрации'): sh('shell', 'am', 'start', '-W', '-n', PKG + '/.MainActivity'); time.sleep(8)
tap('Попробовать без регистрации'); time.sleep(4); shot('04-overview')
# новая операция (клавиатура не должна открыться)
tap('Добавить операцию'); time.sleep(2); shot('05-tx')
kb = 'mInputShown=true' in sh('shell', 'dumpsys', 'input_method'); print('KEYBOARD SHOWN ON TX OPEN:', kb)
sh('shell', 'input', 'keyevent', '4'); time.sleep(2)
# перетаскивание: удерживаем первый счёт и тянем на категорию «Продукты»
w = find('Основная карта'); c = find('Продукты')
if w and c:
    sh('shell', 'input', 'motionevent', 'DOWN', str(w[0]), str(w[1])); time.sleep(0.8)
    for i in range(1, 11):
        x = w[0] + (c[0]-w[0])*i//10; y = w[1] + (c[1]-w[1])*i//10; sh('shell', 'input', 'motionevent', 'MOVE', str(x), str(y)); time.sleep(0.05)
    shot('06-drag'); sh('shell', 'input', 'motionevent', 'UP', str(c[0]), str(c[1])); time.sleep(2.5); shot('07-after-drop')
    sh('shell', 'input', 'keyevent', '4'); time.sleep(2)
for name, label in [('08-ops', 'Операции'), ('09-plans', 'Рассрочки'), ('10-more', 'Ещё')]:
    tap(label, exact=True); time.sleep(2); shot(name)
for name, label in [('11-cats', 'Категории'), ('12-goals', 'Цели'), ('13-debts', 'Долги'), ('14-reports', 'Отчёты')]:
    tap('Ещё', exact=True); time.sleep(1.5)
    if tap(label, exact=True): time.sleep(2); shot(name); sh('shell', 'input', 'keyevent', '4'); time.sleep(1.5)
log = sh('logcat', '-d', '-s', 'ReactNativeJS:V', 'ReactNative:V', 'AndroidRuntime:E')
open(f'{OUT}/logcat.txt', 'w').write(log[-60000:]); print('LOGCAT TAIL:\n', log[-4000:])
