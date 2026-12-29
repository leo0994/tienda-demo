"""Paletas de los temas en OKLCH: las convierte a hex y revisa el contraste WCAG.

Ver docs/guias/paletas.md.
"""
import math, json
def oklch(L, C, H):
    h = math.radians(H); a = C*math.cos(h); b = C*math.sin(h)
    l_ = L + 0.3963377774*a + 0.2158037573*b
    m_ = L - 0.1055613458*a - 0.0638541728*b
    s_ = L - 0.0894841775*a - 1.2914855480*b
    l, m, s = l_**3, m_**3, s_**3
    r = 4.0767416621*l - 3.3077115913*m + 0.2309699292*s
    g = -1.2684380046*l + 2.6097574011*m - 0.3413193965*s
    bb = -0.0041960863*l - 0.7034186147*m + 1.7076147010*s
    def enc(x):
        x = max(0, min(1, x))
        return 12.92*x if x <= 0.0031308 else 1.055*x**(1/2.4) - 0.055
    return '#' + ''.join(f'{round(enc(v)*255):02x}' for v in (r, g, bb))
def lum(hx):
    c=[int(hx[i:i+2],16)/255 for i in (1,3,5)]
    c=[v/12.92 if v<=0.03928 else ((v+0.055)/1.055)**2.4 for v in c]
    return 0.2126*c[0]+0.7152*c[1]+0.0722*c[2]
def ratio(a,b):
    x,y=sorted([lum(a),lum(b)],reverse=True); return (x+0.05)/(y+0.05)

