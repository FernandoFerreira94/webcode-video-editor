"""Trilha do showreel da Bubbly: música e efeitos sintetizados, sem direito de terceiros, em 128 BPM.

As batidas são as de projects/modelo-showreel-bubbly: mudou o tempo lá, mude aqui.
Uso: python scripts/make-showreel-music.py trilha.wav, e depois
  ffmpeg -i trilha.wav -af "volume=<ganho até -14 LUFS>dB,alimiter=limit=.84:level=false" -b:a 192k public/music/showreel-bubbly.mp3
"""
import sys
import wave

import numpy as np

SR=48000; B=60/128; FIM=70; N=int(SR*(FIM*B+.02)); rng=np.random.default_rng(7)
mus=np.zeros((N,2)); fx=np.zeros((N,2)); duck=np.ones(N)
T=lambda d: np.arange(int(SR*d))/SR
def poe(bus,b,x,g=1,pan=0):
    i=int(round(b*B*SR)); 
    if i<0 or i>=N: return
    x=x[:N-i]; bus[i:i+len(x),0]+=x*g*(1-max(pan,0)); bus[i:i+len(x),1]+=x*g*(1+min(pan,0))
def filtro(x,lo,hi):
    X=np.fft.rfft(x); f=np.fft.rfftfreq(len(x),1/SR); return np.fft.irfft(X*(1/(1+(f/hi)**4))*(1-1/(1+(f/max(lo,1))**4)),len(x))
env=lambda t,tau,a=.002: np.minimum(t/a,1)*np.exp(-t/tau)
def varre(t,f0,f1): d=t[-1]; return np.sin(2*np.pi*f0*d/np.log(f1/f0)*((f1/f0)**(t/d)-1))
def kick(): t=T(.32); return np.sin(2*np.pi*(46*t+ (150-46)*.028*(1-np.exp(-t/.028))))*env(t,.12,.001)+.15*filtro(rng.standard_normal(len(t)),1500,6000)*env(t,.004,.0005)
def clap(): t=T(.22); return filtro(rng.standard_normal(len(t)),900,5200)*(env(t,.06)+.6*env(np.maximum(t-.012,0),.02))
def hat(o=False): t=T(.16 if o else .05); return filtro(rng.standard_normal(len(t)),7000,15000)*env(t,.05 if o else .013,.0005)
nota=lambda m: 440*2**((m-69)/12)
def pluck(m,d=.5): t=T(d); f=nota(m); return (np.sin(2*np.pi*f*t)+.35*np.sin(4*np.pi*f*t)*np.exp(-t/.06)+.15*np.sin(6*np.pi*f*t)*np.exp(-t/.03))*env(t,d*.33,.002)
def baixo(m,d): t=T(d); f=nota(m); return np.tanh(1.6*(np.sin(2*np.pi*f*t)+.3*np.sin(4*np.pi*f*t)))*np.minimum(t/.004,1)*np.minimum((d-t)/.02,1)
def pad(ms,d): 
    t=T(d); x=sum(np.sin(2*np.pi*nota(m)*(1+k*.0022)*t+m)+.3*np.sin(4*np.pi*nota(m)*(1-k*.002)*t) for m in ms for k in(-1,1)); return x*np.minimum(t/.05,1)*np.minimum((d-t)/.08,1)/len(ms)/2
def pop(f=520): t=T(.13); return varre(t,f,f*1.9)*env(t,.035,.001)
def whoosh(d=.4): t=T(d); x=rng.standard_normal(len(t)); m=t/d; return (filtro(x,300,1500)*(1-m)+filtro(x,1500,7000)*m)*np.sin(np.pi*m)**2
def impacto(): t=T(.9); return varre(t,120,36)*env(t,.22,.001)+.4*filtro(rng.standard_normal(len(t)),80,1400)*env(t,.05,.0005)
def sino(m=88): t=T(1.1); f=nota(m); return sum(a*np.sin(2*np.pi*f*k*t)*env(t,d,.0015) for k,a,d in[(1,1,.35),(2,.4,.2),(2.67,.22,.12)])
def clique(): t=T(.05); return np.sin(2*np.pi*1600*t)*env(t,.006,.0003)+.4*rng.standard_normal(len(t))*env(t,.002,.0001)

