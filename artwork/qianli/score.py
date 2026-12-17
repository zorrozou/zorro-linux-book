"""山水入弦 · original score for the handscroll. Python, numpy, scipy, soundfile.
Pass the time in seconds at the start of each of the nine cues and the end.
The downbeats breathe with the narration. No recorded instruments or loops.
"""
import sys, math
import numpy as np
import scipy.signal as sig
import soundfile as sf
rng=np.random.default_rng(1113)
sr=32000
pi=np.pi
S=np.sin
def smooth(x):
    x=np.clip(x,0,1)
    return x*x*(3-2*x)
def noise(n,lo,hi):
    return sig.sosfilt(sig.butter(2,[lo,hi],fs=sr,btype='bandpass',output='sos'),rng.standard_normal(n))
def hz(p):return 440*2**((p-69)/12)
def timeline(d):return np.arange(round(sr*d))/sr
def add(st,a,pan,g):
    start=round(sr*max(0,st))
    n=min(len(a),len(mix)-start)
    if n<=0:return
    phi=(1+pan)*pi/4
    mix[start:start+n,0]+=g*a[:n]*math.cos(phi)
    mix[start:start+n,1]+=g*a[:n]*math.sin(phi)
def pluck(st,p,v,pan=-.23,bend=0,long=False,silk=False):
    # Vary the release point, dispersion and damping of each harmonic.
    f=hz(p+rng.normal(0,.017))
    d=min(6.8,4.7*(225/f)**.25)*(1 if long else .71)
    t=timeline(d)
    pos=rng.uniform(.08,.168)
    drift=.0062*np.exp(-t*20)+.0025*S(2*pi*(4.4+rng.normal(0,.16))*t)*smooth((t-.21)*2.4)
    if bend:drift+=(2**(bend/12)-1)*(1-smooth((t-.029)/.16))
    phase=np.cumsum(1+drift)*(2*pi*f/sr)
    a=0.
    # Short-lived transverse modes followed by a slower, slightly detuned after-ring.
    for k in range(1,min(22,int(7600/f)+1)):
        weight=(S(pi*k*pos)/S(pi*pos))/k**(1.38 if silk else 1.16)
        u=f*k
        body=.55+.47*np.exp(-((u-311)/66)**2)+.39*np.exp(-((u-856)/130)**2)+.22*np.exp(-((u-1680)/205)**2)
        damp=(4.12+.31*(k-1)**1.28)/d
        p1=k*phase*(1+.000059*(k*k-1))+rng.uniform(-1.8,1.8)
        e=(.42*np.exp(-t*damp)+.72*np.exp(-t*(damp+8+k*1.8)))
        a+=body*weight*(S(p1)*e+.19*S(p1*1.0014+.78)*np.exp(-t*damp*.83))
    click=noise(len(t),840,7400)*.24+noise(len(t),180,2100)*.74
    a=a*(1-np.exp(-t*(650 if silk else 1310)))+.89*click*np.exp(-t*92)
    add(st,a*smooth((d-t)*5),pan,v*(220/f)**.17)
def flute(st,p,d,v,pan=.18,lean=0):
    t=timeline(d+.16)
    f=hz(p+rng.normal(0,.009))
    drift=.0037*S(2*pi*t*(4.35+.16*S(3*t)))*smooth((t-.14)/.54)-.006*np.exp(-t*21)-.007*smooth((t-d+.07)/.19)
    if lean:drift+=(2**(lean/12)-1)*(1-smooth((t+.012)/.143))
    phase=np.cumsum(1+drift)*(2*pi*f/sr)
    attack=min(.21,d*.27)
    env=smooth((t+.008)/attack)*smooth((d+.14-t)/min(.25,d*.4))*(.93+.045*S(5*t)+.023*S(26*t))
    breath=noise(len(t),850,3900)
    a=env*(S(phase)+.18*S(2*phase+.08)+.096*S(3*phase+.6)+.034*S(4*phase)+.016*S(5*phase)+(.097+.35*np.exp(-t*12))*breath)
    add(st,a,pan,v*(370/f)**.33)
def bow(st,p,d,v,pan):
    t=timeline(d+1.6)
    f=hz(p)
    env=smooth(t/1.3)*smooth((d+1.6-t)/1.9)*(.92+.08*S(2*t))
    for detune in [-.052,.036]:
        phase=2*pi*f*t*2**(detune/12)+.048*S(t*26)+rng.uniform(0,6)
        a=(S(phase)+.2*S(2*phase+.9)+.15*S(3*phase)+.04*S(4*phase))*env
        add(st,a,pan+detune*6,.5*v)