O = lambda *a: oklch(*a)
temas = {
 'navidad': {
  'oscuro': dict(fondo=O(.17,.03,170), superficie=O(.235,.05,162), acento=O(.70,.15,150), sobreAcento=O(.18,.03,160), texto=O(.965,.012,140), secundario=O(.80,.045,150), borde=O(.33,.055,160), promo=O(.56,.19,27), sobrePromo='#ffffff', acento2=O(.62,.2,27), cielo1=O(.27,.065,175), cielo2=O(.19,.045,250), brillo=O(.88,.12,90)),
  'claro': dict(fondo=O(.975,.014,95), superficie=O(.995,.006,95), acento=O(.46,.11,155), sobreAcento='#ffffff', texto=O(.25,.045,160), secundario=O(.47,.045,160), borde=O(.9,.03,110), promo=O(.52,.19,27), sobrePromo='#ffffff', acento2=O(.52,.19,27), cielo1=O(.95,.035,165), cielo2=O(.975,.025,90), brillo=O(.82,.14,90)),
 },
 'halloween': {
  'oscuro': dict(fondo=O(.16,.035,300), superficie=O(.225,.055,302), acento=O(.73,.17,55), sobreAcento=O(.17,.035,300), texto=O(.96,.015,300), secundario=O(.79,.05,305), borde=O(.33,.06,302), promo=O(.73,.17,55), sobrePromo=O(.17,.035,300), acento2=O(.82,.2,130), cielo1=O(.27,.09,300), cielo2=O(.18,.06,335), brillo=O(.8,.16,60)),
  'claro': dict(fondo=O(.975,.018,70), superficie=O(.995,.008,70), acento=O(.55,.16,48), sobreAcento='#ffffff', texto=O(.24,.06,300), secundario=O(.47,.06,305), borde=O(.9,.035,65), promo=O(.32,.09,300), sobrePromo='#ffffff', acento2=O(.55,.16,140), cielo1=O(.93,.04,60), cielo2=O(.95,.03,310), brillo=O(.75,.16,60)),
 },
 'patrias': {
  'oscuro': dict(fondo=O(.17,.045,265), superficie=O(.235,.075,265), acento=O(.56,.21,25), sobreAcento='#ffffff', texto=O(.965,.012,260), secundario=O(.80,.05,260), borde=O(.34,.08,265), promo=O(.56,.21,25), sobrePromo='#ffffff', acento2=O(.62,.16,262), cielo1=O(.28,.11,265), cielo2=O(.18,.06,285), brillo=O(.85,.12,85)),
  'claro': dict(fondo=O(.975,.01,250), superficie=O(.997,.004,250), acento=O(.38,.16,264), sobreAcento='#ffffff', texto=O(.25,.08,265), secundario=O(.47,.06,262), borde=O(.9,.03,255), promo=O(.53,.21,25), sobrePromo='#ffffff', acento2=O(.53,.21,25), cielo1=O(.94,.035,255), cielo2=O(.97,.02,20), brillo=O(.8,.14,85)),
 },
 'amor': {
  'oscuro': dict(fondo=O(.165,.035,5), superficie=O(.23,.055,8), acento=O(.58,.2,12), sobreAcento='#ffffff', texto=O(.965,.014,10), secundario=O(.80,.05,10), borde=O(.33,.065,8), promo=O(.58,.2,12), sobrePromo='#ffffff', acento2=O(.80,.11,80), cielo1=O(.28,.09,8), cielo2=O(.19,.06,340), brillo=O(.82,.12,5)),
  'claro': dict(fondo=O(.975,.016,10), superficie=O(.996,.006,10), acento=O(.5,.19,12), sobreAcento='#ffffff', texto=O(.26,.07,10), secundario=O(.48,.06,10), borde=O(.91,.035,10), promo=O(.5,.19,12), sobrePromo='#ffffff', acento2=O(.62,.11,75), cielo1=O(.94,.04,10), cielo2=O(.965,.03,340), brillo=O(.78,.13,5)),
 },
 'madre': {
  'oscuro': dict(fondo=O(.165,.03,340), superficie=O(.23,.045,342), acento=O(.80,.1,355), sobreAcento=O(.2,.04,340), texto=O(.965,.012,350), secundario=O(.80,.045,345), borde=O(.34,.05,342), promo=O(.80,.1,355), sobrePromo=O(.2,.04,340), acento2=O(.72,.09,145), cielo1=O(.27,.06,345), cielo2=O(.2,.045,300), brillo=O(.88,.08,355)),
  'claro': dict(fondo=O(.975,.016,350), superficie=O(.997,.005,350), acento=O(.5,.15,355), sobreAcento='#ffffff', texto=O(.27,.06,345), secundario=O(.48,.05,345), borde=O(.91,.03,350), promo=O(.5,.15,355), sobrePromo='#ffffff', acento2=O(.52,.09,145), cielo1=O(.95,.03,350), cielo2=O(.965,.025,300), brillo=O(.8,.1,355)),
 },
 'padre': {
  'oscuro': dict(fondo=O(.165,.025,212), superficie=O(.235,.036,210), acento=O(.80,.145,78), sobreAcento=O(.2,.04,212), texto=O(.965,.014,90), secundario=O(.81,.035,200), borde=O(.34,.042,207), promo=O(.54,.16,36), sobrePromo='#ffffff', acento2=O(.68,.1,195), cielo1=O(.30,.055,216), cielo2=O(.20,.04,228), brillo=O(.78,.15,55)),
  'claro': dict(fondo=O(.975,.014,95), superficie=O(.996,.006,95), acento=O(.43,.078,205), sobreAcento='#ffffff', texto=O(.25,.04,215), secundario=O(.46,.04,210), borde=O(.9,.025,100), promo=O(.52,.16,36), sobrePromo='#ffffff', acento2=O(.62,.13,65), cielo1=O(.94,.035,205), cielo2=O(.95,.05,72), brillo=O(.8,.15,60)),
 },
}
pares=[('texto','fondo',7),('texto','superficie',7),('secundario','fondo',4.5),('secundario','superficie',4.5),('sobreAcento','acento',4.5),('sobrePromo','promo',4.5),('acento','superficie',3),('acento','fondo',3),('texto','cielo1',7),('secundario','cielo1',4.5)]
ok=True
for t,m in temas.items():
    for modo,p in m.items():
        mal=[f"{a}/{b} {ratio(p[a],p[b]):.2f}<{mn}" for a,b,mn in pares if ratio(p[a],p[b])<mn]
        if mal: ok=False
        print(t.ljust(10),modo.ljust(7),'ok' if not mal else ' | '.join(mal))
import os
os.makedirs('/tmp/pal', exist_ok=True)
json.dump(temas,open('/tmp/pal/paletas.json','w'),indent=1)
print('Hex en /tmp/pal/paletas.json')