AC=[[57,60,64,67],[53,57,60,64],[60,64,67,71],[55,59,62,69]]; BX=[33,29,36,31]
# carregando: passos da Bolha sobem de tom, pulso grave e acorde que abre
for b in range(0,32):
    poe(fx,b,pop(330*2**(b/31*1.0)),.30)
    if b>=8: poe(mus,b,kick(),.28+.012*b)
    if b>=16: poe(mus,b+.5,hat(),.16)
for k in range(8): poe(mus,k*4,pad(AC[k%4],4*B),.05+.014*k)
fl=[2.25,2.75,6.3,10,10.5,14.3,15,18,20,21,22,23,24,25,26,26.5,27,27.5,28,28.5,29,29.5,30,30.3,30.55,31,31.3]
for j,b in enumerate(fl):
    a=AC[int(b//4)%4]
    for m in a: poe(mus,b,pluck(m+12,.32),.13)
    poe(fx,b,clap(),.20+.006*j)
for j in range(24):
    b=24+j*.5-.0; 
    if b<31.5: poe(mus,b,hat(),.1+.008*j)
t=T(5.5*B); r=(t/t[-1])**2.4; poe(fx,26,(filtro(rng.standard_normal(len(t)),700,7000)*.55+.35*varre(t,160,1500))*r,.42)
poe(fx,32.2,pop(700),.22); poe(fx,32.5,pop(300),.22); poe(fx,33.05,whoosh(.35),.35); poe(fx,33.1,pop(900),.4)
# virada em diante
poe(fx,34,impacto(),.75)
for b in range(34,62):
    poe(mus,b,kick(),.62); i=int(b*B*SR); n=int(.3*SR); duck[i:i+n]=np.minimum(duck[i:i+n],.35+.65*np.linspace(0,1,n)**.7)
    if (b-34)%2==1: poe(mus,b,clap(),.30)
    poe(mus,b+.5,hat(True),.15)
    for s in(.25,.75): poe(mus,b+s,hat(),.07)
har=np.zeros((N,2))
for k in range(7):
    b0=34+k*4; a=AC[k%4]; poe(har,b0,pad(a,4*B),.30)
    for s in np.arange(0,4,.5): poe(har,b0+s+(.0),baixo(BX[k%4]+(12 if s%1 else 0),.42*B),.24)
    for q,s in enumerate(np.arange(0,4,.25)):
        if q%8 in(0,3,6,7): poe(har,b0+s,pluck(a[(q*3)%4]+24,.4),.12,(-.4 if q%2 else .4))
mus+=har*duck[:,None]
for b in(35,36,37,49,50,60,60.5,61): poe(fx,b,impacto(),.35); poe(fx,b-.3,whoosh(.2),.18)
for b in(38,39,40): poe(fx,b,pop(440+120*(b-38)),.35); poe(fx,b,sino(76+3*(b-38)),.10)
poe(fx,40.85,whoosh(.55),.55); poe(fx,42,impacto(),.4); poe(fx,43.95,clique(),.6); poe(fx,44.25,sino(88),.28); poe(fx,44.4,sino(93),.22)
for k,m in enumerate((64,67,88)): poe(fx,47+k*.75,sino(m) if k==2 else pop(300+60*k),.3)
for k,b in enumerate((51.6,52.1,52.6,53.1)): poe(fx,b,pop(520+90*k),.2)
for k in range(3): poe(fx,55+k,clique(),.5); poe(fx,55+k,sino(81+[0,3,7][k]),.2)
poe(fx,58,impacto(),.45); poe(fx,58.4,whoosh(.8),.4)
# assinatura
poe(mus,62,pad([57,60,64,67],2*B),.28); poe(mus,64,kick(),.6); poe(mus,64,pad([48,55,60,64,67,71],6*B-.02)*np.linspace(1,.0,len(T(6*B-.02)))**.7,.5); poe(mus,64,baixo(36,3*B)*np.linspace(1,0,len(T(3*B))),.28)
for j in range(18): poe(fx,62.1+j*.1,pop(420+26*j),.11)
for k in range(6): poe(fx,64+k*.13,pluck([72,76,79,83,84,88][k],.5),.16)
poe(fx,64,sino(84),.22)
for k in range(4): poe(fx,65+k*.33,pop(600+50*k),.12)
x=mus*.8+fx; x=np.tanh(x*1.15); n=int(.12*SR); x[-n:]*=np.linspace(1,0,n)[:,None]; x=x/np.abs(x).max()*.89
p = sys.argv[1]
with wave.open(p,'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x*32767).astype('<i2').tobytes())
print('ok',len(x)/SR)