def stone(st,p,v):
    t=timeline(6.4)
    a=sum(q*S(2*pi*hz(p)*r*t)*np.exp(-t*z) for r,q,z in [(1,.65,1.1),(1.002,.35,1.12),(2.64,.22,2.4),(4.1,.08,3.5),(5.46,.06,5.1)])
    add(st,a*smooth(t/.009),.47,v)

# D gong. Digits = degrees of the diatonic scale, lower case at the lower octave.
notes=dict(zip('abcdefg123456789XY',[50,52,54,55,57,59,61,62,64,66,67,69,71,73,74,76,78,81]))
chords={'D':(38,45,54,57,64),'B':(35,42,50,57,62),'G':(31,38,47,57,62),'A':(33,40,52,57,59),
        'E':(40,47,55,62,66),'F':(42,49,57,61,64),'C':(37,45,52,59,64),'H':(43,50,59,62,69)}
# Each group spans eight beats. A dot sustains, an underscore leaves space.
tunes=[
 ['1...3.2.e...f...','1.2.3...5.......','6...5.3.2..1..f.','e...b...a.......',
  '1...2.3.5...6...','8..6..5.3.......','5.3.2..1f...2...','1......._...e.f.'],
 ['1.2.3...2..1..e.','f...1.2.1.......','3..5..3.2...1...','f.e.b...e.......',
  '3...2.3.5..6..5.','3...2.1.f...e...','b.e.f..12...3.2.','1......._...f.1.'],
 ['5...3..2..1.2...','3.5.6..58.......','9...8.6.5...3.2.','3.....2.1.......',
  '2..3..5...6.5...','3...1.2.f...1...','2..1..f.e...f.2.','1......._.......'],
 ['e.f.1..23...2.1.','f...e.b.e.......','1.2.3.5.6...5.3.','2...3.2.1.......',
  '3..2..1.f..e..b.','e.f.1...2...3...','5.3.2...1...f.1.','2.......e.......'],
 ['f...1...2..3..2.','1...f.e.b.......','e...f.1.2...1...','f......._...1.2.',
  '3...5.6.8...9...','X..9..8.6.......','5...3.5.6...5.3.','2...e...1.......'],
 ['3..5..6.8...6.5.','3..2..1.2.......','1.2.3..56.5.3...','2...1..fe.......',
  '1...f.1.3..2..1.','5..3..2.f...1...','e..f..1.2...3.2.','1......._...1.2.'],
 ['f...e...1...2...','3..2..1.f.......','e..f..1.2...1.f.','e.......b.......',
  '1..2..3.5...3.2.','1..f..e.1.......','2..3..2.1...f.e.','a......._.......'],
 ['1...3.2.e...f...','1.2.3...5.......','6...8..65...3.2.','1...f...e.......',
  '3...5.6.8...6.5.','3...2.1.f...1...','2..3..5.3...2...','1......._...e.f.'],
 ['1...3.2.e...f...','1.2.3...5.......','6..5..3.2..1..f.','1...............']
]
changes=['DABGDHADGHBDEADD','BCDBGBEADFGBEADD','DGHDBFADGHDBEAHD','GBEADHGABFGEHDAA','BGEDBEAABGHDGBAH','DGBADHEABGHDEADD','BGBFGEAADBGDEADD','DABGDHADGHBDEADD','DABGGEAD']
def arrange(bounds):
    for section,(s,e) in enumerate(zip(bounds,bounds[1:])):
        # Eight-beat phrases. Vary the pace slightly with the contours.
        bpm=(51,49,53,52,49,53,49,51)[section] if section<8 else 0
        bars=2*min(16,max(4,round((e-s)*bpm/480))) if section!=8 else 4
        tempo=(e-s)/(bars*4)
        print(section,round(s,1),bars,round(60/tempo,2))
        rows=tunes[section]
        count=bars//2
        indexes=list(range(count))
        if count<len(rows):indexes=list(range(count-1))+[len(rows)-1]
        if count>len(rows):indexes=list(range(4))+[1,2,0,3,4,6,2,3][:count-len(rows)]+list(range(4,8))
        if section==8:indexes=[0,3]
        if section in [2,4,7]:stone(s+.09,74 if section in [0,4] else 69,.071)
        for pair,idx in enumerate(indexes):
            at=s+8*pair*tempo
            final=section==8 and pair==count-1
            lead=pair in [[2,3,6],[0,1,5],[1,2,3,6],[2,3,4],[3,4,5],[0,1,5,6,10,11],[4,5],[2,3,4,5,6],[]][section]
            mood=[.91,.82,1,.88,.87,.95,.78,.89,.86][section]
            for side in range(2):
                bar=at+4*tempo*side
                if final and side: break
                chord=chords[changes[section][idx*2+side]]
                if final:chord=chords['D']
                root,fifth,third,ext,top=chord
                if not final:
                    pluck(bar,root,.29*mood,-.06,long=True,silk=True)
                    if section!=0 or pair!=0:
                        order=[[(1.45,1),(2.55,2)],[(.97,1),(1.49,2),(3.01,3)],[(.48,1),(1,2),(2.46,3),(3.48,1)],[(1,1),(2,3),(3.5,2)]][(pair+side+section)%4]
                        if section in [0,6] and pair%2==0:order=order[:1]
                        if pair%3==1 and side==0:order=order[:2]
                        for offset,k in order:
                            pluck(bar+offset*tempo+rng.uniform(-.025,.025),chord[k],(.104 if k>1 else .14)*mood,.30,silk=True)
                if (pair>0 or section!=0) and (lead or (side+pair)%3!=0) and not final:
                    bow(bar-.19,root+12,3.65*tempo,.088,-.12)
                    bow(bar-.14,fifth+12,3.51*tempo,.064,.21)
                if section==4 and pair<3:
                    for offset,k in [(.4,4),(1.8,3),(2.2,2),(3.33,4)]:
                        pluck(bar+tempo*offset,chord[k]+12,.068,.48,silk=True)
                if final:
                    for i,n in enumerate((38,45,50,54,57,62)):pluck(bar+.06*i,n,.20,.05,long=True,silk=True)
            row=rows[idx]
            onsets=[(k,n) for k,n in enumerate(row) if n!='.']+[(16,'_')]
            previous=None
            for (k,n),(nxt,_) in zip(onsets,onsets[1:]):
                if n=='_':continue
                p=notes[n]
                start=at+k*.5*tempo+rng.uniform(-.024,.024)+(.075 if final else .018)
                if section==0 and not pair:start+=.34
                span=(nxt-k)*.5*tempo
                vel=(.91 if k%4 else 1.06)*rng.uniform(.92,1.04)*mood
                glide=-2 if section in (2,4,5,7) and previous==p-2 and span>1.2 and (pair+k)%3==0 else 0
                if lead:
                    flute(start,p+(12 if p<60 else 0),min(3.9,span*.90),vel*.154,lean=glide)
                    if k%8==0:pluck(start,p,.12,-.42,silk=True)
                else:
                    pluck(start,p,.336*vel,bend=glide,long=True,silk=section in [1,4,6])
                    if k%8==0 and pair in [1,4,7] and not final:pluck(start+.067,p+12,.087,.21)
                previous=p
def render(times):
    global mix
    mix=np.zeros((round(sr*times[-1]),2),np.float32)
    arrange(times)
    room=timeline(3.1)
    for ch in range(2):
        ir=rng.standard_normal(len(room))*np.exp(-2.85*room)*smooth((room-.033)/.04)
        ir=sig.sosfilt(sig.butter(2,[110,4450],fs=sr,btype='bandpass',output='sos'),ir)
        ir*=.42/np.linalg.norm(ir)
        for d,v in [(21,.065),(38,.048),(57,.056),(89,.039),(152,.03)]:
            ir[round(sr*(d+rng.uniform(-4,4))/1000)]+=v
        mix[:,ch]+=sig.oaconvolve(mix[:,ch],ir.astype('f'))[:len(mix)]
        mix[:,ch]=sig.sosfilt(sig.butter(2,44,fs=sr,btype='highpass',output='sos'),mix[:,ch])
    mix[-3*sr:]*=smooth(np.linspace(1,0,3*sr))[:,None]
    mix=np.tanh(mix*1.16)*.94
    sf.write('strings.wav',mix,sr,'PCM_24')
if __name__=='__main__':render(list(map(float,sys.argv[1:])))
